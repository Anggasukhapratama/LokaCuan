import { NextRequest, NextResponse } from "next/server";
import { generateAIInsight } from "@/lib/ai-insight";
import { CATEGORY_MAP } from "@/lib/business-categories";
import { getCached, setCached } from "@/lib/cache";
import { buildSpatialCacheKey, haversineDistance } from "@/lib/geo";
import { fetchGooglePlacesCompetitors } from "@/lib/google-places";
import {
  fetchOverpassPOIs,
  getHybridLocalSeedPOIs,
  getTegalOsmSnapshotPOIs,
  isInsideTegalSnapshot,
  mergeAndDeduplicatePOIs,
} from "@/lib/overpass";
import { calculateSAW } from "@/lib/saw-engine";
import { BusinessCategoryId, LocationAnalysis, POIItem } from "@/types/lokacuan";

async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = `revgeo_${lat.toFixed(4)}_${lng.toFixed(4)}`;
  const cached = getCached<string>(key);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=17&addressdetails=1`,
      {
        headers: {
          "User-Agent": "LokaCuan-WebGIS/1.0 (UMKM Location Intelligence)",
          "Accept-Language": "id",
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      const addr = data?.address;
      const parts = [
        addr?.road || addr?.pedestrian || addr?.neighbourhood,
        addr?.suburb || addr?.village || addr?.city_district,
        addr?.city || addr?.town || addr?.county,
      ].filter(Boolean);

      const formatted =
        parts.length > 0
          ? parts.join(", ")
          : data?.display_name?.split(",").slice(0, 3).join(",") ||
            `Koordinat ${lat.toFixed(5)}, ${lng.toFixed(5)}`;

      setCached(key, formatted);
      return formatted;
    }
  } catch {
    // Fallback to coordinates
  }

  return `Titik (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const radius = Math.min(2000, Math.max(100, Number(body.radius) || 500));
    const categoryId = (body.categoryId || "coffee_shop") as BusinessCategoryId;

    if (Number.isNaN(lat) || Number.isNaN(lng) || !CATEGORY_MAP[categoryId]) {
      return NextResponse.json(
        { error: "Parameter koordinat atau kategori usaha tidak valid." },
        { status: 400 }
      );
    }

    const cacheKey = buildSpatialCacheKey(lat, lng, radius, categoryId);
    let osmPois: POIItem[] = [];
    let fromCache = true;

    if (isInsideTegalSnapshot(lat, lng)) {
      // Instant zero-timeout Kota Tegal OSM Snapshot
      osmPois = getTegalOsmSnapshotPOIs(lat, lng, radius, categoryId);
      fromCache = true;
    } else {
      const cached = getCached<POIItem[]>(cacheKey);
      if (cached) {
        osmPois = cached
          .map((p) => ({
            ...p,
            distance: haversineDistance(lat, lng, p.lat, p.lng),
          }))
          .filter((p) => p.distance <= radius);
      } else {
        fromCache = false;
        osmPois = await fetchOverpassPOIs(lat, lng, radius, categoryId);
        setCached(cacheKey, osmPois);
      }
    }

    const seedPois = getHybridLocalSeedPOIs(lat, lng, radius, categoryId);
    const googleRes = await fetchGooglePlacesCompetitors(
      lat,
      lng,
      radius,
      categoryId
    );

    const rawCustomPois = Array.isArray(body.customPois) ? body.customPois : [];
    const customPois: POIItem[] = rawCustomPois
      .map((item: Partial<POIItem>) => {
        if (
          typeof item.lat !== "number" ||
          typeof item.lng !== "number" ||
          !item.name ||
          !item.category
        ) {
          return null;
        }
        if (
          item.category === "competitor" &&
          item.competitorFor &&
          !item.competitorFor.includes(categoryId)
        ) {
          return null;
        }
        const dist = haversineDistance(lat, lng, item.lat, item.lng);
        if (dist > radius) return null;
        return {
          id: item.id || `custom-${item.lat}-${item.lng}`,
          name: item.name,
          category: item.category,
          subcategory: item.subcategory || "Data Lokal",
          lat: item.lat,
          lng: item.lng,
          distance: dist,
          source: "user_custom" as const,
          address: item.address,
        };
      })
      .filter((x: POIItem | null): x is POIItem => x !== null);

    const pois = mergeAndDeduplicatePOIs(
      seedPois,
      [...googleRes.items, ...osmPois],
      customPois
    );
    const address = body.address
      ? String(body.address)
      : await reverseGeocode(lat, lng);

    const saw = calculateSAW(pois, categoryId, radius);
    const insight = await generateAIInsight(
      categoryId,
      address,
      radius,
      pois,
      saw
    );

    const result: LocationAnalysis = {
      id: `loc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: body.label ? String(body.label) : address.split(",")[0] || "Titik Lokasi",
      lat,
      lng,
      address,
      categoryId,
      radius,
      pois,
      saw,
      insight,
      scannedAt: new Date().toISOString(),
      fromCache,
      dataSources: {
        osmCount: pois.filter((p) => p.source === "osm").length,
        localCount: pois.filter((p) => p.source === "local_seed").length,
        customCount: pois.filter((p) => p.source === "user_custom").length,
        googleCount: pois.filter((p) => p.source === "google_places").length,
      },
    };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Analyze API error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menganalisis lokasi spasial." },
      { status: 500 }
    );
  }
}
