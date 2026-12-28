export interface LatLng {
  lat: number;
  lng: number;
}

/** A vertex of the road graph: a real intersection or road end. */
export interface GraphNode extends LatLng {
  id: string;
  /** Readable label built from the roads that meet here, e.g. "Shahrah-e-Faisal / Karsaz Road". */
  name: string;
}

export type PlaceCategory =
  | "landmark"
  | "area"
  | "education"
  | "health"
  | "shopping"
  | "transport"
  | "park"
  | "hotel"
  | "worship";

/** A named place people search for. It is snapped to its nearest graph vertex. */
export interface Place extends LatLng {
  id: string;
  name: string;
  category: PlaceCategory;
  description: string;
  /** Id of the nearest road-graph vertex - where routes start or end. */
  node: string;
  /** Straight-line distance from the place to that vertex, in metres. */
  snapM: number;
}

/** A start or destination: a known place, a search result or a dropped pin. */
export interface Endpoint extends LatLng {
  name: string;
  subtitle?: string;
  placeId?: string;
  node: string;
  snapM: number;
}
