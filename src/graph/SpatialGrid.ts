import { haversineKm } from "../utils/haversine.ts";
import type { LatLng } from "../types/location.ts";

/**
 * Spatial hash grid: the map is cut into ~500 m cells and each vertex is put
 * in the bucket for its cell (a Map keyed by "row:col"). Finding the nearest
 * vertex to a tap or search result only checks nearby cells instead of all
 * 10,000 vertices: about O(1) instead of O(V).
 */
export class SpatialGrid {
  private readonly cells = new Map<string, { id: string; lat: number; lng: number }[]>();
  private readonly size: number;

  constructor(cellDegrees = 0.005) {
    this.size = cellDegrees;
  }

  private key(row: number, col: number): string {
    return `${row}:${col}`;
  }

  insert(id: string, p: LatLng): void {
    const k = this.key(Math.floor(p.lat / this.size), Math.floor(p.lng / this.size));
    let bucket = this.cells.get(k);
    if (!bucket) this.cells.set(k, (bucket = []));
    bucket.push({ id, lat: p.lat, lng: p.lng });
  }

  /** Nearest stored point within maxKm, searching rings of cells outward. */
  nearest(p: LatLng, maxKm = 3): { id: string; km: number } | null {
    const row = Math.floor(p.lat / this.size);
    const col = Math.floor(p.lng / this.size);
    const cellKm = this.size * 111;
    const maxRing = Math.ceil(maxKm / cellKm) + 1;
    let best = null as { id: string; km: number } | null;
    for (let r = 0; r <= maxRing; r++) {
      for (let dr = -r; dr <= r; dr++) {
        for (let dc = -r; dc <= r; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== r) continue;
          for (const q of this.cells.get(this.key(row + dr, col + dc)) ?? []) {
            const km = haversineKm(p, q);
            if (!best || km < best.km) best = { id: q.id, km };
          }
        }
      }
      // anything in a further ring is at least r cells away
      if (best && best.km <= r * cellKm) break;
    }
    return best && best.km <= maxKm ? best : null;
  }
}
