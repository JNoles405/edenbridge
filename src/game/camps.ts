// Bandit camps: from Town Hall 3, every CAMP_TICK_MS a camp may be pitched on
// a plot past the town's land. It stands CAMP_LIFE_MS unless the town clears
// it, and every camp standing makes bandit raids more likely. Camps are worked
// out from the seed and the clock (like weather), so they need no event split;
// only the cleared ones are stored. Attacking pits the town's defence plus its
// militia against the camp, at once and with a known outcome. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { PLOTS, START_HI, START_LO, landOf, plotXY } from "./land";
import { MILITIA_BREAD, militiaSize, towerDefence } from "./raids";
import { seasonEpoch } from "./seasons";
import type { GameState } from "./sim";
import { advance, analyze } from "./sim";

export const CAMP_TICK_MS = 12 * 3_600_000;
export const CAMP_LIFE_MS = 3 * 24 * 3_600_000;
export const CAMP_CHANCE = 0.4;
export const CAMP_FROM_LEVEL = 3;
/** How much each standing camp adds to the chance of a raid (×). */
export const CAMP_RAID = 0.5;

export interface Camp { id: number; plot: number; strength: number; since: number; until: number }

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
    const strength = Math.round((20 + 10 * thOf(s)) * (0.8 + 0.5 * roll(s.seed, k, 97)));
    out.push({ id: k, plot, strength, since, until });
  }
  return out;
}

export const campRaidMult = (s: GameState, t: number) => 1 + CAMP_RAID * Math.min(3, campsAt(s, t).length);

/** The force the town can send: its standing defence plus the militia. */
export function attackForce(s: GameState) {
  const a = analyze(s);
  return { force: towerDefence(s) + militiaSize(a), bread: militiaSize(a) * MILITIA_BREAD };
}

export function attackBlocker(s: GameState, id: number, now: number): string | null {
  if (!campsAt(s, now).some((c) => c.id === id)) return "No camp there now";
  const { bread } = attackForce(s);
  if (s.resources.bread < bread) return `The militia needs ${bread} bread`;
  return null;
}

/** Attack a camp: win if the force is at least its strength. Either way the militia's bread is spent. */
export function attackCamp(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  const why = attackBlocker(s, id, now);
  if (why) return { ok: false, error: why };
  const camp = campsAt(s, now).find((c) => c.id === id)!;
  const { force, bread } = attackForce(s);
  const next = structuredClone(s);
  next.resources.bread -= bread;
  if (force >= camp.strength) {
    const coins = 6 * camp.strength;
    next.resources.coins += coins;
    next.reputation = (next.reputation ?? 0) + 2;
    next.campsCleared = [...(next.campsCleared ?? []), id].slice(-20);
    next.lastCamp = { id, won: true, coins };
    chronicle(next, now, `The militia burned a bandit camp of ${camp.strength} and brought back ${coins} coins.`);
  } else {
    next.lastCamp = { id, won: false, coins: 0 };
    chronicle(next, now, `The militia (${force}) was beaten back from a bandit camp of ${camp.strength}.`);
  }
  return { ok: true, state: next };
}
