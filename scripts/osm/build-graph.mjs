/**
 * Step 2 of the data pipeline: turn raw OSM data into the app's road graph.
 *
 *   node scripts/osm/build-graph.mjs karachi   ->  public/data/karachi.json
 *
 * 1. Intersections (nodes shared by 2+ roads, or road ends) become vertices.
 * 2. Each road is split at intersections into edges that keep their real shape.
 * 3. One-way streets become one directed edge; two-way roads become two.
 * 4. Only the largest strongly connected component is kept (Tarjan's algorithm),
 *    so every vertex can reach every other one.
 * 5. Places are snapped to their nearest vertex (spatial hash grid).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { CITY_BOUNDS } from "./cities.mjs";
import { CURATED_PLACES } from "./curated-places.mjs";

const city = process.argv[2] ?? "karachi";
const bounds = CITY_BOUNDS[city];
const roadsRaw = JSON.parse(readFileSync(`scripts/osm/raw/${city}-roads.json`, "utf8"));
const placesRaw = JSON.parse(readFileSync(`scripts/osm/raw/${city}-places.json`, "utf8"));

// ---------- helpers ----------
const R = 6371000;
const rad = (d) => (d * Math.PI) / 180;
function haversineM(a, b) {
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Google's encoded polyline format (precision 5) - compact road shapes. */
function encodePolyline(coords) {
  let out = "", pLat = 0, pLng = 0;
  const enc = (v) => {
    v = v < 0 ? ~(v << 1) : v << 1;
    let s = "";
    while (v >= 0x20) { s += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; }
    return s + String.fromCharCode(v + 63);
  };
  for (const [lat, lng] of coords) {
    const iLat = Math.round(lat * 1e5), iLng = Math.round(lng * 1e5);
    out += enc(iLat - pLat) + enc(iLng - pLng);
    pLat = iLat; pLng = iLng;
  }
  return out;
}

const CLASS_SPEED = { motorway: 80, trunk: 60, primary: 45, secondary: 38, tertiary: 30, motorway_link: 50, trunk_link: 40, primary_link: 35, secondary_link: 30, tertiary_link: 25 };
const CLASSES = ["motorway", "trunk", "primary", "secondary", "tertiary"];
const latin = (s) => s && /[A-Za-z]/.test(s) && !/[؀-ۿ]/.test(s); // skip Arabic-script (Urdu) names
const englishName = (t) => (latin(t["name:en"]) ? t["name:en"] : latin(t.name) ? t.name : latin(t.ref) ? t.ref : null);

// ---------- 1. find intersections ----------
const ways = roadsRaw.elements.filter((e) => e.type === "way" && e.geometry && e.nodes?.length >= 2);
const useCount = new Map();
for (const w of ways) {
  w.nodes.forEach((id, i) => {
    const bump = i === 0 || i === w.nodes.length - 1 ? 2 : 1; // ends always count as vertices
    useCount.set(id, (useCount.get(id) ?? 0) + bump);
  });
}
const isVertex = (id) => (useCount.get(id) ?? 0) >= 2;

// ---------- 2. split roads into edges ----------
const osmCoord = new Map();
const names = [], nameIdx = new Map();
const nameId = (n) => {
  if (!n) return -1;
  if (!nameIdx.has(n)) { nameIdx.set(n, names.length); names.push(n); }
  return nameIdx.get(n);
};

const segments = []; // { a, b, coords, len, speed, name, cls, oneway: 0 | 1 | -1 }
for (const w of ways) {
  const t = w.tags ?? {};
  const hw = t.highway;
  let oneway = t.oneway === "yes" || t.oneway === "1" || t.oneway === "true" ? 1 : t.oneway === "-1" ? -1 : 0;
  if (t.oneway === undefined && (hw === "motorway" || t.junction === "roundabout" || t.junction === "circular")) oneway = 1;
  const maxspeed = parseInt(t.maxspeed, 10);
  const speed = Number.isFinite(maxspeed) && maxspeed >= 10 && maxspeed <= 120 ? maxspeed : CLASS_SPEED[hw] ?? 30;
  const cls = CLASSES.findIndex((c) => hw.startsWith(c));
  const name = nameId(englishName(t));

  let start = 0;
  w.nodes.forEach((id, i) => osmCoord.set(id, [w.geometry[i].lat, w.geometry[i].lon]));
  for (let i = 1; i < w.nodes.length; i++) {
    if (isVertex(w.nodes[i]) || i === w.nodes.length - 1) {
      const coords = w.geometry.slice(start, i + 1).map((g) => [g.lat, g.lon]);
      let len = 0;
      for (let k = 1; k < coords.length; k++) len += haversineM(coords[k - 1], coords[k]);
      if (w.nodes[start] !== w.nodes[i] && len > 0) {
        segments.push({ a: w.nodes[start], b: w.nodes[i], coords, len, speed, name, cls, oneway });
      }
      start = i;
    }
  }
}

// ---------- 3. directed adjacency ----------
const ids = new Map(); // osm id -> dense index
const idOf = (osm) => { if (!ids.has(osm)) ids.set(osm, ids.size); return ids.get(osm); };
for (const s of segments) { s.ia = idOf(s.a); s.ib = idOf(s.b); }
const n = ids.size;
const out = Array.from({ length: n }, () => []);
for (const s of segments) {
  if (s.oneway >= 0) out[s.ia].push(s.ib);
  if (s.oneway <= 0) out[s.ib].push(s.ia);
}

// ---------- 4. largest strongly connected component (iterative Tarjan) ----------
const index = new Int32Array(n).fill(-1), low = new Int32Array(n), onStack = new Uint8Array(n), comp = new Int32Array(n).fill(-1);
const stack = [];
let counter = 0, compCount = 0;
for (let root = 0; root < n; root++) {
  if (index[root] !== -1) continue;
  const work = [[root, 0]];
  while (work.length) {
    const frame = work[work.length - 1];
    const [v, pi] = frame;
    if (pi === 0) { index[v] = low[v] = counter++; stack.push(v); onStack[v] = 1; }
    if (pi < out[v].length) {
      frame[1]++;
      const w = out[v][pi];
      if (index[w] === -1) work.push([w, 0]);
      else if (onStack[w]) low[v] = Math.min(low[v], index[w]);
    } else {
      work.pop();
      if (work.length) { const p = work[work.length - 1][0]; low[p] = Math.min(low[p], low[v]); }
      if (low[v] === index[v]) {
        let w;
        do { w = stack.pop(); onStack[w] = 0; comp[w] = compCount; } while (w !== v);
        compCount++;
      }
    }
  }
}
const sizes = new Map();
for (let i = 0; i < n; i++) sizes.set(comp[i], (sizes.get(comp[i]) ?? 0) + 1);
const bigComp = [...sizes.entries()].sort((a, b) => b[1] - a[1])[0][0];

// renumber kept vertices
const keep = new Int32Array(n).fill(-1);
const vertices = [];
const osmById = [...ids.keys()];
for (let i = 0; i < n; i++) if (comp[i] === bigComp) { keep[i] = vertices.length; vertices.push(osmCoord.get(osmById[i])); }

const roads = [];
for (const s of segments) {
  const a = keep[s.ia], b = keep[s.ib];
  if (a < 0 || b < 0) continue;
  // stored as [from, to, lengthM, speedKmh, nameIdx, classIdx, oneway(1=from->to only)]
  if (s.oneway === -1) roads.push({ r: [b, a, Math.max(1, Math.round(s.len)), s.speed, s.name, s.cls, 1], g: encodePolyline([...s.coords].reverse()) });
  else roads.push({ r: [a, b, Math.max(1, Math.round(s.len)), s.speed, s.name, s.cls, s.oneway === 1 ? 1 : 0], g: encodePolyline(s.coords) });
}

// ---------- 5. places, snapped with a spatial hash grid ----------
const CELL = 0.005; // ~500 m
const grid = new Map();
const cellKey = (lat, lng) => `${Math.floor(lat / CELL)}:${Math.floor(lng / CELL)}`;
vertices.forEach((v, i) => {
  const k = cellKey(v[0], v[1]);
  if (!grid.has(k)) grid.set(k, []);
  grid.get(k).push(i);
});
function nearestVertex(lat, lng, maxM = 1500) {
  let best = -1, bestD = Infinity;
  const cy = Math.floor(lat / CELL), cx = Math.floor(lng / CELL);
  for (let r = 0; r <= 3; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dy), Math.abs(dx)) !== r) continue;
      for (const i of grid.get(`${cy + dy}:${cx + dx}`) ?? []) {
        const d = haversineM([lat, lng], vertices[i]);
        if (d < bestD) { bestD = d; best = i; }
      }
    }
    if (best >= 0 && bestD < r * CELL * 111000) break;
  }
  return bestD <= maxM ? [best, Math.round(bestD)] : null;
}

function categorize(t) {
  if (t.aeroway || t.railway === "station" || ["bus_station", "ferry_terminal"].includes(t.amenity)) return "transport";
  if (["university", "college"].includes(t.amenity)) return "education";
  if (t.amenity === "hospital") return "health";
  if (t.shop === "mall") return "shopping";
  if (t.leisure) return "park";
  if (t.tourism === "hotel") return "hotel";
  if (t.amenity === "place_of_worship") return "worship";
  if (t.place) return "area";
  return "landmark";
}

const places = [];
const seen = new Set();
const addPlace = (p) => {
  const key = p.name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (seen.has(key)) return;
  const snap = nearestVertex(p.lat, p.lng);
  if (!snap) return;
  seen.add(key);
  places.push({ ...p, node: snap[0], snapM: snap[1] });
};

// curated places first, so key landmarks keep clean names and descriptions
for (const c of CURATED_PLACES) addPlace(c);
for (const e of placesRaw.elements) {
  const t = e.tags ?? {};
  const name = englishName({ "name:en": t["name:en"], name: t.name });
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  if (!name || lat == null || name.length > 60) continue;
  addPlace({ id: `osm-${e.type[0]}${e.id}`, name, lat, lng, category: categorize(t), description: "" });
}

// ---------- write ----------
mkdirSync("public/data", { recursive: true });
const data = {
  city: bounds.name,
  bounds: [bounds.south, bounds.west, bounds.north, bounds.east],
  attribution: "© OpenStreetMap contributors (ODbL)",
  generated: new Date().toISOString().slice(0, 10),
  vertices: vertices.flatMap(([lat, lng]) => [Math.round(lat * 1e5), Math.round(lng * 1e5)]),
  roads: roads.map((x) => x.r),
  shapes: roads.map((x) => x.g),
  names,
  places: places.map((p) => [p.id, p.name, Math.round(p.lat * 1e5), Math.round(p.lng * 1e5), p.category, p.node, p.snapM, p.description]),
};
const file = `public/data/${city}.json`;
writeFileSync(file, JSON.stringify(data));

const directed = roads.reduce((s, x) => s + (x.r[6] ? 1 : 2), 0);
const oneways = roads.filter((x) => x.r[6]).length;
console.log(`${bounds.name}: ${segments.length} raw segments, ${n} raw vertices, ${compCount} SCCs`);
console.log(`kept: ${vertices.length} vertices, ${roads.length} roads (${oneways} one-way), ${directed} directed edges, ${places.length} places`);
console.log(`wrote ${file} (${(JSON.stringify(data).length / 1024 / 1024).toFixed(2)} MB)`);
