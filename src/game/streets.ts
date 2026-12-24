// Street surfaces. A road tile starts as packed earth and can be paved with
// cobbles, then with flagstones (`Building.paved`, 2 or 3). Homes on a paved
// street are happier, and every workshop does better the more of its way to
// the Town Hall is paved (`paveMult`, part of its output in `analyze`). A whole
// street is paved at a time, or the whole town, nearest the Town Hall first and
// as far as the stores go. Pure.

import { BUILDINGS, MAP_SIZE, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, pay, type Result } from "./commands";
import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";

export const PAVING: Record<number, { name: string; from: number; cost: ResourceBag; harmony: number }> = {
  2: { name: "Cobbles", from: 3, cost: { coins: 20, stone: 8 }, harmony: 5 },
  3: { name: "Flagstones", from: 6, cost: { coins: 60, stone: 20 }, harmony: 10 },
};
export const TOP_PAVING = 3;
/** Output a workshop gains from a way paved with cobbles all along; twice this for flagstones. */
export const PAVE_HAUL = 0.05;

export const pavedOf = (b: Pick<Building, "paved">) => b.paved ?? 1;

/** Steps from the Town Hall along the roads (0 beside it, -1 off the network), and the paving passed on the way, added up. */
export interface Ways { steps: Int16Array; paving: Int16Array }

/** The best-connected road tile beside a footprint: how paved its way is (0..2 on average), and the best paving at the door. */
export function doorstep(ways: Ways, paved: (i: number) => number, x0: number, y0: number, size: number) {
  let steps = Infinity, way = 0, door = 0;
  const n = MAP_SIZE;
  for (let i = 0; i < size; i++)
    for (const [x, y] of [[x0 + i, y0 - 1], [x0 + i, y0 + size], [x0 - 1, y0 + i], [x0 + size, y0 + i]]) {
      if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const k = y * n + x, d = ways.steps[k];
      if (d < 0) continue;
      door = Math.max(door, paved(k) - 1);
      const w = ways.paving[k] / (d + 1);
      if (d < steps || (d === steps && w > way)) { steps = d; way = w; }
    }
  return { way, door };
}

/** The straight run of road a tile lies on, along x or y, whichever is longer. */
export function streetOf(s: GameState, a: Pick<Analysis, "occupancy">, id: number): Building[] {
  const byId = new Map(s.buildings.map((b) => [b.id, b])), b = byId.get(id);
  if (!b || b.type !== "road") return [];
  const run = (dx: number, dy: number) => {
    const out = [b];
    for (const e of [1, -1]) for (let k = e; ; k += e) {
      const x = b.x + dx * k, y = b.y + dy * k;
      const o = x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE ? undefined : byId.get(a.occupancy[y * MAP_SIZE + x]);
      if (o?.type !== "road" || o.level < 1) break;
      out.push(o);
    }
    return out;
  };
  const h = run(1, 0), v = run(0, 1);
  return h.length >= v.length ? h : v;
}

const distance = (s: GameState) => {
  const hall = s.buildings.find((b) => b.type === "townhall"), mid = BUILDINGS.townhall.size / 2;
  return (b: Building) => (hall ? Math.abs(b.x + 0.5 - hall.x - mid) + Math.abs(b.y + 0.5 - hall.y - mid) : 0);
};

/** The next surface for a street (or, with no id, for the whole town): its least-paved tiles, as many as the stores can pay for. */
export function pavePlan(s: GameState, a: Pick<Analysis, "occupancy">, id?: number) {
  const roads = id === undefined ? s.buildings.filter((b) => b.type === "road" && b.level >= 1) : streetOf(s, a, id);
  if (!roads.length) return null;
  const low = Math.min(...roads.map(pavedOf));
  if (low >= TOP_PAVING) return null;
  const grade = low + 1, g = PAVING[grade], far = distance(s);
  const rough = roads.filter((b) => pavedOf(b) === low).sort((p, q) => far(p) - far(q) || p.id - q.id);
  const times = (n: number) => Object.fromEntries((Object.entries(g.cost) as [Resource, number][]).map(([r, v]) => [r, v * n])) as ResourceBag;
  let n = rough.length;
  while (n > 1 && !canAfford(s.resources, times(n))) n--;
  return { grade, n, of: rough.length, ids: rough.slice(0, n).map((b) => b.id), cost: times(n), from: g.from };
}

export function paveBlocker(s: GameState, a: Pick<Analysis, "occupancy" | "townhallLevel">, id?: number): string | null {
  const p = pavePlan(s, a, id);
  if (!p) return "It is paved as finely as can be";
  if (a.townhallLevel < p.from) return `${PAVING[p.grade].name}: from Town Hall ${p.from}`;
  return canAfford(s.resources, p.cost) ? null : "Not enough resources";
}

/** Pave the street a road tile lies on; id 0 paves the town. */
export function pave(state: GameState, id: number, now: number): Result {
  const s = advance(state, now), a = analyze(s), at = id || undefined, why = paveBlocker(s, a, at), p = pavePlan(s, a, at);
  if (why || !p) return { ok: false, error: why ?? "Nothing to pave" };
  const next = structuredClone(s), first = !s.buildings.some((b) => pavedOf(b) >= p.grade), ids = new Set(p.ids);
  pay(next, p.cost);
  for (const b of next.buildings) if (ids.has(b.id)) b.paved = p.grade;
  if (first) chronicle(next, now, p.grade === 2 ? "The town laid its first cobbles. No more mud to the ankles." : "The first flagstones were laid, as fine as any city's.");
  return { ok: true, state: next };
}

/** How much of the town's road has a surface, 0 to 1. */
export const pavedShare = (s: GameState) => {
  const roads = s.buildings.filter((b) => b.type === "road");
  return roads.length ? roads.filter((b) => pavedOf(b) > 1).length / roads.length : 0;
};
