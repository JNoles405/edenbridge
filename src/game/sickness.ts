import { landSick } from "./lands";
import {
  BUILDINGS, FIRE_TICK_MS, SICK_CATCH, SICK_RECOVER, SICK_RECOVER_TENDED, levelScale,
} from "./config";
import { roll } from "./fire";
import { seasonAt, seasonEpoch } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";
import { careMult, illnessMult } from "./research";
import { CROWD_SICK, townHealth } from "./health";

/** Whether sickness ticks matter after `t`: in winter, or while anyone is ill. */
export const sicknessSeason = (s: GameState, t: number) => seasonAt(s, t).season === "winter" || (s.sick ?? 0) > 0 || townHealth(s).weighted > 0;

/** Sick residents the town's herbalists can tend right now. */
export function careCapacity(s: GameState, a: Analysis) {
  let care = 0;
  for (const b of s.buildings) {
    const heals = BUILDINGS[b.type].heals;
    const r = a.reports.get(b.id);
    if (!heals || !r?.active || !r.jobs || b.strike || b.fire) continue;
    care += heals * careMult(s) * levelScale(b.level) * (r.staffed / r.jobs);
  }
  return care;
}

/** Round `x` down or up, up with probability equal to its fraction. */
const roundRoll = (x: number, r: number) => Math.floor(x) + (r < x - Math.floor(x) ? 1 : 0);

/**
 * On a town tick, some of the sick recover, then (in winter) some of the
 * healthy fall ill, in proportion to the cold of the last step. `a` is the
 * layout analysis at `t`. Mutates `s`.
 */
export function resolveSickness(s: GameState, a: Analysis, t: number) {
  const since = t - seasonEpoch(s);
  if (since % FIRE_TICK_MS !== 0) return;
  const slot = since / FIRE_TICK_MS;
  let sick = Math.min(s.sick ?? 0, a.residents);
  if (sick > 0) {
    const tended = Math.min(sick, careCapacity(s, a));
    const expected = tended * SICK_RECOVER_TENDED + (sick - tended) * SICK_RECOVER;
    sick -= Math.min(sick, roundRoll(expected, roll(s.seed, slot, 11)));
  }
  // Crowded streets without clean water or drains (health.ts) fall ill in any season.
  const health = townHealth(s);
  const healthy = a.residents - sick;
  let catchRate = health.risk * CROWD_SICK;
  if (seasonAt(s, t).season === "winter") {
    const cold = 1 - Math.max(0, Math.min(1, s.warm ?? 1));
    catchRate += cold * (1 + health.risk);
  }
  if (catchRate > 0) sick += Math.min(healthy, roundRoll(healthy * catchRate * SICK_CATCH * illnessMult(s) * landSick(s) * health.care, roll(s.seed, slot, 13)));
  if (sick > 0) s.sick = sick;
  else delete s.sick;
}
