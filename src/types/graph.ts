/** OSM road classes kept in the graph (link roads count as their parent class). */
export type RoadClass = "motorway" | "trunk" | "primary" | "secondary" | "tertiary";

/** One directed edge. A two-way road is stored as two edges, a one-way road as one. */
export interface Edge {
  /** Destination vertex id. */
  to: string;
  /** Real length along the road in kilometres (from OpenStreetMap geometry). */
  distanceKm: number;
  /** Estimated driving time in minutes (length ÷ speed limit or typical speed). */
  timeMin: number;
  /** Road name, or "" if the road has no name in OpenStreetMap. */
  road: string;
  roadClass: RoadClass;
  /** Index of the road's shape in CityGraph.shapes, for drawing (-1 = straight line). */
  shape: number;
  /** True when the shape is stored in the opposite direction of this edge. */
  reverse: boolean;
}

/** The adjacency list: vertex id -> outgoing edges. */
export type AdjacencyList = Map<string, Edge[]>;

/** What the shortest-path algorithms minimise. */
export type WeightMetric = "distance" | "time";
