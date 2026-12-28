# CityRoute — Smart City Navigation & Route Finder

A university **Data Structures & Algorithms** project. CityRoute works like a map app for Karachi. Its roads and places are **real OpenStreetMap data**, and every route is found by graph algorithms written by hand in TypeScript. It uses no routing service and needs no API keys.

It runs in the browser, and as an **Android** and **iOS** app through Capacitor.

---

## What it does

- **Map-first interface** in a calm, light style: a full-screen map with a floating white panel, a slim icon rail on the left and a bottom bar on phones. The map is a **Leaflet** map with three styles (**Calm**, **Streets**, **Satellite**) and is **locked to Karachi**. The area outside the city is dimmed and cannot be dragged into view. The border is the convex hull of all intersections.
- **Search** covers 3,466 real places offline: universities, hospitals, malls, landmarks, stations, parks and areas. **Nominatim** (OpenStreetMap search) adds online search for any address. You can also tap anywhere on the map to drop a pin.
- **Directions:**
  - Choose **Fastest** or **Shortest**, and **A\*** or **Dijkstra**.
  - The route follows real streets, including one-way streets. **Walking** mode ignores one-way rules at 5 km/h.
  - You get up to two alternative routes, up to three extra stops, steps, an ETA, and a note comparing the algorithms.
  - A note on every route says that times are estimates with no live traffic.
- **Watch the search:** replays the real run of Dijkstra, A\*, BFS or DFS on the map, with play, pause, step, scrub and speed controls. Panels show highlighted pseudocode, the real min-heap (or queue / stack) and a step-by-step explanation.
- **DSA info:** explains graphs, vertices, edges, adjacency lists, every algorithm and structure with its complexity, and has demo buttons.
- **Saved and Recent:** Home, Work, saved places, recent searches and route history, stored in the browser.

## Technologies

React 19 · TypeScript · Vite 8 · Tailwind CSS 4 · Leaflet / react-leaflet · Esri and OpenStreetMap map tiles · OpenStreetMap data (Overpass API) · Nominatim search · Lucide icons · Capacitor 8 (Android / iOS).

## Run it

You need Node.js 22.6 or newer.

```bash
cd CityRoute
npm install
npm run dev        # http://localhost:5173
npm test           # algorithm tests
npm run build      # type-check + production build
```

### Mobile app

| Script | What it does |
|---|---|
| `npm run apk` | builds the web app, syncs it into `android/` and builds `CityRoute-debug.apk` (needs `JAVA_HOME` = JDK 21 and `ANDROID_HOME` = Android SDK 36) |
| `npm run android` | opens the project in Android Studio |
| `npm run ios` | opens the project in Xcode (Mac only) |
| `npm run mobile:sync` | copies the latest web build into both native projects |
| `npm run mobile:icons` | regenerates the app icons and splash screens |

To install the APK, copy `CityRoute-debug.apk` to an Android phone and open it. Android will ask you to allow installs from that source. To publish to the stores, change `appId` in `capacitor.config.ts` and make a signed release build.

## The data pipeline (real roads → graph)

```bash
node scripts/osm/fetch-osm.mjs karachi    # download from the Overpass API → scripts/osm/raw/
node scripts/osm/build-graph.mjs karachi  # build the graph → public/data/karachi.json (1.2 MB)
```

1. Download every motorway, trunk, primary, secondary and tertiary road in Karachi (7,098 OSM ways), plus 3,835 named places.
2. **Intersections become vertices.** These are nodes shared by two or more roads, plus road ends. Roads are split at intersections, and each piece keeps its real shape and its exact length (the Haversine sum along the shape).
3. **Directed edges.** A two-way road becomes two edges and a one-way road becomes one (10,694 of 14,786 roads are one-way). The speed comes from `maxspeed` or a typical speed for the road type.
4. **Tarjan's algorithm** keeps the largest strongly connected component, so every intersection can reach every other one.
5. **Places are snapped** to their nearest intersection using a spatial hash grid. 38 hand-picked landmarks with clean names are added first.
6. Road shapes are stored as **encoded polylines** to keep the file small.

**Result:** 10,055 intersections, 18,878 directed edges and 3,466 places.

## Project structure

```
src/
  algorithms/          pure TypeScript, no React
    dijkstra.ts  astar.ts  bfs.ts  dfs.ts
    priorityQueue.ts     binary min-heap
    linearStructures.ts  linked-list Queue and Stack
    pathReconstruction.ts  prev-pointer walk, road legs, route shape
    kShortestPaths.ts    alternatives (penalty method) + Yen's algorithm
    stepRecorder.ts      event log for the visualizer
  graph/
    CityGraph.ts         directed adjacency list Map<string, Edge[]>
    SpatialGrid.ts       spatial hash grid (nearest intersection)
  data/cityData.ts     loads public/data/karachi.json, presets
  hooks/               useRoute, useVisualizer, usePlayer, usePlaceSearch, useHashRoute
  state/AppState.tsx   app state (useReducer + context)
  components/
    map/               MapView, PlacesLayer, RouteLayer, ExploreLayer, Markers, MapControls
    panel/             Shell (card / bottom sheet), SearchField, PlaceCard, DirectionsForm,
                       RouteDetails, VisualizerPanel
  pages/LearnPage.tsx
scripts/
  osm/                 fetch-osm.mjs, build-graph.mjs, curated-places.mjs
  fixtures/            small 39-node graph for exhaustive tests
  algorithms.test.ts
```

## How the algorithms work

- **Dijkstra:** a min-heap of (cost, node). Pop the cheapest node. If it was already settled, the entry is stale, so skip it (this is lazy deletion instead of decrease-key). Otherwise settle it, then relax every road leaving it: if `dist[u] + w < dist[v]`, update `dist[v]`, set `prev[v] = u` and push `v`. Stop when the destination is popped.
- **A\*:** the same as Dijkstra, but the heap is ordered by `f = g + h`. Here `h` is the straight-line distance to the goal; when optimising time it is that distance ÷ the fastest speed in the graph. `h` never overestimates, so A\* is still optimal.
- **BFS and DFS** use a linked-list queue and stack. BFS finds the route through the fewest intersections. DFS finds *a* route, which is often long.
- **Path reconstruction** follows `prev` back from the destination and reverses the list.
- **Alternatives:** after a route is found, its roads are made 1.6× more expensive and Dijkstra runs again. Candidates that overlap a chosen route by more than 70%, or cost more than 1.4× the best, are dropped. Exact **Yen's k-shortest paths** is also implemented and tested, but it needs one Dijkstra run per node of every route, which is too slow for a 10k-node graph in the UI.
- **Step recording:** with `record: true`, each algorithm logs one small event per operation: visit, skip, or relax (with the edge, the new cost and running counters), plus the top seven heap entries. The map turns these into features tagged with their step number, so playback only moves the layer filters. This lets the visualizer replay searches with tens of thousands of steps.

## Complexity

| | Time | Space |
|---|---|---|
| Dijkstra (binary heap) | O((V + E) log V) | O(V) |
| A\* | O((V + E) log V) worst case, much less in practice | O(V) |
| BFS / DFS | O(V + E) | O(V) |
| Tarjan SCC | O(V + E) | O(V) |
| Alternatives (penalty) | O(k (V + E) log V) | O(V) |
| Yen's k-shortest | O(k · V · (V + E) log V) | O(k · V) |
| Heap push / pop | O(log n) | O(n) |
| Hash map get / set | O(1) average | O(n) |
| Spatial grid nearest | ≈ O(1) | O(V) |

## Tests (`npm test`)

There are 20 tests in `scripts/algorithms.test.ts`. They check:

- **Data structures:** the heap, queue and stack, polyline decoding, and that the spatial grid's nearest point matches a brute-force search.
- **Small graph (39 nodes):**
  - Dijkstra and A\* give the same costs as **Floyd-Warshall** for every pair, by both distance and time.
  - BFS uses the minimum number of hops.
  - DFS returns a valid path.
  - Yen's algorithm returns distinct routes in cost order.
  - An unreachable island returns no route.
- **Real Karachi graph:**
  - Dijkstra matches a plain O(V²) Dijkstra on random pairs.
  - A\* matches Dijkstra on 200 random pairs while settling fewer nodes.
  - The graph is strongly connected.
  - Routes follow real road shapes and alternatives differ.
  - The recorded steps are consistent.

## Limitations

- Travel times come from speed limits or typical speeds. There is **no live traffic**, and no turn restrictions or turn costs.
- Only major roads are included, so trips start and end at the nearest major-road intersection; a dotted line shows that link.
- OpenStreetMap data can be incomplete. The map tiles and address search need an internet connection, but routing works offline.

## Credits

Map data © OpenStreetMap contributors (ODbL). Map pictures by Esri and OpenStreetMap. Address search by Nominatim.

