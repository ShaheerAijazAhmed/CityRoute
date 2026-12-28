import { useState, type ReactNode } from "react";
import { ArrowRight, Bookmark, Briefcase, Clock, History, Home, LoaderCircle, MapPin, Pencil, Trash2, X } from "lucide-react";
import { PRESETS, resolvePreset } from "../../data/cityData.ts";
import { useAppState } from "../../state/AppState.tsx";
import { library, useLibrary } from "../../state/library.ts";
import type { Endpoint } from "../../types/location.ts";
import { CATEGORY_META, CHIPS } from "../../utils/categories.ts";
import { formatDistance } from "../../utils/formatDistance.ts";
import { haversineKm } from "../../utils/haversine.ts";
import { cx } from "../UI/primitives.tsx";
import { SearchField } from "./SearchField.tsx";

export interface Nearby {
  chip: string;
  label: string;
  loading: boolean;
  error: string | null;
  hits: Endpoint[];
  center: { lat: number; lng: number };
}

const H = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-1.5 mt-5 flex items-center justify-between first:mt-0">
    <h3 className="text-[14px] font-medium text-ink-100">{children}</h3>
    {right}
  </div>
);

const SmallBtn = ({ onClick, children, label }: { onClick: () => void; children: ReactNode; label?: string }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="rounded-full px-2 py-1 text-xs font-medium text-accent hover:bg-[#f6fafe]">
    {children}
  </button>
);

/** One place in a list: icon, name, subtitle, optional trailing buttons. */
function Row({ icon, title, subtitle, onClick, trailing }: { icon: ReactNode; title: string; subtitle?: string; onClick: () => void; trailing?: ReactNode }) {
  return (
    <div className="group -mx-2 flex items-center rounded-lg hover:bg-ink-800">
      <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2 text-left">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-800 text-ink-400 group-hover:bg-white">{icon}</span>
        <span className="min-w-0">
          <span className="block truncate text-sm text-ink-100">{title}</span>
          {subtitle && <span className="block truncate text-xs text-ink-400">{subtitle}</span>}
        </span>
      </button>
      {trailing && <div className="flex shrink-0 pr-1">{trailing}</div>}
    </div>
  );
}

/** Home or Work: go there, or pick / change / remove the place. */
function Shortcut({ kind, place }: { kind: "home" | "work"; place: Endpoint | null }) {
  const { dispatch } = useAppState();
  const [editing, setEditing] = useState(false);
  const label = kind === "home" ? "Home" : "Work";
  const set = kind === "home" ? library.setHome : library.setWork;
  if (editing) {
    return (
      <div className="flex items-center gap-2 py-1">
        <div className="flex-1">
          <SearchField value={null} clearAfterPick autoFocus placeholder={`Set ${label.toLowerCase()} address`} onPick={(p) => { if (p) set({ ...p, subtitle: p.subtitle ?? p.name }); setEditing(false); }} />
        </div>
        <SmallBtn onClick={() => setEditing(false)} label="Cancel"><X size={15} /></SmallBtn>
      </div>
    );
  }
  return (
    <Row
      icon={kind === "home" ? <Home size={17} /> : <Briefcase size={17} />}
      title={label}
      subtitle={place ? place.name : "Set location"}
      onClick={() => (place ? dispatch({ type: "directions", to: place }) : setEditing(true))}
      trailing={
        place && (
          <>
            <SmallBtn onClick={() => setEditing(true)} label={`Change ${label}`}><Pencil size={14} /></SmallBtn>
            <SmallBtn onClick={() => set(null)} label={`Remove ${label}`}><Trash2 size={14} /></SmallBtn>
          </>
        )
      }
    />
  );
}

/** The Explore page when nothing is selected: shortcuts, categories, sample routes. */
export function ExploreHome({ onChip }: { onChip: (id: string) => void }) {
  const { city, dispatch } = useAppState();
  const lib = useLibrary();
  const stats = [
    { n: city.graph.vertexCount, label: "Intersections" },
    { n: city.graph.edgeCount, label: "Road segments" },
    { n: city.places.length, label: "Places" },
  ];
  return (
    <div>
      <div className="rounded-2xl border border-[#d2e3fc] bg-gradient-to-br from-[#e8f0fe] via-[#f3f7fe] to-white p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">Karachi road graph</span>
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-medium text-ink-400">OpenStreetMap</span>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {stats.map((s) => (
            <div key={s.label}>
              <div className="tabular text-[19px] font-semibold leading-tight tracking-tight text-ink-100">{s.n.toLocaleString("en-US")}</div>
              <div className="text-[11px] text-ink-400">{s.label}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] leading-snug text-ink-400">Every route is found by our own Dijkstra and A* on this graph. No routing service is used.</p>
      </div>

      <H>Your places</H>
      <Shortcut kind="home" place={lib.home} />
      <Shortcut kind="work" place={lib.work} />

      <H>Explore nearby</H>
      <div className="grid grid-cols-4 gap-1">
        {CHIPS.map((c) => (
          <button key={c.id} type="button" onClick={() => onChip(c.id)} className="flex flex-col items-center gap-1 rounded-lg py-2 text-[11.5px] text-ink-300 hover:bg-ink-800">
            <span className="grid h-10 w-10 place-items-center rounded-full border border-ink-700 text-accent"><c.icon size={18} /></span>
            {c.label}
          </button>
        ))}
      </div>

      {lib.recent.length > 0 && (
        <>
          <H right={<SmallBtn onClick={() => dispatch({ type: "setMode", mode: "recent" })}>See all</SmallBtn>}>Recent</H>
          {lib.recent.slice(0, 3).map((p, i) => (
            <Row key={i} icon={<Clock size={16} />} title={p.name} subtitle={p.subtitle} onClick={() => dispatch({ type: "select", place: p })} />
          ))}
        </>
      )}

      <H>Try a route</H>
      {PRESETS.filter((p) => p.id !== "random").map((p) => (
        <Row
          key={p.id}
          icon={<ArrowRight size={16} />}
          title={p.label}
          subtitle="Find it with our own Dijkstra / A*"
          onClick={() => {
            const [from, to] = resolvePreset(city, p);
            dispatch({ type: "loadRoute", from, to });
          }}
        />
      ))}
    </div>
  );
}

/** Results of a "search nearby" chip, closest first. */
export function NearbyList({ nearby, onClose, onPick }: { nearby: Nearby; onClose: () => void; onPick: (e: Endpoint) => void }) {
  const chip = CHIPS.find((c) => c.id === nearby.chip);
  const Icon = chip?.icon ?? MapPin;
  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-[16px] font-medium text-ink-100">{nearby.label} nearby</h2>
        <button type="button" aria-label="Close results" onClick={onClose} className="rounded-full p-1.5 text-ink-400 hover:bg-ink-800"><X size={18} /></button>
      </div>
      {nearby.loading && (
        <div className="flex items-center gap-2 py-6 text-sm text-ink-400"><LoaderCircle size={16} className="animate-spin" />Searching OpenStreetMap…</div>
      )}
      {nearby.error && <p role="alert" className="py-4 text-sm text-red-700">{nearby.error}</p>}
      {!nearby.loading && !nearby.error && nearby.hits.length === 0 && <p className="py-4 text-sm text-ink-400">Nothing found in this part of the map. Move the map and try again.</p>}
      <div className="mt-2">
        {nearby.hits.map((h, i) => (
          <Row
            key={i}
            icon={<Icon size={16} />}
            title={h.name}
            subtitle={`${formatDistance(haversineKm(nearby.center, h))} · ${h.subtitle ?? ""}`}
            onClick={() => onPick(h)}
          />
        ))}
      </div>
      {chip?.query && <p className="mt-3 text-[11px] text-ink-500">Results from Nominatim · © OpenStreetMap contributors</p>}
    </div>
  );
}

export function SavedView() {
  const { dispatch, city } = useAppState();
  const lib = useLibrary();
  return (
    <div>
      <H>Home and work</H>
      <Shortcut kind="home" place={lib.home} />
      <Shortcut kind="work" place={lib.work} />
      <H>Saved places</H>
      {lib.saved.length === 0 && <p className="py-2 text-sm text-ink-400">Select a place and press Save to keep it here.</p>}
      {lib.saved.map((p, i) => {
        const cat = p.placeId ? city.placeById.get(p.placeId)?.category : undefined;
        const Icon = cat ? CATEGORY_META[cat].icon : Bookmark;
        return (
          <Row
            key={i}
            icon={<Icon size={16} />}
            title={p.name}
            subtitle={p.subtitle}
            onClick={() => dispatch({ type: "select", place: p })}
            trailing={<SmallBtn onClick={() => library.toggleSaved(p)} label={`Remove ${p.name}`}><Trash2 size={14} /></SmallBtn>}
          />
        );
      })}
    </div>
  );
}

export function RecentView() {
  const { dispatch } = useAppState();
  const lib = useLibrary();
  return (
    <div>
      <H right={lib.history.length > 0 && <SmallBtn onClick={library.clearHistory}>Clear</SmallBtn>}>Route history</H>
      {lib.history.length === 0 && <p className="py-2 text-sm text-ink-400">Routes you look up appear here.</p>}
      {lib.history.map((r, i) => (
        <Row
          key={i}
          icon={<History size={16} />}
          title={`${r.from.name} → ${r.to.name}`}
          subtitle={`${r.mode === "walking" ? "Walking" : "Driving"} · ${new Date(r.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`}
          onClick={() => {
            dispatch({ type: "setTravel", travel: r.mode });
            dispatch({ type: "loadRoute", from: r.from, to: r.to });
          }}
        />
      ))}
      <H right={lib.recent.length > 0 && <SmallBtn onClick={library.clearRecent}>Clear</SmallBtn>}>Recent searches</H>
      {lib.recent.length === 0 && <p className="py-2 text-sm text-ink-400">Places you search for appear here.</p>}
      {lib.recent.map((p, i) => (
        <Row key={i} icon={<Clock size={16} />} title={p.name} subtitle={p.subtitle} onClick={() => dispatch({ type: "select", place: p })} />
      ))}
    </div>
  );
}

export const tabTitle = (t: string) => <h2 className={cx("px-1 py-1.5 text-[18px] font-normal text-ink-100")}>{t}</h2>;
