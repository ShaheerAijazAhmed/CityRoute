import { useMemo, useState } from "react";
import { Car, ChevronDown, CornerDownRight, Footprints, Info, Network, Play, X } from "lucide-react";
import { ALGORITHMS } from "../../algorithms/index.ts";
import { routeLegs, type RouteOutcome } from "../../hooks/useRoute.ts";
import { graphFor, useAppState } from "../../state/AppState.tsx";
import { arrivalTime, formatDistance, formatDuration, formatRuntime } from "../../utils/formatDistance.ts";
import { Button, cx } from "../UI/primitives.tsx";

/** Route option cards, step-by-step directions, and how our algorithm found the route. */
export function RouteDetails({ outcome }: { outcome: RouteOutcome }) {
  const { state, dispatch, city } = useAppState();
  const [showSteps, setShowSteps] = useState(true);
  const graph = graphFor(city, state.travel);
  const walking = state.travel === "walking";

  const selected = outcome.status === "ok" ? Math.min(state.selectedRoute, outcome.routes.length - 1) : 0;
  const route = outcome.status === "ok" ? outcome.routes[selected] : null;
  const legs = useMemo(() => (route ? routeLegs(graph, route.path, state.metric) : []), [route, graph, state.metric]);
  // km per road name for each route, to describe each route by its most distinctive road
  const roadKm = useMemo(
    () =>
      outcome.status === "ok"
        ? outcome.routes.map((r) => {
            const km = new Map<string, number>();
            for (const l of routeLegs(graph, r.path, state.metric)) if (l.road) km.set(l.road, (km.get(l.road) ?? 0) + l.distanceKm);
            return km;
          })
        : [],
    [outcome, graph, state.metric],
  );

  if (outcome.status === "idle") {
    return <p className="text-sm text-ink-400">Choose a starting point and a destination, or click places on the map.</p>;
  }
  if (outcome.status === "error" || !route) {
    return (
      <div role="alert" className="flex gap-3 text-sm text-red-700">
        <Info size={18} className="mt-0.5 shrink-0" />
        {outcome.status === "error" ? outcome.message : "No route."}
      </div>
    );
  }

  const via = (i: number) => {
    const others = roadKm.filter((_, j) => j !== i);
    let best = "", bestScore = -Infinity;
    for (const [road, km] of roadKm[i] ?? []) {
      const score = i === 0 ? km : km - Math.max(0, ...others.map((o) => o.get(road) ?? 0));
      if (score > bestScore) { bestScore = score; best = road; }
    }
    return best || "local roads";
  };
  const { comparison: c } = outcome;
  const run = outcome.primary;
  const other = run.algorithm === "astar" ? c.dijkstra : c.astar;
  const algoName = ALGORITHMS[state.algorithm].short;
  const ModeIcon = walking ? Footprints : Car;

  return (
    <div className="space-y-4">
      {/* route option cards */}
      <div className="space-y-2">
        {outcome.routes.map((r, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={i === selected}
            onClick={() => dispatch({ type: "selectRoute", index: i })}
            className={cx("flex w-full gap-3 rounded-xl border p-3 text-left transition-colors", i === selected ? "border-accent bg-[#f6fafe]" : "border-ink-700 hover:bg-ink-800")}
          >
            <ModeIcon size={20} className={cx("mt-0.5 shrink-0", i === selected ? "text-accent" : "text-ink-400")} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] text-ink-100">via {via(i)}</span>
              <span className="mt-0.5 block text-xs text-ink-400">
                {i === 0 ? (state.metric === "time" ? "Fastest route" : "Shortest route") : "Alternative"}
                {" · "}
                {outcome.multiStop ? `${state.stops.filter(Boolean).length + 1} legs` : `arrive ${arrivalTime(r.timeMin)}`}
              </span>
              <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-ink-400">
                <Network size={11} /> {i === 0 ? algoName : "Yen's k-shortest (Dijkstra)"}
              </span>
            </span>
            <span className="shrink-0 text-right">
              <span className={cx("tabular block text-[15px] font-medium", i === 0 ? "text-start" : "text-ink-100")}>{formatDuration(r.timeMin)}</span>
              <span className="tabular block text-xs text-ink-400">{formatDistance(r.distanceKm)}</span>
            </span>
          </button>
        ))}
      </div>

      {/* step by step */}
      <div>
        <button type="button" onClick={() => setShowSteps((s) => !s)} className="flex w-full items-center justify-between py-1 text-[14px] font-medium text-ink-100">
          Steps ({legs.length + 1})
          <ChevronDown size={16} className={cx("text-ink-400 transition-transform", showSteps && "rotate-180")} />
        </button>
        {showSteps && (
          <ol className="mt-1">
            <li className="flex gap-3 py-2 text-sm text-ink-100">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full border-[3px] border-start" />
              {state.from?.name}
            </li>
            {legs.map((leg, i) => (
              <li key={i} className="flex gap-3 border-t border-ink-750 py-2">
                <CornerDownRight size={15} className="mt-0.5 shrink-0 text-ink-400" />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="text-ink-300">{leg.road ? <>{walking ? "Walk along" : "Continue on"} <b className="font-medium text-ink-100">{leg.road}</b></> : `${walking ? "Walk" : "Continue"} on a local road`}</div>
                  <div className="tabular text-xs text-ink-400">{formatDistance(leg.distanceKm)} · {formatDuration(leg.timeMin)}</div>
                </div>
              </li>
            ))}
            <li className="flex gap-3 border-t border-ink-750 py-2 text-sm text-ink-100">
              <span className="mt-1 h-3 w-3 shrink-0 rounded-full bg-goal" />
              Arrive at {state.to?.name}
            </li>
          </ol>
        )}
      </div>

      {/* how it was found */}
      <div className="rounded-xl bg-ink-800 p-3.5">
        <div className="text-sm text-ink-300">
          <b className="font-medium text-ink-100">{ALGORITHMS[run.algorithm].short}</b> checked <b className="tabular font-medium text-ink-100">{run.nodesVisited.toLocaleString()}</b> of {graph.vertexCount.toLocaleString()} intersections
          {" "}in {formatRuntime(run.algorithm === "astar" ? c.astarMs : c.dijkstraMs)}.
        </div>
        <div className="mt-1 text-xs text-ink-400">
          {ALGORITHMS[other.algorithm].short} finds the same cost after checking {other.nodesVisited.toLocaleString()} ({formatRuntime(other.algorithm === "astar" ? c.astarMs : c.dijkstraMs)}).
        </div>
        {!outcome.multiStop && (
          <Button size="sm" className="mt-3 w-full" icon={<Play size={13} fill="currentColor" />} onClick={() => dispatch({ type: "visualize", algorithm: run.algorithm, autoplay: true })}>
            Watch it search
          </Button>
        )}
      </div>

      <div className="flex gap-2 rounded-xl border border-[#fde293] bg-[#fef7e0] p-3 text-xs leading-relaxed text-[#594300]">
        <Info size={15} className="mt-0.5 shrink-0" />
        <span>
          Computed by CityRoute's own graph engine on OpenStreetMap roads: {walking ? "walking at 5 km/h, one-way rules ignored" : "speed limits or typical speeds, one-way streets respected"}.
          This is a simulation for learning, not live navigation: there is no traffic data.
        </span>
      </div>

      <button type="button" onClick={() => dispatch({ type: "closeDirections" })} className="flex items-center gap-1.5 text-sm font-medium text-accent hover:underline">
        <X size={15} /> Clear directions
      </button>
    </div>
  );
}
