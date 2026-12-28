/**
 * Algorithm tests. Run with: npm test
 *
 * 1. A small hand-made graph: every pair is checked against brute-force Floyd-Warshall.
 * 2. The real OpenStreetMap Karachi graph (10,000+ intersections, one-way streets):
 *    random pairs are checked against a simple O(V²) Dijkstra with no heap.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { CityGraph } from "../src/graph/CityGraph.ts";
import { MinHeap } from "../src/algorithms/priorityQueue.ts";
import { Queue, Stack } from "../src/algorithms/linearStructures.ts";
import { dijkstra, weightOf } from "../src/algorithms/dijkstra.ts";
import { astar } from "../src/algorithms/astar.ts";
import { bfs } from "../src/algorithms/bfs.ts";
import { dfs } from "../src/algorithms/dfs.ts";
import { kShortestPaths, routeAlternatives } from "../src/algorithms/kShortestPaths.ts";
import { reconstructPath, describePath, pathShape } from "../src/algorithms/pathReconstruction.ts";
import { buildCity, type RawCityFile } from "../src/data/cityData.ts";
import { SpatialGrid } from "../src/graph/SpatialGrid.ts";
import { haversineKm } from "../src/utils/haversine.ts";
import { decodePolyline } from "../src/utils/polyline.ts";
import type { WeightMetric } from "../src/types/graph.ts";
import { buildSmallGraph } from "./fixtures/smallGraph.ts";

let passed = 0;
let failed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ok   ${name}`);
  } catch (err) {
    failed++;
    console.log(`  FAIL ${name}\n       ${(err as Error).message}`);
  }
}

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

function assertValidPath(graph: CityGraph, path: string[], start: string, goal: string) {
  assert.equal(path[0], start);
  assert.equal(path[path.length - 1], goal);
  assert.equal(new Set(path).size, path.length, "path repeats a node");
  for (let i = 0; i + 1 < path.length; i++) assert.ok(graph.edgeBetween(path[i], path[i + 1]), `no road ${path[i]} -> ${path[i + 1]}`);
}

function pathWeight(graph: CityGraph, path: string[], metric: WeightMetric) {
  let sum = 0;
  for (let i = 0; i + 1 < path.length; i++) sum += weightOf(graph.edgeBetween(path[i], path[i + 1], metric)!, metric);
  return sum;
}

/** Textbook O(V²) Dijkstra: no heap, just scan for the closest unvisited node. */
function slowDijkstra(graph: CityGraph, start: string, goal: string, metric: WeightMetric): number {
  const dist = new Map<string, number>([[start, 0]]);
  const done = new Set<string>();
  for (;;) {
    let u: string | null = null;
    let best = Infinity;
    for (const [id, d] of dist) if (!done.has(id) && d < best) { best = d; u = id; }
    if (u === null) return Infinity;
    if (u === goal) return best;
    done.add(u);
    for (const e of graph.neighbors(u)) {
      const nd = best + weightOf(e, metric);
      if (nd < (dist.get(e.to) ?? Infinity)) dist.set(e.to, nd);
    }
  }
}

console.log("Data structures");
test("MinHeap pops in sorted order", () => {
  const h = new MinHeap<number>();
  const values = Array.from({ length: 500 }, (_, i) => (i * 7919) % 1009);
  values.forEach((v) => h.push(v, v));
  const out: number[] = [];
  while (!h.isEmpty()) out.push(h.pop()!.value);
  assert.deepEqual(out, [...values].sort((a, b) => a - b));
});
test("MinHeap breaks ties by insertion order and prefix() is the array top", () => {
  const h = new MinHeap<string>();
  ["a", "b", "c"].forEach((v) => h.push(v, 1));
  assert.equal(h.prefix(1)[0].value, "a");
  assert.deepEqual([h.pop()!.value, h.pop()!.value, h.pop()!.value], ["a", "b", "c"]);
  assert.equal(h.pop(), undefined);
});
test("Queue is FIFO and Stack is LIFO (with peek)", () => {
  const q = new Queue<number>();
  const s = new Stack<number>();
  [1, 2, 3].forEach((v) => { q.enqueue(v); s.push(v); });
  assert.deepEqual(q.peek(2), [1, 2]);
  assert.deepEqual(s.peek(2), [3, 2]);
  assert.equal(q.dequeue(), 1);
  assert.equal(s.pop(), 3);
  assert.equal(q.size + s.size, 4);
});
test("reconstructPath follows prev pointers", () => {
  const prev = new Map<string, string | null>([["a", null], ["b", "a"], ["c", "b"]]);
  assert.deepEqual(reconstructPath(prev, "a", "c"), ["a", "b", "c"]);
  assert.deepEqual(reconstructPath(prev, "a", "z"), []);
});
test("polyline decoding round-trips a known string", () => {
  // Google's documented example
  assert.deepEqual(decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@"), [[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]);
});
test("SpatialGrid finds the true nearest point", () => {
  const grid = new SpatialGrid();
  const pts = Array.from({ length: 400 }, (_, i) => ({ id: String(i), lat: 24.8 + ((i * 37) % 100) / 400, lng: 67 + ((i * 61) % 100) / 400 }));
  pts.forEach((p) => grid.insert(p.id, p));
  for (const q of [{ lat: 24.85, lng: 67.05 }, { lat: 24.9, lng: 67.2 }, { lat: 25.01, lng: 67.11 }]) {
    const brute = pts.reduce((b, p) => (haversineKm(q, p) < haversineKm(q, b) ? p : b));
    assert.equal(grid.nearest(q, 50)!.id, brute.id);
  }
});

// ---------- small graph: exhaustive ----------
const small = buildSmallGraph();
const ids = [...small.nodes.keys()];
console.log(`\nSmall graph: ${small.vertexCount} places, ${small.edgeCount} directed edges`);

function floyd(graph: CityGraph, weight: (km: number, min: number) => number) {
  const keys = [...graph.nodes.keys()];
  const d = new Map<string, Map<string, number>>();
  for (const a of keys) {
    const row = new Map<string, number>();
    for (const b of keys) row.set(b, a === b ? 0 : Infinity);
    for (const e of graph.neighbors(a)) row.set(e.to, Math.min(row.get(e.to)!, weight(e.distanceKm, e.timeMin)));
    d.set(a, row);
  }
  for (const k of keys) for (const i of keys) for (const j of keys) {
    const via = d.get(i)!.get(k)! + d.get(k)!.get(j)!;
    if (via < d.get(i)!.get(j)!) d.get(i)!.set(j, via);
  }
  return d;
}

for (const metric of ["distance", "time"] as WeightMetric[]) {
  const truth = floyd(small, (km, min) => (metric === "distance" ? km : min));
  test(`Dijkstra and A* match Floyd-Warshall on all pairs (${metric})`, () => {
    for (const s of ids) for (const t of ids) {
      const expected = truth.get(s)!.get(t)!;
      const d = dijkstra(small, s, t, { metric });
      const a = astar(small, s, t, { metric });
      if (!Number.isFinite(expected)) { assert.ok(!d.found && !a.found, `${s}->${t} should be unreachable`); continue; }
      assert.ok(close(d.cost, expected), `Dijkstra ${s}->${t}: ${d.cost} vs ${expected}`);
      assert.ok(close(a.cost, expected), `A* ${s}->${t}: ${a.cost} vs ${expected}`);
      assertValidPath(small, d.path, s, t);
      assert.ok(close(pathWeight(small, d.path, metric), d.cost), "path weights do not add up to the cost");
    }
  });
}

const hops = floyd(small, () => 1);
test("BFS finds the fewest-roads path", () => {
  for (const s of ids) for (const t of ids) {
    const r = bfs(small, s, t);
    const expected = hops.get(s)!.get(t)!;
    if (!Number.isFinite(expected)) { assert.ok(!r.found); continue; }
    assert.equal(r.path.length - 1, expected, `${s}->${t}`);
  }
});
test("DFS finds a valid path whenever one exists", () => {
  for (const s of ids) for (const t of ids) {
    const r = dfs(small, s, t);
    if (!Number.isFinite(hops.get(s)!.get(t)!)) { assert.ok(!r.found); continue; }
    assertValidPath(small, r.path, s, t);
  }
});
test("Yen's k-shortest paths are distinct, loop-free and in cost order", () => {
  const routes = kShortestPaths(small, "karachi-university", "saddar", 6);
  assert.ok(routes.length >= 2);
  assert.equal(new Set(routes.map((r) => r.path.join(">"))).size, routes.length);
  routes.forEach((r, i) => {
    assertValidPath(small, r.path, "karachi-university", "saddar");
    if (i > 0) assert.ok(r.cost >= routes[i - 1].cost - 1e-9);
  });
});
test("Manora Island (no road) is unreachable for every algorithm", () => {
  for (const run of [dijkstra(small, "saddar", "manora"), astar(small, "saddar", "manora"), bfs(small, "saddar", "manora"), dfs(small, "saddar", "manora")]) {
    assert.equal(run.found, false);
    assert.deepEqual(run.path, []);
  }
});
test("start equals destination gives a zero-length route", () => {
  const r = dijkstra(small, "clifton", "clifton");
  assert.deepEqual(r.path, ["clifton"]);
  assert.equal(r.cost, 0);
});

// ---------- real OSM graph ----------
const raw = JSON.parse(readFileSync("public/data/karachi.json", "utf8")) as RawCityFile;
const city = buildCity("karachi", raw);
const g = city.graph;
const vids = [...g.nodes.keys()];
console.log(`\nReal Karachi graph: ${g.vertexCount} intersections, ${g.edgeCount} directed edges, ${city.oneWayRoads} one-way roads, ${city.places.length} places`);

let seed = 42;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = () => vids[Math.floor(rand() * vids.length)];

test("every edge points at a real vertex and has positive length and time", () => {
  for (const [, edges] of g.adjacency) for (const e of edges) {
    assert.ok(g.has(e.to));
    assert.ok(e.distanceKm > 0 && e.timeMin > 0);
  }
});
test("every place is snapped to a real vertex within 1.5 km", () => {
  for (const p of city.places) {
    assert.ok(g.has(p.node), p.name);
    assert.ok(p.snapM <= 1500, `${p.name} is ${p.snapM} m from a road`);
  }
});
test("Dijkstra matches a plain O(V²) Dijkstra on 25 random pairs", () => {
  for (let i = 0; i < 25; i++) {
    const [s, t] = [pick(), pick()];
    const metric: WeightMetric = i % 2 ? "time" : "distance";
    const fast = dijkstra(g, s, t, { metric });
    assert.ok(close(fast.cost, slowDijkstra(g, s, t, metric), 1e-6), `${s}->${t}`);
  }
});
test("A* matches Dijkstra on 200 random pairs and settles fewer nodes overall", () => {
  let dv = 0, av = 0;
  for (let i = 0; i < 200; i++) {
    const [s, t] = [pick(), pick()];
    const metric: WeightMetric = i % 2 ? "time" : "distance";
    const d = dijkstra(g, s, t, { metric });
    const a = astar(g, s, t, { metric });
    assert.equal(a.found, d.found);
    assert.ok(close(a.cost, d.cost, 1e-6), `${s}->${t}: A* ${a.cost} vs Dijkstra ${d.cost}`);
    if (d.found) assertValidPath(g, d.path, s, t);
    dv += d.nodesVisited;
    av += a.nodesVisited;
  }
  assert.ok(av < dv, `A* ${av} vs Dijkstra ${dv}`);
});
test("every vertex can reach every other (graph is strongly connected)", () => {
  const all = bfs(g, vids[0]);
  assert.equal(all.nodesVisited, g.vertexCount);
});
test("routes follow real road shapes and alternatives differ", () => {
  const from = city.placeById.get("karachi-university")!.node;
  const to = city.placeById.get("airport")!.node;
  const r = dijkstra(g, from, to);
  const shape = pathShape(g, r.path);
  assert.ok(shape.length > r.path.length, "shape should have more points than vertices");
  const { distanceKm } = describePath(g, r.path);
  assert.ok(distanceKm > haversineKm(g.get(from)!, g.get(to)!), "road distance must exceed straight line");
  const alts = routeAlternatives(g, from, to, "time");
  assert.ok(alts.length >= 2, "expected at least one alternative");
  assert.ok(alts.slice(1).every((a) => a.cost >= alts[0].cost - 1e-9));
});
test("recorded steps start with init, end with path, and counters never go down", () => {
  const from = city.placeById.get("clifton")!.node;
  const to = city.placeById.get("saddar")!.node;
  for (const run of [dijkstra(g, from, to, { record: true }), astar(g, from, to, { record: true }), bfs(g, from, to, { record: true })]) {
    assert.equal(run.steps[0].kind, "init");
    assert.equal(run.steps[run.steps.length - 1].kind, "path");
    for (let i = 1; i < run.steps.length; i++) assert.ok(run.steps[i].visited >= run.steps[i - 1].visited);
    assert.equal(run.steps[run.steps.length - 1].visited, run.nodesVisited);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
