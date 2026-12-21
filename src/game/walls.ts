// Walls and gates. Stone walls (1×1, dragged out like roads) and gates (a
// flag on a road tile: carts pass, raiders don't) close off the town. Bandits
// come in from the map's edge: every home they can reach without crossing a
// wall or a gate is outside the ring. Homes inside add defence and keep more
// of their goods when a band breaks in. Pure: nothing here reads the clock.

import { BUILDINGS, MAP_SIZE, isHome, levelScale, type ResourceBag } from "./config";
import { canAfford, type Result } from "./commands";
import { chronicle } from "./chronicle";
import { advance, type GameState } from "./sim";

/** Defence per Town Hall level from a town wholly inside its walls. */
export const WALL_GUARD = 15;
/** When a band breaks in, homes inside the walls lose this much less. */
export const WALL_SHELTER = 0.5;
export const GATE_COST: ResourceBag = { stone: 30, planks: 10 };
export const WALLS_FROM = BUILDINGS.wall.unlockAt;

const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
const residentsOf = (type: Parameters<typeof isHome>[0], level: number) => Math.round((BUILDINGS[type].residents ?? 0) * levelScale(Math.max(1, level)));

/** Tiles raiders cannot cross: finished walls and gated roads. */
function barriers(s: GameState) {
  const n = MAP_SIZE, block = new Uint8Array(n * n);
  for (const b of s.buildings) {
    if ((b.type === "wall" && b.level >= 1) || (b.type === "road" && b.gate)) block[b.y * n + b.x] = 1;
  }
  return block;
}

/** Every tile bandits can reach walking in from the map's edge (1 = reachable). */
export function reachable(s: GameState): Uint8Array {
  const n = MAP_SIZE, block = barriers(s), seen = new Uint8Array(n * n);
  const q: number[] = [];
  for (let i = 0; i < n; i++) {
    for (const k of [i, (n - 1) * n + i, i * n, i * n + n - 1]) if (!block[k] && !seen[k]) { seen[k] = 1; q.push(k); }
  }
  while (q.length) {
    const k = q.pop()!, x = k % n, y = (k - x) / n;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const j = ny * n + nx;
      if (!block[j] && !seen[j]) { seen[j] = 1; q.push(j); }
    }
  }
  return seen;
}

export interface WallReport {
  walls: number;
  gates: number;
  /** Residents in homes inside the ring, and in all homes. */
  inside: number;
  total: number;
  /** 0..1: the share of residents inside. */
  share: number;
  /** Home ids the raiders can reach. */
  outside: number[];
}

const cache = new WeakMap<GameState, WallReport>();

/** How well the walls close off the town. Cached per state object. */
export function wallReport(s: GameState): WallReport {
  const hit = cache.get(s);
  if (hit) return hit;
  const walls = s.buildings.filter((b) => b.type === "wall" && b.level >= 1).length;
  const gates = s.buildings.filter((b) => b.type === "road" && b.gate).length;
  let inside = 0, total = 0;
  const outside: number[] = [];
  const reach = walls + gates > 0 ? reachable(s) : null;
  for (const b of s.buildings) {
    if (!isHome(b.type) || b.level < 1) continue;
    const r = residentsOf(b.type, b.level), sz = BUILDINGS[b.type].size;
    total += r;
    let open = !reach;
    for (let y = b.y; !open && y < b.y + sz; y++) for (let x = b.x; !open && x < b.x + sz; x++) if (reach![y * MAP_SIZE + x]) open = true;
    if (open) outside.push(b.id);
    else inside += r;
  }
  const rep = { walls, gates, inside, total, share: total ? inside / total : 0, outside };
  cache.set(s, rep);
  return rep;
}

/** Defence the walls add against a raid. */
export const wallDefence = (s: GameState) => Math.round(WALL_GUARD * thOf(s) * wallReport(s).share);
/** How much of a raid's take the walls let through (1 = all). */
export const wallTakeMult = (s: GameState) => 1 - WALL_SHELTER * wallReport(s).share;

export function gateBlocker(s: GameState, id: number): string | null {
  const b = s.buildings.find((x) => x.id === id);
  if (!b || b.type !== "road") return "Gates go on roads";
  if (b.level < 1) return "Wait for the road to be finished";
  if (thOf(s) < WALLS_FROM) return `Gates come with walls, at Town Hall ${WALLS_FROM}`;
  if (!b.gate && !canAfford(s.resources, GATE_COST)) return "Not enough resources";
  return null;
}

/** Put a gate on a road tile, or take one down (free). */
export function toggleGate(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  const why = gateBlocker(s, id);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const b = next.buildings.find((x) => x.id === id)!;
  if (b.gate) delete b.gate;
  else {
    for (const [r, v] of Object.entries(GATE_COST)) next.resources[r as keyof typeof next.resources] -= v ?? 0;
    b.gate = true;
    if (!s.buildings.some((x) => x.gate)) chronicle(next, now, "The town hung its first gate: carts pass, bandits do not.");
  }
  return { ok: true, state: next };
}
