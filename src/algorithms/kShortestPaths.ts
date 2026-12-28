import type { CityGraph } from "../graph/CityGraph.ts";
import type { RouteOption } from "../types/algorithm.ts";
import type { WeightMetric } from "../types/graph.ts";
import { dijkstra, weightOf } from "./dijkstra.ts";
import { MinHeap } from "./priorityQueue.ts";
import { describePath } from "./pathReconstruction.ts";
import { edgeKey } from "./stepRecorder.ts";

function pathCost(graph: CityGraph, path: string[], metric: WeightMetric): number {
  let cost = 0;
  for (let i = 0; i + 1 < path.length; i++) cost += weightOf(graph.edgeBetween(path[i], path[i + 1], metric)!, metric);
  return cost;
}

const toOption = (graph: CityGraph, path: string[], metric: WeightMetric): RouteOption => {
  const { distanceKm, timeMin } = describePath(graph, path, metric);
  return { path, distanceKm, timeMin, cost: pathCost(graph, path, metric) };
};

const sameStart = (a: string[], b: string[], len: number) => {
  for (let i = 0; i < len; i++) if (a[i] !== b[i]) return false;
  return true;
};

/**
 * Yen's algorithm: the k shortest loop-free paths.
 * Each new path branches off a previous one at a "spur node": the shared root
 * is kept, the edges already used from there are blocked, and Dijkstra finds
 * the best way on. Candidates wait in a min-heap ordered by total cost.
 *
 * Exact, but it runs Dijkstra once per node of every route, so the app uses
 * the faster penalty method below on the big real-road graph.
 */
export function kShortestPaths(graph: CityGraph, start: string, goal: string, k: number, metric: WeightMetric = "distance"): RouteOption[] {
  const first = dijkstra(graph, start, goal, { metric });
  if (!first.found) return [];

  const accepted: string[][] = [first.path];
  const seen = new Set<string>([first.path.join(">")]);
  const candidates = new MinHeap<string[]>();

  for (let i = 1; i < k; i++) {
    const last = accepted[i - 1];
    for (let j = 0; j < last.length - 1; j++) {
      const spur = last[j];
      const root = last.slice(0, j + 1);
      const blockedEdges = new Set<string>();
      for (const p of accepted) {
        if (p.length > j + 1 && sameStart(p, root, j + 1)) blockedEdges.add(edgeKey(p[j], p[j + 1]));
      }
      const blockedNodes = new Set(root.slice(0, -1));
      const spurRun = dijkstra(graph, spur, goal, { metric, blockedEdges, blockedNodes });
      if (!spurRun.found) continue;
      const total = root.slice(0, -1).concat(spurRun.path);
      const key = total.join(">");
      if (seen.has(key)) continue;
      seen.add(key);
      candidates.push(total, pathCost(graph, total, metric));
    }
    const next = candidates.pop();
    if (!next) break;
    accepted.push(next.value);
  }
  return accepted.map((path) => toOption(graph, path, metric));
}

/** Share of b's roads that a also uses (0 = completely different, 1 = same). */
export function overlap(a: string[], b: string[]): number {
  const edges = new Set<string>();
  for (let i = 0; i + 1 < a.length; i++) edges.add(`${a[i]}|${a[i + 1]}`);
  let shared = 0;
  for (let i = 0; i + 1 < b.length; i++) if (edges.has(`${b[i]}|${b[i + 1]}`)) shared++;
  return b.length > 1 ? shared / (b.length - 1) : 1;
}

/**
 * Alternative routes with the penalty method: after each route is found,
 * its roads are made 1.6× more "expensive" and Dijkstra runs again, which
 * pushes the search onto different roads. Each candidate is then measured
 * with the real (un-penalised) weights. Only routes that share under 70% of
 * their roads with every chosen route and cost at most 40% more are kept.
 *
 * Cost: one Dijkstra run per attempt, instead of one per node like Yen's.
 */
export function routeAlternatives(graph: CityGraph, start: string, goal: string, metric: WeightMetric, max = 2): RouteOption[] {
  const first = dijkstra(graph, start, goal, { metric });
  if (!first.found) return [];
  const chosen = [toOption(graph, first.path, metric)];
  const penalties = new Map<string, number>();
  const penalise = (path: string[]) => {
    for (let i = 0; i + 1 < path.length; i++) {
      const k = edgeKey(path[i], path[i + 1]);
      penalties.set(k, (penalties.get(k) ?? 1) * 1.6);
    }
  };
  penalise(first.path);

  for (let attempt = 0; attempt < max + 3 && chosen.length <= max; attempt++) {
    const run = dijkstra(graph, start, goal, { metric, penalties });
    if (!run.found) break;
    penalise(run.path);
    const option = toOption(graph, run.path, metric);
    if (option.cost > chosen[0].cost * 1.4) continue;
    if (chosen.every((c) => overlap(c.path, option.path) < 0.7)) chosen.push(option);
  }
  return chosen;
}
