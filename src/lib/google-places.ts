import { CATEGORY_MAP } from "@/lib/business-categories";
import { getCached, setCached } from "@/lib/cache";
import { buildSpatialCacheKey, haversineDistance } from "@/lib/geo";
import { BusinessCategoryId, POIItem } from "@/types/lokacuan";

const CATEGORY_GOOGLE_QUERY: Record<BusinessCategoryId, string> = {
  coffee_shop: "coffee shop kafe kopi",
  fotokopi: "fotokopi atk print percetakan",
  kuliner: "warung makan rumah makan kuliner",
  laundry: "laundry kiloan cuci pakaian",
  barbershop: "barbershop pangkas rambut",
};

interface GooglePlaceItem {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
}

/**
 * Official Google Places API (New) Text Search with circular locationBias.
 * Only active when GOOGLE_PLACES_API_KEY is configured in .env.local.
 * Results are cached for 24 hours per ~50m grid cell to preserve free-tier quota.
 */
export async function fetchGooglePlacesCompetitors(
  lat: number,
  lng: number,
  radius: number,
  categoryId: BusinessCategoryId
): Promise<{ items: POIItem[]; fromCache: boolean }> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!apiKey) {
    return { items: [], fromCache: false };
  }

  const cacheKey = `gplaces_${buildSpatialCacheKey(lat, lng, radius, categoryId)}`;
  const cached = getCached<POIItem[]>(cacheKey);
  if (cached) {
    const recalculated = cached
      .map((p) => ({
        ...p,
        distance: haversineDistance(lat, lng, p.lat, p.lng),
      }))
      .filter((p) => p.distance <= radius);
    return { items: recalculated, fromCache: true };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.location",
        },
        body: JSON.stringify({
          textQuery: CATEGORY_GOOGLE_QUERY[categoryId],
          languageCode: "id",
          maxResultCount: 20,
          locationBias: {
            circle: {
              center: { latitude: lat, longitude: lng },
              radius: Number(radius),
            },
          },
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeout);

    if (!res.ok) {
      return { items: [], fromCache: false };
    }

    const data = (await res.json()) as { places?: GooglePlaceItem[] };
    const places = data.places || [];
    const sub = CATEGORY_MAP[categoryId].shortName;

    const items: POIItem[] = [];
    for (const p of places) {
      const pLat = p.location?.latitude;
      const pLng = p.location?.longitude;
      const name = p.displayName?.text?.trim();
      if (pLat === undefined || pLng === undefined || !name) continue;

      const distance = haversineDistance(lat, lng, pLat, pLng);
      if (distance > radius) continue;

      items.push({
        id: `gplace-${p.id || `${pLat}-${pLng}`}`,
        name,
        category: "competitor",
        subcategory: `${sub} (Google Maps)`,
        lat: pLat,
        lng: pLng,
        distance,
        source: "google_places",
        address: p.formattedAddress,
      });
    }

    setCached(cacheKey, items);
    return { items, fromCache: false };
  } catch {
    return { items: [], fromCache: false };
  }
}

export function buildGoogleMapsSearchUrl(
  lat: number,
  lng: number,
  categoryId: BusinessCategoryId
): string {
  const query = CATEGORY_GOOGLE_QUERY[categoryId];
  return `https://www.google.com/maps/search/${encodeURIComponent(query)}/@${lat.toFixed(6)},${lng.toFixed(6)},16z`;
}
