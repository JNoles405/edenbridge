// Upgrades waiting their turn. Like the town plans (plans.ts), but for
// buildings that already stand: put some on the list, and the builders raise
// them one after another as goods and hands allow, while the player is away as
// well. A building may be on the list more than once, one level each time.
// Pure but for workRaises, which changes the state it is given.

import { canAfford, nextLevelCost, nextLevelTime, type Result } from "./commands";
import { BUILDINGS, isWay, type Resource, type ResourceBag } from "./config";
import { plansWait } from "./plans";
import { isWork } from "./works";
import { advance, analyze, buildersOf, type Building, type GameState } from "./sim";

export const RAISES_TOWNHALL = 2;
export const MOST_RAISES = 40;
/** How often waiting builders look at the stores again while nobody is watching. */
const LOOK_MS = 10 * 60_000;

const hallLevel = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
export const raisesOf = (s: GameState): number[] => s.raises ?? [];
/** The level a building will have once the work under way and its turns on the list are done. */
export const raisedTo = (s: GameState, b: Building) => (b.construction?.toLevel ?? b.level) + raisesOf(s).filter((id) => id === b.id).length;

/** Why this building cannot be put on the list (again), or null. */
export function queueBlocker(s: GameState, id: number): string | null {
  const b = s.buildings.find((x) => x.id === id);
  if (!b) return "No such building";
  if (hallLevel(s) < RAISES_TOWNHALL) return `From Town Hall level ${RAISES_TOWNHALL}`;
  if (isWork(b.type)) return "Raised in stages: hand over what it wants";
  if (isWay(b.type) || raisedTo(s, b) >= BUILDINGS[b.type].maxLevel) return "Max level";
  if (raisesOf(s).length >= MOST_RAISES) return "The list is full: let the builders catch up";
  return null;
}

/** Put buildings on the list, one level each, in this order. What cannot go on is passed over. */
export function queueRaises(state: GameState, ids: number[], now: number): Result {
  const next = structuredClone(advance(state, now));
  let why: string | null = "Nothing was picked", put = 0;
  for (const id of ids) {
    const no = queueBlocker(next, id);
    if (no) { why = no; continue; }
    next.raises = [...raisesOf(next), id];
    put++;
  }
  if (!put) return { ok: false, error: why };
  workRaises(next, now);
  return { ok: true, state: next };
}

/** Take the turn at this place off the list, or with -1 the whole list. */
export function dropRaise(state: GameState, at: number, now: number): Result {
  const s = advance(state, now), list = raisesOf(s);
  if (!list.length || !Number.isInteger(at) || at < -1 || at >= list.length) return { ok: false, error: "Nothing there to take off" };
  const next = { ...s, raises: at === -1 ? [] : list.filter((_, i) => i !== at) };
  if (!next.raises.length) delete (next as GameState).raises;
  return { ok: true, state: next };
}

/** Move the turn at this place to the front. */
export function raiseFirst(state: GameState, at: number, now: number): Result {
  const next = structuredClone(advance(state, now)), list = raisesOf(next);
  if (!Number.isInteger(at) || at < 1 || at >= list.length) return { ok: false, error: "Nothing there to move" };
  next.raises = [list[at], ...list.filter((_, i) => i !== at)];
  workRaises(next, now);
  return { ok: true, state: next };
}

/** What stops this building being raised just now, goods and hands aside. */
function held(s: GameState, b: Building): string | null {
  if (b.construction) return "work is still going on there";
  if (b.fire) return "it is on fire";
  if (b.flood) return "it is under water";
  if (b.type !== "townhall" && b.level >= hallLevel(s)) return `the Town Hall must reach level ${b.level + 1}`;
  return null;
}

export type RaiseWait = { for: "goods"; id: number; missing: ResourceBag } | { for: "builder"; id: number } | { for: "held"; id: number; why: string } | { for: "plans" };
/** What the list is waiting for, or null when it is empty. */
export function raisesWait(s: GameState): RaiseWait | null {
  if (!raisesOf(s).length) return null;
  if (plansWait(s)?.for === "goods") return { for: "plans" };
  let first: RaiseWait | null = null;
  for (const id of raisesOf(s)) {
    const b = s.buildings.find((x) => x.id === id);
    if (!b) continue;
    const why = held(s, b);
    if (why) { first ??= { for: "held", id, why }; continue; }
    const cost = nextLevelCost(s, b);
    if (canAfford(s.resources, cost)) return { for: "builder", id };
    return { for: "goods", id, missing: Object.fromEntries((Object.entries(cost) as [Resource, number][]).filter(([r, v]) => s.resources[r] < v).map(([r, v]) => [r, Math.ceil(v - s.resources[r])])) };
  }
  return first;
}

export const nextRaise = (s: GameState, t: number) => (raisesOf(s).length ? (Math.floor(t / LOOK_MS) + 1) * LOOK_MS : Infinity);

/**
 * Start what can be started, in order. New buildings on the plans come first,
 * and one the stores cannot pay for holds up those behind it, or cheap work
 * would keep the dear waiting for ever. Changes `s`; returns how many began.
 */
export function workRaises(s: GameState, t: number): number {
  if (!s.raises?.length || plansWait(s)?.for === "goods") return 0;
  const crew = buildersOf(s), left: number[] = [];
  let busy: number | null = null, stop = false, begun = 0;
  for (const id of s.raises) {
    const b = s.buildings.find((x) => x.id === id);
    if (!b || (!b.construction && b.level >= BUILDINGS[b.type].maxLevel)) continue;
    if (stop || held(s, b)) { left.push(id); continue; }
    const cost = nextLevelCost(s, b);
    if (!canAfford(s.resources, cost) || (busy ??= analyze(s).buildersBusy) >= crew) { left.push(id); stop = true; continue; }
    for (const [r, v] of Object.entries(cost) as [Resource, number][]) s.resources[r] -= v;
    b.construction = { toLevel: b.level + 1, startedAt: t, endsAt: t + nextLevelTime(s, b) * 1000 };
    busy++;
    begun++;
  }
  if (left.length) s.raises = left; else delete s.raises;
  return begun;
}
