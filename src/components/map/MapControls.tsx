import { useEffect, useState, type ReactNode } from "react";
import * as L from "leaflet";
import { Building2, Check, Crosshair, Layers, Maximize, Minimize, Minus, Plus, Route } from "lucide-react";
import type { MapStyle } from "../../state/AppState.tsx";
import { MAP_STYLES } from "./MapView.tsx";

const Btn = ({ label, onClick, children, disabled }: { label: string; onClick: () => void; children: ReactNode; disabled?: boolean }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    disabled={disabled}
    className="grid h-10 w-10 place-items-center text-ink-400 transition-colors hover:bg-ink-800 hover:text-ink-100 disabled:opacity-35"
  >
    {children}
  </button>
);

const box = "flex flex-col overflow-hidden rounded-lg bg-white shadow-[0_1px_4px_rgba(0,0,0,.3)]";

interface Props {
  map: L.Map | null;
  style: MapStyle;
  onStyle: (s: MapStyle) => void;
  /** Zooms to the current route, or to the whole city when there is none. */
  onFit: () => void;
  hasRoute: boolean;
  onFullscreen: (on: boolean) => void;
}

/** Maps-style controls stacked at the bottom right. */
export function MapControls({ map, style, onStyle, onFit, hasRoute, onFullscreen }: Props) {
  const [me, setMe] = useState<L.CircleMarker | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [full, setFull] = useState(false);
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    const sync = () => {
      const on = !!document.fullscreenElement;
      setFull(on);
      onFullscreen(on);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, [onFullscreen]);

  const say = (t: string) => {
    setToast(t);
    window.setTimeout(() => setToast(null), 3000);
  };

  const locate = () => {
    if (!map) return;
    if (!navigator.geolocation) return say("Location isn't available in this browser.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        me?.remove();
        setMe(L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#1a73e8", fillOpacity: 1 }).addTo(map));
        if (!map.options.maxBounds || L.latLngBounds(map.options.maxBounds as L.LatLngBoundsLiteral).contains(ll)) map.flyTo(ll, 15);
        else say("You're outside the Karachi map area.");
      },
      () => say("Couldn't get your location."),
      { timeout: 8000 },
    );
  };

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) void document.documentElement.requestFullscreen().catch(() => onFullscreen(!full));
    else onFullscreen(!full); // no Fullscreen API (e.g. iOS): just hide the panel
  };

  return (
    <>
      <div className="pointer-events-none absolute right-3 top-3 z-[500] flex flex-col items-end gap-2 max-md:top-[156px]">
        <div className={`${box} pointer-events-auto`}>
          <Btn label="Map type" onClick={() => setPicker((p) => !p)}><Layers size={18} /></Btn>
          <Btn label={full ? "Exit full screen" : "Full-screen map"} onClick={fullscreen}>{full ? <Minimize size={18} /> : <Maximize size={18} />}</Btn>
        </div>
        {picker && (
          <div role="menu" className="pointer-events-auto w-52 animate-fade-in rounded-xl bg-white p-1.5 shadow-[0_2px_10px_rgba(60,64,67,.3)]">
            {(Object.keys(MAP_STYLES) as MapStyle[]).map((k) => (
              <button key={k} type="button" role="menuitemradio" aria-checked={style === k} onClick={() => { onStyle(k); setPicker(false); }} className="flex w-full items-center gap-3 rounded-lg p-1.5 text-left hover:bg-ink-800">
                <span className="h-10 w-10 shrink-0 rounded-lg border border-ink-700" style={{ background: MAP_STYLES[k].swatch }} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-medium text-ink-100">{MAP_STYLES[k].label}</span>
                  <span className="block truncate text-[11px] text-ink-400">{MAP_STYLES[k].hint}</span>
                </span>
                {style === k && <Check size={16} className="shrink-0 text-accent" />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute bottom-7 right-3 z-[500] flex flex-col items-end gap-2.5 max-md:bottom-[calc(var(--sheet-peek,0px)+70px)]">
        <div className={`${box} pointer-events-auto`}>
          <Btn label={hasRoute ? "Fit route to screen" : "Show all of Karachi"} onClick={onFit}>{hasRoute ? <Route size={18} /> : <Building2 size={18} />}</Btn>
        </div>
        <div className={`${box} pointer-events-auto`}>
          <Btn label="Show your location" onClick={locate}><Crosshair size={18} /></Btn>
        </div>
        <div className={`${box} pointer-events-auto max-md:hidden`}>
          <Btn label="Zoom in" onClick={() => map?.zoomIn()}><Plus size={18} /></Btn>
          <span className="mx-2 h-px bg-ink-700" />
          <Btn label="Zoom out" onClick={() => map?.zoomOut()}><Minus size={18} /></Btn>
        </div>
      </div>
      {toast && <div role="status" className="absolute bottom-24 left-1/2 z-[1000] -translate-x-1/2 rounded-md bg-[#323232] px-4 py-2.5 text-sm text-white shadow-lg">{toast}</div>}
    </>
  );
}
