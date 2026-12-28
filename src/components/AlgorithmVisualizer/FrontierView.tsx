import { memo } from "react";
import type { CityGraph } from "../../graph/CityGraph.ts";
import type { AlgorithmId, FrontierEntry } from "../../types/algorithm.ts";
import { cx } from "../UI/primitives.tsx";

const short = (s: string) => (s.length > 16 ? `${s.slice(0, 15)}…` : s);

/**
 * The real frontier structure at this step: the top three levels of the
 * min-heap array (as a tree), or the front of the BFS queue / top of the DFS stack.
 */
function FrontierViewImpl({ algorithm, top, size, graph }: { algorithm: AlgorithmId; top: FrontierEntry[]; size: number; graph: CityGraph }) {
  const name = (id: string) => short(graph.get(id)?.name ?? id);
  if (size === 0) return <p className="py-3 text-center text-sm text-ink-500">Empty</p>;

  if (algorithm === "bfs" || algorithm === "dfs") {
    return (
      <div>
        <div className="mb-2 text-xs text-ink-500">{algorithm === "bfs" ? "Front of the queue (next out first)" : "Top of the stack (next out first)"}</div>
        <ol className="space-y-1">
          {top.map((f, i) => (
            <li key={`${f.id}-${i}`} className={cx("rounded-lg px-2.5 py-1.5 text-sm", i === 0 ? "bg-frontier/15 text-amber-800" : "bg-ink-800 text-ink-300", f.stale && "line-through opacity-50")}>
              {name(f.id)}
            </li>
          ))}
        </ol>
        <div className="mt-2 text-xs text-ink-500">{size.toLocaleString()} in total</div>
      </div>
    );
  }

  const levels = [top.slice(0, 1), top.slice(1, 3), top.slice(3, 7)];
  return (
    <div>
      <div className="space-y-1.5">
        {levels.map((row, l) =>
          row.length ? (
            <div key={l} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${2 ** l}, minmax(0,1fr))` }}>
              {row.map((f, j) => (
                <div key={j} title={`${graph.get(f.id)?.name} · ${f.priority?.toFixed(2)}${f.stale ? " (stale)" : ""}`} className={cx("min-w-0 rounded-md px-1 py-1 text-center", l === 0 && !f.stale ? "bg-frontier/20" : "bg-ink-800", f.stale && "opacity-40")}>
                  <div className={cx("tabular font-mono text-[11px]", f.stale ? "text-ink-500 line-through" : "text-amber-700")}>{f.priority?.toFixed(1)}</div>
                  {l < 2 && <div className="truncate text-[10px] text-ink-400">{name(f.id)}</div>}
                </div>
              ))}
            </div>
          ) : null,
        )}
      </div>
      <div className="mt-2 text-xs text-ink-500">Min-heap · {size.toLocaleString()} entries · faded = stale (lazy deletion)</div>
    </div>
  );
}

export const FrontierView = memo(FrontierViewImpl);
