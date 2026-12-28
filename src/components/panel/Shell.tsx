import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "../UI/primitives.tsx";

interface Props {
  top: ReactNode;
  body: ReactNode | null;
  sheetKey: string;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** Wider panel (the DSA information page). */
  wide?: boolean;
}

/**
 * Desktop: one white panel floating on the map, right of the side rail,
 * with a tab on its edge to collapse it.
 * Phone: the top part floats at the top; the details live in a bottom sheet.
 */
export function Shell({ top, body, sheetKey, open, onOpen, wide }: Props) {
  const [full, setFull] = useState(false);
  const drag = useRef<number | null>(null);

  useEffect(() => setFull(false), [sheetKey]);
  useEffect(() => {
    document.documentElement.style.setProperty("--sheet-peek", body && open ? "40vh" : "0px");
  }, [body, open]);

  const width = wide ? "w-[560px]" : "w-[408px]";
  return (
    <>
      {/* desktop */}
      <div className={cx("pointer-events-none absolute bottom-3 left-[84px] top-3 z-[600] hidden md:block", width, !open && "-translate-x-[calc(100%+100px)]", "transition-transform duration-200")}>
        <div className={cx("pointer-events-auto flex max-h-full flex-col overflow-hidden rounded-2xl bg-white shadow-[0_2px_6px_rgba(60,64,67,.3),0_6px_20px_rgba(60,64,67,.15)]", !!body && "h-full")}>
          <div className="shrink-0 p-3">{top}</div>
          {body && (
            <div key={sheetKey} className="min-h-0 flex-1 animate-fade-in overflow-y-auto border-t border-ink-700 px-4 pb-5 pt-4">
              {body}
            </div>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={open ? "Collapse side panel" : "Expand side panel"}
        title={open ? "Collapse side panel" : "Expand side panel"}
        onClick={() => onOpen(!open)}
        className={cx(
          "absolute top-1/2 z-[600] hidden h-12 w-6 -translate-y-1/2 place-items-center rounded-r-lg border border-l-0 border-ink-700 bg-white text-ink-400 shadow-[2px_1px_4px_rgba(0,0,0,.15)] hover:text-ink-100 md:grid",
          open ? (wide ? "left-[644px]" : "left-[492px]") : "left-[72px]",
        )}
      >
        {open ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      </button>

      {/* phone */}
      {open && <div className="pointer-events-auto absolute inset-x-2 top-2 z-[600] rounded-2xl bg-white p-2 shadow-[0_2px_6px_rgba(60,64,67,.3)] md:hidden">{top}</div>}
      {body && open && (
        <div
          className={cx(
            "pointer-events-auto absolute inset-x-0 bottom-14 z-[600] flex flex-col rounded-t-2xl bg-white shadow-[0_-2px_12px_rgba(60,64,67,.25)] transition-[height] duration-300 md:hidden",
            full ? "h-[72vh]" : "h-[40vh]",
          )}
        >
          <button
            type="button"
            aria-label={full ? "Collapse details" : "Expand details"}
            className="flex w-full shrink-0 justify-center py-2.5"
            onClick={() => setFull((f) => !f)}
            onPointerDown={(e) => (drag.current = e.clientY)}
            onPointerUp={(e) => {
              if (drag.current == null) return;
              const dy = e.clientY - drag.current;
              if (dy < -30) setFull(true);
              if (dy > 30) setFull(false);
              drag.current = null;
            }}
          >
            <span className="h-1 w-9 rounded-full bg-ink-600" />
          </button>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{body}</div>
        </div>
      )}
    </>
  );
}
