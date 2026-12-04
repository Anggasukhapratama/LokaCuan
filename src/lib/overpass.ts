import { CATEGORY_MAP } from "@/lib/business-categories";
import { haversineDistance } from "@/lib/geo";
import { TEGAL_SEED_POIS } from "@/data/tegal-seed-pois";
import { BusinessCategoryId, POICategory, POIItem } from "@/types/lokacuan";

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

interface OverpassElement {
  type: "node" | "way" | "relation";
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function buildOverpassQuery(
  lat: number,
  lng: number,
  radius: number,
  categoryId: BusinessCategoryId
): string {
  let competitorFilter = "";
  if (categoryId === "coffee_shop") {
    competitorFilter = `
      nwr["amenity"="cafe"](around:${radius},${lat},${lng});
      nwr["shop"="coffee"](around:${radius},${lat},${lng});
    `;
  } else if (categoryId === "fotokopi") {
    competitorFilter = `
      nwr["shop"~"copyshop|stationery|books"](around:${radius},${lat},${lng});
    `;
  } else if (categoryId === "kuliner") {
    competitorFilter = `
      nwr["amenity"~"restaurant|fast_food|food_court"](around:${radius},${lat},${lng});
    `;
  } else if (categoryId === "laundry") {
    competitorFilter = `
      nwr["shop"~"laundry|dry_cleaning"](around:${radius},${lat},${lng});
    `;
  } else if (categoryId === "barbershop") {
    competitorFilter = `
      nwr["shop"~"hairdresser|beauty"](around:${radius},${lat},${lng});
    `;
  }

  return `
    [out:json][timeout:10];
    (
      nwr["amenity"~"school|college|university|kindergarten"](around:${radius},${lat},${lng});
      nwr["amenity"~"bank|hospital|clinic|townhall|post_office|police|courthouse|public_building"](around:${radius},${lat},${lng});
      nwr["office"](around:${radius},${lat},${lng});
      nwr["amenity"~"marketplace|bus_station|parking"](around:${radius},${lat},${lng});
      nwr["shop"~"mall|supermarket|department_store"](around:${radius},${lat},${lng});
      nwr["railway"="station"](around:${radius},${lat},${lng});
      nwr["leisure"="park"](around:${radius},${lat},${lng});
      ${competitorFilter}
    );
    out center 120;
  `;
}

function classifyElement(
  tags: Record<string, string>,
  categoryId: BusinessCategoryId
): { category: POICategory; subcategory: string } | null {
  const amenity = tags.amenity || "";
  const shop = tags.shop || "";
  const office = tags.office || "";
  const railway = tags.railway || "";
  const leisure = tags.leisure || "";
  const nameLower = (tags.name || "").toLowerCase();

  // Check competitor match first
  const keywords = CATEGORY_MAP[categoryId].competitorKeywords;
  const keywordMatch = keywords.some((kw) => nameLower.includes(kw));

  if (
    (categoryId === "coffee_shop" && (amenity === "cafe" || shop === "coffee" || keywordMatch)) ||
    (categoryId === "fotokopi" && (["copyshop", "stationery"].includes(shop) || keywordMatch)) ||
    (categoryId === "kuliner" && (["restaurant", "fast_food", "food_court"].includes(amenity) || keywordMatch)) ||
    (categoryId === "laundry" && (["laundry", "dry_cleaning"].includes(shop) || keywordMatch)) ||
    (categoryId === "barbershop" && (shop === "hairdresser" || keywordMatch))
  ) {
    return {
      category: "competitor",
      subcategory: CATEGORY_MAP[categoryId].shortName,
    };
  }

  if (["school", "college", "university", "kindergarten"].includes(amenity)) {
    const sub =
      amenity === "university" || amenity === "college"
        ? "Kampus"
        : amenity === "kindergarten"
          ? "TK/PAUD"
          : "Sekolah";
    return { category: "education", subcategory: sub };
  }

  if (
    office ||
    [
      "bank",
      "hospital",
      "clinic",
      "townhall",
      "post_office",
      "police",
      "courthouse",
      "public_building",
    ].includes(amenity)
  ) {
    let sub = "Perkantoran";
    if (amenity === "bank") sub = "Bank";
    else if (amenity === "hospital" || amenity === "clinic") sub = "Kesehatan";
    else if (["townhall", "police", "courthouse", "public_building"].includes(amenity))
      sub = "Layanan Publik";
    return { category: "office_public", subcategory: sub };
  }

  if (
    ["marketplace", "bus_station"].includes(amenity) ||
    ["mall", "supermarket", "department_store"].includes(shop) ||
    railway === "station" ||
    leisure === "park"
  ) {
    let sub = "Pusat Keramaian";
    if (amenity === "marketplace") sub = "Pasar";
    else if (railway === "station" || amenity === "bus_station") sub = "Transportasi";
    else if (["mall", "supermarket", "department_store"].includes(shop)) sub = "Pusat Belanja";
    else if (leisure === "park") sub = "Ruang Publik";
    return { category: "crowd_hub", subcategory: sub };
  }

  return null;
}

export async function fetchOverpassPOIs(
  lat: number,
  lng: number,
  radius: number,
  categoryId: BusinessCategoryId
): Promise<POIItem[]> {
  const query = buildOverpassQuery(lat, lng, radius, categoryId);

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "LokaCuan-WebGIS/1.0",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) continue;
      const json = (await response.json()) as { elements?: OverpassElement[] };
      const elements = json.elements || [];

      const results: POIItem[] = [];
      for (const el of elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (elLat === undefined || elLng === undefined || !el.tags) continue;

        const classified = classifyElement(el.tags, categoryId);
        if (!classified) continue;

        const distance = haversineDistance(lat, lng, elLat, elLng);
        if (distance > radius) continue;

        const name =
          el.tags.name ||
          `${classified.subcategory} (${el.tags["addr:street"] || "Sekitar Lokasi"})`;

        results.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          category: classified.category,
          subcategory: classified.subcategory,
          lat: elLat,
          lng: elLng,
          distance,
          source: "osm",
          address: el.tags["addr:street"] || el.tags["addr:full"],
        });
      }

      return results;
    } catch {
      // Try next mirror
    }
  }

  return [];
}

export function getHybridLocalSeedPOIs(
  lat: number,
  lng: number,
  radius: number,
  categoryId: BusinessCategoryId
): POIItem[] {
  const items: POIItem[] = [];

  for (const seed of TEGAL_SEED_POIS) {
    if (
      seed.category === "competitor" &&
      seed.competitorFor &&
      !seed.competitorFor.includes(categoryId)
    ) {
      continue;
    }

    const distance = haversineDistance(lat, lng, seed.lat, seed.lng);
    if (distance <= radius) {
      items.push({
        id: seed.id,
        name: seed.name,
        category: seed.category,
        subcategory: seed.subcategory,
        lat: seed.lat,
        lng: seed.lng,
        distance,
        source: "local_seed",
        address: seed.address,
      });
    }
  }

  return items;
}

export function mergeAndDeduplicatePOIs(
  seedPois: POIItem[],
  osmPois: POIItem[],
  customPois: POIItem[] = []
): POIItem[] {
  const combined: POIItem[] = [...customPois, ...seedPois];

  for (const osm of osmPois) {
    const isDuplicate = combined.some((existing) => {
      const dist = haversineDistance(existing.lat, existing.lng, osm.lat, osm.lng);
      const sameCategory = existing.category === osm.category;
      const similarName =
        existing.name.toLowerCase().includes(osm.name.toLowerCase().slice(0, 8)) ||
        osm.name.toLowerCase().includes(existing.name.toLowerCase().slice(0, 8));
      return (sameCategory && dist < 45) || (similarName && dist < 120);
    });

    if (!isDuplicate) {
      combined.push(osm);
    }
  }

  return combined.sort((a, b) => a.distance - b.distance);
}
