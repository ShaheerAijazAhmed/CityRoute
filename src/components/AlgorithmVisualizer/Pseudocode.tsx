import { memo } from "react";
import { cx } from "../UI/primitives.tsx";

function PseudocodeImpl({ lines, active }: { lines: string[]; active: number | null }) {
  return (
    <pre className="overflow-x-auto rounded-xl bg-ink-800 p-3 font-mono text-[11.5px] leading-[1.7]">
      {lines.map((line, i) => (
        <div
          key={i}
          className={cx(
            "-mx-1.5 flex rounded px-1.5 transition-colors duration-150",
            i === active ? "bg-[#e8f0fe] text-accent font-medium" : "text-ink-400",
          )}
        >
          <span className="mr-3 w-4 shrink-0 select-none text-right text-ink-600">{i + 1}</span>
          <span className="whitespace-pre">{line}</span>
        </div>
      ))}
    </pre>
  );
}

export const Pseudocode = memo(PseudocodeImpl);
