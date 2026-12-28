import type { CityGraph } from "../graph/CityGraph.ts";
import type { SearchOptions, SearchResult } from "../types/algorithm.ts";
import { Queue } from "./linearStructures.ts";
import { describePath, reconstructPath } from "./pathReconstruction.ts";
import { StepRecorder, now } from "./stepRecorder.ts";

export const BFS_PSEUDOCODE = [
  "function BFS(G, s, t):",
  "  queue ← [s];  seen ← {s};  prev[s] ← null",
  "  while queue is not empty:",
  "    u ← queue.dequeue();  visit(u)",
  "    if u = t: return reconstruct(prev, t)",
  "    for each neighbour v of u:",
  "      if v ∉ seen:",
  "        seen.add(v);  prev[v] ← u",
  "        queue.enqueue(v)",
  "  return visit order",
];

/**
 * Breadth-first search with a FIFO queue. Explores level by level, so the
 * route it finds crosses the fewest intersections (not the fewest km).
 * With no goal it traverses everything reachable.
 *
 * Time O(V + E), space O(V).
 */
export function bfs(graph: CityGraph, start: string, goal: string | null = null, options: SearchOptions = {}): SearchResult {
  const t0 = now();
  const queue = new Queue<string>();
  const seen = new Set<string>([start]);
  const visited: string[] = [];
  const prev = new Map<string, string | null>([[start, null]]);
  const level = new Map<string, number>([[start, 0]]);
  let edgesExplored = 0;
  queue.enqueue(start);

  const rec = new StepRecorder(options.record ?? false, {
    visited: () => visited.length,
    edges: () => edgesExplored,
    frontierSize: () => queue.size,
    top: () => queue.peek(5).map((id) => ({ id, priority: null, stale: false })),
  });
  rec.record({ kind: "init", line: 1, node: start, value: 0 });

  let found = false;
  while (!queue.isEmpty()) {
    const u = queue.dequeue()!;
    visited.push(u);
    rec.record({ kind: "visit", line: 3, node: u, value: level.get(u) });
    if (u === goal) {
      found = true;
      rec.record({ kind: "found", line: 4, node: u, value: level.get(u) });
      break;
    }
    for (const edge of graph.neighbors(u)) {
      edgesExplored++;
      const v = edge.to;
      if (!seen.has(v)) {
        seen.add(v);
        prev.set(v, u);
        level.set(v, level.get(u)! + 1);
        queue.enqueue(v);
        rec.record({ kind: "relax", line: 8, node: u, from: u, to: v, improved: true, value: level.get(v) });
      } else {
        rec.record({ kind: "relax", line: 6, node: u, from: u, to: v, improved: false });
      }
    }
  }

  const path = goal && found ? reconstructPath(prev, start, goal) : [];
  const durationMs = now() - t0;
  const { distanceKm, timeMin } = path.length ? describePath(graph, path) : { distanceKm: Infinity, timeMin: Infinity };
  if (path.length) rec.record({ kind: "path", line: 4, node: goal, value: path.length - 1 });
  else rec.record({ kind: "exhausted", line: 9, node: null });

  return {
    algorithm: "bfs", start, goal, metric: "distance", found: goal == null ? true : found, path,
    cost: path.length ? path.length - 1 : Infinity,
    distanceKm, timeMin, visitedOrder: visited,
    nodesVisited: visited.length, nodesExplored: seen.size,
    edgesExplored, durationMs, previous: prev, steps: rec.steps,
  };
}
