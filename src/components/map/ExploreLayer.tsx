import { useEffect, useMemo, useRef } from "react";
import * as L from "leaflet";
import { useMap } from "react-leaflet";
import { pathShape } from "../../algorithms/index.ts";
import type { CityGraph } from "../../graph/CityGraph.ts";
import type { AlgoStep } from "../../types/algorithm.ts";
import type { WeightMetric } from "../../types/graph.ts";

interface Props {
  graph: CityGraph;
  steps: AlgoStep[];
  index: number;
  path: string[];
  metric: WeightMetric;
  /** Draw every road of the graph underneath. */
  showGraph: boolean;
}

/**
 * Replays a recorded algorithm run on the map, straight from its steps:
 * purple = settled, orange = waiting in the heap/queue/stack, thin purple =
 * shortest-path tree, white dot = current node, blue = final path.
 * Moving forward only adds what changed; moving back redraws up to that step.
 */
export function ExploreLayer({ graph, steps, index, path, metric, showGraph }: Props) {
  const map = useMap();
  const renderer = useMemo(() => L.canvas({ padding: 0.3 }), []);
  const layers = useRef<{ tree: L.LayerGroup; visited: L.LayerGroup; frontier: L.LayerGroup; frontierById: Map<string, L.CircleMarker>; drawn: number } | null>(null);

  // whole road graph (one multi-line layer = one draw call)
  useEffect(() => {
    if (!showGraph) return;
    const lines: [number, number][][] = [];
    for (const [from, edges] of graph.adjacency) for (const e of edges) if (!e.reverse) lines.push(graph.edgeShape(from, e));
    const layer = L.polyline(lines, { renderer, color: "#80868b", weight: 1.2, opacity: 0.6, interactive: false }).addTo(map);
    return () => {
      layer.remove();
    };
  }, [map, graph, showGraph, renderer]);

  // fresh groups for every run
  useEffect(() => {
    const tree = L.layerGroup().addTo(map);
    const visited = L.layerGroup().addTo(map);
    const frontier = L.layerGroup().addTo(map);
    layers.current = { tree, visited, frontier, frontierById: new Map(), drawn: -1 };
    return () => {
      tree.remove();
      visited.remove();
      frontier.remove();
      layers.current = null;
    };
  }, [map, steps]);

  // apply steps up to `index`
  useEffect(() => {
    const ls = layers.current;
    if (!ls) return;
    if (index < ls.drawn) {
      ls.tree.clearLayers();
      ls.visited.clearLayers();
      ls.frontier.clearLayers();
      ls.frontierById.clear();
      ls.drawn = -1;
    }
    for (let i = ls.drawn + 1; i <= index && i < steps.length; i++) {
      const s = steps[i];
      if (s.kind === "visit" && s.node) {
        const n = graph.get(s.node)!;
        ls.frontierById.get(s.node)?.remove();
        ls.frontierById.delete(s.node);
        ls.visited.addLayer(L.circleMarker([n.lat, n.lng], { renderer, radius: 3.5, stroke: false, fillColor: "#9334e6", fillOpacity: 0.75, interactive: false }));
      } else if (s.kind === "relax" && s.improved && s.from && s.to) {
        const edge = graph.edgeBetween(s.from, s.to, metric);
        if (edge) ls.tree.addLayer(L.polyline(graph.edgeShape(s.from, edge), { renderer, color: "#9334e6", weight: 2, opacity: 0.45, interactive: false }));
        if (!ls.frontierById.has(s.to)) {
          const n = graph.get(s.to)!;
          const m = L.circleMarker([n.lat, n.lng], { renderer, radius: 4.5, color: "#fff", weight: 1, fillColor: "#f29900", fillOpacity: 1, interactive: false });
          ls.frontierById.set(s.to, m);
          ls.frontier.addLayer(m);
        }
      }
    }
    ls.drawn = Math.min(index, steps.length - 1);
  }, [index, steps, graph, metric, renderer]);

  // current node, edge being relaxed, final path
  const pathStep = useMemo(() => steps.findIndex((s) => s.kind === "path"), [steps]);
  useEffect(() => {
    const step = steps[index];
    const group = L.layerGroup().addTo(map);
    const showPath = pathStep >= 0 && index >= pathStep && path.length > 1;
    if (showPath) {
      const shape = pathShape(graph, path, metric);
      group.addLayer(L.polyline(shape, { renderer, color: "#1967d2", weight: 9, interactive: false }));
      group.addLayer(L.polyline(shape, { renderer, color: "#1a73e8", weight: 6, interactive: false }));
    } else if (step) {
      if (step.kind === "relax" && step.from && step.to) {
        const edge = graph.edgeBetween(step.from, step.to, metric);
        if (edge) group.addLayer(L.polyline(graph.edgeShape(step.from, edge), { renderer, color: step.improved ? "#188038" : "#d93025", weight: 5, interactive: false }));
      }
      if (step.node) {
        const n = graph.get(step.node)!;
        group.addLayer(L.circleMarker([n.lat, n.lng], { renderer, radius: 7, color: "#1a73e8", weight: 4, fillColor: "#fff", fillOpacity: 1, interactive: false }));
      }
    }
    return () => {
      group.remove();
    };
  }, [map, steps, index, path, pathStep, graph, metric, renderer]);

  return null;
}
