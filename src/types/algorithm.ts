import type { WeightMetric } from "./graph.ts";

export type AlgorithmId = "dijkstra" | "astar" | "bfs" | "dfs";
export type ShortestPathAlgorithm = "dijkstra" | "astar";

export type StepKind =
  | "init" // structures created
  | "visit" // node taken out of the heap / queue / stack and settled
  | "skip" // stale entry or already-visited node ignored
  | "relax" // an edge is being evaluated
  | "found" // destination reached
  | "exhausted" // nothing left to explore
  | "path"; // final route reconstructed

/** One entry of the frontier, in the order the real structure stores it. */
export interface FrontierEntry {
  id: string;
  /** Heap priority (dist or f-score). null for the BFS queue / DFS stack. */
  priority: number | null;
  /** True for a heap entry that is out of date (lazy deletion). */
  stale: boolean;
}

/**
 * One recorded operation. Steps are small events (not full copies of the
 * state) so a search over 10,000 intersections can still be replayed.
 * The map rebuilds what to draw from the events up to the current step.
 */
export interface AlgoStep {
  kind: StepKind;
  /** Index into the algorithm's pseudocode. */
  line: number;
  /** Node being processed. */
  node: string | null;
  /** For "relax": the edge u -> v being evaluated. */
  from?: string;
  to?: string;
  improved?: boolean;
  /** dist / g of `node`, or the candidate cost for a relaxed edge. */
  value?: number;
  /** A* only: h of the node in `value`. */
  h?: number;
  /** Running totals after this step. */
  visited: number;
  edges: number;
  frontierSize: number;
  /** First entries of the frontier: heap array (top 3 levels), queue front or stack top. */
  top: FrontierEntry[];
}

export interface SearchOptions {
  metric?: WeightMetric;
  /** Record a step for every operation (for the visualizer). */
  record?: boolean;
  /** Directed edges "a->b" that may not be used (Yen's algorithm). */
  blockedEdges?: Set<string>;
  /** Nodes that may not be entered (Yen's algorithm). */
  blockedNodes?: Set<string>;
  /** Multiply the weight of some edges "a->b" (used to find alternative routes). */
  penalties?: Map<string, number>;
}

export interface SearchResult {
  algorithm: AlgorithmId;
  start: string;
  goal: string | null;
  metric: WeightMetric;
  found: boolean;
  path: string[];
  /** Total of the optimised weight (km or minutes). */
  cost: number;
  distanceKm: number;
  timeMin: number;
  /** Nodes in the order they were settled. */
  visitedOrder: string[];
  /** Nodes settled (popped and processed). */
  nodesVisited: number;
  /** Nodes ever discovered (pushed onto the frontier), including the start. */
  nodesExplored: number;
  edgesExplored: number;
  durationMs: number;
  previous: Map<string, string | null>;
  steps: AlgoStep[];
}

export interface RouteOption {
  path: string[];
  distanceKm: number;
  timeMin: number;
  cost: number;
}
