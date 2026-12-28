import { useCallback, useEffect, useMemo, useState } from "react";
import type * as L from "leaflet";
import { useMapEvents } from "react-leaflet";
import { Navigation, X } from "lucide-react";
import { ExploreLayer } from "./components/map/ExploreLayer.tsx";
import { MapControls } from "./components/map/MapControls.tsx";
import { MapView } from "./components/map/MapView.tsx";
import { RouteMarkers, SelectedMarker } from "./components/map/Markers.tsx";
import { PlacesLayer } from "./components/map/PlacesLayer.tsx";
import { RouteLayer } from "./components/map/RouteLayer.tsx";
import { DirectionsForm } from "./components/panel/DirectionsForm.tsx";
import { ExploreHome, NearbyList, RecentView, SavedView, tabTitle, type Nearby } from "./components/panel/LibraryViews.tsx";
import { PlaceCard } from "./components/panel/PlaceCard.tsx";
import { RouteDetails } from "./components/panel/RouteDetails.tsx";
import { SearchField } from "./components/panel/SearchField.tsx";
import { Shell } from "./components/panel/Shell.tsx";
import { VisualizerBody, VisualizerHeader } from "./components/panel/VisualizerPanel.tsx";
import { Sidebar } from "./components/Sidebar/Sidebar.tsx";
import { DemoMenu } from "./components/UI/DemoMenu.tsx";
import { Logo } from "./components/UI/Logo.tsx";
import { cx } from "./components/UI/primitives.tsx";
import { placeToEndpoint, pointToEndpoint } from "./data/cityData.ts";
import { useRoute } from "./hooks/useRoute.ts";
import { useVisualizer } from "./hooks/useVisualizer.ts";
import { LearnPage } from "./pages/LearnPage.tsx";
import { graphFor, useAppState, type Mode } from "./state/AppState.tsx";
import { library, useLibrary } from "./state/library.ts";
import type { Endpoint, Place } from "./types/location.ts";
import { CATEGORY_META, CHIPS, FALLBACK_CATEGORY } from "./utils/categories.ts";
import { convexHull } from "./utils/convexHull.ts";
import { haversineKm } from "./utils/haversine.ts";
import { searchNominatim } from "./utils/nominatim.ts";

/** Click on empty map: forwarded to App (inside the map so it can use the map's events). */
function MapClicks({ onClick }: { onClick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onClick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function App() {
  const { state, dispatch, city } = useAppState();
  const lib = useLibrary();
  const [demoOpen, setDemoOpen] = useState(false);
  const [map, setMap] = useState<L.Map | null>(null);
  const [nearby, setNearby] = useState<Nearby | null>(null);
  const [showGraph, setShowGraph] = useState(false);
  const routing = state.mode === "directions" || state.mode === "visualize";
  const graph = graphFor(city, state.travel);
  const points = useMemo(() => [state.from, ...state.stops, state.to], [state.from, state.stops, state.to]);
  const outcome = useRoute(graph, routing ? points : [], state.algorithm, state.metric);
  const viz = useVisualizer(city, state);
  const onFullscreen = useCallback((on: boolean) => dispatch({ type: "setPanel", open: !on }), [dispatch]);

  // the map is limited to Karachi: the service area is the convex hull of the road graph
  const hull = useMemo(() => convexHull([...city.graph.nodes.values()]), [city]);
  const lock = useMemo<L.LatLngBoundsLiteral>(() => {
    const lat = hull.map((p) => p.lat), lng = hull.map((p) => p.lng);
    return [[Math.min(...lat) - 0.03, Math.min(...lng) - 0.04], [Math.max(...lat) + 0.03, Math.max(...lng) + 0.04]];
  }, [hull]);

  // a place picked on the map: select it (explore) or fill the next empty field (directions)
  const pick = useCallback(
    (e: Endpoint) => {
      if (state.mode === "directions") {
        if (!state.from) dispatch({ type: "setFrom", place: e });
        else if (!state.to) dispatch({ type: "setTo", place: e });
        else {
          const empty = state.stops.findIndex((s) => !s);
          if (empty >= 0) dispatch({ type: "setStop", index: empty, place: e });
          else dispatch({ type: "setTo", place: e });
        }
      } else if (state.mode !== "visualize") {
        if (state.mode !== "explore") dispatch({ type: "setMode", mode: "explore" });
        dispatch({ type: "select", place: e });
      }
    },
    [state.mode, state.from, state.to, state.stops, dispatch],
  );
  const onPlace = useCallback((p: Place) => pick(placeToEndpoint(p)), [pick]);
  const onMapClick = useCallback(
    (lat: number, lng: number) => {
      if (state.mode === "visualize") return;
      if (state.mode === "directions" && state.from && state.to && state.stops.every(Boolean)) return;
      const node = city.grid.nearest({ lat, lng }, 1);
      const pin = pointToEndpoint(city, { lat, lng }, "Dropped pin", node ? `Near ${city.graph.get(node.id)!.name}` : undefined);
      if (pin) pick(pin);
      else if (state.mode === "explore") dispatch({ type: "select", place: null });
    },
    [city, pick, state.mode, state.from, state.to, state.stops, dispatch],
  );

  // fly to a selected place
  useEffect(() => {
    if (state.focus && map) map.flyTo([state.focus.lat, state.focus.lng], Math.max(map.getZoom(), state.focus.zoom - 1), { duration: 0.8 });
  }, [state.focus, map]);

  // keep the map clear of the panel when fitting things on screen
  const padding = useCallback((): L.FitBoundsOptions => {
    const wide = window.innerWidth >= 768;
    const left = wide ? 72 + (state.panelOpen ? (state.mode === "learn" ? 572 : 420) : 0) + 40 : 30;
    return wide
      ? { paddingTopLeft: [left, 60], paddingBottomRight: [80, 50], maxZoom: 16 }
      : { paddingTopLeft: [30, 150], paddingBottomRight: [30, window.innerHeight * 0.4 + 80], maxZoom: 16 };
  }, [state.panelOpen, state.mode]);

  const fitRoute = useCallback(() => {
    if (!map || outcome.status !== "ok") return false;
    const pts = [...outcome.routes.flatMap((r) => r.shape), ...points.filter(Boolean).map((p) => [p!.lat, p!.lng] as [number, number])];
    map.flyToBounds(pts, { ...padding(), duration: 0.8 });
    return true;
  }, [map, outcome, points, padding]);

  // fit a new route on screen
  const fitKey = outcome.status === "ok" ? `${outcome.routes[0].path[0]}>${outcome.routes[0].path.at(-1)}>${outcome.routes.length}>${state.travel}` : "";
  useEffect(() => {
    if (fitKey) fitRoute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  // remember routes that were looked up
  useEffect(() => {
    if (outcome.status === "ok" && state.from && state.to) library.addRoute({ from: state.from, to: state.to, mode: state.travel, at: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  const showCity = () => {
    const [s, w, n, e] = city.bounds;
    map?.flyToBounds([[s + 0.03, w + 0.08], [n - 0.06, e - 0.05]], { ...padding(), duration: 0.8 });
  };

  // "search nearby": closest places of a category to the map centre, or Nominatim for restaurants
  const runChip = useCallback(
    (id: string) => {
      const chip = CHIPS.find((c) => c.id === id);
      if (!chip || !map) return;
      const c = map.getCenter();
      const center = { lat: c.lat, lng: c.lng };
      dispatch({ type: "setMode", mode: "explore" });
      dispatch({ type: "select", place: null });
      if (chip.category) {
        const hits = city.places
          .filter((p) => p.category === chip.category)
          .map((p) => ({ p, d: haversineKm(center, p) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 20)
          .map(({ p }) => ({ ...placeToEndpoint(p), subtitle: p.description || CATEGORY_META[p.category].label }));
        setNearby({ chip: id, label: chip.label, loading: false, error: null, hits, center });
        return;
      }
      setNearby({ chip: id, label: chip.label, loading: true, error: null, hits: [], center });
      const b = map.getBounds();
      searchNominatim(chip.query!, [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()], 20)
        .then((found) => {
          const hits = found
            .map((h) => pointToEndpoint(city, h, h.name, h.subtitle || h.type))
            .filter((h): h is Endpoint => !!h)
            .sort((a, z) => haversineKm(center, a) - haversineKm(center, z));
          setNearby((n) => (n?.chip === id ? { ...n, loading: false, hits } : n));
        })
        .catch(() => setNearby((n) => (n?.chip === id ? { ...n, loading: false, error: "Couldn't reach OpenStreetMap search. Check your connection and try again." } : n)));
    },
    [map, city, dispatch],
  );

  const openMode = (m: Mode) => {
    if (m === "visualize") {
      if (!state.from || !state.to) {
        const p = (id: string) => placeToEndpoint(city.placeById.get(id)!);
        dispatch({ type: "loadRoute", from: p("karachi-university"), to: p("airport") });
      }
      dispatch({ type: "visualize", algorithm: state.algorithm, autoplay: false });
      return;
    }
    if (m === "directions") dispatch({ type: "directions", to: state.to ?? (state.mode === "explore" ? state.selected : null) });
    else dispatch({ type: "setMode", mode: m });
    if (m !== "explore") setNearby(null);
  };

  // ---- panel content per page ----
  let top, body: React.ReactNode = null;
  if (state.mode === "visualize") {
    top = <VisualizerHeader viz={viz} />;
    body = <VisualizerBody viz={viz} showGraph={showGraph} onShowGraph={setShowGraph} />;
  } else if (state.mode === "directions") {
    top = <DirectionsForm />;
    body = <RouteDetails outcome={outcome} />;
  } else if (state.mode === "saved" || state.mode === "recent" || state.mode === "learn") {
    top = (
      <div className="flex items-center justify-between">
        {tabTitle(state.mode === "saved" ? "Saved" : state.mode === "recent" ? "Recent" : "DSA information")}
        <button type="button" aria-label="Close panel" onClick={() => dispatch({ type: "setPanel", open: false })} className="rounded-full p-2 text-ink-400 hover:bg-ink-800"><X size={18} /></button>
      </div>
    );
    body =
      state.mode === "saved" ? <SavedView /> : state.mode === "recent" ? <RecentView /> : (
        <LearnPage
          onDemo={() => setDemoOpen(true)}
          onVisualize={(algorithm) => {
            if (!state.from || !state.to) {
              const p = (id: string) => placeToEndpoint(city.placeById.get(id)!);
              dispatch({ type: "loadRoute", from: p("karachi-university"), to: p("airport") });
            }
            dispatch({ type: "visualize", algorithm, autoplay: true });
          }}
        />
      );
  } else {
    top = (
      <div>
        <div className="mb-2 flex items-center justify-between px-1">
          <Logo />
          <button type="button" aria-label="Close panel" title="Close panel" onClick={() => dispatch({ type: "setPanel", open: false })} className="rounded-full p-1.5 text-ink-400 hover:bg-ink-800 max-md:hidden"><X size={18} /></button>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="min-w-0 flex-1">
            <SearchField value={null} clearAfterPick onPick={(p) => { if (p) { setNearby(null); dispatch({ type: "select", place: p }); } }} placeholder="Search CityRoute" />
          </div>
          <button type="button" aria-label="Directions" title="Directions" onClick={() => openMode("directions")} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-white hover:bg-accent-strong">
            <Navigation size={17} />
          </button>
        </div>
      </div>
    );
    body = state.selected ? (
      <PlaceCard place={state.selected} />
    ) : nearby ? (
      <NearbyList nearby={nearby} onClose={() => setNearby(null)} onPick={(e) => dispatch({ type: "select", place: e })} />
    ) : (
      <ExploreHome onChip={runChip} />
    );
  }

  const selectedMeta = state.selected?.placeId ? CATEGORY_META[city.placeById.get(state.selected.placeId)!.category] : FALLBACK_CATEGORY;
  const chipsLeft = state.panelOpen ? (state.mode === "learn" ? "md:left-[668px]" : "md:left-[516px]") : "md:left-[104px]";

  return (
    <div className="relative h-full w-full overflow-hidden bg-white">
      <MapView style={state.mapStyle} bounds={city.bounds} lock={lock} hull={hull} onReady={setMap}>
        <MapClicks onClick={onMapClick} />
        <PlacesLayer city={city} onSelect={onPlace} highlight={state.mode === "explore" && nearby ? nearby.hits : []} onHighlight={(e) => dispatch({ type: "select", place: e })} />
        {state.mode === "directions" && outcome.status === "ok" && (
          <RouteLayer routes={outcome.routes} selected={Math.min(state.selectedRoute, outcome.routes.length - 1)} endpoints={points.filter(Boolean) as Endpoint[]} walking={state.travel === "walking"} onSelect={(index) => dispatch({ type: "selectRoute", index })} />
        )}
        {viz.active && viz.run && <ExploreLayer graph={viz.graph} steps={viz.steps} index={viz.player.index} path={viz.run.path} metric={state.metric} showGraph={showGraph} />}
        {routing && <RouteMarkers from={state.from} to={state.to} stops={state.mode === "directions" ? state.stops : []} />}
        {state.mode === "explore" && state.selected && (
          <SelectedMarker
            place={state.selected}
            subtitle={state.selected.placeId ? selectedMeta.label : state.selected.subtitle ?? "Dropped pin"}
            saved={lib.saved.some((s) => s.name === state.selected!.name && s.lat === state.selected!.lat)}
            onDirections={() => dispatch({ type: "directions", to: state.selected })}
            onStart={() => dispatch({ type: "directions", from: state.selected })}
            onSave={() => library.toggleSaved(state.selected!)}
          />
        )}
      </MapView>

      {/* search-nearby chips along the top of the map */}
      {state.mode === "explore" && (
        <div className={cx("pointer-events-none absolute right-16 top-3 z-[550] flex gap-2 overflow-x-auto pb-1 max-md:left-0 max-md:right-0 max-md:top-[104px] max-md:px-2 [scrollbar-width:none]", chipsLeft, !state.panelOpen && "max-md:top-3")}>
          {CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => runChip(c.id)}
              className={cx(
                "pointer-events-auto flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium shadow-[0_1px_3px_rgba(60,64,67,.35)] transition-colors",
                nearby?.chip === c.id ? "bg-[#e8f0fe] text-accent" : "bg-white text-ink-300 hover:bg-ink-800",
              )}
            >
              <c.icon size={15} />
              {c.label}
            </button>
          ))}
        </div>
      )}

      <MapControls
        map={map}
        style={state.mapStyle}
        onStyle={(s) => dispatch({ type: "setMapStyle", style: s })}
        hasRoute={outcome.status === "ok"}
        onFit={() => fitRoute() || showCity()}
        onFullscreen={onFullscreen}
      />

      <Shell
        top={top}
        body={body}
        sheetKey={`${state.mode}-${state.selected?.name ?? nearby?.chip ?? ""}`}
        open={state.panelOpen}
        onOpen={(open) => dispatch({ type: "setPanel", open })}
        wide={state.mode === "learn"}
      />
      <Sidebar mode={state.mode} onPick={openMode} />

      <DemoMenu open={demoOpen} onClose={() => setDemoOpen(false)} />
    </div>
  );
}
