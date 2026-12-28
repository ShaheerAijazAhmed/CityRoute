import { useEffect, useRef } from "react";
import * as L from "leaflet";
import { useMap } from "react-leaflet";
import type { CityData } from "../../data/cityData.ts";
import type { Endpoint, Place } from "../../types/location.ts";
import { CATEGORY_META } from "../../utils/categories.ts";

/**
 * Every place as a small coloured dot on one canvas. Key landmarks are always
 * shown with a label; the other ~3,400 appear from zoom 14. Click to select.
 * `highlight` places (nearby search results) are drawn larger on top.
 */
export function PlacesLayer({ city, onSelect, highlight, onHighlight }: { city: CityData; onSelect: (p: Place) => void; highlight: Endpoint[]; onHighlight: (e: Endpoint) => void }) {
  const map = useMap();
  const select = useRef(onSelect);
  select.current = onSelect;
  const pickHit = useRef(onHighlight);
  pickHit.current = onHighlight;

  useEffect(() => {
    const renderer = L.canvas({ padding: 0.3 });
    const key = L.layerGroup();
    const minor = L.layerGroup();
    for (const p of city.places) {
      const isKey = !!p.description;
      const m = L.circleMarker([p.lat, p.lng], {
        renderer,
        radius: isKey ? 6 : 4.5,
        color: "#fff",
        weight: 1.5,
        fillColor: CATEGORY_META[p.category]?.color ?? "#9aa0a6",
        fillOpacity: 1,
        bubblingMouseEvents: false,
      });
      m.on("click", () => select.current(p));
      if (isKey) m.bindTooltip(p.name, { permanent: true, direction: "bottom", offset: [0, 4], className: "cr-label" });
      else m.bindTooltip(p.name, { direction: "top", offset: [0, -4] });
      (isKey ? key : minor).addLayer(m);
    }
    key.addTo(map);
    const sync = () => {
      const z = map.getZoom();
      if (z >= 14) minor.addTo(map);
      else minor.remove();
      map.getContainer().classList.toggle("cr-hide-labels", z < 12);
    };
    sync();
    map.on("zoomend", sync);
    return () => {
      map.off("zoomend", sync);
      key.remove();
      minor.remove();
    };
  }, [map, city]);

  useEffect(() => {
    const group = L.layerGroup(
      highlight.map((p) => {
        const m = L.circleMarker([p.lat, p.lng], { radius: 8, color: "#fff", weight: 2, fillColor: "#ea4335", fillOpacity: 1, bubblingMouseEvents: false });
        m.bindTooltip(p.name, { direction: "top", offset: [0, -6] });
        m.on("click", () => pickHit.current(p));
        return m;
      }),
    ).addTo(map);
    return () => {
      group.remove();
    };
  }, [map, highlight]);

  return null;
}
