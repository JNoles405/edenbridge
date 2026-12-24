// Siege engines, built one at a time in the siege workshop. Catapults march
// with the army: each knocks a tenth off the foe's strength, needs three
// soldiers to work it, and makes a long journey longer. Ballistas stand on
// the town wall and add to its defence, one for every eight pieces of wall.
// Pure: time comes in as `now`.

import { TROOPS, sizeOf, type Foe, type Force } from "./army";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { BUILDINGS, levelScale, type Resource, type ResourceBag } from "./config";
import { advance, type GameState } from "./sim";
import { wallReport } from "./walls";

export type Engine = "catapult" | "ballista";
export const ENGINES: Record<Engine, { name: string; many: string; icon: string; text: string; cost: ResourceBag; seconds: number }> = {
  catapult: { name: "Catapult", many: "catapults", icon: "🪨", text: "Goes with the army. Each takes a tenth off the foe's strength, up to four, and needs 3 soldiers.", cost: { coins: 250, planks: 60, iron: 25, tools: 4 }, seconds: 900 },
  ballista: { name: "Ballista", many: "ballistas", icon: "🏹", text: "Stands on the wall: +25 defence. One for every 8 pieces of wall.", cost: { coins: 200, planks: 40, iron: 30, tools: 3 }, seconds: 600 },
};
export const ENGINE_KINDS: Engine[] = ["catapult", "ballista"];
/** Engines one workshop has room for at level 1. */
export const ENGINE_ROOM = 3;
export const BREACH = 0.1, BREACH_MOST = 4, ENGINE_CREW = 3;
/** A march with catapults takes this much longer. */
export const HAUL = 1.25;
export const BALLISTA_GUARD = 25, BALLISTA_WALL = 8;

export interface Engines { catapult: number; ballista: number; making?: { kind: Engine; startedAt: number; endsAt: number } }

export const enginesOf = (s: GameState): Engines => s.engines ?? { catapult: 0, ballista: 0 };
export const engineRoom = (s: GameState) => s.buildings.reduce((n, b) => n + (b.type === "siege" && b.level >= 1 ? Math.round(ENGINE_ROOM * levelScale(b.level)) : 0), 0);
/** Every engine the town owns, those on the march and in the making too. */
export function engineCount(s: GameState) {
  const e = enginesOf(s);
  return e.catapult + e.ballista + (e.making ? 1 : 0) + (s.army?.march?.catapults ?? 0);
}

export function engineBlocker(s: GameState, k: Engine): string | null {
  if (!Object.hasOwn(ENGINES, k)) return "No such engine";
  const shop = s.buildings.find((b) => b.type === "siege" && b.level >= 1);
  if (!shop) return `Build a ${BUILDINGS.siege.name.toLowerCase()} first`;
  if (enginesOf(s).making) return "One engine at a time";
  if (!(shop.workers ?? 0)) return "Nobody is at work in the workshop";
  if (engineCount(s) >= engineRoom(s)) return "No room for another: upgrade the workshop";
  return canAfford(s.resources, ENGINES[k].cost) ? null : "Not enough resources";
}
export function makeEngine(state: GameState, k: Engine, now: number): Result {
  const s = structuredClone(advance(state, now)), why = engineBlocker(s, k);
  if (why) return { ok: false, error: why };
  for (const [r, v] of Object.entries(ENGINES[k].cost) as [Resource, number][]) s.resources[r] -= v;
  s.engines = { ...enginesOf(s), making: { kind: k, startedAt: now, endsAt: now + ENGINES[k].seconds * 1000 } };
  return { ok: true, state: s };
}
export const nextEngine = (s: GameState, t: number) => (s.engines?.making && s.engines.making.endsAt > t ? s.engines.making.endsAt : Infinity);
/** An engine is finished. Mutates `s`. */
export function resolveEngines(s: GameState, t: number) {
  const m = s.engines?.making;
  if (!m || m.endsAt > t) return;
  delete s.engines!.making;
  if (!s.engines![m.kind]) chronicle(s, m.endsAt, `The siege workshop finished its first ${ENGINES[m.kind].name.toLowerCase()}.`);
  s.engines![m.kind]++;
}

/** A foe after `n` catapults have been at their walls: the same mix, fewer of them. */
export function soften(foe: Foe, n: number): Foe {
  if (n <= 0) return foe;
  const k = 1 - BREACH * Math.min(BREACH_MOST, n);
  return { ...foe, strength: Math.round(foe.strength * k), force: Object.fromEntries(TROOPS.map((t) => [t, Math.round(foe.force[t] * k)])) as Force };
}
/** Why these catapults cannot go with these soldiers, or null. */
export function haulBlocker(s: GameState, send: Force, n: number): string | null {
  if (!n) return null;
  if (!Number.isInteger(n) || n < 0 || n > BREACH_MOST || n > enginesOf(s).catapult) return "Not that many catapults";
  return sizeOf(send) < n * ENGINE_CREW ? `Each catapult needs ${ENGINE_CREW} soldiers` : null;
}
/** What comes home of `n` catapults: all after a win, half after a defeat. */
export const hauledHome = (n: number, won: boolean) => (won ? n : Math.floor(n / 2));

/** Ballistas that have a place on the wall. */
export const ballistasUp = (s: GameState) => Math.min(enginesOf(s).ballista, Math.floor(wallReport(s).walls / BALLISTA_WALL));
export const ballistaDefence = (s: GameState) => BALLISTA_GUARD * ballistasUp(s);
/** Which wall pieces carry them: spread evenly round the Town Hall, whatever order it was built in. */
export function ballistaSpots(s: GameState): number[] {
  const n = ballistasUp(s);
  if (!n) return [];
  const hall = s.buildings.find((b) => b.type === "townhall") ?? s.buildings[0], way = (b: { x: number; y: number }) => Math.atan2(b.y - hall.y - 1.5, b.x - hall.x - 1.5);
  const wall = s.buildings.filter((b) => b.type === "wall" && b.level >= 1).sort((a, b) => way(a) - way(b));
  return Array.from({ length: n }, (_, i) => wall[Math.floor(((i + 0.5) * wall.length) / n)].id);
}
