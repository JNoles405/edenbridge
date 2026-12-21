// Workshop pace: how hard a workshop's crew is pushed, picked in its Inspector.
//   rush     more out, for the same inputs per item; more fire risk; costs mood.
//   steady   the game as designed (no field on the building).
//   careful  less out, but each item takes fewer inputs (workshops with inputs only).
// The multipliers act on the building's report (sim.ts analyze), so rates,
// time away and the input shortages all follow from them.

import { BUILDINGS } from "./config";
import type { Building, GameState } from "./sim";

export type Pace = "rush" | "careful";
export const PACE: Record<Pace, { icon: string; name: string; out: number; inputs: number; fire: number }> = {
  rush: { icon: "🔥", name: "Rush", out: 1.3, inputs: 1.3, fire: 1.6 },
  careful: { icon: "🪶", name: "Careful", out: 0.8, inputs: 0.6, fire: 1 },
};
/** Mood each rushed workshop costs the town, and the most it can cost. */
export const RUSH_MOOD = -1.5;
export const RUSH_MOOD_CAP = -8;

export const paceOf = (b: Pick<Building, "pace">) => (b.pace ? PACE[b.pace] : null);
/** Can this building change pace at all, and may it work carefully (it has inputs)? */
export function paceChoices(b: Pick<Building, "type">): Pace[] {
  const def = BUILDINGS[b.type];
  if (!def.workers || !def.produces) return [];
  return def.consumes && Object.keys(def.consumes).length ? ["rush", "careful"] : ["rush"];
}
export function rushMood(s: GameState) {
  const n = s.buildings.filter((b) => b.pace === "rush" && b.level >= 1).length;
  return n ? { n, value: Math.max(RUSH_MOOD_CAP, RUSH_MOOD * n) } : null;
}
