/**
 * Small hand-made Karachi graph (39 places, 58 two-way roads) used only by the
 * tests: it is small enough to check every pair against Floyd-Warshall.
 */
import { CityGraph } from "../../src/graph/CityGraph.ts";
import { haversineKm } from "../../src/utils/haversine.ts";
import { KARACHI_LOCATIONS } from "./karachiSmall.locations.ts";
import { KARACHI_ROADS } from "./karachiSmall.roads.ts";

export interface CityLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  category: string;
  description: string;
}

export interface RoadDefinition {
  from: string;
  to: string;
  road: string;
  roadClass: "highway" | "arterial" | "local";
  curvature?: number;
}

const SPEED = { highway: 50, arterial: 35, local: 22 };

export function buildSmallGraph(): CityGraph {
  const g = new CityGraph();
  for (const l of KARACHI_LOCATIONS) g.addNode(l.id, l.lat, l.lng, l.name);
  for (const r of KARACHI_ROADS) {
    const a = g.get(r.from)!, b = g.get(r.to)!;
    const distanceKm = haversineKm(a, b) * (r.curvature ?? 1.3);
    const base = { distanceKm, timeMin: (distanceKm / SPEED[r.roadClass]) * 60, road: r.road, roadClass: "primary" as const, shape: -1, reverse: false };
    g.addEdge(a.id, { ...base, to: b.id });
    g.addEdge(b.id, { ...base, to: a.id });
  }
  return g;
}
