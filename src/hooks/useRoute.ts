import { useMemo } from "react";
import { describePath, groupByRoad, pathShape, routeAlternatives, runAlgorithm, timeAlgorithm } from "../algorithms/index.ts";
import type { CityGraph } from "../graph/CityGraph.ts";
import type { RouteOption, SearchResult, ShortestPathAlgorithm } from "../types/algorithm.ts";
import type { WeightMetric } from "../types/graph.ts";
import type { Endpoint } from "../types/location.ts";

export interface Comparison {
  dijkstra: SearchResult;
  astar: SearchResult;
  dijkstraMs: number;
  astarMs: number;
}

export interface RouteView extends RouteOption {
  shape: [number, number][];
}

export type RouteOutcome =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "ok"; primary: SearchResult; routes: RouteView[]; comparison: Comparison; multiStop: boolean };

/** Adds up the runs of each leg of a multi-stop trip into one result. */
function joinRuns(runs: SearchResult[]): SearchResult {
  if (runs.length === 1) return runs[0];
  const path = runs.flatMap((r, i) => (i === 0 ? r.path : r.path.slice(1)));
  const sum = (f: (r: SearchResult) => number) => runs.reduce((a, r) => a + f(r), 0);
  return {
    ...runs[0],
    goal: runs[runs.length - 1].goal,
    found: runs.every((r) => r.found),
    path,
    cost: sum((r) => r.cost),
    distanceKm: sum((r) => r.distanceKm),
    timeMin: sum((r) => r.timeMin),
    nodesVisited: sum((r) => r.nodesVisited),
    nodesExplored: sum((r) => r.nodesExplored),
    edgesExplored: sum((r) => r.edgesExplored),
    durationMs: sum((r) => r.durationMs),
    visitedOrder: runs.flatMap((r) => r.visitedOrder),
    steps: [],
  };
}

/**
 * Runs the chosen algorithm leg by leg (start -> stops -> destination),
 * finds alternatives for a simple A -> B trip, and compares Dijkstra with A*.
 */
export function useRoute(
  graph: CityGraph,
  points: (Endpoint | null)[],
  algorithm: ShortestPathAlgorithm,
  metric: WeightMetric,
): RouteOutcome {
  const key = points.map((p) => p?.node ?? "-").join(">");
  return useMemo<RouteOutcome>(() => {
    const pts = points.filter((p): p is Endpoint => !!p);
    if (pts.length < 2 || !points[0] || !points[points.length - 1]) return { status: "idle" };
    const legs = pts.slice(1).map((p, i) => [pts[i].node, p.node] as const).filter(([a, b]) => a !== b);
    if (legs.length === 0) return { status: "error", message: "These points are at the same intersection. Pick places further apart." };

    const runAll = (a: ShortestPathAlgorithm) => joinRuns(legs.map(([s, g]) => runAlgorithm(graph, { algorithm: a, start: s, goal: g, metric })));
    const dijkstraRun = runAll("dijkstra");
    const astarRun = runAll("astar");
    const primary = algorithm === "dijkstra" ? dijkstraRun : astarRun;
    if (!primary.found) return { status: "error", message: "No road route connects these points." };

    const multiStop = legs.length > 1;
    const options: RouteOption[] = multiStop
      ? [{ path: primary.path, cost: primary.cost, ...describePath(graph, primary.path, metric) }]
      : routeAlternatives(graph, legs[0][0], legs[0][1], metric, 2);
    // the first card is the chosen algorithm's own path (same cost as Yen's first path)
    if (!multiStop) options[0] = { path: primary.path, cost: primary.cost, distanceKm: primary.distanceKm, timeMin: primary.timeMin };
    const time = (a: ShortestPathAlgorithm) => legs.reduce((t, [s, g]) => t + timeAlgorithm(graph, { algorithm: a, start: s, goal: g, metric }, 25 / legs.length), 0);
    return {
      status: "ok",
      primary,
      multiStop,
      routes: options.map((r) => ({ path: r.path, cost: r.cost, distanceKm: r.distanceKm, timeMin: r.timeMin, shape: pathShape(graph, r.path, metric) })),
      comparison: { dijkstra: dijkstraRun, astar: astarRun, dijkstraMs: time("dijkstra"), astarMs: time("astar") },
    };
    // points are compared by their graph nodes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph, key, algorithm, metric]);
}

export function routeLegs(graph: CityGraph, path: string[], metric: WeightMetric) {
  return groupByRoad(describePath(graph, path, metric).segments);
}
