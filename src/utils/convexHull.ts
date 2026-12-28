import type { LatLng } from "../types/location.ts";

/**
 * Convex hull by Andrew's monotone chain: sort the points, then build the lower
 * and upper chains with a stack, popping while the last turn is not a left turn.
 * O(n log n) for the sort, O(n) for the two sweeps. Used to outline the Karachi
 * service area from the road-graph intersections.
 */
export function convexHull(points: LatLng[]): LatLng[] {
  const pts = [...points].sort((a, b) => a.lng - b.lng || a.lat - b.lat);
  if (pts.length < 3) return pts;
  const cross = (o: LatLng, a: LatLng, b: LatLng) => (a.lng - o.lng) * (b.lat - o.lat) - (a.lat - o.lat) * (b.lng - o.lng);
  const chain = (list: LatLng[]) => {
    const stack: LatLng[] = [];
    for (const p of list) {
      while (stack.length >= 2 && cross(stack[stack.length - 2], stack[stack.length - 1], p) <= 0) stack.pop();
      stack.push(p);
    }
    stack.pop(); // the last point is the first point of the other chain
    return stack;
  };
  return [...chain(pts), ...chain([...pts].reverse())];
}
