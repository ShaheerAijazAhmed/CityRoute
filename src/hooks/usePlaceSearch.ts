import { useEffect, useMemo, useState } from "react";
import { placeToEndpoint, pointToEndpoint, type CityData } from "../data/cityData.ts";
import type { Endpoint, Place } from "../types/location.ts";
import { searchNominatim } from "../utils/nominatim.ts";

export interface SearchHit {
  key: string;
  endpoint: Endpoint | null; // null = outside the road network
  name: string;
  subtitle: string;
  place?: Place;
  online: boolean;
}

/** Ranks places: name starts with the query, then a word starts with it, then contains it. */
export function searchPlaces(places: Place[], query: string, limit = 8): Place[] {
  const q = query.trim().toLowerCase();
  if (!q) return places.filter((p) => p.description).slice(0, limit);
  const scored: { p: Place; s: number }[] = [];
  for (const p of places) {
    const n = p.name.toLowerCase();
    const i = n.indexOf(q);
    if (i < 0) continue;
    let s = i === 0 ? 0 : /[\s(-]/.test(n[i - 1]) ? 1 : 2;
    if (p.description) s -= 0.5; // hand-picked landmarks first
    scored.push({ p, s: s + n.length / 200 });
  }
  return scored.sort((a, b) => a.s - b.s).slice(0, limit).map((x) => x.p);
}

/**
 * Offline search over the city's place database, plus online search from
 * OpenStreetMap Nominatim (throttled to 1 request/s) for anything not in it.
 */
export function usePlaceSearch(city: CityData, query: string, active: boolean) {
  const local = useMemo(() => searchPlaces(city.places, query), [city, query]);
  const [online, setOnline] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = query.trim();
    setOnline([]);
    if (!active || q.length < 3) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const found = await searchNominatim(q, city.bounds, 6, ctrl.signal);
        const localNames = new Set(local.map((p) => p.name.toLowerCase()));
        setOnline(
          found
            .filter((h) => !localNames.has(h.name.toLowerCase()))
            .map((h) => ({ key: h.id, endpoint: pointToEndpoint(city, h, h.name, h.subtitle), name: h.name, subtitle: h.subtitle || h.type, online: true })),
        );
      } catch {
        // offline or blocked: the local results still work
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [city, query, active, local]);

  const hits: SearchHit[] = [
    ...local.map((p) => ({ key: p.id, endpoint: placeToEndpoint(p), name: p.name, subtitle: p.description, place: p, online: false })),
    ...online,
  ];
  return { hits, loading };
}
