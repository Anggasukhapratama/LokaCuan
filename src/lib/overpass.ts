import { CATEGORY_MAP } from "@/lib/business-categories";
import { haversineDistance } from "@/lib/geo";
import { TEGAL_SEED_POIS } from "@/data/tegal-seed-pois";
import tegalOsmSnapshot from "@/data/tegal-osm-snapshot.json";
import { BusinessCategoryId, POICategory, POIItem } from "@/types/lokacuan";

const OVERPASS_ENDPOINTS = [
  "https://overpass.openstreetmap.fr/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

// Bounding box of Kota Tegal snapshot
const TEGAL_BBOX = {
  minLat: -6.915,
  maxLat: -6.835,
  minLng: 109.075,
  maxLng: 109.175,
};

export function isInsideTegalSnapshot(lat: number, lng: number): boolean {
  return (
    lat >= TEGAL_BBOX.minLat &&
    lat <= TEGAL_BBOX.maxLat &&
    lng >= TEGAL_BBOX.minLng &&
    lng <= TEGAL_BBOX.maxLng
  );
}

interface SnapshotItem {
  id: string;
  name: string;
  category: POICategory;
  subcategory: string;
  lat: number;
  lng: number;
  address?: string;
  competitorFor?: BusinessCategoryId[];
}

export function getTegalOsmSnapshotPOIs(
  lat: number,
  lng: number,
  radius: number,
  categoryId: BusinessCategoryId
): POIItem[] {
  const snapshotItems = (tegalOsmSnapshot.items || []) as SnapshotItem[];
  const results: POIItem[] = [];

  for (const item of snapshotItems) {
    const distance = haversineDistance(lat, lng, item.lat, item.lng);
    if (distance > radius) continue;

    if (item.category === "competitor") {
      // Only treat as competitor if it matches the selected business category;
      // otherwise treat other commercial UMKM/cafes/restaurants as crowd_hub activity!
      if (item.competitorFor && item.competitorFor.includes(categoryId)) {
        results.push({
          id: item.id,
          name: item.name,
          category: "competitor",
          subcategory: item.subcategory,
          lat: item.lat,
          lng: item.lng,
          distance,
          source: "osm",
          address: item.address,
        });
      } else {
        results.push({
          id: item.id,
          name: item.name,
          category: "crowd_hub",
          subcategory: item.subcategory,
          lat: item.lat,
          lng: item.lng,
          distance,
          source: "osm",
          address: item.address,
        });
      }
      continue;
    }

    results.push({
      id: item.id,
      name: item.name,
      category: item.category,
      subcategory: item.subcategory,
      lat: item.lat,
      lng: item.lng,
      distance,
      source: "osm",
      address: item.address,
    });
  }

  return results;
}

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
      nwr["shop"~"hairdresser|beauty|barber"](around:${radius},${lat},${lng});
    `;
  }

  return `
    [out:json][timeout:12];
    (
      nwr["amenity"~"school|college|university|kindergarten"](around:${radius},${lat},${lng});
      nwr["amenity"~"bank|hospital|clinic|doctors|pharmacy|townhall|post_office|police|courthouse|public_building"](around:${radius},${lat},${lng});
      nwr["office"](around:${radius},${lat},${lng});
      nwr["amenity"~"marketplace|bus_station|fuel"](around:${radius},${lat},${lng});
      nwr["shop"~"mall|supermarket|department_store|convenience"](around:${radius},${lat},${lng});
      nwr["railway"="station"](around:${radius},${lat},${lng});
      nwr["leisure"~"park|stadium|sports_centre"](around:${radius},${lat},${lng});
      ${competitorFilter}
    );
    out center 150;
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

  const keywords = CATEGORY_MAP[categoryId].competitorKeywords;
  const keywordMatch = keywords.some((kw) => nameLower.includes(kw));

  if (
    (categoryId === "coffee_shop" && (amenity === "cafe" || shop === "coffee" || keywordMatch)) ||
    (categoryId === "fotokopi" && (["copyshop", "stationery"].includes(shop) || keywordMatch)) ||
    (categoryId === "kuliner" && (["restaurant", "fast_food", "food_court"].includes(amenity) || keywordMatch)) ||
    (categoryId === "laundry" && (["laundry", "dry_cleaning"].includes(shop) || keywordMatch)) ||
    (categoryId === "barbershop" && (["hairdresser", "barber"].includes(shop) || keywordMatch))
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
      "doctors",
      "pharmacy",
      "townhall",
      "post_office",
      "police",
      "courthouse",
      "public_building",
    ].includes(amenity)
  ) {
    let sub = "Perkantoran";
    if (amenity === "bank") sub = "Bank";
    else if (amenity === "hospital" || amenity === "clinic" || amenity === "doctors") sub = "Kesehatan";
    else if (amenity === "pharmacy") sub = "Apotek";
    else if (["townhall", "police", "courthouse", "public_building"].includes(amenity))
      sub = "Layanan Publik";
    return { category: "office_public", subcategory: sub };
  }

  if (
    ["marketplace", "bus_station", "fuel"].includes(amenity) ||
    ["mall", "supermarket", "department_store", "convenience"].includes(shop) ||
    railway === "station" ||
    ["park", "stadium", "sports_centre"].includes(leisure)
  ) {
    let sub = "Pusat Keramaian";
    if (amenity === "marketplace") sub = "Pasar";
    else if (railway === "station" || amenity === "bus_station") sub = "Transportasi";
    else if (["mall", "supermarket", "department_store", "convenience"].includes(shop))
      sub = "Pusat Belanja";
    else if (["park", "stadium", "sports_centre"].includes(leisure)) sub = "Ruang Publik";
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
      const timeout = setTimeout(() => controller.abort(), 9000);

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "User-Agent": "LokaCuan-WebGIS/1.0 (https://github.com/Anggasukhapratama/LokaCuan)",
          Accept: "application/json",
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) continue;
      const text = await response.text();
      if (!text.trim().startsWith("{")) continue;

      const json = JSON.parse(text) as { elements?: OverpassElement[] };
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
