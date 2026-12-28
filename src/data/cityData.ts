import { CityGraph } from "../graph/CityGraph.ts";
import { SpatialGrid } from "../graph/SpatialGrid.ts";
import type { RoadClass } from "../types/graph.ts";
import type { Endpoint, LatLng, Place, PlaceCategory } from "../types/location.ts";
import { decodePolyline } from "../utils/polyline.ts";

/** Shape of public/data/<city>.json, written by scripts/osm/build-graph.mjs. */
export interface RawCityFile {
  city: string;
  bounds: [number, number, number, number];
  attribution: string;
  generated: string;
  vertices: number[]; // lat*1e5, lng*1e5 pairs
  roads: [number, number, number, number, number, number, number][]; // from, to, lengthM, speed, nameIdx, classIdx, oneway
  shapes: string[];
  names: string[];
  places: [string, string, number, number, PlaceCategory, number, number, string][];
}

export interface CityData {
  id: string;
  name: string;
  /** [south, west, north, east] */
  bounds: [number, number, number, number];
  center: LatLng;
  attribution: string;
  generated: string;
  graph: CityGraph;
  /** Same intersections for walking: every road usable both ways at 5 km/h. */
  walkGraph: CityGraph;
  places: Place[];
  placeById: Map<string, Place>;
  grid: SpatialGrid;
  oneWayRoads: number;
}

const CLASSES: RoadClass[] = ["motorway", "trunk", "primary", "secondary", "tertiary"];

export interface RoutePreset {
  id: string;
  label: string;
  from: string;
  to: string;
}

export const PRESETS: RoutePreset[] = [
  { id: "uni-airport", label: "University to Airport", from: "karachi-university", to: "airport" },
  { id: "clifton-saddar", label: "Clifton to Saddar", from: "clifton", to: "saddar" },
  { id: "gulshan-dha", label: "Gulshan to DHA", from: "gulshan", to: "dha" },
  { id: "random", label: "Two random places", from: "", to: "" },
];

/** Builds the graph from the compact JSON file. */
export function buildCity(id: string, raw: RawCityFile): CityData {
  const graph = new CityGraph();
  for (let i = 0; i < raw.vertices.length / 2; i++) {
    graph.addNode(String(i), raw.vertices[2 * i] / 1e5, raw.vertices[2 * i + 1] / 1e5);
  }
  graph.shapes = raw.shapes.map(decodePolyline);

  let oneWay = 0;
  const roadNames = new Map<string, Set<string>>();
  raw.roads.forEach(([from, to, lengthM, speed, nameIdx, classIdx, oneway], shape) => {
    const a = String(from), b = String(to);
    const distanceKm = lengthM / 1000;
    const base = {
      distanceKm,
      timeMin: (distanceKm / speed) * 60,
      road: nameIdx >= 0 ? raw.names[nameIdx] : "",
      roadClass: CLASSES[Math.max(0, classIdx)],
      shape,
    };
    graph.addEdge(a, { ...base, to: b, reverse: false });
    if (oneway) oneWay++;
    else graph.addEdge(b, { ...base, to: a, reverse: true });
    if (base.road) {
      for (const v of [a, b]) {
        if (!roadNames.has(v)) roadNames.set(v, new Set());
        roadNames.get(v)!.add(base.road);
      }
    }
  });

  // label each intersection by the roads that meet there
  for (const node of graph.nodes.values()) {
    const roads = [...(roadNames.get(node.id) ?? [])];
    node.name = roads.length === 0 ? `Junction ${node.id}` : roads.slice(0, 2).join(" / ");
  }

  const grid = new SpatialGrid();
  for (const node of graph.nodes.values()) grid.insert(node.id, node);

  const places: Place[] = raw.places.map(([pid, name, lat, lng, category, node, snapM, description]) => ({
    id: pid,
    name,
    lat: lat / 1e5,
    lng: lng / 1e5,
    category,
    description,
    node: String(node),
    snapM,
  }));

  const [s, w, n, e] = raw.bounds;
  return {
    id,
    name: raw.city,
    bounds: raw.bounds,
    center: { lat: (s + n) / 2, lng: (w + e) / 2 },
    attribution: raw.attribution,
    generated: raw.generated,
    graph,
    walkGraph: buildWalkGraph(graph),
    places,
    placeById: new Map(places.map((p) => [p.id, p])),
    grid,
    oneWayRoads: oneWay,
  };
}

export const WALK_KMH = 5;

/** Walkers ignore one-way rules, so add the missing reverse of every one-way edge. */
function buildWalkGraph(drive: CityGraph): CityGraph {
  const walk = new CityGraph();
  walk.shapes = drive.shapes;
  for (const n of drive.nodes.values()) walk.addNode(n.id, n.lat, n.lng, n.name);
  const walkTime = (km: number) => (km / WALK_KMH) * 60;
  for (const [from, edges] of drive.adjacency) {
    for (const e of edges) {
      walk.addEdge(from, { ...e, timeMin: walkTime(e.distanceKm) });
      if (!drive.neighbors(e.to).some((b) => b.to === from && b.shape === e.shape)) {
        walk.addEdge(e.to, { ...e, to: from, timeMin: walkTime(e.distanceKm), reverse: !e.reverse });
      }
    }
  }
  return walk;
}

export async function loadCity(id = "karachi"): Promise<CityData> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${id}.json`);
  if (!res.ok) throw new Error(`Could not load map data (${res.status})`);
  return buildCity(id, (await res.json()) as RawCityFile);
}

export function placeToEndpoint(p: Place): Endpoint {
  return { name: p.name, subtitle: p.description || undefined, placeId: p.id, lat: p.lat, lng: p.lng, node: p.node, snapM: p.snapM };
}

/** Any point (search result, tapped pin) -> endpoint on the nearest intersection. */
export function pointToEndpoint(city: CityData, p: LatLng, name: string, subtitle?: string): Endpoint | null {
  const near = city.grid.nearest(p, 3);
  if (!near) return null;
  return { name, subtitle, lat: p.lat, lng: p.lng, node: near.id, snapM: Math.round(near.km * 1000) };
}

export function resolvePreset(city: CityData, preset: RoutePreset, rand = Math.random): [Endpoint, Endpoint] {
  if (preset.id === "random") {
    const pool = city.places.filter((p) => p.description); // curated places
    const i = Math.floor(rand() * pool.length);
    let j = Math.floor(rand() * (pool.length - 1));
    if (j >= i) j++;
    return [placeToEndpoint(pool[i]), placeToEndpoint(pool[j])];
  }
  return [placeToEndpoint(city.placeById.get(preset.from)!), placeToEndpoint(city.placeById.get(preset.to)!)];
}
