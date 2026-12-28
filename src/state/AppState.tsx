import { createContext, useContext, useEffect, useMemo, useReducer, useState, type Dispatch, type ReactNode } from "react";
import { loadCity, type CityData } from "../data/cityData.ts";
import type { AlgorithmId, ShortestPathAlgorithm } from "../types/algorithm.ts";
import type { WeightMetric } from "../types/graph.ts";
import type { Endpoint } from "../types/location.ts";

import type { TravelMode } from "./library.ts";

/** Which page the side panel shows. */
export type Mode = "explore" | "saved" | "recent" | "directions" | "visualize" | "learn";
export type MapStyle = "calm" | "streets" | "satellite";

export interface VisualizeRequest {
  algorithm: AlgorithmId;
  autoplay: boolean;
  demo: boolean;
  nonce: number;
}

export interface AppState {
  mode: Mode;
  /** Place shown in the place card (browse mode). */
  selected: Endpoint | null;
  from: Endpoint | null;
  to: Endpoint | null;
  /** Extra stops between start and destination. */
  stops: (Endpoint | null)[];
  travel: TravelMode;
  /** Side panel shown (false = map only). */
  panelOpen: boolean;
  algorithm: ShortestPathAlgorithm;
  metric: WeightMetric;
  selectedRoute: number;
  visualize: VisualizeRequest | null;
  mapStyle: MapStyle;
  /** Ask the map to fly somewhere. */
  focus: { lat: number; lng: number; zoom: number; nonce: number } | null;
}

export type Action =
  | { type: "select"; place: Endpoint | null }
  | { type: "setMode"; mode: Mode }
  | { type: "setTravel"; travel: TravelMode }
  | { type: "addStop" }
  | { type: "setStop"; index: number; place: Endpoint | null }
  | { type: "removeStop"; index: number }
  | { type: "setPanel"; open: boolean }
  | { type: "directions"; from?: Endpoint | null; to?: Endpoint | null }
  | { type: "setFrom"; place: Endpoint | null }
  | { type: "setTo"; place: Endpoint | null }
  | { type: "swap" }
  | { type: "closeDirections" }
  | { type: "setAlgorithm"; algorithm: ShortestPathAlgorithm }
  | { type: "setMetric"; metric: WeightMetric }
  | { type: "selectRoute"; index: number }
  | { type: "visualize"; algorithm: AlgorithmId; autoplay?: boolean; demo?: boolean }
  | { type: "exitVisualize" }
  | { type: "loadRoute"; from: Endpoint; to: Endpoint }
  | { type: "setMapStyle"; style: MapStyle }
  | { type: "focus"; lat: number; lng: number; zoom?: number };

let nonce = 0;
const next = () => ++nonce;

const initialState: AppState = {
  mode: "explore",
  selected: null,
  from: null,
  to: null,
  stops: [],
  travel: "driving",
  panelOpen: true,
  algorithm: "astar",
  metric: "time",
  selectedRoute: 0,
  visualize: null,
  mapStyle: "calm",
  focus: null,
};

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case "setMode":
      return { ...state, mode: action.mode, panelOpen: true, visualize: action.mode === "visualize" ? state.visualize : null };
    case "setTravel":
      return { ...state, travel: action.travel, metric: action.travel === "walking" ? "distance" : state.metric, selectedRoute: 0 };
    case "addStop":
      return { ...state, stops: [...state.stops, null] };
    case "setStop":
      return { ...state, stops: state.stops.map((s, i) => (i === action.index ? action.place : s)), selectedRoute: 0 };
    case "removeStop":
      return { ...state, stops: state.stops.filter((_, i) => i !== action.index), selectedRoute: 0 };
    case "setPanel":
      return { ...state, panelOpen: action.open };
    case "select":
      return { ...state, selected: action.place, focus: action.place ? { lat: action.place.lat, lng: action.place.lng, zoom: 15, nonce: next() } : state.focus };
    case "directions":
      return {
        ...state,
        mode: "directions",
        panelOpen: true,
        from: action.from !== undefined ? action.from : state.from,
        to: action.to !== undefined ? action.to : state.to,
        selectedRoute: 0,
      };
    case "setFrom":
      return { ...state, from: action.place, selectedRoute: 0 };
    case "setTo":
      return { ...state, to: action.place, selectedRoute: 0 };
    case "swap":
      return { ...state, from: state.to, to: state.from, stops: [...state.stops].reverse(), selectedRoute: 0 };
    case "closeDirections":
      return { ...state, mode: "explore", from: null, to: null, stops: [], selectedRoute: 0, visualize: null };
    case "setAlgorithm":
      return { ...state, algorithm: action.algorithm };
    case "setMetric":
      return { ...state, metric: action.metric, selectedRoute: 0 };
    case "selectRoute":
      return { ...state, selectedRoute: action.index };
    case "visualize":
      return {
        ...state,
        mode: "visualize",
        panelOpen: true,
        algorithm: action.algorithm === "dijkstra" || action.algorithm === "astar" ? action.algorithm : state.algorithm,
        visualize: { algorithm: action.algorithm, autoplay: action.autoplay ?? false, demo: action.demo ?? false, nonce: next() },
      };
    case "exitVisualize":
      return { ...state, mode: "directions", visualize: null };
    case "loadRoute":
      return { ...state, mode: "directions", panelOpen: true, from: action.from, to: action.to, stops: [], selected: null, selectedRoute: 0 };
    case "setMapStyle":
      return { ...state, mapStyle: action.style };
    case "focus":
      return { ...state, focus: { lat: action.lat, lng: action.lng, zoom: action.zoom ?? 14, nonce: next() } };
  }
}

interface Ctx {
  state: AppState;
  dispatch: Dispatch<Action>;
  city: CityData;
}

const AppStateContext = createContext<Ctx | null>(null);

/** Loads the city data, then provides app state to everything below. */
export function AppStateProvider({ children, fallback }: { children: ReactNode; fallback: (error: string | null) => ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [city, setCity] = useState<CityData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCity("karachi").then(setCity, (e: Error) => setError(e.message));
  }, []);

  const value = useMemo(() => (city ? { state, dispatch, city } : null), [state, city]);
  if (!value) return <>{fallback(error)}</>;
  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

/** The road graph for the chosen way of travelling. */
export const graphFor = (city: CityData, travel: TravelMode) => (travel === "walking" ? city.walkGraph : city.graph);

export function useAppState(): Ctx {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error("useAppState must be used inside AppStateProvider");
  return ctx;
}
