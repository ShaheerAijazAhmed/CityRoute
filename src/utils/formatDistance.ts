import type { WeightMetric } from "../types/graph.ts";

export function formatDistance(km: number): string {
  if (!Number.isFinite(km)) return "∞";
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

export function formatDuration(min: number): string {
  if (!Number.isFinite(min)) return "∞";
  if (min < 1) return "< 1 min";
  const total = Math.round(min);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export function formatCost(value: number, metric: WeightMetric): string {
  if (!Number.isFinite(value)) return "∞";
  return metric === "distance" ? `${value.toFixed(2)} km` : `${value.toFixed(1)} min`;
}

/** Algorithm run times are tiny, so show microseconds when below 1 ms. */
export function formatRuntime(ms: number): string {
  if (ms < 1) return `${(ms * 1000).toFixed(0)} µs`;
  return `${ms.toFixed(2)} ms`;
}

export function arrivalTime(min: number, from = new Date()): string {
  const t = new Date(from.getTime() + min * 60_000);
  return t.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
