// The island's ground as smooth fields. The rules see square tiles; here each
// tile's terrain is a value at its centre, eased to its neighbours and nudged by
// noise, so banks curve and woods fade into meadow. Pure maths, no canvas.

import { MAP_SIZE, type TerrainMap, type Island } from "@/game";
import { hash } from "./draw";

const N = MAP_SIZE;

export const ease = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Smooth value noise, 0..1. */
export function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Reads a per-tile field at any point, tile values sitting at tile centres; clamped at the map's edge. */
export function sample(f: Float32Array, x: number, y: number) {
  const gx = Math.max(0, Math.min(N - 1, x - 0.5)), gy = Math.max(0, Math.min(N - 1, y - 0.5));
  const i = Math.min(N - 2, Math.floor(gx)), j = Math.min(N - 2, Math.floor(gy));
  const u = gx - i, v = gy - j, k = j * N + i;
  return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + N] * (1 - u) + f[k + N + 1] * u) * v;
}

export interface Fields {
  water: Float32Array;
  /** Water averaged over the tiles around: how near a bank is. */
  near: Float32Array;
  forest: Float32Array;
  rock: Float32Array;
  depth: Float32Array;
}

const cache = new WeakMap<TerrainMap, Fields>();

export function fieldsOf(t: TerrainMap, depth: ArrayLike<number>): Fields {
  const hit = cache.get(t);
  if (hit) return hit;
  const mask = (kind: string) => Float32Array.from(t, (v) => (v === kind ? 1 : 0));
  const water = mask("water"), near = new Float32Array(N * N);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) s += water[Math.max(0, Math.min(N - 1, y + dy)) * N + Math.max(0, Math.min(N - 1, x + dx))];
      near[y * N + x] = s / 9;
    }
  const f = { water, near, forest: mask("forest"), rock: mask("rock"), depth: Float32Array.from(depth) };
  cache.set(t, f);
  return f;
}

/** How far the bank may wander from the tile edge, in tiles. */
const BANK_WANDER = 0.11;

/** Water at a point: over 0.5 is wet. The bank is the 0.5 line. */
export function wetAt(f: Fields, x: number, y: number) {
  // No wandering at the map's edge, where the waterfalls meet the cliff.
  const calm = BANK_WANDER * 2 * Math.min(1, Math.max(0, Math.min(x, y, N - x, N - y)));
  return sample(f.water, x + (noise(x * 1.4 + 9, y * 1.4) - 0.5) * calm, y + (noise(x * 1.4, y * 1.4 + 31) - 0.5) * calm);
}

/** The ice on the river in winter, as RGBA like paintGround: pale and clear in the middle, snowed over along the bank. */
export function paintIce(f: Fields): Uint8ClampedArray<ArrayBuffer> {
  const W = N * RES, out = new Uint8ClampedArray(W * W * 4);
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / RES, y = (j + 0.5) / RES;
    // Dry land is most of the map, and quick to tell.
    if (sample(f.water, x, y) < 0.04) continue;
    const wet = wetAt(f, x, y), a = ease(0.47, 0.53, wet);
    if (!a) continue;
    const drift = Math.max(1 - ease(0.52, 0.8, wet), ease(0.56, 0.74, noise(x * 0.55 + 40, y * 0.55)) * 0.8), grain = (noise(x * 5, y * 5) - 0.5) * 9, k = (j * W + i) * 4;
    out[k] = 158 + 82 * drift + grain;
    out[k + 1] = 205 + 40 * drift + grain;
    out[k + 2] = 222 + 28 * drift + grain;
    out[k + 3] = 255 * a;
  }
  return out;
}

export interface BankBit { x0: number; y0: number; x1: number; y1: number; /** Unit direction from land into water. */ nx: number; ny: number; seed: number }

/** The bank as short straight bits (marching squares, `STEP` per tile), in tile coordinates. */
export function bankOf(f: Fields): BankBit[] {
  const STEP = 4, W = N * STEP, out: BankBit[] = [];
  const v = new Float32Array((W + 1) * (W + 1));
  for (let j = 0; j <= W; j++) for (let i = 0; i <= W; i++) v[j * (W + 1) + i] = wetAt(f, i / STEP, j / STEP) - 0.5;
  for (let j = 0; j < W; j++)
    for (let i = 0; i < W; i++) {
      const a = v[j * (W + 1) + i], b = v[j * (W + 1) + i + 1], c = v[(j + 1) * (W + 1) + i + 1], d = v[(j + 1) * (W + 1) + i];
      const pts: [number, number][] = [];
      const cut = (p: number, q: number, x0: number, y0: number, x1: number, y1: number) => {
        if (p > 0 === q > 0) return;
        const k = p / (p - q);
        pts.push([(i + x0 + (x1 - x0) * k) / STEP, (j + y0 + (y1 - y0) * k) / STEP]);
      };
      cut(a, b, 0, 0, 1, 0); cut(b, c, 1, 0, 1, 1); cut(c, d, 1, 1, 0, 1); cut(d, a, 0, 1, 0, 0);
      let nx = b + c - a - d, ny = c + d - a - b;
      const l = Math.hypot(nx, ny) || 1;
      nx /= l; ny /= l;
      for (let k = 0; k + 1 < pts.length; k += 2)
        out.push({ x0: pts[k][0], y0: pts[k][1], x1: pts[k + 1][0], y1: pts[k + 1][1], nx, ny, seed: hash(i * 7 + k, j * 13) });
    }
  return out;
}

const hex = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const ROCK_A = hex("#8b9470"), ROCK_B = hex("#a0a884");
const SAND = hex("#dacd90"), WET_SAND = hex("#b9a56c");
/** By depth: at the bank, then 1, 2, 3 and 4 tiles out. */
const SEA = ["#8ad0e2", "#5ab4dc", "#469fcf", "#3a8cc0", "#2f7ab0"].map(hex);
/** The colours of the grass, the woods' floor and the water, which differ from land to land (lands.ts). */
export interface Soil { a: number[]; b: number[]; wood: number[]; water: number[][] }
const COMMON: Soil = { a: hex("#7dae48"), b: hex("#8dc257"), wood: hex("#55923a"), water: SEA };
export const SOILS: Partial<Record<Island, Soil>> = {
  shore: { a: hex("#8fb05c"), b: hex("#a3c06b"), wood: hex("#6f9a4c"), water: SEA },
  dale: { a: hex("#7fa65a"), b: hex("#94b96b"), wood: hex("#5b8a4b"), water: ["#a4dbe4", "#74c1d8", "#569fca", "#437fb6", "#356da6"].map(hex) },
  deepwood: { a: hex("#68983f"), b: hex("#79aa4b"), wood: hex("#44782f"), water: SEA },
  fen: { a: hex("#8a9d4c"), b: hex("#9fb05a"), wood: hex("#6c853e"), water: ["#a9c3a2", "#7fa99a", "#66948d", "#527f80", "#436c72"].map(hex) },
};

/** Texture pixels per tile. */
export const RES = 16;

/** Whole tiles, from (x0, y0) up to but not including (x1, y1). */
export interface Box { x0: number; y0: number; x1: number; y1: number }
export const WHOLE: Box = { x0: 0, y0: 0, x1: N, y1: N };

/** The part of the map two maps differ in, with room for how far a change shows; null if they are the same. */
export function changedBox(a: TerrainMap, b: TerrainMap): Box | null {
  let x0 = N, y0 = N, x1 = -1, y1 = -1;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) {
    const x = i % N, y = (i / N) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  // Depth is counted up to 4 tiles from a bank, and colours blend a tile further.
  const FAR = 5;
  return x1 < 0 ? null : { x0: Math.max(0, x0 - FAR), y0: Math.max(0, y0 - FAR), x1: Math.min(N, x1 + FAR + 1), y1: Math.min(N, y1 + FAR + 1) };
}

/** The ground's colours in tile space: RES pixels a tile, RGBA, row by row, for all of the map or a part of it. The caller lays it down in perspective. */
export function paintGround(f: Fields, box: Box = WHOLE, soil: Soil = COMMON): Uint8ClampedArray<ArrayBuffer> {
  const W = (box.x1 - box.x0) * RES, H = (box.y1 - box.y0) * RES, px = new Uint8ClampedArray(W * H * 4);
  const c = [0, 0, 0], { a: GRASS_A, b: GRASS_B, wood: FOREST, water: WATER } = soil;
  const toward = (to: number[], k: number) => { for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * k; };
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const x = box.x0 + (i + 0.5) / RES, y = box.y0 + (j + 0.5) / RES;
      const broad = noise(x * 0.35 + 5, y * 0.35), mid = noise(x * 1.1, y * 1.1 + 17), fine = noise(x * 6, y * 6);
      const wet = wetAt(f, x, y);
      if (wet < 0.58) {
        // Woods and rock wander further than banks: nothing is placed by their edge.
        const wx = x + (mid - 0.5) * 0.7, wy = y + (broad - 0.5) * 0.7;
        const g = broad * 0.65 + mid * 0.35;
        for (let k = 0; k < 3; k++) c[k] = GRASS_A[k] + (GRASS_B[k] - GRASS_A[k]) * g;
        toward(FOREST, ease(0.2, 0.8, sample(f.forest, wx, wy)));
        const r = ease(0.28, 0.72, sample(f.rock, wx, wy) + (fine - 0.5) * 0.25);
        if (r > 0) for (let k = 0; k < 3; k++) c[k] += (ROCK_A[k] + (ROCK_B[k] - ROCK_A[k]) * mid - c[k]) * r;
        toward(SAND, ease(0.16, 0.34, sample(f.near, x, y) + (mid - 0.5) * 0.14));
        toward(WET_SAND, ease(0.3, 0.46, wet) * 0.75);
      }
      if (wet > 0.42) {
        const d = Math.max(0, Math.min(3.999, (sample(f.depth, x, y) - 0.5) * 1.15 + (mid - 0.5) * 0.35)), n = Math.floor(d), u = d - n;
        const k = ease(0.42, 0.58, wet);
        for (let q = 0; q < 3; q++) c[q] += (WATER[n][q] + (WATER[n + 1][q] - WATER[n][q]) * u - c[q]) * k;
      }
      const grain = 1 + (fine - 0.5) * (wet > 0.5 ? 0.025 : 0.07), o = (j * W + i) * 4;
      px[o] = c[0] * grain; px[o + 1] = c[1] * grain; px[o + 2] = c[2] * grain; px[o + 3] = 255;
    }
  return px;
}
