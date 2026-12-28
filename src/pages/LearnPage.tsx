import { useState } from "react";
import { Gauge, Play, Presentation } from "lucide-react";
import { ALGORITHMS, benchmarkPairs, type BenchmarkRow } from "../algorithms/index.ts";
import { Button } from "../components/UI/primitives.tsx";
import { CONCEPTS } from "../data/dsaContent.ts";
import { useAppState } from "../state/AppState.tsx";
import type { AlgorithmId } from "../types/algorithm.ts";

const COMPARE: [string, string, string][] = [
  ["Expands next", "Closest unsettled node", "Lowest g + h"],
  ["Heuristic", "None", "Straight-line distance to goal"],
  ["Optimal", "Yes (no negative roads)", "Yes (h never overestimates)"],
  ["Worst-case time", "O((V + E) log V)", "O((V + E) log V)"],
  ["Search shape", "Circle around the start", "Band towards the goal"],
];

const BASICS: [string, string][] = [
  ["What is a graph?", "A set of points (vertices) joined by links (edges). A road map is a graph: intersections are the points and the roads between them are the links."],
  ["Vertices and edges", "Each vertex here is a real intersection with an id, name, latitude and longitude. Each edge is a road piece from one intersection to the next. One-way streets are directed edges; two-way roads are a pair of edges."],
  ["Weighted graphs", "Every edge carries numbers: its length in km and its travel time in minutes. Shortest-path algorithms add up these weights, so 'shortest' can mean fewest km or fewest minutes."],
  ["Adjacency list", "For each vertex, the list of edges leaving it (Map<id, Edge[]>). It needs O(V + E) memory and lists a vertex's neighbours instantly, ideal for a sparse road network."],
];

const COMPLEXITY: [string, string, string][] = [
  ["Dijkstra (binary heap)", "O((V + E) log V)", "O(V)"],
  ["A* (binary heap)", "O((V + E) log V)", "O(V)"],
  ["BFS", "O(V + E)", "O(V)"],
  ["DFS", "O(V + E)", "O(V)"],
  ["Min-heap push / pop", "O(log n)", "O(n)"],
  ["Hash map get / set", "O(1) average", "O(n)"],
  ["Path reconstruction", "O(path length)", "O(V)"],
];

const PIPELINE = [
  "Download every major road and named place in Karachi from OpenStreetMap (Overpass API).",
  "Split roads at real intersections; each piece keeps its true shape and length.",
  "One-way streets become one directed edge, two-way roads become two.",
  "Tarjan's algorithm keeps the largest strongly connected component, so every route exists.",
  "Snap each place to its nearest intersection with a spatial hash grid.",
];

export function LearnPage({ onDemo, onVisualize }: { onDemo: () => void; onVisualize: (a: AlgorithmId) => void }) {
  const { city, state } = useAppState();
  const g = city.graph;
  const [bench, setBench] = useState<BenchmarkRow[] | null>(null);
  const [running, setRunning] = useState(false);

  const runBench = () => {
    setRunning(true);
    window.setTimeout(() => {
      const pool = city.places.filter((p) => p.description);
      const pairs: [string, string][] = [];
      for (let i = 0; i < pool.length; i++) for (let j = 0; j < pool.length; j++) if (i !== j && (i * 7 + j) % 9 === 0) pairs.push([pool[i].node, pool[j].node]);
      setBench(benchmarkPairs(g, pairs, state.metric));
      setRunning(false);
    }, 30);
  };

  const stats = [
    ["Intersections", g.vertexCount],
    ["Directed roads", g.edgeCount],
    ["One-way roads", city.oneWayRoads],
    ["Places", city.places.length],
  ] as const;

  return (
    <div>
      <div>
        <h1 className="text-[22px] font-normal text-ink-100">How CityRoute works</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-300">
          A university Data Structures & Algorithms project. The roads and places are real OpenStreetMap data for {city.name}; every route is found by
          graph algorithms written by hand in TypeScript - no routing service is used.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink-700 bg-ink-700 sm:grid-cols-4">
          {stats.map(([k, v]) => (
            <div key={k} className="bg-white px-3 py-2.5">
              <div className="tabular text-xl font-semibold text-ink-100">{v.toLocaleString()}</div>
              <div className="text-xs text-ink-400">{k}</div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Button variant="primary" icon={<Presentation size={15} />} onClick={onDemo}>Run demo</Button>
          {(["dijkstra", "astar", "bfs", "dfs"] as const).map((a) => (
            <Button key={a} icon={<Play size={12} fill="currentColor" />} onClick={() => onVisualize(a)}>{ALGORITHMS[a].short}</Button>
          ))}
        </div>

        <Section title="Graph basics">
          <dl className="space-y-4 text-sm leading-relaxed">
            {BASICS.map(([t, d]) => (
              <div key={t}>
                <dt className="font-medium text-ink-100">{t}</dt>
                <dd className="mt-1 text-ink-300">{d}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Algorithms and data structures">
          <div className="divide-y divide-ink-700">
            {CONCEPTS.map((c) => (
              <div key={c.id} className="py-5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h3 className="text-[16px] font-semibold text-ink-100">{c.name}</h3>
                  <span className="text-xs text-ink-500">{c.kind}</span>
                  <span className="ml-auto font-mono text-xs text-ink-400">{c.time}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-300">{c.what}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-400">{c.why}</p>
                <div className="mt-2 flex items-center gap-4">
                  <code className="text-xs text-ink-500">{c.file}</code>
                  {c.visualize && (
                    <button type="button" onClick={() => onVisualize(c.visualize!)} className="text-sm font-medium text-accent hover:underline">Watch it</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Dijkstra vs A*">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-500">
                <th className="pb-2 font-medium" />
                <th className="pb-2 font-medium">Dijkstra</th>
                <th className="pb-2 font-medium">A*</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([k, d, a]) => (
                <tr key={k} className="border-t border-ink-700">
                  <td className="py-2.5 pr-3 text-ink-400">{k}</td>
                  <td className="py-2.5 pr-3 text-ink-200">{d}</td>
                  <td className="py-2.5 text-ink-200">{a}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-6 rounded-xl bg-ink-800 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium text-ink-100">Benchmark on real routes</div>
                <div className="text-xs text-ink-400">Both algorithms on the same start/destination pairs ({state.metric === "time" ? "fastest" : "shortest"}).</div>
              </div>
              <Button size="sm" icon={<Gauge size={14} />} onClick={runBench} disabled={running}>{running ? "Running…" : bench ? "Run again" : "Run"}</Button>
            </div>
            {bench && (
              <div className="mt-4 space-y-3">
                {bench.map((r) => {
                  const max = Math.max(...bench.map((b) => b.avgVisited));
                  return (
                    <div key={r.algorithm}>
                      <div className="tabular flex justify-between text-sm">
                        <span className="text-ink-200">{ALGORITHMS[r.algorithm].short}</span>
                        <span className="text-ink-400">{Math.round(r.avgVisited).toLocaleString()} intersections · {r.avgMs.toFixed(1)} ms</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-white">
                        <div className="h-full rounded-full" style={{ width: `${(r.avgVisited / max) * 100}%`, background: r.algorithm === "astar" ? "#1a73e8" : "#9334e6" }} />
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-ink-400">
                  {bench[0].pairs} routes. A* checked {Math.round(100 - (bench[1].avgVisited / bench[0].avgVisited) * 100)}% fewer intersections and found the same cost on{" "}
                  {(bench[1].optimalShare * 100).toFixed(0)}% of them.
                </p>
              </div>
            )}
          </div>
        </Section>

        <Section title="Time and space complexity">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-400">
                <th className="pb-2 font-medium">Algorithm</th>
                <th className="pb-2 font-medium">Time</th>
                <th className="pb-2 font-medium">Space</th>
              </tr>
            </thead>
            <tbody>
              {COMPLEXITY.map(([a, t, sp]) => (
                <tr key={a} className="border-t border-ink-700">
                  <td className="py-2 pr-3 text-ink-100">{a}</td>
                  <td className="py-2 pr-3 font-mono text-xs text-ink-300">{t}</td>
                  <td className="py-2 font-mono text-xs text-ink-300">{sp}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-400">V = intersections ({g.vertexCount.toLocaleString()}), E = directed roads ({g.edgeCount.toLocaleString()}), n = items in the structure.</p>
        </Section>

        <Section title="From OpenStreetMap to a graph">
          <ol className="space-y-3">
            {PIPELINE.map((s, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-ink-300">
                <span className="tabular grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink-800 text-xs font-semibold text-ink-200">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <p className="mt-3 font-mono text-xs text-ink-500">scripts/osm/fetch-osm.mjs → scripts/osm/build-graph.mjs → public/data/karachi.json</p>
        </Section>

        <Section title="Limitations">
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-300">
            <li>Times come from speed limits or typical speeds per road type. There is no live traffic.</li>
            <li>Only major roads (motorway to tertiary) are included, so trips start and end at the nearest of these.</li>
            <li>No turn restrictions or turn costs.</li>
            <li>Map data is from {city.generated} and may be incomplete in places.</li>
          </ul>
        </Section>

        <p className="mt-8 text-xs text-ink-500">
          Map data {city.attribution}. Map tiles © OpenStreetMap contributors and CARTO. Place search by Nominatim. Built with React, TypeScript, Vite, Tailwind CSS, Leaflet, React Leaflet and Capacitor.
        </p>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-[16px] font-medium text-ink-100">{title}</h2>
      {children}
    </section>
  );
}
