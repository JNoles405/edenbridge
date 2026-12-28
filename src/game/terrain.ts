import { MAP_SIZE, OLD_MAP, type Terrain } from "./config";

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

/** Noise laid out for a map of `size`; past that it goes on without a seam, and what lies inside never changes. */
function valueNoise(seed: number, size: number, cell: number) {
  const r = rng(seed);
  const g = Math.ceil(size / cell) + 2;
  const grid = Array.from({ length: g * g }, () => r());
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const gx = x / cell, gy = y / cell;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const tx = smooth(gx - x0), ty = smooth(gy - y0);
    const v = (i: number, j: number) => (i < g && j < g ? grid[j * g + i] : rng(seed ^ Math.imul(i + 1, 73856093) ^ Math.imul(j + 1, 19349663))());
    const a = v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx;
    const b = v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx;
    return a * (1 - ty) + b * ty;
  };
}

export const CENTER = OLD_MAP / 2 - 1; // town hall origin
const CLEAR_RADIUS = 6;

export type TerrainMap = Terrain[]; // index y * MAP_SIZE + x

const cache = new Map<string, TerrainMap>();

/** The kinds of island a new town can be founded on. */
export type HomeIsland = "river" | "wildwood" | "highlands" | "lakeland";
/** Those, the lands of lands.ts, the two kinds of land a second settlement can have (holding.ts), and the drowned valley (scenarios.ts). */
export type Island = HomeIsland | "shore" | "dale" | "deepwood" | "fen" | "coast" | "mountain" | "drowned" | "isle";
export const ISLANDS: Record<HomeIsland, { icon: string; name: string; blurb: string; forest: number; rock: number; rockAnywhere: boolean; ponds: number }> = {
  river: { icon: "🏞️", name: "River valley", blurb: "Balanced: a river, woods, some rock and a pond.", forest: 0.62, rock: 0.7, rockAnywhere: false, ponds: 1 },
  wildwood: { icon: "🌲", name: "Wildwood", blurb: "Deep forest all around: wood is easy, open ground and stone are scarce.", forest: 0.5, rock: 0.78, rockAnywhere: false, ponds: 1 },
  highlands: { icon: "⛰️", name: "Highlands", blurb: "Rocky hills on both banks: stone and iron come easily, farmland is short.", forest: 0.68, rock: 0.6, rockAnywhere: true, ponds: 0 },
  lakeland: { icon: "💧", name: "Lakeland", blurb: "Lakes and meadows: fine for fish and farms, but floods reach further.", forest: 0.66, rock: 0.74, rockAnywhere: false, ponds: 3 },
};

export function generateTerrain(seed: number, island: Island = "river"): TerrainMap {
  const key = `${seed}:${island}`;
  const hit = cache.get(key);
  if (hit) return hit;
  if (island === "coast" || island === "mountain") {
    const map = settlersLand(seed, island);
    cache.set(key, map);
    return map;
  }
  if (island === "isle") {
    const map = smallIsle(seed);
    cache.set(key, map);
    return map;
  }
  if (island === "shore" || island === "dale" || island === "deepwood" || island === "fen") {
    const map = homeland(seed, island);
    cache.set(key, map);
    return map;
  }
  if (island === "drowned") {
    const map = drownedLand(seed);
    cache.set(key, map);
    return map;
  }
  const kind = ISLANDS[island] ?? ISLANDS.river;
  const n = MAP_SIZE;
  const forest = valueNoise(seed ^ 0x1234, OLD_MAP, 7);
  const rocks = valueNoise(seed ^ 0x9876, OLD_MAP, 5);
  const wobble = valueNoise(seed ^ 0x5555, OLD_MAP, 9);
  const map: TerrainMap = new Array(n * n).fill("grass");
  const riverPhase = rng(seed)() * Math.PI * 2;
  for (let y = 0; y < n; y++) {
    const cx = 11 + 5 * Math.sin(y / 7 + riverPhase) + (wobble(3, y) - 0.5) * 6;
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const dc = Math.max(Math.abs(x - CENTER - 1), Math.abs(y - CENTER - 1));
      if (Math.abs(x - cx) < 1.6) map[i] = "water";
      else if (dc <= CLEAR_RADIUS) map[i] = "grass";
      else if (forest(x, y) > kind.forest) map[i] = "forest";
      else if (rocks(x, y) > kind.rock && (kind.rockAnywhere ? Math.abs(x - cx) > 3 : x > cx + 4)) map[i] = "rock";
    }
  }
  // Ponds: the first in the lower right for farms on that side; Lakeland has more, away from the town.
  const pr = rng(seed ^ 0xabc);
  const spots: [number, number][] = [[34 + Math.floor(pr() * 6), 32 + Math.floor(pr() * 6)], [33 + Math.floor(pr() * 6), 8 + Math.floor(pr() * 6)], [10 + Math.floor(pr() * 6), 36 + Math.floor(pr() * 6)]];
  // The land to the south and east has ponds of its own, clear of the old squares.
  const fr = rng(seed ^ 0xdef), far: [number, number][] = [[55 + Math.floor(fr() * 9), 14 + Math.floor(fr() * 14)], [28 + Math.floor(fr() * 12), 55 + Math.floor(fr() * 9)], [56 + Math.floor(fr() * 8), 54 + Math.floor(fr() * 10)]];
  for (const [px, py] of [...spots.slice(0, kind.ponds), ...far.slice(0, kind.ponds)])
    for (let y = py - 3; y <= py + 3; y++)
      for (let x = px - 4; x <= px + 4; x++) {
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        if (Math.max(Math.abs(x - CENTER - 1), Math.abs(y - CENTER - 1)) <= CLEAR_RADIUS) continue;
        if (((x - px) / 4.2) ** 2 + ((y - py) / 3.2) ** 2 <= 1) map[y * n + x] = "water";
      }
  cache.set(key, map);
  return map;
}

/**
 * The lands of lands.ts. All of them have the river where every town has it, down the west side: boats, mills and
 * floods count on that. The coast has the open sea down the east side; the valley has crags behind it and beyond it;
 * the forest leaves only clearings; the marsh is full of pools.
 */
function homeland(seed: number, kind: "shore" | "dale" | "deepwood" | "fen"): TerrainMap {
  const n = MAP_SIZE, mid = CENTER + 1, map: TerrainMap = new Array(n * n).fill("grass"), phase = rng(seed)() * Math.PI * 2;
  const forest = valueNoise(seed ^ 0x1234, OLD_MAP, kind === "deepwood" ? 8 : 6), rocks = valueNoise(seed ^ 0x9876, OLD_MAP, 5), wobble = valueNoise(seed ^ 0x5555, OLD_MAP, 9), pools = valueNoise(seed ^ 0x3333, OLD_MAP, 4);
  // South of the old squares the sea draws back and the crags fall away, or the new land there would be no use to anybody.
  const south = (y: number) => Math.max(0, y - OLD_MAP + 1);
  for (let y = 0; y < n; y++) {
    const cx = 11 + 5 * Math.sin(y / 7 + phase) + (wobble(3, y) - 0.5) * 6;
    for (let x = 0; x < n; x++) {
      const i = y * n + x, dc = Math.max(Math.abs(x - mid), Math.abs(y - mid)), w = wobble(x, y) - 0.5, f = forest(x, y), r = rocks(x, y);
      if (Math.abs(x - cx) < 1.6) { map[i] = "water"; continue; }
      const bank = Math.abs(x - cx) < 3;
      if (kind === "shore") {
        const shore = 41 + w * 5 - 3 * Math.exp(-(((y - mid) / 6) ** 2)) + Math.min(24, south(y) * 1.6);
        if (x > shore) map[i] = "water";
        else if (dc > CLEAR_RADIUS && x < shore - 2.5) map[i] = f > 0.63 ? "forest" : r > 0.76 && x > cx + 4 ? "rock" : "grass";
      } else if (kind === "dale") {
        // Past the old east edge the crags end and open on a second valley.
        const wall = Math.min(y, (x < OLD_MAP ? OLD_MAP - 1 - x : (x - OLD_MAP) * 1.6) + south(y) * 1.2) + w * 9;
        if (((x - 37) / 4) ** 2 + ((y - 36 - w * 3) / 3.2) ** 2 <= 1) map[i] = "water";
        else if (dc <= CLEAR_RADIUS || bank) continue;
        else if (wall < 6.5) map[i] = "rock";
        else map[i] = f > 0.64 ? "forest" : r > 0.66 ? "rock" : "grass";
      } else if (dc <= CLEAR_RADIUS) continue;
      else if (kind === "deepwood") map[i] = f > 0.4 ? "forest" : r > 0.72 ? "rock" : "grass";
      else map[i] = pools(x, y) > 0.7 && !bank && dc > CLEAR_RADIUS + 1 ? "water" : f > 0.67 ? "forest" : r > 0.78 && x > cx + 4 ? "rock" : "grass";
    }
  }
  return map;
}

/** The shared island (isle.ts): one round piece of land with the sea on every side, a few trees and rocks at the back. */
function smallIsle(seed: number): TerrainMap {
  const n = MAP_SIZE, forest = valueNoise(seed ^ 0x1234, OLD_MAP, 5), rocks = valueNoise(seed ^ 0x9876, OLD_MAP, 4), wobble = valueNoise(seed ^ 0x5555, OLD_MAP, 7), map: TerrainMap = new Array(n * n).fill("water"), mid = CENTER + 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const far = Math.hypot(x - mid, y - mid) + (wobble(x, y) - 0.5) * 6;
    if (far > 13) continue;
    const back = x + y < mid * 2 - 4;
    map[y * n + x] = far < 6.5 || far > 11.4 ? "grass" : back && rocks(x, y) > 0.74 ? "rock" : forest(x, y) > (back ? 0.52 : 0.7) ? "forest" : "grass";
  }
  return map;
}

/** Islands: a small dry rise in the middle, and more land beyond the water. */
function drownedLand(seed: number): TerrainMap {
  const n = MAP_SIZE, land = valueNoise(seed ^ 0x7777, OLD_MAP, 6), forest = valueNoise(seed ^ 0x1234, OLD_MAP, 5), rocks = valueNoise(seed ^ 0x9876, OLD_MAP, 4), wobble = valueNoise(seed ^ 0x5555, OLD_MAP, 5), map: TerrainMap = new Array(n * n).fill("water"), mid = CENTER + 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, far = Math.hypot(x - mid, y - mid) + (wobble(x, y) - 0.5) * 5;
    // A ring of water round the rise, then islands wherever the land is high.
    if (far < 7.5) map[i] = "grass";
    else if (far > 9.5 && land(x, y) > 0.47) map[i] = forest(x, y) > 0.62 ? "forest" : rocks(x, y) > 0.72 ? "rock" : "grass";
  }
  return map;
}

/** The coast: the sea along the front right, a bay in the middle of it, woods behind. The mountains: crags along the back and both sides, a high meadow and a tarn. */
function settlersLand(seed: number, kind: "coast" | "mountain"): TerrainMap {
  const n = MAP_SIZE, forest = valueNoise(seed ^ 0x1234, OLD_MAP, 6), rocks = valueNoise(seed ^ 0x9876, OLD_MAP, 5), wobble = valueNoise(seed ^ 0x5555, OLD_MAP, 8), map: TerrainMap = new Array(n * n).fill("grass"), mid = CENTER + 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, dc = Math.max(Math.abs(x - mid), Math.abs(y - mid)), w = wobble(x, y) - 0.5;
    if (kind === "coast") {
      const shore = 36 + w * 6 - 3 * Math.exp(-(((y - mid) / 7) ** 2));
      if (x > shore) map[i] = "water";
      else if (dc <= CLEAR_RADIUS + 1 || x > shore - 4) map[i] = "grass";
      else if (forest(x, y) > (x < 12 ? 0.42 : 0.62)) map[i] = "forest";
      else if (rocks(x, y) > 0.8) map[i] = "rock";
    } else {
      const wall = Math.min(x, y) + w * 9;
      if (((x - 38) / 4.6) ** 2 + ((y - 33 - w * 3) / 3.6) ** 2 <= 1) map[i] = "water";
      else if (wall < 8) map[i] = "rock";
      else if (dc <= CLEAR_RADIUS) map[i] = "grass";
      else if (rocks(x, y) > 0.68) map[i] = "rock";
      else if (forest(x, y) > 0.6) map[i] = "forest";
    }
  }
  return map;
}

export const terrainAt = (map: TerrainMap, x: number, y: number): Terrain | undefined =>
  x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE ? undefined : map[y * MAP_SIZE + x];

/**
 * The number a square goes by in a save (never `y * MAP_SIZE + x`, which changes when the map grows): the first
 * 48 × 48 squares count as they always did, and the newer ones after them.
 */
export const squareKey = (x: number, y: number) => (x < OLD_MAP && y < OLD_MAP ? y * OLD_MAP + x : OLD_MAP * OLD_MAP + y * MAP_SIZE + x);
export function squareXY(key: number): { x: number; y: number } {
  const w = key < OLD_MAP * OLD_MAP ? OLD_MAP : MAP_SIZE, k = key < OLD_MAP * OLD_MAP ? key : key - OLD_MAP * OLD_MAP;
  return { x: k % w, y: Math.floor(k / w) };
}

/** Squares the town's labourers have changed (shape.ts), by squareKey. */
export type Shaped = Record<number, Terrain>;
// Kept twice: by the object, which is quick, and by what is in it, so that a copy of the state gets the very same map
// (the ground is painted once for each map).
const byObject = new WeakMap<Shaped, { key: string; map: TerrainMap }>(), byContent = new Map<string, TerrainMap>(), natural = new WeakMap<TerrainMap, TerrainMap>();
const KEEP_MAPS = 12;

/** The terrain of this town's island, as it is now. */
export function terrainOf(s: { seed: number; island?: Island; shaped?: Shaped }): TerrainMap {
  const base = generateTerrain(s.seed, s.island);
  if (!s.shaped) return base;
  const land = `${s.seed}:${s.island ?? "river"}`, hit = byObject.get(s.shaped);
  if (hit?.key === land) return hit.map;
  const key = land + JSON.stringify(s.shaped);
  let map = byContent.get(key);
  if (!map) {
    map = [...base];
    for (const [i, t] of Object.entries(s.shaped)) { const { x, y } = squareXY(Number(i)); if (y < MAP_SIZE) map[y * MAP_SIZE + x] = t; }
    natural.set(map, base);
    if (byContent.size >= KEEP_MAPS) byContent.delete(byContent.keys().next().value!);
    byContent.set(key, map);
  }
  byObject.set(s.shaped, { key: land, map });
  return map;
}

/** The same land before anybody dug in it. The river of a town is this one's: boats, wheels and floods keep to it. */
export const naturalOf = (map: TerrainMap): TerrainMap => natural.get(map) ?? map;
