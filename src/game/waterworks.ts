// Running water. Aqueduct tiles carry water from any tile that touches the river
// or a pond, along whatever aqueduct tiles join on, and over a single road or
// wall tile when the arches go on beyond it. Fountains and bathhouses that touch
// a wet tile have running water: a fountain then serves the homes about it as
// well and drain and fights fire, and a bathhouse can open its doors. Pure, and
// nothing is stored.

import { BUILDINGS, MAP_SIZE, type BuildingType } from "./config";
import { gap } from "./fire";
import { terrainAt, terrainOf } from "./terrain";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Building, GameState } from "./sim";

/** Fountains and baths with running water serve homes, and fight fires, this near. */
export const WATER_REACH = 5;
/** Homes this near a working bathhouse use it. */
export const BATH_REACH = 8;
/** How much less often bathers fall ill. */
export const BATH_CARE = 0.6;
/** Fires near running water are out in this share of the time a well needs. */
export const WATER_DOUSE = 0.5;
/** What the water can be led to. */
export const FED: BuildingType[] = ["fountain", "bathhouse"];

/** A stretch of arches over a road or wall tile, along x or along y. */
export interface Span { x: number; y: number; alongX: boolean; wet: boolean }
export interface Waterworks {
  /** Every aqueduct tile (y * MAP_SIZE + x), and whether water runs in it. */
  tiles: Map<number, boolean>;
  /** Tiles that take water in from the bank. */
  heads: Set<number>;
  spans: Span[];
  /** Ids of the fountains and bathhouses with running water. */
  fed: Set<number>;
}

const NONE: Waterworks = { tiles: new Map(), heads: new Set(), spans: [], fed: new Set() };
/** Aqueducts, roads and fountains never change during a stretch of time, only by commands, which copy the buildings. */
const cache = new WeakMap<Building[], { n: number; works: Waterworks }>();

export function waterworks(s: Pick<GameState, "buildings" | "seed"> & Partial<GameState>): Waterworks {
  const hit = cache.get(s.buildings);
  if (hit?.n === s.buildings.length) return hit.works;
  const works = lay(s as GameState);
  cache.set(s.buildings, { n: s.buildings.length, works });
  return works;
}

function lay(s: GameState): Waterworks {
  const n = MAP_SIZE, ducts = s.buildings.filter((b) => b.type === "aqueduct");
  if (!ducts.length) return NONE;
  const terrain = terrainOf(s), tiles = new Map<number, boolean>(ducts.map((b) => [b.y * n + b.x, false]));
  const crossed = new Set(s.buildings.filter((b) => b.type === "road" || b.type === "wall").map((b) => b.y * n + b.x));
  const spans: Span[] = [];
  for (const { x, y } of ducts) {
    if (crossed.has(y * n + x + 1) && x + 2 < n && tiles.has(y * n + x + 2)) spans.push({ x: x + 1, y, alongX: true, wet: false });
    if (crossed.has((y + 1) * n + x) && tiles.has((y + 2) * n + x)) spans.push({ x, y: y + 1, alongX: false, wet: false });
  }
  const over = new Set(spans.map((p) => `${p.x},${p.y},${p.alongX}`));
  const heads = new Set(ducts.filter(({ x, y }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => terrainAt(terrain, x + dx, y + dy) === "water")).map((b) => b.y * n + b.x));
  const queue = [...heads];
  for (const k of queue) tiles.set(k, true);
  for (let h = 0; h < queue.length; h++) {
    const x = queue[h] % n, y = Math.floor(queue[h] / n);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const far = over.has(`${x + dx},${y + dy},${dx !== 0}`) ? 2 : 1, nx = x + dx * far, ny = y + dy * far, k = ny * n + nx;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || tiles.get(k) !== false) continue;
      tiles.set(k, true);
      queue.push(k);
    }
  }
  for (const p of spans) p.wet = !!tiles.get(p.alongX ? p.y * n + p.x - 1 : (p.y - 1) * n + p.x);
  const wet = ducts.filter((b) => tiles.get(b.y * n + b.x)), touches = (a: Building, b: Building) => {
    const size = BUILDINGS[a.type].size;
    const inX = b.x >= a.x && b.x < a.x + size, inY = b.y >= a.y && b.y < a.y + size;
    return (inX && (b.y === a.y - 1 || b.y === a.y + size)) || (inY && (b.x === a.x - 1 || b.x === a.x + size));
  };
  return { tiles, heads, spans, fed: new Set(s.buildings.filter((b) => FED.includes(b.type) && wet.some((d) => touches(b, d))).map((b) => b.id)) };
}

/** Whether a fountain or bathhouse has running water. */
export const hasWater = (s: GameState, b: Building) => waterworks(s).fed.has(b.id);

/** Running water close to this building: as good as a well and a drain. */
export function waterNear(s: GameState, b: Building) {
  const { fed } = waterworks(s);
  return fed.size > 0 && s.buildings.some((o) => o.level >= 1 && fed.has(o.id) && gap(o, b) < WATER_REACH);
}

/** Bathhouses open now: water, a crew, and no trouble. */
const openBaths = (s: GameState) => {
  const { fed } = waterworks(s);
  return fed.size ? s.buildings.filter((b) => b.type === "bathhouse" && b.level >= 1 && fed.has(b.id) && (b.workers ?? 0) > 0 && !b.strike && !b.fire && !b.flood) : [];
};

/** Whether the people of this home can go to the baths. */
export const bathNear = (s: GameState, b: Building) => openBaths(s).some((o) => gap(o, b) < BATH_REACH);
export { openBaths };
