// Town plans: buildings drawn on the ground before they are paid for. The
// builders work down the list in the order it was drawn, starting each one as
// soon as the stores can pay for it and a builder is free, while the player is
// away as well. Pure but for workPlans, which changes the state it is given.

import { breakGround, buildTime, canAfford, checkPlacement, placeCost, type Result } from "./commands";
import { type BuildingType, type Resource, type ResourceBag } from "./config";
import { advance, analyze, buildersOf, type Building, type GameState } from "./sim";

export interface Plan { id: number; type: BuildingType; x: number; y: number }
export const PLANS_TOWNHALL = 2;
export const MOST_PLANS = 80;
/** How often waiting builders look at the stores again while nobody is watching. */
const LOOK_MS = 10 * 60_000;

const hallLevel = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
export const plansOf = (s: GameState): Plan[] => s.plans ?? [];
const standing = (p: Plan): Building => ({ id: p.id, type: p.type, level: 1, x: p.x, y: p.y });

/** Why a building cannot be planned here. Other plans count as built, so a bridge may be planned tile by tile. */
export function planBlocker(s: GameState, type: BuildingType, x: number, y: number): string | null {
  if (hallLevel(s) < PLANS_TOWNHALL) return `Plans can be drawn from Town Hall level ${PLANS_TOWNHALL}`;
  if (plansOf(s).length >= MOST_PLANS) return "The plan is full: let the builders catch up";
  return checkPlacement({ ...s, buildings: [...s.buildings, ...plansOf(s).map(standing)] }, type, x, y);
}

export function planAt(state: GameState, type: BuildingType, x: number, y: number, now: number): Result {
  const s = advance(state, now), why = planBlocker(s, type, x, y);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  next.plans = [...plansOf(next), { id: next.nextId++, type, x, y }];
  workPlans(next, now);
  return { ok: true, state: next };
}

/** Rub out one plan, every plan of a kind, or (with neither) the lot. */
export function rubOut(state: GameState, id: number, type: BuildingType | null, now: number): Result {
  const s = advance(state, now), left = plansOf(s).filter((p) => (id ? p.id !== id : type ? p.type !== type : false));
  if (left.length === plansOf(s).length) return { ok: false, error: "No such plan" };
  const next = { ...s, plans: left };
  if (!left.length) { delete (next as GameState).plans; delete (next as GameState).plansPaused; }
  return { ok: true, state: next };
}

/** Send a kind of building to the front of the list. */
export function planFirst(state: GameState, type: BuildingType, now: number): Result {
  const s = advance(state, now), all = plansOf(s);
  if (!all.some((p) => p.type === type)) return { ok: false, error: "No such plan" };
  const next = structuredClone(s);
  next.plans = [...all.filter((p) => p.type === type), ...all.filter((p) => p.type !== type)];
  workPlans(next, now);
  return { ok: true, state: next };
}

export function pausePlans(state: GameState, on: boolean, now: number): Result {
  const next = structuredClone(advance(state, now));
  if (on) next.plansPaused = true;
  else { delete next.plansPaused; workPlans(next, now); }
  return { ok: true, state: next };
}

/** Everything still to be paid for. */
export function plansCost(s: GameState): ResourceBag {
  const sum: ResourceBag = {};
  for (const p of plansOf(s)) for (const [r, v] of Object.entries(placeCost(s, p.type, p.x, p.y)) as [Resource, number][]) sum[r] = (sum[r] ?? 0) + v;
  return sum;
}

export type PlanWait = { for: "goods"; plan: Plan; missing: ResourceBag } | { for: "builder"; plan: Plan } | { for: "ground"; plan: Plan; why: string } | { for: "paused" };
/** What the builders are waiting for, or null when there is nothing to do. */
export function plansWait(s: GameState): PlanWait | null {
  if (!plansOf(s).length) return null;
  if (s.plansPaused) return { for: "paused" };
  let ground: PlanWait | null = null;
  for (const plan of plansOf(s)) {
    const why = checkPlacement(s, plan.type, plan.x, plan.y);
    if (why) { ground ??= { for: "ground", plan, why }; continue; }
    const cost = placeCost(s, plan.type, plan.x, plan.y);
    if (canAfford(s.resources, cost)) return { for: "builder", plan };
    return { for: "goods", plan, missing: Object.fromEntries((Object.entries(cost) as [Resource, number][]).filter(([r, v]) => s.resources[r] < v).map(([r, v]) => [r, Math.ceil(v - s.resources[r])])) };
  }
  return ground;
}

/** When the builders should next look: only plans waiting for goods need a time of their own, as a builder coming free is an event already. */
export function nextPlan(s: GameState, t: number): number {
  return plansOf(s).length && !s.plansPaused ? (Math.floor(t / LOOK_MS) + 1) * LOOK_MS : Infinity;
}

/**
 * Start whatever can be started, in order. A plan the stores cannot pay for
 * holds up those after it, or cheap things would keep the dear one waiting for
 * ever; a plan that cannot stand where it is yet is passed over, and one whose
 * ground has been built on is dropped. Changes `s`; returns how many began.
 */
export function workPlans(s: GameState, t: number): number {
  if (!s.plans?.length || s.plansPaused) return 0;
  let begun = 0, busy: number | null = null;
  const crew = buildersOf(s), left: Plan[] = [];
  let stop = false;
  for (const p of s.plans) {
    if (stop) { left.push(p); continue; }
    const why = checkPlacement(s, p.type, p.x, p.y);
    if (why === "Tile occupied") continue;
    if (why) { left.push(p); continue; }
    if (!canAfford(s.resources, placeCost(s, p.type, p.x, p.y))) { left.push(p); stop = true; continue; }
    if (buildTime(s, p.type, 1) > 0) {
      busy ??= analyze(s).buildersBusy;
      if (busy >= crew) { left.push(p); stop = true; continue; }
      busy++;
    }
    breakGround(s, p.type, p.x, p.y, t);
    begun++;
  }
  if (left.length) s.plans = left;
  else delete s.plans;
  if (begun) s.planned = (s.planned ?? 0) + begun;
  return begun;
}
