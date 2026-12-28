import type { AdjacencyList, Edge, WeightMetric } from "../types/graph.ts";
import type { GraphNode } from "../types/location.ts";

/**
 * Weighted, directed road graph stored as an adjacency list.
 *
 *   nodes:     Map<id, GraphNode>  -> O(1) lookup of an intersection (hashing)
 *   adjacency: Map<id, Edge[]>     -> O(1) access to the roads leaving it
 *
 * Directed because real cities have one-way streets: a two-way road is two
 * edges, a one-way road is one. Space is O(V + E).
 */
export class CityGraph {
  readonly nodes = new Map<string, GraphNode>();
  readonly adjacency: AdjacencyList = new Map();
  /** Road shapes as [lat, lng] points, shared by both directions of a road. */
  shapes: [number, number][][] = [];
  private edgeTotal = 0;
  private topSpeed = 1;

  addNode(id: string, lat: number, lng: number, name = ""): void {
    if (this.nodes.has(id)) throw new Error(`Duplicate node id: ${id}`);
    this.nodes.set(id, { id, lat, lng, name });
    this.adjacency.set(id, []);
  }

  /** Adds one directed edge from -> edge.to. */
  addEdge(from: string, edge: Edge): void {
    const list = this.adjacency.get(from);
    if (!list || !this.nodes.has(edge.to)) throw new Error(`Edge ${from} -> ${edge.to} uses an unknown node`);
    list.push(edge);
    this.edgeTotal++;
    const speed = edge.distanceKm / (edge.timeMin / 60);
    if (Number.isFinite(speed) && speed > this.topSpeed) this.topSpeed = speed;
  }

  has(id: string): boolean {
    return this.nodes.has(id);
  }

  get(id: string): GraphNode | undefined {
    return this.nodes.get(id);
  }

  /** Outgoing edges of a node - its adjacency list entry. */
  neighbors(id: string): Edge[] {
    return this.adjacency.get(id) ?? [];
  }

  /** The best edge from -> to for the metric (there can be parallel roads). */
  edgeBetween(from: string, to: string, metric: WeightMetric = "distance"): Edge | undefined {
    let best: Edge | undefined;
    for (const e of this.neighbors(from)) {
      if (e.to !== to) continue;
      if (!best || (metric === "distance" ? e.distanceKm < best.distanceKm : e.timeMin < best.timeMin)) best = e;
    }
    return best;
  }

  get vertexCount(): number {
    return this.nodes.size;
  }

  /** Number of directed edges. */
  get edgeCount(): number {
    return this.edgeTotal;
  }

  /** Fastest speed on any edge - keeps the A* time heuristic admissible. */
  get maxSpeedKmh(): number {
    return this.topSpeed;
  }

  /** Points to draw for an edge, from its start vertex to its end vertex. */
  edgeShape(from: string, edge: Edge): [number, number][] {
    if (edge.shape >= 0) {
      const pts = this.shapes[edge.shape];
      return edge.reverse ? [...pts].reverse() : pts;
    }
    const a = this.nodes.get(from)!, b = this.nodes.get(edge.to)!;
    return [[a.lat, a.lng], [b.lat, b.lng]];
  }

  /** Weakly connected components (direction ignored), found with BFS. */
  components(): string[][] {
    const undirected = new Map<string, string[]>();
    for (const id of this.nodes.keys()) undirected.set(id, []);
    for (const [from, edges] of this.adjacency) {
      for (const e of edges) {
        undirected.get(from)!.push(e.to);
        undirected.get(e.to)!.push(from);
      }
    }
    const seen = new Set<string>();
    const result: string[][] = [];
    for (const id of this.nodes.keys()) {
      if (seen.has(id)) continue;
      const comp = [id];
      seen.add(id);
      for (let i = 0; i < comp.length; i++) {
        for (const v of undirected.get(comp[i])!) {
          if (!seen.has(v)) {
            seen.add(v);
            comp.push(v);
          }
        }
      }
      result.push(comp);
    }
    return result;
  }
}
