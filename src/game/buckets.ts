// Fighting a fire by hand. A bucket chain from the river, the fountain or
// anybody's rain barrel can put out a fire that no well reaches, if the people
// keep the water moving (the game is Buckets in render/buckets.ts). A building
// that burned all the same is repaired for less than the level cost. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { BUILDINGS, type ResourceBag } from "./config";
import { advance, type Building, type GameState } from "./sim";

/** Once the chain has the fire, it is out this soon. */
export const CHAIN_OUT_MS = 60_000;
/** After a failed try the people need their breath back. */
export const CHAIN_REST_MS = 3 * 60_000;
/** The most a failed first try holds the fire back, for a fire that was nearly out. */
export const CHAIN_HOLD_MS = 5 * 60_000;
/** What a repair costs and takes, against building the level anew. */
export const REPAIR_COST = 0.4, REPAIR_TIME = 0.5;

/** Whether the next level is one that a fire took. */
export const repairing = (b: Building) => (b.burned ?? 0) > b.level;
export const repairCost = (cost: ResourceBag): ResourceBag => Object.fromEntries(Object.entries(cost).map(([r, n]) => [r, Math.ceil(n * REPAIR_COST)]));

export function chainBlocker(s: GameState, id: number, now: number): string | null {
  const b = s.buildings.find((x) => x.id === id);
  if (!b) return "No such building";
  if (!b.fire) return "The fire is out";
  if (b.fire.doused) return "There is water on it already";
  if (b.fire.tried !== undefined && now < b.fire.tried + CHAIN_REST_MS) return "The chain is getting its breath back";
  return null;
}
/** The fire a chain is needed at most: the one that burns out first. */
export const needsChain = (s: GameState, now: number) => s.buildings.filter((b) => !chainBlocker(s, b.id, now)).sort((a, b) => b.level - a.level || a.fire!.endsAt - b.fire!.endsAt)[0] ?? null;

/** The end of a bucket chain: `score` is how much of the fire it put out, 0 to 100. */
export function fightFire(state: GameState, id: number, score: number, now: number): Result {
  const s = advance(state, now), why = chainBlocker(s, id, now);
  if (why) return { ok: false, error: why };
  if (!Number.isInteger(score) || score < 0 || score > 100) return { ok: false, error: "That cannot be" };
  const next = structuredClone(s), b = next.buildings.find((x) => x.id === id)!, f = b.fire!;
  if (score === 100) {
    f.doused = true;
    f.endsAt = Math.min(f.endsAt, now + CHAIN_OUT_MS);
    chronicle(next, now, `A bucket chain saved the ${BUILDINGS[b.type].name.toLowerCase()} from the fire.`);
  } else {
    if (f.tried === undefined) f.endsAt += Math.round((CHAIN_HOLD_MS * score) / 100);
    f.tried = now;
  }
  return { ok: true, state: next };
}
