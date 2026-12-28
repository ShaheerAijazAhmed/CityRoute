import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import { PRESETS, resolvePreset } from "../../data/cityData.ts";
import { useAppState } from "../../state/AppState.tsx";
import type { ShortestPathAlgorithm } from "../../types/algorithm.ts";
import { Button, Segmented, cx } from "./primitives.tsx";

/**
 * Run Demo: picks a preset route, plays the search on the map, then shows the
 * result and the explanation. For presenting the project.
 */
export function DemoMenu({ open, onClose, onStart }: { open: boolean; onClose: () => void; onStart?: () => void }) {
  const { city, dispatch } = useAppState();
  const [preset, setPreset] = useState(PRESETS[0].id);
  const [algorithm, setAlgorithm] = useState<ShortestPathAlgorithm>("dijkstra");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;

  const start = () => {
    const [from, to] = resolvePreset(city, PRESETS.find((p) => p.id === preset)!);
    dispatch({ type: "loadRoute", from, to });
    dispatch({ type: "visualize", algorithm, autoplay: true, demo: true });
    onStart?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[2000] grid animate-fade-in place-items-center bg-black/40 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Run demo" className="w-full max-w-sm animate-slide-up rounded-2xl bg-white p-5 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink-100">Run a demo</h2>
          <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-1.5 text-ink-400 hover:bg-ink-700"><X size={18} /></button>
        </div>
        <p className="mt-1 text-sm text-ink-400">Picks a route, plays the search on the map, then explains it.</p>
        <div className="mt-4 space-y-1">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={cx("flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm transition-colors", preset === p.id ? "bg-accent/15 text-ink-100" : "text-ink-300 hover:bg-ink-800")}
            >
              {p.label}
              <span className={cx("h-4 w-4 rounded-full border-2", preset === p.id ? "border-accent bg-accent shadow-[inset_0_0_0_3px_#fff]" : "border-ink-500")} />
            </button>
          ))}
        </div>
        <Segmented className="mt-4" value={algorithm} onChange={setAlgorithm} options={[{ value: "dijkstra", label: "Dijkstra" }, { value: "astar", label: "A*" }]} />
        <Button variant="primary" size="lg" className="mt-4 w-full" icon={<Play size={15} fill="currentColor" />} onClick={start}>Start</Button>
      </div>
    </div>
  );
}
