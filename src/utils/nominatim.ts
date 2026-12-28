/**
 * OpenStreetMap Nominatim place search.
 * Usage policy: at most 1 request per second, results attributed to OpenStreetMap.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export interface GeoHit {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  type: string;
}

interface NominatimRow {
  place_id: number;
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  category?: string;
  type?: string;
}

const GAP_MS = 1100;
let lastCall = 0;
let queue: Promise<unknown> = Promise.resolve();

/** Runs requests one after another, at least 1.1 s apart. */
function throttled<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  queue = run.catch(() => undefined);
  return run;
}

/** bounds = [south, west, north, east]; results are limited to that box. */
export function searchNominatim(query: string, bounds: [number, number, number, number], limit = 6, signal?: AbortSignal): Promise<GeoHit[]> {
  const [s, w, n, e] = bounds;
  const url =
    "https://nominatim.openstreetmap.org/search?format=jsonv2&accept-language=en&bounded=1" +
    `&limit=${limit}&viewbox=${w},${n},${e},${s}&q=${encodeURIComponent(query)}`;
  return throttled(async () => {
    if (signal?.aborted) return [];
    const res = await fetch(url, { signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Search failed (${res.status})`);
    const rows = (await res.json()) as NominatimRow[];
    return rows.map((r) => {
      const parts = r.display_name.split(", ");
      const name = r.name || parts[0];
      return {
        id: `osm-${r.place_id}`,
        name,
        subtitle: parts.filter((p) => p !== name).slice(0, 3).join(", "),
        lat: Number(r.lat),
        lng: Number(r.lon),
        type: (r.type ?? r.category ?? "place").replace(/_/g, " "),
      };
    });
  });
}
