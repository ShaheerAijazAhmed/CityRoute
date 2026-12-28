import { Bookmark, BookOpen, Clock, Compass, Network, Navigation } from "lucide-react";
import type { Mode } from "../../state/AppState.tsx";
import { LogoMark } from "../UI/Logo.tsx";
import { cx } from "../UI/primitives.tsx";

const ITEMS: { mode: Mode; label: string; icon: typeof Compass }[] = [
  { mode: "explore", label: "Explore", icon: Compass },
  { mode: "saved", label: "Saved", icon: Bookmark },
  { mode: "recent", label: "Recent", icon: Clock },
  { mode: "directions", label: "Directions", icon: Navigation },
  { mode: "visualize", label: "Visualizer", icon: Network },
  { mode: "learn", label: "DSA info", icon: BookOpen },
];

/** Narrow white rail on the left (desktop) or a bottom bar (phone). */
export function Sidebar({ mode, onPick }: { mode: Mode; onPick: (m: Mode) => void }) {
  return (
    <nav
      aria-label="Main"
      className="absolute z-[700] flex bg-white max-md:inset-x-0 max-md:bottom-0 max-md:h-14 max-md:justify-around max-md:border-t max-md:border-ink-700 md:inset-y-0 md:left-0 md:w-[72px] md:flex-col md:items-center md:gap-1 md:border-r md:border-ink-700 md:pt-3 safe-bottom"
    >
      <div className="mb-3 hidden md:block"><LogoMark size={32} /></div>
      {ITEMS.map(({ mode: m, label, icon: Icon }) => {
        const on = mode === m;
        return (
          <button
            key={m}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => onPick(m)}
            className="group flex flex-col items-center gap-0.5 px-0.5 py-1.5 text-[11px] font-medium text-ink-300 max-md:min-w-0 max-md:flex-1 max-md:text-[10px] md:w-full"
          >
            <span className={cx("grid h-8 w-12 place-items-center rounded-full transition-all duration-200 md:w-14", on ? "bg-[#d3e3fd] text-[#041e49] shadow-[0_1px_2px_rgba(26,115,232,.25)]" : "group-hover:bg-ink-800")}>
              <Icon size={19} />
            </span>
            <span className={cx("max-w-full whitespace-nowrap", on && "text-[#041e49]")}>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
