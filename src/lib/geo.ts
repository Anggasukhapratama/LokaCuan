const EARTH_RADIUS_M = 6371000;

export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_M * c);
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${meters} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

export function buildSpatialCacheKey(
  lat: number,
  lng: number,
  radius: number,
  categoryId: string
): string {
  // Round to ~50m grid so nearby clicks share cached Overpass responses
  const rLat = Math.round(lat * 2000) / 2000;
  const rLng = Math.round(lng * 2000) / 2000;
  return `${categoryId}_${rLat.toFixed(4)}_${rLng.toFixed(4)}_${radius}`;
}

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export const CATEGORY_GOOGLE_QUERY: Record<string, string> = {
  coffee_shop: "coffee shop kafe kopi",
  fotokopi: "fotokopi atk print percetakan",
  kuliner: "warung makan rumah makan kuliner",
  laundry: "laundry kiloan cuci pakaian",
  barbershop: "barbershop pangkas rambut",
};

export function buildGoogleMapsSearchUrl(
  lat: number,
  lng: number,
  categoryId: string
): string {
  const query = CATEGORY_GOOGLE_QUERY[categoryId] || "umkm";
  return `https://www.google.com/maps/search/${encodeURIComponent(query)}/@${lat.toFixed(6)},${lng.toFixed(6)},16z`;
}
