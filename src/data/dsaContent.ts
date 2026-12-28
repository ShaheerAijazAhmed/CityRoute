import type { AlgorithmId } from "../types/algorithm.ts";

/** Teaching text shared by the visualizer and the Learn page. */
export interface ConceptCard {
  id: string;
  name: string;
  kind: "Algorithm" | "Data structure" | "Technique";
  what: string;
  why: string;
  time: string;
  visualize?: AlgorithmId;
  file: string;
}

export const CONCEPTS: ConceptCard[] = [
  {
    id: "dijkstra",
    name: "Dijkstra's algorithm",
    kind: "Algorithm",
    what: "Grows outward from the start, always settling the unvisited intersection with the smallest known cost. Once settled, that cost is final.",
    why: "Guaranteed shortest or fastest route whenever every road has a non-negative length - true for every road here.",
    time: "O((V + E) log V)",
    visualize: "dijkstra",
    file: "src/algorithms/dijkstra.ts",
  },
  {
    id: "astar",
    name: "A* search",
    kind: "Algorithm",
    what: "Dijkstra plus a heuristic h(n): the straight-line distance to the destination. It expands the node with the lowest f = g + h, so it leans towards the goal.",
    why: "Same optimal route as Dijkstra, but checks far fewer intersections because it doesn't search in the wrong direction.",
    time: "O((V + E) log V) worst case",
    visualize: "astar",
    file: "src/algorithms/astar.ts",
  },
  {
    id: "bfs",
    name: "Breadth-first search",
    kind: "Algorithm",
    what: "Visits the graph level by level with a FIFO queue: everything one road away, then two roads away, and so on.",
    why: "Finds the route through the fewest intersections, and checks that every junction can be reached.",
    time: "O(V + E)",
    visualize: "bfs",
    file: "src/algorithms/bfs.ts",
  },
  {
    id: "dfs",
    name: "Depth-first search",
    kind: "Algorithm",
    what: "Follows one road as deep as possible before backtracking, using an explicit LIFO stack.",
    why: "Explores everything cheaply - and shows clearly that a valid path is not the same as a short one.",
    time: "O(V + E)",
    visualize: "dfs",
    file: "src/algorithms/dfs.ts",
  },
  {
    id: "heap",
    name: "Min-heap priority queue",
    kind: "Data structure",
    what: "A binary tree stored in an array where every parent ≤ its children, so the minimum is always at index 0. Uses lazy deletion instead of decrease-key.",
    why: "Dijkstra and A* ask for 'the closest unsettled node' thousands of times: O(log n) with a heap instead of O(n).",
    time: "push / pop O(log n)",
    visualize: "dijkstra",
    file: "src/algorithms/priorityQueue.ts",
  },
  {
    id: "adjacency",
    name: "Adjacency list (directed)",
    kind: "Data structure",
    what: "Map<string, Edge[]>: for each intersection, the roads leaving it. One-way streets are a single directed edge; two-way roads are two.",
    why: "With 10,000 intersections a matrix would need 100 million cells; the list stores only the ~19,000 roads that exist.",
    time: "space O(V + E)",
    file: "src/graph/CityGraph.ts",
  },
  {
    id: "hashmap",
    name: "Hash maps & sets",
    kind: "Data structure",
    what: "JavaScript Map and Set hash their keys into buckets. All algorithm state is keyed by intersection id: dist, prev, g, f, visited.",
    why: "'What is dist[v]?' and 'is v visited?' are asked for every edge - O(1) on average instead of searching a list.",
    time: "get / set O(1) average",
    file: "src/graph/CityGraph.ts",
  },
  {
    id: "grid",
    name: "Spatial hash grid",
    kind: "Data structure",
    what: "The map is cut into ~500 m cells; each intersection goes into its cell's bucket. To find the nearest junction to a tap or address, only nearby cells are searched.",
    why: "Snapping a point to the road network checks a few dozen junctions instead of all 10,000.",
    time: "nearest ≈ O(1)",
    file: "src/graph/SpatialGrid.ts",
  },
  {
    id: "reconstruct",
    name: "Path reconstruction",
    kind: "Technique",
    what: "Whenever a shorter way to v is found, prev[v] = u. At the end, follow prev from the destination back to the start and reverse.",
    why: "Stores the whole shortest-path tree in O(V) memory instead of a full path per node.",
    time: "O(path length)",
    file: "src/algorithms/pathReconstruction.ts",
  },
  {
    id: "scc",
    name: "Strongly connected components (Tarjan)",
    kind: "Algorithm",
    what: "With one-way streets, being able to reach B from A doesn't mean you can get back. Tarjan's DFS-based algorithm finds groups where every node reaches every other.",
    why: "The data pipeline keeps only the largest group, so every route you ask for exists.",
    time: "O(V + E)",
    file: "scripts/osm/build-graph.mjs",
  },
  {
    id: "alternatives",
    name: "Alternative routes",
    kind: "Technique",
    what: "Penalty method: after a route is found its roads cost 1.6× more and Dijkstra runs again, so it prefers different roads. Routes that overlap too much are dropped.",
    why: "Exact Yen's k-shortest paths needs one Dijkstra per node of every route; the penalty method needs one per alternative.",
    time: "O(k (V + E) log V)",
    file: "src/algorithms/kShortestPaths.ts",
  },
];

export const CONCEPT_BY_ALGORITHM: Record<AlgorithmId, ConceptCard> = {
  dijkstra: CONCEPTS[0],
  astar: CONCEPTS[1],
  bfs: CONCEPTS[2],
  dfs: CONCEPTS[3],
};

export const EXPLANATION_STEPS: Record<AlgorithmId, string[]> = {
  dijkstra: [
    "The start gets cost 0; every other intersection starts at ∞. The start goes into the min-heap.",
    "Pop the intersection with the smallest cost. If it was already settled, the entry is stale - skip it.",
    "Settle it, then relax each road leaving it: if cost[u] + road < cost[v], update v, set prev[v] = u and push v.",
    "Stop when the destination is popped - its cost can no longer improve.",
    "Rebuild the route by following prev pointers back from the destination.",
  ],
  astar: [
    "g(n) is the real cost from the start; h(n) is the straight-line distance to the goal, which never overestimates.",
    "The open set is a min-heap ordered by f(n) = g(n) + h(n), so junctions towards the destination come out first.",
    "Roads are relaxed exactly like Dijkstra, but neighbours are pushed with their f-score.",
    "Because h never overestimates, the first time the goal is popped its route is optimal.",
    "Watch the purple area: it's a narrow band towards the goal instead of Dijkstra's circle.",
  ],
  bfs: [
    "Put the start in a FIFO queue and mark it seen.",
    "Take the front of the queue and look at every road leaving it.",
    "Each unseen neighbour is marked, gets prev = current, and joins the back of the queue.",
    "Junctions leave the queue in order of how many roads away they are.",
    "The first time the destination comes out, the route crosses the fewest junctions - not the fewest km.",
  ],
  dfs: [
    "Push the start onto a LIFO stack.",
    "Pop the top. If it was already visited, it's a leftover - backtrack.",
    "Visit it and push its unvisited neighbours; the last pushed is explored next.",
    "It dives far down one branch before trying others.",
    "The route found is valid but often very long - compare it with Dijkstra.",
  ],
};
