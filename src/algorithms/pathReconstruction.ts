import type { CityGraph } from "../graph/CityGraph.ts";
import type { Edge, WeightMetric } from "../types/graph.ts";

/**
 * Rebuilds the route by following prev pointers back from the goal,
 * then reversing. O(path length).
 *
 *   goal -> prev[goal] -> prev[prev[goal]] -> ... -> start
 */
export function reconstructPath(previous: Map<string, string | null>, start: string, goal: string): string[] {
  if (!previous.has(goal)) return [];
  const path: string[] = [];
  let current: string | null | undefined = goal;
  const guard = previous.size + 1;
  while (current != null && path.length <= guard) {
    path.push(current);
    if (current === start) break;
    current = previous.get(current);
  }
  if (path[path.length - 1] !== start) return [];
  return path.reverse();
}

export interface PathSegment {
  from: string;
  to: string;
  edge: Edge;
}

/** Turns a node path into its edges plus total distance and time. */
export function describePath(graph: CityGraph, path: string[], metric: WeightMetric = "distance") {
  const segments: PathSegment[] = [];
  let distanceKm = 0;
  let timeMin = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const edge = graph.edgeBetween(path[i], path[i + 1], metric);
    if (!edge) throw new Error(`No road from ${path[i]} to ${path[i + 1]}`);
    segments.push({ from: path[i], to: path[i + 1], edge });
    distanceKm += edge.distanceKm;
    timeMin += edge.timeMin;
  }
  return { segments, distanceKm, timeMin };
}

/** The full drawn shape of a route, following the real roads. */
export function pathShape(graph: CityGraph, path: string[], metric: WeightMetric = "distance"): [number, number][] {
  if (path.length === 1) {
    const n = graph.get(path[0])!;
    return [[n.lat, n.lng]];
  }
  const out: [number, number][] = [];
  for (const s of describePath(graph, path, metric).segments) {
    const pts = graph.edgeShape(s.from, s.edge);
    out.push(...(out.length ? pts.slice(1) : pts));
  }
  return out;
}

export interface RoadLeg {
  road: string;
  from: string;
  to: string;
  distanceKm: number;
  timeMin: number;
  stops: number;
}

/**
 * Merges consecutive segments on the same road into one direction step.
 * Unnamed connector roads are folded into the next named road.
 */
export function groupByRoad(segments: PathSegment[]): RoadLeg[] {
  const legs: RoadLeg[] = [];
  for (const s of segments) {
    const last = legs[legs.length - 1];
    const road = s.edge.road;
    if (last && (last.road === road || road === "" || last.road === "")) {
      if (last.road === "") last.road = road;
      last.to = s.to;
      last.distanceKm += s.edge.distanceKm;
      last.timeMin += s.edge.timeMin;
      last.stops++;
    } else {
      legs.push({ road, from: s.from, to: s.to, distanceKm: s.edge.distanceKm, timeMin: s.edge.timeMin, stops: 1 });
    }
  }
  // fold very short legs (< 150 m) into their neighbour so directions stay readable
  return legs.filter((leg, i) => {
    if (leg.distanceKm >= 0.15 || legs.length === 1) return true;
    const target = legs[i + 1] ?? legs[i - 1];
    target.distanceKm += leg.distanceKm;
    target.timeMin += leg.timeMin;
    if (legs[i + 1] === target) target.from = leg.from;
    else target.to = leg.to;
    return false;
  });
}
