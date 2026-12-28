import { ArrowLeft, ArrowUpDown, Car, Footprints, Plus, X } from "lucide-react";
import { useAppState } from "../../state/AppState.tsx";
import { cx, Segmented } from "../UI/primitives.tsx";
import { SearchField } from "./SearchField.tsx";

const MAX_STOPS = 3;

/** Travel mode, start / stops / destination with swap, and the routing choices. */
export function DirectionsForm() {
  const { state, dispatch } = useAppState();
  const walking = state.travel === "walking";
  return (
    <div>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Close directions" title="Close directions" onClick={() => dispatch({ type: "closeDirections" })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-ink-800">
          <ArrowLeft size={19} />
        </button>
        <div role="radiogroup" aria-label="Travel mode" className="flex flex-1 justify-center gap-2">
          {([["driving", Car, "Driving"], ["walking", Footprints, "Walking"]] as const).map(([m, Icon, label]) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={state.travel === m}
              title={label}
              onClick={() => dispatch({ type: "setTravel", travel: m })}
              className={cx("flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium", state.travel === m ? "bg-[#e8f0fe] text-accent" : "text-ink-400 hover:bg-ink-800")}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </div>
        <span className="w-9" />
      </div>

      <div className="mt-2 flex items-center gap-1">
        <div className="relative min-w-0 flex-1 space-y-1.5 pl-9">
          {/* the dotted line linking the stops, like a route */}
          <span className="absolute bottom-5 left-[17px] top-5 border-l-2 border-dotted border-ink-600" aria-hidden />
          <SearchField
            value={state.from}
            onPick={(place) => dispatch({ type: "setFrom", place })}
            placeholder="Choose starting point"
            autoFocus={!state.from && !!state.to}
            leading={<span className="relative -ml-[29px] mr-2 block h-3.5 w-3.5 rounded-full border-[3px] border-start bg-white" />}
          />
          {state.stops.map((s, i) => (
            <div key={i} className="flex items-center gap-1">
              <div className="min-w-0 flex-1">
                <SearchField
                  value={s}
                  onPick={(place) => dispatch({ type: "setStop", index: i, place })}
                  placeholder={`Choose stop ${String.fromCharCode(66 + i)}`}
                  autoFocus={!s}
                  leading={<span className="relative -ml-[30px] mr-2 grid h-4 w-4 place-items-center rounded-full bg-ink-400 text-[9px] font-bold text-white">{String.fromCharCode(66 + i)}</span>}
                />
              </div>
              <button type="button" aria-label={`Remove stop ${String.fromCharCode(66 + i)}`} onClick={() => dispatch({ type: "removeStop", index: i })} className="grid h-8 w-8 place-items-center rounded-full text-ink-400 hover:bg-ink-800">
                <X size={16} />
              </button>
            </div>
          ))}
          <SearchField
            value={state.to}
            onPick={(place) => dispatch({ type: "setTo", place })}
            placeholder="Choose destination"
            autoFocus={!state.to && !!state.from}
            leading={<span className="relative -ml-[29px] mr-2 block h-3.5 w-3.5 rounded-full bg-goal ring-2 ring-white" />}
          />
        </div>
        <button type="button" aria-label="Swap start and destination" title="Reverse starting point and destination" onClick={() => dispatch({ type: "swap" })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-ink-800">
          <ArrowUpDown size={18} />
        </button>
      </div>

      {state.stops.length < MAX_STOPS && (
        <button type="button" onClick={() => dispatch({ type: "addStop" })} className="ml-8 mt-1.5 flex items-center gap-3 rounded-full px-2 py-1.5 text-sm text-ink-300 hover:bg-ink-800">
          <Plus size={17} className="text-ink-400" /> Add destination
        </button>
      )}

      <div className="mt-2 flex gap-2 pl-9 pr-10">
        {!walking && (
          <Segmented
            size="sm"
            className="flex-1"
            value={state.metric}
            onChange={(metric) => dispatch({ type: "setMetric", metric })}
            options={[{ value: "time", label: "Fastest" }, { value: "distance", label: "Shortest" }]}
          />
        )}
        <Segmented
          size="sm"
          className="flex-1"
          value={state.algorithm}
          onChange={(algorithm) => dispatch({ type: "setAlgorithm", algorithm })}
          options={[{ value: "astar", label: "A*" }, { value: "dijkstra", label: "Dijkstra" }]}
        />
      </div>
    </div>
  );
}
