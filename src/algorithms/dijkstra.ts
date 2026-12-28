import type { CityGraph } from "../graph/CityGraph.ts";
import type { SearchOptions, SearchResult } from "../types/algorithm.ts";
import type { Edge, WeightMetric } from "../types/graph.ts";
import { MinHeap } from "./priorityQueue.ts";
import { describePath, reconstructPath } from "./pathReconstruction.ts";
import { HEAP_PREVIEW, StepRecorder, edgeKey, now } from "./stepRecorder.ts";

export const DIJKSTRA_PSEUDOCODE = [
  "function Dijkstra(G, s, t):",
  "  dist[v] ← ∞ for every v;  dist[s] ← 0",
  "  prev[s] ← null;  PQ.push(s, 0)",
  "  while PQ is not empty:",
  "    u ← PQ.popMin()",
  "    if u ∈ visited: continue        // stale entry",
  "    visited.add(u)",
  "    if u = t: return reconstruct(prev, t)",
  "    for each edge (u → v, w) in adj[u]:",
  "      if dist[u] + w < dist[v]:",
  "        dist[v] ← dist[u] + w;  prev[v] ← u",
  "        PQ.push(v, dist[v])",
  '  return "no route"',
];

export const weightOf = (edge: Edge, metric: WeightMetric): number =>
  metric === "distance" ? edge.distanceKm : edge.timeMin;

/**
 * Dijkstra's shortest path with a binary min-heap and lazy deletion.
 * Instead of a decrease-key, a better distance is pushed again and the old
 * heap entry is skipped when popped (it is "stale").
 *
 * Time O((V + E) log V), space O(V).
 */
export function dijkstra(graph: CityGraph, start: string, goal: string, options: SearchOptions = {}): SearchResult {
  const metric = options.metric ?? "distance";
  const { blockedEdges, blockedNodes, penalties } = options;
  const t0 = now();

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const visited = new Set<string>();
  const discovered = new Set<string>([start]);
  const visitedOrder: string[] = [];
  const heap = new MinHeap<string>();
  let edgesExplored = 0;

  // dist[v] = ∞ is implicit: a node missing from the map has distance ∞
  dist.set(start, 0);
  prev.set(start, null);
  heap.push(start, 0);

  const rec = new StepRecorder(options.record ?? false, {
    visited: () => visited.size,
    edges: () => edgesExplored,
    frontierSize: () => heap.size,
    top: () =>
      heap.prefix(HEAP_PREVIEW).map((e) => ({
        id: e.value,
        priority: e.priority,
        stale: visited.has(e.value) || e.priority > (dist.get(e.value) ?? Infinity) + 1e-9,
      })),
  });
  rec.record({ kind: "init", line: 2, node: start, value: 0 });

  let found = false;
  while (!heap.isEmpty()) {
    const { value: u, priority: d } = heap.pop()!;
    if (visited.has(u)) {
      rec.record({ kind: "skip", line: 5, node: u, value: d });
      continue;
    }
    visited.add(u);
    visitedOrder.push(u);
    rec.record({ kind: "visit", line: 6, node: u, value: d });

    if (u === goal) {
      found = true;
      rec.record({ kind: "found", line: 7, node: u, value: d });
      break;
    }

    for (const edge of graph.neighbors(u)) {
      const v = edge.to;
      const key = blockedEdges || penalties ? edgeKey(u, v) : "";
      if (blockedEdges?.has(key) || blockedNodes?.has(v)) continue;
      edgesExplored++;
      if (visited.has(v)) continue;
      const candidate = d + weightOf(edge, metric) * (penalties?.get(key) ?? 1);
      if (candidate < (dist.get(v) ?? Infinity)) {
        dist.set(v, candidate);
        prev.set(v, u);
        heap.push(v, candidate);
        discovered.add(v);
        rec.record({ kind: "relax", line: 10, node: u, from: u, to: v, improved: true, value: candidate });
      } else {
        rec.record({ kind: "relax", line: 9, node: u, from: u, to: v, improved: false, value: candidate });
      }
    }
  }

  const path = found ? reconstructPath(prev, start, goal) : [];
  const durationMs = now() - t0;
  const { distanceKm, timeMin } = found ? describePath(graph, path, metric) : { distanceKm: Infinity, timeMin: Infinity };
  if (found) rec.record({ kind: "path", line: 7, node: goal, value: dist.get(goal) });
  else rec.record({ kind: "exhausted", line: 12, node: null });

  return {
    algorithm: "dijkstra", start, goal, metric, found, path,
    cost: found ? dist.get(goal)! : Infinity,
    distanceKm, timeMin, visitedOrder,
    nodesVisited: visited.size,
    nodesExplored: discovered.size,
    edgesExplored, durationMs, previous: prev, steps: rec.steps,
  };
}
