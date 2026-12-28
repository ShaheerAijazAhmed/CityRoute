import { useEffect, type ReactNode } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import type { MapStyle } from "../../state/AppState.tsx";
import type { LatLng } from "../../types/location.ts";

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** Free raster tiles, no API key. Each style is one or more stacked tile layers. */
export const MAP_STYLES: Record<MapStyle, { label: string; hint: string; swatch: string; attribution: string; layers: { url: string; maxNativeZoom: number }[] }> = {
  calm: {
    label: "Calm",
    hint: "Soft grey, routes stand out",
    swatch: "linear-gradient(135deg,#f4f5f7,#dfe3e8)",
    attribution: 'Tiles &copy; <a href="https://www.esri.com">Esri</a>, HERE, Garmin, &copy; OpenStreetMap contributors',
    layers: [
      { url: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 16 },
      { url: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 16 },
    ],
  },
  streets: {
    label: "Streets",
    hint: "Full OpenStreetMap detail",
    swatch: "linear-gradient(135deg,#f2efe9,#f6c453 55%,#aad3df)",
    attribution: OSM,
    layers: [{ url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", maxNativeZoom: 19 }],
  },
  satellite: {
    label: "Satellite",
    hint: "Aerial imagery",
    swatch: "linear-gradient(135deg,#5b6b4a,#2f4a3a 60%,#8a7a5c)",
    attribution: 'Imagery &copy; <a href="https://www.esri.com">Esri</a>, Maxar, Earthstar Geographics',
    layers: [
      { url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 18 },
      { url: `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`, maxNativeZoom: 18 },
    ],
  },
};

/**
 * Keeps the map inside Karachi: the view cannot be panned or zoomed out past the
 * road graph's frame, and everything outside the service area (the convex hull
 * of the intersections) is softly veiled with a dashed outline.
 */
function KarachiLock({ lock, hull }: { lock: L.LatLngBoundsLiteral; hull: LatLng[] }) {
  const map = useMap();
  useEffect(() => {
    map.setMaxBounds(lock);
    const fit = () => map.setMinZoom(Math.max(10, map.getBoundsZoom(lock, true)));
    fit();
    map.on("resize", fit);
    return () => {
      map.off("resize", fit);
    };
  }, [map, lock]);

  useEffect(() => {
    const pane = map.getPane("veil") ?? map.createPane("veil");
    pane.style.zIndex = "250";
    pane.style.pointerEvents = "none";
    const renderer = L.canvas({ pane: "veil" });
    const ring = hull.map((p) => [p.lat, p.lng] as L.LatLngTuple);
    const world: L.LatLngTuple[] = [[-85, -180], [-85, 180], [85, 180], [85, -180]];
    const veil = L.polygon([world, ring], { pane: "veil", renderer, stroke: false, fillColor: "#334155", fillOpacity: 0.16, interactive: false }).addTo(map);
    const edge = L.polygon(ring, { pane: "veil", renderer, fill: false, color: "#1a73e8", weight: 1.5, opacity: 0.45, dashArray: "7 7", interactive: false }).addTo(map);
    return () => {
      veil.remove();
      edge.remove();
    };
  }, [map, hull]);
  return null;
}

/** Lets the CSS adapt place labels to the map style (light text on satellite imagery). */
function StyleClass({ style }: { style: MapStyle }) {
  const map = useMap();
  useEffect(() => {
    map.getContainer().classList.toggle("cr-sat", style === "satellite");
  }, [map, style]);
  return null;
}

function Ready({ onReady }: { onReady: (m: L.Map) => void }) {
  const map = useMap();
  useEffect(() => {
    onReady(map);
    if (import.meta.env.DEV) (window as unknown as { __map: L.Map }).__map = map; // for debugging in the browser console
  }, [map, onReady]);
  return null;
}

interface Props {
  style: MapStyle;
  bounds: [number, number, number, number];
  lock: L.LatLngBoundsLiteral;
  hull: LatLng[];
  onReady: (map: L.Map) => void;
  children?: ReactNode;
}

/** Full-screen Leaflet map. Vector layers share one canvas for speed. */
export function MapView({ style, bounds, lock, hull, onReady, children }: Props) {
  const [s, w, n, e] = bounds;
  const t = MAP_STYLES[style];
  return (
    <MapContainer
      className="absolute inset-0 z-0"
      bounds={[[s + 0.03, w + 0.08], [n - 0.06, e - 0.05]]}
      maxBounds={lock}
      maxBoundsViscosity={1}
      minZoom={10}
      maxZoom={19}
      zoomControl={false}
      preferCanvas
      zoomSnap={0.5}
      attributionControl
    >
      {t.layers.map((l, i) => (
        <TileLayer key={`${style}-${i}`} url={l.url} attribution={i === 0 ? `${t.attribution} · Routes: CityRoute graph engine` : ""} maxNativeZoom={l.maxNativeZoom} maxZoom={19} zIndex={i + 1} />
      ))}
      <KarachiLock lock={lock} hull={hull} />
      <StyleClass style={style} />
      <Ready onReady={onReady} />
      {children}
    </MapContainer>
  );
}
