import { useEffect, useMemo, useState } from "react";
import { Polyline } from "react-leaflet";
import type { RouteView } from "../../hooks/useRoute.ts";
import type { Endpoint } from "../../types/location.ts";

interface Props {
  routes: RouteView[];
  selected: number;
  endpoints: Endpoint[];
  walking: boolean;
  onSelect: (index: number) => void;
}

/** Selected route in solid blue (drawn from start to end), alternatives in grey, dotted walk to the road. */
export function RouteLayer({ routes, selected, endpoints, walking, onSelect }: Props) {
  const main = routes[selected];

  const [progress, setProgress] = useState(1);
  const mainKey = main ? `${main.path[0]}>${main.path[main.path.length - 1]}>${main.cost}` : "";
  useEffect(() => {
    if (!mainKey) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 700);
      setProgress(1 - (1 - p) ** 3);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mainKey]);

  const mainShape = useMemo(() => (main ? main.shape.slice(0, Math.max(2, Math.ceil(main.shape.length * progress))) : []), [main, progress]);

  // dotted lines from each place to the junction where its route starts or ends
  const connectors = useMemo(() => {
    if (!main) return [];
    const first = main.shape[0], last = main.shape[main.shape.length - 1];
    const lines: [number, number][][] = [];
    const a = endpoints[0], b = endpoints[endpoints.length - 1];
    if (a && a.snapM > 25) lines.push([[a.lat, a.lng], first]);
    if (b && b.snapM > 25) lines.push([last, [b.lat, b.lng]]);
    return lines;
  }, [main, endpoints]);

  if (!main) return null;
  const blue = walking ? { color: "#1a73e8", weight: 6, dashArray: "1 10", lineCap: "round" as const } : { color: "#1a73e8", weight: 6 };

  return (
    <>
      {routes.map((r, i) =>
        i === selected ? null : (
          <Polyline
            key={`alt-${i}`}
            positions={r.shape}
            pathOptions={{ color: "#5f6368", weight: 9, opacity: 0.35, bubblingMouseEvents: false }}
            eventHandlers={{ click: () => onSelect(i) }}
          />
        ),
      )}
      {routes.map((r, i) =>
        i === selected ? null : (
          <Polyline key={`alt-in-${i}`} positions={r.shape} pathOptions={{ color: "#bccdf4", weight: 6, opacity: 1, bubblingMouseEvents: false }} eventHandlers={{ click: () => onSelect(i) }} />
        ),
      )}
      {!walking && <Polyline positions={mainShape} pathOptions={{ color: "#1a73e8", weight: 16, opacity: 0.16, interactive: false }} />}
      {!walking && <Polyline positions={mainShape} pathOptions={{ color: "#1967d2", weight: 9, opacity: 1, interactive: false }} />}
      <Polyline positions={mainShape} pathOptions={{ ...blue, opacity: 1, interactive: false }} />
      {connectors.map((c, i) => (
        <Polyline key={`c-${i}`} positions={c} pathOptions={{ color: "#5f6368", weight: 3, dashArray: "2 6", interactive: false }} />
      ))}
    </>
  );
}
