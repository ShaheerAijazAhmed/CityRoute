import { useSyncExternalStore } from "react";
import type { Endpoint } from "../types/location.ts";

export type TravelMode = "driving" | "walking";

export interface RouteRecord {
  from: Endpoint;
  to: Endpoint;
  mode: TravelMode;
  at: number;
}

/** What the user keeps between visits: Home/Work, saved places, recent searches, route history. */
export interface Library {
  home: Endpoint | null;
  work: Endpoint | null;
  saved: Endpoint[];
  recent: Endpoint[];
  history: RouteRecord[];
}

const KEY = "cityroute.library.v1";
const EMPTY: Library = { home: null, work: null, saved: [], recent: [], history: [] };
const MAX = 12;

function read(): Library {
  try {
    return { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Library>) };
  } catch {
    return EMPTY;
  }
}

let current = read();
const listeners = new Set<() => void>();

function write(next: Library) {
  current = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked: keep it in memory for this visit
  }
  listeners.forEach((l) => l());
}

const same = (a: Endpoint, b: Endpoint) => a.name === b.name && Math.abs(a.lat - b.lat) < 1e-5 && Math.abs(a.lng - b.lng) < 1e-5;
const front = <T,>(list: T[], item: T, eq: (a: T, b: T) => boolean) => [item, ...list.filter((x) => !eq(x, item))].slice(0, MAX);

export const library = {
  setHome: (e: Endpoint | null) => write({ ...current, home: e }),
  setWork: (e: Endpoint | null) => write({ ...current, work: e }),
  isSaved: (e: Endpoint) => current.saved.some((s) => same(s, e)),
  toggleSaved: (e: Endpoint) =>
    write({ ...current, saved: current.saved.some((s) => same(s, e)) ? current.saved.filter((s) => !same(s, e)) : [e, ...current.saved] }),
  addRecent: (e: Endpoint) => write({ ...current, recent: front(current.recent, e, same) }),
  clearRecent: () => write({ ...current, recent: [] }),
  addRoute: (r: RouteRecord) =>
    write({ ...current, history: front(current.history, r, (a, b) => same(a.from, b.from) && same(a.to, b.to) && a.mode === b.mode) }),
  clearHistory: () => write({ ...current, history: [] }),
};

export function useLibrary(): Library {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
