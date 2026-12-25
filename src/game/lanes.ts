// Getting a road to a building that has none. Roads may cut through forest and
// rock (dearer than grass), and `roadLane` finds the cheapest way back to the
// town's own streets, over bridges where it must. Pure.

import { canAfford, pay, type Result } from "./commands";
import { BUILDINGS, MAP_SIZE, isWay, type ResourceBag } from "./config";
import { landOf, plotOf } from "./land";
import { wetPlots } from "./marsh";
import { roadCostOn } from "./roadcost";
import { advance, analyze, type GameState } from "./sim";
import { terrainOf } from "./terrain";

export interface LaneTile { x: number; y: number; type: "road" | "bridge" }
export interface Lane { tiles: LaneTile[]; cost: ResourceBag }

/** The cheapest way from a building to the streets the Town Hall is on; null when nothing leads there. */
export function roadLane(s: GameState, id: number): Lane | null {
  const me = s.buildings.find((b) => b.id === id), a = analyze(s);
  if (!me || isWay(me.type) || a.reports.get(id)?.connected !== false) return null;
  const at = (x: number, y: number) => y * MAP_SIZE + x, land = terrainOf(s), own = new Set(landOf(s)), wet = new Set(wetPlots(s)), bridges = a.townhallLevel >= BUILDINGS.bridge.unlockAt;
  const ways = new Map<number, boolean>(), taken = new Set<number>(), hall = s.buildings.find((b) => b.type === "townhall");
  if (!hall) return null;
  for (const b of s.buildings) {
    if (isWay(b.type)) { ways.set(at(b.x, b.y), false); continue; }
    for (let y = b.y; y < b.y + BUILDINGS[b.type].size; y++) for (let x = b.x; x < b.x + BUILDINGS[b.type].size; x++) taken.add(at(x, y));
  }
  const round = (b: { x: number; y: number }, n: number) => Array.from({ length: n }, (_, i) => [[b.x + i, b.y - 1], [b.x + i, b.y + n], [b.x - 1, b.y + i], [b.x + n, b.y + i]]).flat();
  const beside = (x: number, y: number) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE;
  // The streets that already reach the hall, and the ground right beside it.
  const goal = new Set(round(hall, BUILDINGS.townhall.size).filter(([x, y]) => inside(x, y)).map(([x, y]) => at(x, y))), net = [...goal].filter((i) => ways.has(i));
  for (let k = 0; k < net.length; k++) for (const [x, y] of beside(net[k] % MAP_SIZE, Math.floor(net[k] / MAP_SIZE))) {
    const i = at(x, y);
    if (inside(x, y) && ways.has(i) && !goal.has(i)) { goal.add(i); net.push(i); }
  }
  /** Coins a tile takes, or null where no road can go. A bridge's other materials count as coins do. */
  const price = (x: number, y: number) => {
    const i = at(x, y);
    if (!inside(x, y) || taken.has(i)) return null;
    if (ways.has(i)) return 0;
    if (!own.has(plotOf(x, y)) || wet.has(plotOf(x, y))) return null;
    if (land[i] === "water") return bridges ? Object.values(BUILDINGS.bridge.cost).reduce((n, v) => n + v, 0) : null;
    return roadCostOn(land[i]).coins!;
  };
  const best = new Map<number, number>(), from = new Map<number, number>(), open = new Map<number, number>();
  const reach = (x: number, y: number, prev: number, sum: number) => {
    const p = price(x, y), i = at(x, y);
    if (p === null) return;
    // A little for every step, so that of two free ways the short one is taken.
    const total = sum + p + 0.01;
    if (total >= (best.get(i) ?? Infinity)) return;
    best.set(i, total);
    from.set(i, prev);
    open.set(i, total);
  };
  for (const [x, y] of round(me, BUILDINGS[me.type].size)) reach(x, y, -1, 0);
  while (open.size) {
    let i = -1, low = Infinity;
    for (const [k, v] of open) if (v < low) { low = v; i = k; }
    open.delete(i);
    if (goal.has(i)) {
      const tiles: LaneTile[] = [], cost: ResourceBag = {};
      for (let j = i; j >= 0; j = from.get(j)!) {
        if (ways.has(j)) continue;
        const type = land[j] === "water" ? "bridge" : "road";
        tiles.push({ x: j % MAP_SIZE, y: Math.floor(j / MAP_SIZE), type });
        for (const [r, v] of Object.entries(type === "bridge" ? BUILDINGS.bridge.cost : roadCostOn(land[j])) as [keyof ResourceBag, number][]) cost[r] = (cost[r] ?? 0) + v;
      }
      return { tiles, cost };
    }
    for (const [x, y] of beside(i % MAP_SIZE, Math.floor(i / MAP_SIZE))) reach(x, y, i, low);
  }
  return null;
}

/** Lay that road, all at once. */
export function layLane(state: GameState, id: number, now: number): Result {
  const s = advance(state, now), lane = roadLane(s, id);
  if (!lane) return { ok: false, error: s.buildings.some((b) => b.id === id) && analyze(s).reports.get(id)?.connected ? "It has a road already" : LANE_SHUT };
  if (!canAfford(s.resources, lane.cost)) return { ok: false, error: "Not enough resources" };
  const next = structuredClone(s);
  pay(next, lane.cost);
  for (const t of lane.tiles) next.buildings.push({ id: next.nextId++, level: 1, ...t });
  return { ok: true, state: next };
}
/** What to do when there is no way at all. */
export const LANE_SHUT = "Marsh, water or land you do not own shuts it in: drain the marsh or buy the plot beside it, or move the building";
