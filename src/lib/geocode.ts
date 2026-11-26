import "server-only";

// Looks up coordinates for a Czech address with OpenStreetMap Nominatim.
// Only called when the admin changes the address, well within its usage policy.
export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.search = new URLSearchParams({ format: "json", limit: "1", countrycodes: "cz", q: address }).toString();
    const res = await fetch(url, {
      headers: { "User-Agent": "pizzadelivery.cz (admin address update)" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const [hit] = (await res.json()) as { lat: string; lon: string }[];
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
  } catch {
    return null;
  }
}
