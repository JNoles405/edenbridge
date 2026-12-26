// The way along the streets from one door to another, for people on an errand.

import { BUILDINGS, MAP_SIZE, isWay, type Analysis, type Building, type GameState } from "@/game";

export type Tile = [number, number];
const N = MAP_SIZE;

/** Which squares are street or bridge, by y * MAP_SIZE + x. */
export function streetMap(s: GameState, a: Pick<Analysis, "occupancy">): Uint8Array {
  const ids = new Set(s.buildings.filter((b) => isWay(b.type) && b.level > 0).map((b) => b.id)), out = new Uint8Array(N * N);
  for (let i = 0; i < out.length; i++) if (ids.has(a.occupancy[i])) out[i] = 1;
  return out;
}

/** The street squares at a building's walls. */
export function doorTiles(streets: Uint8Array, b: Building): number[] {
  const s = BUILDINGS[b.type].size, out: number[] = [];
  const add = (x: number, y: number) => { if (x >= 0 && y >= 0 && x < N && y < N && streets[y * N + x]) out.push(y * N + x); };
  for (let k = 0; k < s; k++) { add(b.x + k, b.y + s); add(b.x + s, b.y + k); add(b.x + k, b.y - 1); add(b.x - 1, b.y + k); }
  return out;
}

/** The shortest way from any of these squares to any of those, both ends included, or null when no street joins them. */
export function streetWay(streets: Uint8Array, from: number[], to: number[]): Tile[] | null {
  if (!from.length || !to.length) return null;
  const goal = new Set(to), came = new Int32Array(N * N).fill(-1), queue: number[] = [];
  for (const f of from) if (came[f] < 0) { came[f] = f; queue.push(f); }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], x = i % N;
    if (goal.has(i)) {
      const way: Tile[] = [];
      for (let k = i; ; k = came[k]) { way.push([k % N, Math.floor(k / N)]); if (came[k] === k) return way.reverse(); }
    }
    for (const j of [x < N - 1 ? i + 1 : -1, x > 0 ? i - 1 : -1, i + N, i - N]) if (j >= 0 && j < N * N && streets[j] && came[j] < 0) { came[j] = i; queue.push(j); }
  }
  return null;
}
