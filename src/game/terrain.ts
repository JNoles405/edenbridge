import { MAP_SIZE, type Terrain } from "./config";

/** Seeded PRNG (mulberry32). Same seed -> same map on client and server. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise(seed: number, size: number, cell: number) {
  const r = rng(seed);
  const g = Math.ceil(size / cell) + 2;
  const grid = Array.from({ length: g * g }, () => r());
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const gx = x / cell, gy = y / cell;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const tx = smooth(gx - x0), ty = smooth(gy - y0);
    const v = (i: number, j: number) => grid[j * g + i];
    const a = v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx;
    const b = v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx;
    return a * (1 - ty) + b * ty;
  };
}

export const CENTER = Math.floor(MAP_SIZE / 2) - 1; // town hall origin
const CLEAR_RADIUS = 6;

export type TerrainMap = Terrain[]; // index y * MAP_SIZE + x

const cache = new Map<number, TerrainMap>();

export function generateTerrain(seed: number): TerrainMap {
  const hit = cache.get(seed);
  if (hit) return hit;
  const n = MAP_SIZE;
  const forest = valueNoise(seed ^ 0x1234, n, 7);
  const rocks = valueNoise(seed ^ 0x9876, n, 5);
  const wobble = valueNoise(seed ^ 0x5555, n, 9);
  const map: TerrainMap = new Array(n * n).fill("grass");
  const riverPhase = rng(seed)() * Math.PI * 2;
  for (let y = 0; y < n; y++) {
    const cx = 11 + 5 * Math.sin(y / 7 + riverPhase) + (wobble(3, y) - 0.5) * 6;
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const dc = Math.max(Math.abs(x - CENTER - 1), Math.abs(y - CENTER - 1));
      if (Math.abs(x - cx) < 1.6) map[i] = "water";
      else if (dc <= CLEAR_RADIUS) map[i] = "grass";
      else if (forest(x, y) > 0.62) map[i] = "forest";
      else if (rocks(x, y) > 0.7 && x > cx + 4) map[i] = "rock";
    }
  }
  // A pond in the lower right for farms on that side.
  const pr = rng(seed ^ 0xabc);
  const px = 34 + Math.floor(pr() * 6), py = 32 + Math.floor(pr() * 6);
  for (let y = py - 3; y <= py + 3; y++)
    for (let x = px - 4; x <= px + 4; x++) {
      if (x < 0 || y < 0 || x >= n || y >= n) continue;
      if (((x - px) / 4.2) ** 2 + ((y - py) / 3.2) ** 2 <= 1) map[y * n + x] = "water";
    }
  cache.set(seed, map);
  return map;
}

export const terrainAt = (map: TerrainMap, x: number, y: number): Terrain | undefined =>
  x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE ? undefined : map[y * MAP_SIZE + x];
