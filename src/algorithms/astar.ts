import type { CityGraph } from "../graph/CityGraph.ts";
import type { SearchOptions, SearchResult } from "../types/algorithm.ts";
import type { WeightMetric } from "../types/graph.ts";
import { haversineKm } from "../utils/haversine.ts";
import { weightOf } from "./dijkstra.ts";
import { MinHeap } from "./priorityQueue.ts";
import { describePath, reconstructPath } from "./pathReconstruction.ts";
import { HEAP_PREVIEW, StepRecorder, edgeKey, now } from "./stepRecorder.ts";

export const ASTAR_PSEUDOCODE = [
  "function AStar(G, s, t):",
  "  g[v] ← ∞ for every v;  g[s] ← 0;  f[s] ← h(s)",
  "  prev[s] ← null;  open.push(s, f[s])",
  "  while open is not empty:",
  "    u ← open.popMin()             // lowest f = g + h",
  "    if u ∈ closed: continue",
  "    closed.add(u)",
  "    if u = t: return reconstruct(prev, t)",
  "    for each edge (u → v, w) in adj[u]:",
  "      tentative ← g[u] + w",
  "      if tentative < g[v]:",
  "        prev[v] ← u;  g[v] ← tentative",
  "        f[v] ← g[v] + h(v);  open.push(v, f[v])",
  '  return "no route"',
];

/**
 * Admissible heuristic h(n): straight-line (Haversine) distance to the goal.
 * A road is never shorter than the straight line and never faster than the
 * fastest road in the graph, so h never overestimates and A* stays optimal.
 */
export function makeHeuristic(graph: CityGraph, goal: string, metric: WeightMetric) {
  const target = graph.get(goal);
  const cache = new Map<string, number>();
  const speed = graph.maxSpeedKmh;
  return (id: string): number => {
    const hit = cache.get(id);
    if (hit !== undefined) return hit;
    const node = graph.get(id);
    let h = 0;
    if (node && target) {
      const km = haversineKm(node, target);
      h = metric === "distance" ? km : (km / speed) * 60;
    }
    cache.set(id, h);
    return h;
  };
}

/** A* search: Dijkstra guided towards the goal by h(n). */
export function astar(graph: CityGraph, start: string, goal: string, options: SearchOptions = {}): SearchResult {
  const metric = options.metric ?? "distance";
  const { blockedEdges, blockedNodes, penalties } = options;
  const t0 = now();
  const h = makeHeuristic(graph, goal, metric);

  const g = new Map<string, number>();
  const f = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const closed = new Set<string>();
  const discovered = new Set<string>([start]);
  const visitedOrder: string[] = [];
  const open = new MinHeap<string>();
  let edgesExplored = 0;

  g.set(start, 0);
  f.set(start, h(start));
  prev.set(start, null);
  open.push(start, f.get(start)!);

  const rec = new StepRecorder(options.record ?? false, {
    visited: () => closed.size,
    edges: () => edgesExplored,
    frontierSize: () => open.size,
    top: () =>
      open.prefix(HEAP_PREVIEW).map((e) => ({
        id: e.value,
        priority: e.priority,
        stale: closed.has(e.value) || e.priority > (f.get(e.value) ?? Infinity) + 1e-9,
      })),
  });
  rec.record({ kind: "init", line: 2, node: start, value: 0, h: h(start) });

  let found = false;
  while (!open.isEmpty()) {
    const { value: u } = open.pop()!;
    if (closed.has(u)) {
      rec.record({ kind: "skip", line: 5, node: u });
      continue;
    }
    closed.add(u);
    visitedOrder.push(u);
    const gu = g.get(u)!;
    rec.record({ kind: "visit", line: 6, node: u, value: gu, h: h(u) });

    if (u === goal) {
      found = true;
      rec.record({ kind: "found", line: 7, node: u, value: gu, h: 0 });
      break;
    }

    for (const edge of graph.neighbors(u)) {
      const v = edge.to;
      const key = blockedEdges || penalties ? edgeKey(u, v) : "";
      if (blockedEdges?.has(key) || blockedNodes?.has(v)) continue;
      edgesExplored++;
      if (closed.has(v)) continue;
      const tentative = gu + weightOf(edge, metric) * (penalties?.get(key) ?? 1);
      if (tentative < (g.get(v) ?? Infinity)) {
        prev.set(v, u);
        g.set(v, tentative);
        f.set(v, tentative + h(v));
        open.push(v, f.get(v)!);
        discovered.add(v);
        rec.record({ kind: "relax", line: 12, node: u, from: u, to: v, improved: true, value: tentative, h: h(v) });
      } else {
        rec.record({ kind: "relax", line: 10, node: u, from: u, to: v, improved: false, value: tentative, h: h(v) });
      }
    }
  }

  const path = found ? reconstructPath(prev, start, goal) : [];
  const durationMs = now() - t0;
  const { distanceKm, timeMin } = found ? describePath(graph, path, metric) : { distanceKm: Infinity, timeMin: Infinity };
  if (found) rec.record({ kind: "path", line: 7, node: goal, value: g.get(goal) });
  else rec.record({ kind: "exhausted", line: 13, node: null });

  return {
    algorithm: "astar", start, goal, metric, found, path,
    cost: found ? g.get(goal)! : Infinity,
    distanceKm, timeMin, visitedOrder,
    nodesVisited: closed.size,
    nodesExplored: discovered.size,
    edgesExplored, durationMs, previous: prev, steps: rec.steps,
  };
}
