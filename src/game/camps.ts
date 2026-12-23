// Bandit camps: from Town Hall 3, every CAMP_TICK_MS a camp may be pitched on
// a plot past the town's land. It stands CAMP_LIFE_MS unless the town clears
// it, and every camp standing makes bandit raids more likely. Camps are worked
// out from the seed and the clock (like weather), so they need no event split;
// only the cleared ones are stored. Marching on one is in muster.ts. Pure.

import type { ResourceBag } from "./config";
import { roll } from "./fire";
import { PLOTS, START_HI, START_LO, landOf, plotXY } from "./land";
import { MILITIA_BREAD, militiaSize, towerDefence } from "./raids";
import { seasonEpoch } from "./seasons";
import type { Analysis, GameState } from "./sim";
import { analyze } from "./sim";

export const CAMP_TICK_MS = 12 * 3_600_000;
export const CAMP_LIFE_MS = 3 * 24 * 3_600_000;
export const CAMP_CHANCE = 0.4;
export const CAMP_FROM_LEVEL = 3;
/** How much each standing camp adds to the chance of a raid (×). */
export const CAMP_RAID = 0.5;

/** From this Town Hall some camps are strongholds: far stronger, with a hoard worth an army's trouble. */
export const DEN_FROM_LEVEL = 5;
export const DEN_CHANCE = 0.3, DEN_STRENGTH = 2.2;

export interface Camp { id: number; plot: number; strength: number; since: number; until: number; den?: boolean }
/** What a camp holds, for whoever burns it. */
export const campLoot = (c: Camp): ResourceBag => (c.den ? { coins: 9 * c.strength, iron: Math.round(c.strength / 4), tools: Math.round(c.strength / 12) } : { coins: 6 * c.strength });

const OUTER: number[] = [];
for (let p = 0; p < PLOTS * PLOTS; p++) {
  const { px, py } = plotXY(p);
  if (px < START_LO || px > START_HI || py < START_LO || py > START_HI) OUTER.push(p);
}
const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;

/** The camps standing at time t (not cleared, not on the town's land). */
export function campsAt(s: GameState, t: number): Camp[] {
  if (thOf(s) < CAMP_FROM_LEVEL) return [];
  const e = seasonEpoch(s), own = new Set(landOf(s)), cleared = new Set(s.campsCleared ?? []);
  const out: Camp[] = [];
  const last = Math.floor((t - e) / CAMP_TICK_MS);
  for (let k = Math.max(1, last - Math.ceil(CAMP_LIFE_MS / CAMP_TICK_MS) + 1); k <= last; k++) {
    if (cleared.has(k) || roll(s.seed, k, 95) >= CAMP_CHANCE) continue;
    const since = e + k * CAMP_TICK_MS, until = since + CAMP_LIFE_MS;
    if (t >= until) continue;
    const plot = OUTER[Math.floor(roll(s.seed, k, 96) * OUTER.length)];
    if (own.has(plot)) continue;
    const den = thOf(s) >= DEN_FROM_LEVEL && roll(s.seed, k, 98) < DEN_CHANCE;
    const strength = Math.round((20 + 10 * thOf(s)) * (0.8 + 0.5 * roll(s.seed, k, 97)) * (den ? DEN_STRENGTH : 1));
    out.push({ id: k, plot, strength, since, until, ...(den ? { den } : {}) });
  }
  return out;
}

export const campRaidMult = (s: GameState, t: number) => 1 + CAMP_RAID * Math.min(3, campsAt(s, t).length);

/** The watch and the militia, when they march, and the bread that costs. */
export function attackForce(s: GameState, a: Analysis = analyze(s)) {
  return { force: towerDefence(s) + militiaSize(a), bread: militiaSize(a) * MILITIA_BREAD };
}
