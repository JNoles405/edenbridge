// Walls and gates. Stone walls (1×1, dragged out like roads) and gates (a
// flag on a road tile: carts pass, raiders don't) close off the town. Bandits
// come in from the map's edge: every home they can reach without crossing a
// wall or a gate is outside the ring. Homes inside add defence and keep more
// of their goods when a band breaks in. Pure: nothing here reads the clock.

import { BUILDINGS, MAP_SIZE, isHome, levelScale, type Resource, type ResourceBag } from "./config";
import { canAfford, type Result } from "./commands";
import { chronicle } from "./chronicle";
import { advance, type Building, type GameState } from "./sim";

/** Defence per Town Hall level from a town wholly inside its walls. */
export const WALL_GUARD = 15;
/** When a band breaks in, homes inside the walls lose this much less. */
export const WALL_SHELTER = 0.5;
/** How strong a piece of wall (its level) or a gate (its gateLevel) is. A gate costs twice as much to strengthen. */
export const GRADES: Record<number, { name: string; from: number; cost: ResourceBag }> = {
  1: { name: "Stone wall", from: 3, cost: {} },
  2: { name: "Battlements", from: 5, cost: { stone: 20, planks: 4 } },
  3: { name: "Fortress wall", from: 8, cost: { stone: 40, iron: 4 } },
};
export const TOP_GRADE = 3;
/** Each grade above the first adds this share of the defence, and this much shelter. */
export const GRADE_GUARD = 0.5, GRADE_SHELTER = 0.1;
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
  /** The average grade of the ring, 1 to 3. */
  grade: number;
  /** Residents in homes inside the ring, and in all homes. */
  inside: number;
  total: number;
  /** 0..1: the share of residents inside. */
  share: number;
  /** Home ids the raiders can reach. */
  outside: number[];
}

export const gradeOf = (b: Building) => Math.min(TOP_GRADE, b.type === "wall" ? b.level : b.gateLevel ?? 1);
const piecesOf = (s: GameState) => s.buildings.filter((b) => (b.type === "wall" && b.level >= 1) || (b.type === "road" && b.gate));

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
  const pieces = piecesOf(s), grade = pieces.length ? pieces.reduce((n, b) => n + gradeOf(b), 0) / pieces.length : 1;
  const rep = { walls, gates, grade, inside, total, share: total ? inside / total : 0, outside };
  cache.set(s, rep);
  return rep;
}

/** Defence the walls add against a raid. */
export const wallDefence = (s: GameState) => Math.round(WALL_GUARD * thOf(s) * wallReport(s).share * (1 + GRADE_GUARD * (wallReport(s).grade - 1)));
/** How much of a raid's take the walls let through (1 = all). */
export const shelterOf = (s: GameState) => (WALL_SHELTER + GRADE_SHELTER * (wallReport(s).grade - 1)) * wallReport(s).share;
export const wallTakeMult = (s: GameState) => 1 - shelterOf(s);

/** The next step for the wall: `n` of the `of` weakest pieces, as many as the stores can pay for (one if none), or null when all is done. */
export function strengthenPlan(s: GameState): { grade: number; n: number; of: number; ids: number[]; cost: ResourceBag; from: number } | null {
  const pieces = piecesOf(s), low = Math.min(...pieces.map(gradeOf));
  if (!pieces.length || low >= TOP_GRADE) return null;
  const grade = low + 1, g = GRADES[grade], weak = pieces.filter((b) => gradeOf(b) === low), ids: number[] = [], cost: ResourceBag = {};
  for (const b of weak) {
    const more = { ...cost };
    for (const [r, v] of Object.entries(g.cost) as [Resource, number][]) more[r] = (more[r] ?? 0) + v * (b.type === "road" ? 2 : 1);
    if (ids.length && !canAfford(s.resources, more)) break;
    ids.push(b.id);
    Object.assign(cost, more);
  }
  return { grade, n: ids.length, of: weak.length, ids, cost, from: g.from };
}
export function strengthenBlocker(s: GameState): string | null {
  const p = strengthenPlan(s);
  if (!p) return "The wall is as strong as it can be";
  if (thOf(s) < p.from) return `${GRADES[p.grade].name}: from Town Hall ${p.from}`;
  return canAfford(s.resources, p.cost) ? null : "Not enough resources";
}
/** Build the weakest pieces of the ring up a grade, as far as the stores go. */
export function strengthenWalls(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), why = strengthenBlocker(s), p = strengthenPlan(s);
  if (why || !p) return { ok: false, error: why ?? "Nothing to strengthen" };
  for (const [r, v] of Object.entries(p.cost) as [Resource, number][]) s.resources[r] -= v;
  for (const b of s.buildings) if (p.ids.includes(b.id)) { if (b.type === "wall") b.level = p.grade; else b.gateLevel = p.grade; }
  if (p.n === p.of) chronicle(s, now, p.grade === 2 ? "The town wall was given battlements all the way round." : "The town wall was built up into a fortress wall.");
  return { ok: true, state: s };
}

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
  if (b.gate) { delete b.gate; delete b.gateLevel; }
  else {
    for (const [r, v] of Object.entries(GATE_COST)) next.resources[r as keyof typeof next.resources] -= v ?? 0;
    b.gate = true;
    if (!s.buildings.some((x) => x.gate)) chronicle(next, now, "The town hung its first gate: carts pass, bandits do not.");
  }
  return { ok: true, state: next };
}
