import { NextRequest, NextResponse } from "next/server";
import { getCached, setCached } from "@/lib/cache";

interface GeocodeItem {
  displayName: string;
  shortName: string;
  lat: number;
  lng: number;
}

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q || q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const cacheKey = `geo_${q.toLowerCase()}`;
  const cached = getCached<GeocodeItem[]>(cacheKey);
  if (cached) {
    return NextResponse.json({ results: cached, fromCache: true });
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&countrycodes=id&limit=5&addressdetails=1`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "LokaCuan-WebGIS/1.0 (UMKM Location Intelligence)",
        "Accept-Language": "id",
      },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json({ results: [] });
    }

    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
    }>;

    const results: GeocodeItem[] = data.map((item) => ({
      displayName: item.display_name,
      shortName: item.display_name.split(",").slice(0, 2).join(", "),
      lat: Number(item.lat),
      lng: Number(item.lon),
    }));

    setCached(cacheKey, results);
    return NextResponse.json({ results, fromCache: false });
  } catch {
    return NextResponse.json({ results: [] });
  }
}
