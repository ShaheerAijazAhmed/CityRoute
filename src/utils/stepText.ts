import type { CityGraph } from "../graph/CityGraph.ts";
import type { AlgoStep, AlgorithmId } from "../types/algorithm.ts";
import type { WeightMetric } from "../types/graph.ts";

/** Turns a recorded step into one plain sentence for the visualizer. */
export function describeStep(step: AlgoStep | undefined, graph: CityGraph, algorithm: AlgorithmId, metric: WeightMetric): string {
  if (!step) return "Pick a start and destination to begin.";
  const name = (id?: string | null) => (id ? graph.get(id)?.name ?? id : "?");
  const v = (x?: number) => (x === undefined ? "?" : metric === "distance" ? `${x.toFixed(2)} km` : `${x.toFixed(1)} min`);
  const heapAlgo = algorithm === "dijkstra" || algorithm === "astar";

  switch (step.kind) {
    case "init":
      if (algorithm === "bfs") return `Put the start (${name(step.node)}) in the queue.`;
      if (algorithm === "dfs") return `Push the start (${name(step.node)}) onto the stack.`;
      return `Start at ${name(step.node)} with cost 0. Every other intersection starts at ∞.`;
    case "visit":
      if (algorithm === "astar") return `Pop ${name(step.node)}: g = ${v(step.value)}, h = ${v(step.h)}. Close it.`;
      if (algorithm === "dijkstra") return `Pop the closest intersection, ${name(step.node)} (${v(step.value)}), and settle it.`;
      if (algorithm === "bfs") return `Dequeue ${name(step.node)} (level ${step.value}).`;
      return `Pop ${name(step.node)} from the stack (depth ${step.value}).`;
    case "skip":
      return heapAlgo ? `${name(step.node)} is already settled, so skip this out-of-date heap entry.` : `${name(step.node)} was already visited, so backtrack.`;
    case "relax":
      if (!heapAlgo) return step.improved ? `Found ${name(step.to)}; add it to the ${algorithm === "bfs" ? "queue" : "stack"}.` : `${name(step.to)} was already seen.`;
      return step.improved
        ? `Shorter way to ${name(step.to)}: ${v(step.value)}. Update it and push.`
        : `Road to ${name(step.to)} gives ${v(step.value)}, which is not better.`;
    case "found":
      return "Reached the destination.";
    case "path":
      return "Route rebuilt by following the prev pointers back to the start.";
    case "exhausted":
      return "Nothing left to explore.";
  }
}
