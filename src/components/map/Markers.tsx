import { useEffect, useRef } from "react";
import * as L from "leaflet";
import { Marker, Popup } from "react-leaflet";
import type { Endpoint } from "../../types/location.ts";

const PIN = (color: string, dot = "#fff", label = "") =>
  `<svg width="27" height="40" viewBox="0 0 27 40" style="filter:drop-shadow(0 2px 2px rgba(0,0,0,.35))"><path d="M13.5 39S1 24.6 1 13.5a12.5 12.5 0 0 1 25 0C26 24.6 13.5 39 13.5 39z" fill="${color}" stroke="rgba(0,0,0,.25)"/>${
    label
      ? `<text x="13.5" y="18" text-anchor="middle" font-family="Roboto,Arial" font-size="12" font-weight="700" fill="#fff">${label}</text>`
      : `<circle cx="13.5" cy="13.5" r="4.6" fill="${dot}"/>`
  }</svg>`;

const icons = {
  from: L.divIcon({
    className: "cr-icon",
    html: `<div class="cr-start"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  }),
  to: L.divIcon({ className: "cr-icon", html: PIN("#ea4335", "#a50e0e"), iconSize: [27, 40], iconAnchor: [13.5, 39], popupAnchor: [0, -34] }),
  selected: L.divIcon({ className: "cr-icon", html: PIN("#ea4335", "#a50e0e"), iconSize: [27, 40], iconAnchor: [13.5, 39], popupAnchor: [0, -34] }),
};
const stopIcon = (i: number) =>
  L.divIcon({ className: "cr-icon", html: PIN("#5f6368", "#fff", String.fromCharCode(66 + i)), iconSize: [27, 40], iconAnchor: [13.5, 39] });

/** Green start, red destination, lettered stops. */
export function RouteMarkers({ from, to, stops }: { from: Endpoint | null; to: Endpoint | null; stops: (Endpoint | null)[] }) {
  return (
    <>
      {from && <Marker position={[from.lat, from.lng]} icon={icons.from} title={`Start: ${from.name}`} />}
      {stops.map((s, i) => s && <Marker key={i} position={[s.lat, s.lng]} icon={stopIcon(i)} title={`Stop: ${s.name}`} />)}
      {to && <Marker position={[to.lat, to.lng]} icon={icons.to} title={`Destination: ${to.name}`} />}
    </>
  );
}

/** Red pin for the selected place, with an info popup that opens by itself. */
export function SelectedMarker({ place, subtitle, onDirections, onStart, saved, onSave }: {
  place: Endpoint;
  subtitle: string;
  saved: boolean;
  onDirections: () => void;
  onStart: () => void;
  onSave: () => void;
}) {
  const ref = useRef<L.Marker>(null);
  useEffect(() => {
    const t = window.setTimeout(() => ref.current?.openPopup(), 50);
    return () => window.clearTimeout(t);
  }, [place]);
  const btn = "rounded-full border border-ink-700 px-2.5 py-1 text-xs font-medium text-accent hover:bg-[#f6fafe]";
  return (
    <Marker ref={ref} position={[place.lat, place.lng]} icon={icons.selected} title={place.name}>
      <Popup closeButton={false} autoPan={false}>
        <div className="min-w-[180px] font-sans">
          <div className="text-[14px] font-medium text-ink-100">{place.name}</div>
          <div className="mt-0.5 text-xs text-ink-400">{subtitle}</div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button type="button" className={`${btn} border-accent bg-accent text-white hover:bg-accent-strong`} onClick={onDirections}>Directions</button>
            <button type="button" className={btn} onClick={onStart}>Start here</button>
            <button type="button" className={btn} onClick={onSave}>{saved ? "Saved" : "Save"}</button>
          </div>
        </div>
      </Popup>
    </Marker>
  );
}
