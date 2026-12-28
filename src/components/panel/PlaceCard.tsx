import { Bookmark, BookmarkCheck, Navigation, Network, PlayCircle, X } from "lucide-react";
import { useAppState } from "../../state/AppState.tsx";
import { library, useLibrary } from "../../state/library.ts";
import type { Endpoint } from "../../types/location.ts";
import { CATEGORY_META, FALLBACK_CATEGORY } from "../../utils/categories.ts";
import { formatDistance } from "../../utils/formatDistance.ts";

/** Round action button with a label underneath, as in Maps place cards. */
function Action({ label, icon, onClick, primary }: { label: string; icon: React.ReactNode; onClick: () => void; primary?: boolean }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1 text-xs font-medium text-accent">
      <span className={primary ? "grid h-10 w-10 place-items-center rounded-full bg-accent text-white" : "grid h-10 w-10 place-items-center rounded-full border border-ink-700 bg-white hover:bg-[#f6fafe]"}>{icon}</span>
      {label}
    </button>
  );
}

/** Details of a selected place: actions, and how it joins the road graph. */
export function PlaceCard({ place }: { place: Endpoint }) {
  const { city, dispatch } = useAppState();
  useLibrary(); // re-render when the saved list changes
  const p = place.placeId ? city.placeById.get(place.placeId) : undefined;
  const meta = p ? CATEGORY_META[p.category] : FALLBACK_CATEGORY;
  const junction = city.graph.get(place.node);
  const saved = library.isSaved(place);
  const roads = city.graph.neighbors(place.node);

  return (
    <div>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-normal leading-snug text-ink-100">{place.name}</h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-sm text-ink-400">
            <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
            {p ? meta.label : place.subtitle || "Dropped pin"}
          </p>
        </div>
        <button type="button" aria-label="Close place" onClick={() => dispatch({ type: "select", place: null })} className="rounded-full p-1.5 text-ink-400 hover:bg-ink-800">
          <X size={18} />
        </button>
      </div>

      <div className="mt-4 flex justify-around border-b border-ink-700 pb-4">
        <Action primary label="Directions" icon={<Navigation size={17} />} onClick={() => dispatch({ type: "directions", to: place })} />
        <Action label="Start" icon={<PlayCircle size={18} />} onClick={() => dispatch({ type: "directions", from: place })} />
        <Action label={saved ? "Saved" : "Save"} icon={saved ? <BookmarkCheck size={18} /> : <Bookmark size={18} />} onClick={() => library.toggleSaved(place)} />
      </div>

      {p?.description && <p className="mt-4 text-sm leading-relaxed text-ink-300">{p.description}</p>}
      {!p && place.subtitle && <p className="mt-4 text-sm leading-relaxed text-ink-300">{place.subtitle}</p>}

      <div className="mt-4 space-y-2 text-sm text-ink-300">
        <div className="text-xs text-ink-400">
          {place.lat.toFixed(5)}, {place.lng.toFixed(5)}
        </div>
        {junction && (
          <div className="rounded-xl bg-ink-800 p-3">
            <div className="flex items-center gap-2 text-[13px] font-medium text-ink-100">
              <Network size={15} className="text-accent" /> In the road graph
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-400">
              Snapped to node <b className="font-mono font-medium text-ink-300">#{junction.id}</b> ({junction.name}){place.snapM > 0 && `, ${formatDistance(place.snapM / 1000)} away`}.
              {" "}It connects to {roads.length} {roads.length === 1 ? "road" : "roads"}:
            </p>
            <ul className="mt-1.5 space-y-0.5 text-xs text-ink-300">
              {roads.slice(0, 5).map((e, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span className="truncate">→ #{e.to} {e.road || "unnamed road"}</span>
                  <span className="tabular shrink-0 text-ink-400">{formatDistance(e.distanceKm)} · {e.timeMin.toFixed(1)} min</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
