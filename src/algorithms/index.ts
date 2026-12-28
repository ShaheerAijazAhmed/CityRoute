import type { CityGraph } from "../graph/CityGraph.ts";
import type { AlgorithmId, SearchResult } from "../types/algorithm.ts";
import type { WeightMetric } from "../types/graph.ts";
import { astar, ASTAR_PSEUDOCODE } from "./astar.ts";
import { bfs, BFS_PSEUDOCODE } from "./bfs.ts";
import { dfs, DFS_PSEUDOCODE } from "./dfs.ts";
import { dijkstra, DIJKSTRA_PSEUDOCODE } from "./dijkstra.ts";
import { now } from "./stepRecorder.ts";

export { astar, bfs, dfs, dijkstra };
export { MinHeap } from "./priorityQueue.ts";
export { Queue, Stack } from "./linearStructures.ts";
export { reconstructPath, describePath, groupByRoad, pathShape } from "./pathReconstruction.ts";
export { kShortestPaths, routeAlternatives } from "./kShortestPaths.ts";
export { makeHeuristic } from "./astar.ts";

export interface AlgorithmInfo {
  id: AlgorithmId;
  name: string;
  short: string;
  pseudocode: string[];
  structure: string;
  optimal: boolean;
}

export const ALGORITHMS: Record<AlgorithmId, AlgorithmInfo> = {
  dijkstra: { id: "dijkstra", name: "Dijkstra's Algorithm", short: "Dijkstra", pseudocode: DIJKSTRA_PSEUDOCODE, structure: "Min-heap priority queue", optimal: true },
  astar: { id: "astar", name: "A* Search", short: "A*", pseudocode: ASTAR_PSEUDOCODE, structure: "Min-heap ordered by f = g + h", optimal: true },
  bfs: { id: "bfs", name: "Breadth-First Search", short: "BFS", pseudocode: BFS_PSEUDOCODE, structure: "FIFO queue (linked list)", optimal: false },
  dfs: { id: "dfs", name: "Depth-First Search", short: "DFS", pseudocode: DFS_PSEUDOCODE, structure: "LIFO stack (linked list)", optimal: false },
};

export interface RunRequest {
  algorithm: AlgorithmId;
  start: string;
  goal: string | null;
  metric?: WeightMetric;
  record?: boolean;
}

/** One entry point for every algorithm. Dijkstra and A* need a goal. */
export function runAlgorithm(graph: CityGraph, req: RunRequest): SearchResult {
  const opts = { metric: req.metric ?? "distance", record: req.record ?? false };
  switch (req.algorithm) {
    case "dijkstra":
      if (!req.goal) throw new Error("Dijkstra needs a destination");
      return dijkstra(graph, req.start, req.goal, opts);
    case "astar":
      if (!req.goal) throw new Error("A* needs a destination");
      return astar(graph, req.start, req.goal, opts);
    case "bfs":
      return bfs(graph, req.start, req.goal, opts);
    case "dfs":
      return dfs(graph, req.start, req.goal, opts);
  }
}

/** Average run time. Repeats until about `budgetMs` has passed (at least 3 runs). */
export function timeAlgorithm(graph: CityGraph, req: RunRequest, budgetMs = 40): number {
  const t0 = now();
  let runs = 0;
  do {
    runAlgorithm(graph, { ...req, record: false });
    runs++;
  } while (runs < 3 || (now() - t0 < budgetMs && runs < 200));
  return (now() - t0) / runs;
}

export interface BenchmarkRow {
  algorithm: AlgorithmId;
  pairs: number;
  avgVisited: number;
  avgEdges: number;
  avgMs: number;
  optimalShare: number;
}

/** Runs Dijkstra and A* on the same list of start/destination pairs. */
export function benchmarkPairs(graph: CityGraph, pairs: [string, string][], metric: WeightMetric = "distance"): BenchmarkRow[] {
  const rows: BenchmarkRow[] = [];
  const best = new Map<string, number>();
  for (const algorithm of ["dijkstra", "astar"] as const) {
    let visited = 0, edges = 0, optimal = 0;
    const t0 = now();
    for (const [s, t] of pairs) {
      const r = runAlgorithm(graph, { algorithm, start: s, goal: t, metric });
      visited += r.nodesVisited;
      edges += r.edgesExplored;
      const key = `${s}|${t}`;
      if (algorithm === "dijkstra") best.set(key, r.cost);
      if (Math.abs(r.cost - best.get(key)!) < 1e-6) optimal++;
    }
    const total = now() - t0;
    const n = Math.max(1, pairs.length);
    rows.push({ algorithm, pairs: pairs.length, avgVisited: visited / n, avgEdges: edges / n, avgMs: total / n, optimalShare: optimal / n });
  }
  return rows;
}
