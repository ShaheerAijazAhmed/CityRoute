import type { CityGraph } from "../graph/CityGraph.ts";
import type { SearchOptions, SearchResult } from "../types/algorithm.ts";
import { Stack } from "./linearStructures.ts";
import { describePath, reconstructPath } from "./pathReconstruction.ts";
import { StepRecorder, now } from "./stepRecorder.ts";

export const DFS_PSEUDOCODE = [
  "function DFS(G, s, t):",
  "  stack ← [(s, null)]",
  "  while stack is not empty:",
  "    (u, parent) ← stack.pop()",
  "    if u ∈ visited: continue",
  "    visited.add(u);  prev[u] ← parent",
  "    if u = t: return reconstruct(prev, t)",
  "    for each neighbour v of u (in reverse):",
  "      if v ∉ visited: stack.push((v, u))",
  "  return visit order",
];

/**
 * Iterative depth-first search with an explicit stack. It dives as deep as it
 * can before backtracking, so the route it finds is valid but usually long.
 *
 * Time O(V + E), space O(V + E) for the stack.
 */
export function dfs(graph: CityGraph, start: string, goal: string | null = null, options: SearchOptions = {}): SearchResult {
  const t0 = now();
  const stack = new Stack<{ id: string; parent: string | null }>();
  const visited = new Set<string>();
  const discovered = new Set<string>([start]);
  const prev = new Map<string, string | null>();
  const depth = new Map<string, number>();
  let edgesExplored = 0;
  stack.push({ id: start, parent: null });

  const rec = new StepRecorder(options.record ?? false, {
    visited: () => visited.size,
    edges: () => edgesExplored,
    frontierSize: () => stack.size,
    top: () => stack.peek(5).map((e) => ({ id: e.id, priority: null, stale: visited.has(e.id) })),
  });
  rec.record({ kind: "init", line: 1, node: start, value: 0 });

  let found = false;
  while (!stack.isEmpty()) {
    const { id: u, parent } = stack.pop()!;
    if (visited.has(u)) {
      rec.record({ kind: "skip", line: 4, node: u });
      continue;
    }
    visited.add(u);
    prev.set(u, parent);
    depth.set(u, parent == null ? 0 : depth.get(parent)! + 1);
    rec.record({ kind: "visit", line: 5, node: u, value: depth.get(u) });
    if (u === goal) {
      found = true;
      rec.record({ kind: "found", line: 6, node: u, value: depth.get(u) });
      break;
    }
    const edges = graph.neighbors(u);
    for (let i = edges.length - 1; i >= 0; i--) {
      edgesExplored++;
      const v = edges[i].to;
      if (!visited.has(v)) {
        stack.push({ id: v, parent: u });
        discovered.add(v);
        rec.record({ kind: "relax", line: 8, node: u, from: u, to: v, improved: true });
      }
    }
  }

  const path = goal && found ? reconstructPath(prev, start, goal) : [];
  const durationMs = now() - t0;
  const { distanceKm, timeMin } = path.length ? describePath(graph, path) : { distanceKm: Infinity, timeMin: Infinity };
  if (path.length) rec.record({ kind: "path", line: 6, node: goal, value: path.length - 1 });
  else rec.record({ kind: "exhausted", line: 9, node: null });

  return {
    algorithm: "dfs", start, goal, metric: "distance", found: goal == null ? true : found, path,
    cost: path.length ? path.length - 1 : Infinity,
    distanceKm, timeMin, visitedOrder: [...visited],
    nodesVisited: visited.size, nodesExplored: discovered.size,
    edgesExplored, durationMs, previous: prev, steps: rec.steps,
  };
}
