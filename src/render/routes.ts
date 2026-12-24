// The ways round a building's neighbours: how someone gets from its doorstep to
// a tree or a rock on foot without crossing another plot or any water. Pure.

import { MAP_SIZE } from "@/game";

export type Point = [number, number];

/** Whether a straight walk stays off every blocked tile. */
export function clearLine(blocked: (x: number, y: number) => boolean, x0: number, y0: number, x1: number, y1: number) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.1));
  for (let k = 0; k <= n; k++) if (blocked(Math.floor(x0 + ((x1 - x0) * k) / n), Math.floor(y0 + ((y1 - y0) * k) / n))) return false;
  return true;
}

/**
 * Every tile within `reach` of a footprint that can be walked to from its
 * edge, and the tile before it on the shortest way (-1 on the doorstep).
 * `blocked` must answer true off the map and for the building itself.
 */
export function walkable(blocked: (x: number, y: number) => boolean, bx: number, by: number, size: number, reach: number): Map<number, number> {
  const from = new Map<number, number>(), queue: number[] = [];
  for (let i = 0; i < size; i++)
    for (const [x, y] of [[bx + size, by + i], [bx + i, by + size], [bx - 1, by + i], [bx + i, by - 1]]) {
      if (blocked(x, y)) continue;
      from.set(y * MAP_SIZE + x, -1);
      queue.push(y * MAP_SIZE + x);
    }
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], x = k % MAP_SIZE, y = (k - x) / MAP_SIZE;
    for (const [nx, ny] of [[x + 1, y], [x, y + 1], [x - 1, y], [x, y - 1]]) {
      if (nx < bx - reach || ny < by - reach || nx >= bx + size + reach || ny >= by + size + reach || blocked(nx, ny)) continue;
      const j = ny * MAP_SIZE + nx;
      if (from.has(j)) continue;
      from.set(j, k);
      queue.push(j);
    }
  }
  return from;
}

/** The walk out to `to`, which stands on `tile`: from the door, round what is in the way, in as few straight legs as will do. */
export function wayTo(blocked: (x: number, y: number) => boolean, from: Map<number, number>, bx: number, by: number, size: number, tile: number, to: Point): Point[] {
  const mids: Point[] = [];
  for (let k = tile; k >= 0; k = from.get(k) ?? -1) mids.push([(k % MAP_SIZE) + 0.5, Math.floor(k / MAP_SIZE) + 0.5]);
  mids.reverse();
  const [sx, sy] = mids[0];
  // The door: on the building's edge, facing the first tile outside.
  const door: Point = [Math.min(bx + size + 0.2, Math.max(bx - 0.2, sx)), Math.min(by + size + 0.2, Math.max(by - 0.2, sy))];
  const all = [door, ...mids.slice(0, -1), to], out: Point[] = [door];
  for (let i = 0; i < all.length - 1; ) {
    let j = all.length - 1;
    while (j > i + 1 && !clearLine(blocked, ...all[i], ...all[j])) j--;
    out.push(all[j]);
    i = j;
  }
  return out;
}
