import { useId, useRef, useState, type ReactNode } from "react";
import { Globe, LoaderCircle, Search, X } from "lucide-react";
import { usePlaceSearch, type SearchHit } from "../../hooks/usePlaceSearch.ts";
import { useAppState } from "../../state/AppState.tsx";
import { library } from "../../state/library.ts";
import type { Endpoint } from "../../types/location.ts";
import { CATEGORY_META } from "../../utils/categories.ts";
import { cx } from "../UI/primitives.tsx";

interface Props {
  value: Endpoint | null;
  onPick: (e: Endpoint | null) => void;
  placeholder: string;
  leading?: ReactNode;
  autoFocus?: boolean;
  /** Plain search box: show nothing once picked (the place card shows it). */
  clearAfterPick?: boolean;
}

/** Search box with offline place results and online address results. */
export function SearchField({ value, onPick, placeholder, leading, autoFocus, clearAfterPick }: Props) {
  const { city } = useAppState();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const { hits, loading } = usePlaceSearch(city, text, open);
  const usable = hits.filter((h) => h.endpoint);

  const pick = (h: SearchHit) => {
    if (!h.endpoint) return;
    library.addRecent(h.endpoint);
    onPick(h.endpoint);
    setText("");
    setOpen(false);
    input.current?.blur();
  };

  const shown = open ? text : clearAfterPick ? "" : value?.name ?? "";

  return (
    <div className="relative">
      <div className={cx("flex h-11 items-center gap-2.5 rounded-xl px-3 transition-colors", open ? "bg-white ring-1 ring-ink-700 shadow-sm" : "bg-ink-800 hover:bg-ink-750")}>
        <span className="shrink-0 text-ink-400">{leading ?? <Search size={17} />}</span>
        <input
          ref={input}
          role="combobox"
          aria-label={placeholder}
          aria-expanded={open}
          aria-controls={listId}
          autoFocus={autoFocus}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-ink-100 placeholder:text-ink-400 focus:outline-none"
          placeholder={placeholder}
          value={shown}
          onFocus={() => { setText(""); setOpen(true); setActive(0); }}
          onBlur={() => window.setTimeout(() => setOpen(false), 150)}
          onChange={(e) => { setText(e.target.value); setActive(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, usable.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter" && usable[active]) { e.preventDefault(); pick(usable[active]); }
            else if (e.key === "Escape") input.current?.blur();
          }}
        />
        {loading && <LoaderCircle size={15} className="animate-spin text-ink-400" />}
        {value && !clearAfterPick && !open && (
          <button type="button" aria-label="Clear" onClick={() => onPick(null)} className="rounded-md p-1 text-ink-400 hover:text-ink-100"><X size={15} /></button>
        )}
      </div>

      {open && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[50vh] animate-fade-in overflow-y-auto rounded-xl border border-ink-700 bg-white p-1 shadow-[0_4px_16px_rgba(60,64,67,.25)]">
          {!text && <li className="px-3 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-ink-500">Popular places</li>}
          {hits.length === 0 && !loading && <li className="px-3 py-5 text-center text-sm text-ink-400">No places match "{text}". Try another name or move closer to Karachi.</li>}
          {hits.map((h) => {
            const meta = h.place ? CATEGORY_META[h.place.category] : null;
            const Icon = meta?.icon ?? Globe;
            const i = usable.indexOf(h);
            return (
              <li
                key={h.key}
                role="option"
                aria-selected={i === active}
                aria-disabled={!h.endpoint}
                onMouseDown={(e) => { e.preventDefault(); pick(h); }}
                onMouseEnter={() => i >= 0 && setActive(i)}
                className={cx("flex items-center gap-3 rounded-lg px-2.5 py-2", h.endpoint ? "cursor-pointer" : "opacity-45", i === active && "bg-ink-800")}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: `${meta?.color ?? "#9aa3b8"}22`, color: meta?.color ?? "#9aa3b8" }}>
                  <Icon size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink-100">{h.name}</span>
                  <span className="block truncate text-xs text-ink-400">
                    {!h.endpoint ? "Outside the road map" : h.subtitle || meta?.label || "Address"}
                  </span>
                </span>
              </li>
            );
          })}
          {text.trim().length >= 3 && <li className="px-3 pb-1.5 pt-2 text-[10.5px] text-ink-500">Online results: Nominatim · © OpenStreetMap contributors</li>}
        </ul>
      )}
    </div>
  );
}
