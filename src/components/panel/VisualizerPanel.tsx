import { useEffect, useState } from "react";
import { ArrowLeft, CircleCheck, Pause, Play, RotateCcw, StepBack, StepForward } from "lucide-react";
import { ALGORITHMS } from "../../algorithms/index.ts";
import { CONCEPT_BY_ALGORITHM, EXPLANATION_STEPS } from "../../data/dsaContent.ts";
import type { Visualizer } from "../../hooks/useVisualizer.ts";
import { useAppState } from "../../state/AppState.tsx";
import type { AlgorithmId } from "../../types/algorithm.ts";
import { formatDistance, formatDuration, formatRuntime } from "../../utils/formatDistance.ts";
import { describeStep } from "../../utils/stepText.ts";
import { FrontierView } from "../AlgorithmVisualizer/FrontierView.tsx";
import { Pseudocode } from "../AlgorithmVisualizer/Pseudocode.tsx";
import { Segmented, Toggle, cx } from "../UI/primitives.tsx";

const TABS: AlgorithmId[] = ["dijkstra", "astar", "bfs", "dfs"];
const SPEEDS = [
  { label: "Slow", factor: 0.15 },
  { label: "Normal", factor: 1 },
  { label: "Fast", factor: 5 },
];

export function VisualizerHeader({ viz }: { viz: Visualizer }) {
  const { state, dispatch } = useAppState();
  return (
    <div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Back to route" onClick={() => dispatch({ type: "exitVisualize" })} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-400 hover:bg-ink-800">
          <ArrowLeft size={19} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-[16px] font-medium text-ink-100">Algorithm visualizer</div>
          <div className="truncate text-xs text-ink-400">{state.from?.name} → {state.to?.name}</div>
        </div>
      </div>
      <Segmented
        size="sm"
        className="mt-2.5"
        value={viz.algorithm}
        onChange={(a) => {
          viz.setAlgorithm(a);
          if (a === "dijkstra" || a === "astar") dispatch({ type: "setAlgorithm", algorithm: a });
        }}
        options={TABS.map((id) => ({ value: id, label: ALGORITHMS[id].short }))}
      />
    </div>
  );
}

export function VisualizerBody({ viz, showGraph, onShowGraph }: { viz: Visualizer; showGraph: boolean; onShowGraph: (on: boolean) => void }) {
  const { state, dispatch } = useAppState();
  const [tab, setTab] = useState<"queue" | "how">("queue");
  const { player, steps, run, algorithm } = viz;
  const step = steps[player.index];
  const info = ALGORITHMS[algorithm];
  const base = Math.max(20, Math.round(steps.length / 12));
  const pct = steps.length > 1 ? (player.index / (steps.length - 1)) * 100 : 0;
  const isHeap = algorithm === "dijkstra" || algorithm === "astar";
  const done = viz.finished || (player.atEnd && steps.length > 0);

  // the demo ends by opening the explanation
  useEffect(() => {
    if (viz.finished && viz.isDemo) setTab("how");
  }, [viz.finished, viz.isDemo]);

  if (!run) return <p className="text-sm text-ink-400">Choose a start and destination first.</p>;

  return (
    <div className="space-y-4">
      {/* player */}
      <div>
        <div className="flex items-center gap-1">
          <IconBtn label="Reset" onClick={() => { player.pause(); player.seek(0); }}><RotateCcw size={17} /></IconBtn>
          <IconBtn label="Step back" onClick={() => player.step(-1)}><StepBack size={17} /></IconBtn>
          <button
            type="button"
            aria-label={player.playing ? "Pause" : "Play"}
            onClick={player.playing ? player.pause : player.play}
            className="mx-1 grid h-11 w-11 place-items-center rounded-full bg-accent text-white transition-transform hover:bg-accent-strong active:scale-95"
          >
            {player.playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
          </button>
          <IconBtn label="Step forward" onClick={() => player.step(1)}><StepForward size={17} /></IconBtn>
          <div className="ml-auto flex rounded-lg bg-ink-800 p-0.5">
            {SPEEDS.map((s) => {
              const v = Math.max(1, Math.round(base * s.factor));
              return (
                <button key={s.label} type="button" onClick={() => player.setSpeed(v)} className={cx("rounded-md px-2 py-1 text-xs", player.speed === v ? "bg-ink-600 text-ink-100" : "text-ink-400 hover:text-ink-200")}>
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>
        <input
          type="range"
          min={0}
          max={player.last}
          value={player.index}
          onChange={(e) => player.seek(Number(e.target.value))}
          aria-label="Step"
          className="mt-3 h-1.5 w-full cursor-pointer appearance-none rounded-full"
          style={{ background: `linear-gradient(90deg,#1a73e8 ${pct}%,#dadce0 ${pct}%)` }}
        />
        <div className="tabular mt-1 text-right text-xs text-ink-500">step {(player.index + 1).toLocaleString()} of {steps.length.toLocaleString()}</div>
      </div>

      {/* what is happening */}
      {done && run.found ? (
        <div className="flex gap-3 rounded-xl bg-[#e8f0fe] p-3.5">
          <CircleCheck size={20} className="mt-0.5 shrink-0 text-route" />
          <div className="text-sm text-ink-200">
            <b className="text-ink-100">{formatDuration(run.timeMin)} · {formatDistance(run.distanceKm)}</b>
            <div className="mt-0.5 text-ink-400">
              {info.short} settled {run.nodesVisited.toLocaleString()} of {viz.graph.vertexCount.toLocaleString()} intersections.
              {!info.optimal && " This route is valid but not guaranteed shortest."}
            </div>
            <button type="button" onClick={() => dispatch({ type: "exitVisualize" })} className="mt-2 text-sm font-medium text-accent hover:underline">Back to route</button>
          </div>
        </div>
      ) : (
        <p className="min-h-[44px] text-sm leading-relaxed text-ink-200">{describeStep(step, viz.graph, algorithm, state.metric)}</p>
      )}

      <div className="grid grid-cols-4 gap-1.5">
        <Count label="Visited" value={step?.visited ?? 0} color="#9334e6" />
        <Count label={isHeap ? "In heap" : algorithm === "bfs" ? "Queue" : "Stack"} value={step?.frontierSize ?? 0} color="#f29900" />
        <Count label="Edges" value={step?.edges ?? 0} color="#188038" />
        <div className="rounded-xl bg-ink-800 px-2.5 py-2">
          <div className="text-[11px] text-ink-400">Run time</div>
          <div className="tabular text-[15px] font-medium text-ink-100">{formatRuntime(viz.runMs)}</div>
        </div>
      </div>
      <div className="text-xs text-ink-400">
        Current node: <b className="font-mono font-medium text-ink-300">{step?.node ? `#${step.node}` : "-"}</b> {step?.node && <span className="text-ink-400">{viz.graph.get(step.node)?.name}</span>}
      </div>

      {/* pseudocode: the highlighted line is the one the recorded step executed */}
      <Pseudocode lines={info.pseudocode} active={step?.line ?? null} />

      {/* details */}
      <div>
        <Segmented size="sm" value={tab} onChange={setTab} options={[{ value: "queue", label: isHeap ? "Priority queue" : algorithm === "bfs" ? "Queue" : "Stack" }, { value: "how", label: "How it works" }]} />
        <div className="mt-3">
          {tab === "queue" && <FrontierView algorithm={algorithm} top={step?.top ?? []} size={step?.frontierSize ?? 0} graph={viz.graph} />}
          {tab === "how" && (
            <div className="space-y-3 text-sm leading-relaxed text-ink-300">
              <p>{CONCEPT_BY_ALGORITHM[algorithm].what}</p>
              <ol className="space-y-2">
                {EXPLANATION_STEPS[algorithm].map((s, i) => (
                  <li key={i} className="flex gap-2.5"><span className="tabular grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent/15 text-[11px] font-semibold text-accent">{i + 1}</span>{s}</li>
                ))}
              </ol>
              <p className="font-mono text-xs text-ink-500">Time {CONCEPT_BY_ALGORITHM[algorithm].time}</p>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-400">
        <Key c="#ffffff" ring="#1a73e8" t="Current" />
        <Key c="#f29900" t="In queue" />
        <Key c="#9334e6" t="Visited" />
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-[#188038]" />Relaxed</span>
        <span className="flex items-center gap-1.5"><span className="h-1 w-4 rounded bg-[#1a73e8]" />Shortest path</span>
      </div>
      <Toggle checked={showGraph} onChange={() => onShowGraph(!showGraph)} label={`Show the whole road graph (${viz.graph.vertexCount.toLocaleString()} nodes, ${viz.graph.edgeCount.toLocaleString()} edges)`} />
    </div>
  );
}

const IconBtn = ({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="grid h-9 w-9 place-items-center rounded-full text-ink-300 hover:bg-ink-800 hover:text-ink-100">{children}</button>
);

const Count = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <div className="rounded-xl bg-ink-800 px-2.5 py-2">
    <div className="flex items-center gap-1.5 text-[11px] text-ink-400"><span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />{label}</div>
    <div className="tabular text-[15px] font-medium text-ink-100">{value.toLocaleString()}</div>
  </div>
);

const Key = ({ c, t, ring }: { c: string; t: string; ring?: string }) => (
  <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} />{t}</span>
);
