// Thieves and the night watch. From Town Hall 3, every THEFT_TICK_MS a hashed
// roll may send a thief: likelier the richer and the unhappier the town. A
// thief picks one building and takes a little of what it makes, or coins from
// a home. A watch house with watchmen in it covers the streets round it: most
// thieves who try there are caught, and fined. Nobody's own town robs another.
// Pure: rolls come from the seed and the slot.

import { BUILDINGS, RESOURCES, isHome, type Resource } from "./config";
import { DIFFICULTY } from "./difficulty";
import { gap, roll } from "./fire";
import { lawTheftMult } from "./laws";
import { contentmentOf } from "./mood";
import { seasonEpoch } from "./seasons";
import { jobsAt, type Building, type GameState } from "./sim";

export const THEFT_FROM_LEVEL = 3;
export const THEFT_TICK_MS = 3 * 3_600_000;
/** A town with fewer coins than this is not worth the trouble. */
export const THEFT_MIN_COINS = 300;
export const THEFT_CHANCE = 0.15;
/** Up to this much more for riches (full at RICH_PER_LEVEL coins a Town Hall level), and for misery (from mood 60 down to 20). */
export const THEFT_RICH = 0.25;
export const RICH_PER_LEVEL = 2500;
export const THEFT_SAD = 0.3;
/** The share taken, and the most it comes to in coins or goods for each Town Hall level. */
export const THEFT_SHARE = 0.08;
export const THEFT_CAP = 60;
/** Chance to catch a thief under a fully manned watch, and with nobody watching. */
export const CATCH_WATCHED = 0.85;
export const CATCH_LUCK = 0.1;
/** The fine, for each Town Hall level. */
export const THEFT_FINE = 40;
/** People talk about a theft for this long. */
export const THEFT_TALK_MS = 6 * 3_600_000;
export const THEFT_MOOD = -4;
/** Mood when every home is under the watch's eye. */
export const WATCHED_MOOD = 3;

export interface Theft { at: number; id: number; res: Resource; n: number; caught: boolean }

const levelOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
/** How far a watch house sees, in empty tiles from its walls. */
export const watchReach = (level: number) => (BUILDINGS.watchhouse.watches ?? 0) + Math.floor((Math.max(1, level) - 1) / 3);
const crewOf = (b: Building) => Math.min(1, (b.workers ?? 0) / Math.max(1, jobsAt(b.type, b.level)));
/** How well a building is watched, 0 to 1: the best manned watch house in reach. */
export const watchOver = (s: GameState, b: Building) => s.buildings.reduce((n, w) => (w.type === "watchhouse" && w.level >= 1 && gap(w, b) <= watchReach(w.level) ? Math.max(n, crewOf(w)) : n), 0);
/** The share of the homes under the watch's eye. */
export function watchedHomes(s: GameState) {
  const homes = s.buildings.filter((b) => isHome(b.type) && b.level >= 1);
  return homes.length ? homes.reduce((n, b) => n + watchOver(s, b), 0) / homes.length : 0;
}

export function nextTheftTick(s: GameState, t: number) {
  const e = seasonEpoch(s);
  return e + (Math.floor((t - e) / THEFT_TICK_MS) + 1) * THEFT_TICK_MS;
}

/** The chance that a thief tries on the next tick. */
export function theftChance(s: GameState) {
  const th = levelOf(s);
  if (th < THEFT_FROM_LEVEL || s.resources.coins < THEFT_MIN_COINS) return 0;
  const rich = Math.min(1, s.resources.coins / (RICH_PER_LEVEL * th)), sad = Math.max(0, Math.min(1, (60 - contentmentOf(s)) / 40));
  return Math.min(0.9, (THEFT_CHANCE + THEFT_RICH * rich + THEFT_SAD * sad) * DIFFICULTY[s.difficulty ?? "normal"].raids * lawTheftMult(s));
}

/** What a thief would find in a building: what it makes, or a purse. */
function lootAt(s: GameState, b: Building): Resource | null {
  if (b.level < 1 || b.construction) return null;
  if (isHome(b.type)) return "coins";
  const made = RESOURCES.find((r) => BUILDINGS[b.type].produces?.[r]);
  return made && s.resources[made] >= 20 ? made : null;
}

/** On a theft tick, a thief may try their luck. Mutates `s`. */
export function resolveThefts(s: GameState, t: number): Theft | null {
  const since = t - seasonEpoch(s);
  if (since % THEFT_TICK_MS !== 0) return null;
  const slot = since / THEFT_TICK_MS;
  if (roll(s.seed, slot, 61) >= theftChance(s)) return null;
  const marks = s.buildings.filter((b) => lootAt(s, b));
  if (!marks.length) return null;
  const b = marks[Math.floor(roll(s.seed, slot, 62) * marks.length)], res = lootAt(s, b)!, th = levelOf(s), eye = watchOver(s, b);
  const caught = roll(s.seed, slot, 63) < CATCH_LUCK + (CATCH_WATCHED - CATCH_LUCK) * eye;
  const n = caught ? THEFT_FINE * th : Math.floor(Math.min(THEFT_CAP * th, s.resources[res] * THEFT_SHARE));
  if (caught) {
    s.resources.coins += n;
    s.thievesCaught = (s.thievesCaught ?? 0) + 1;
  } else s.resources[res] -= n;
  s.lastTheft = { at: t, id: b.id, res: caught ? "coins" : res, n, caught };
  return s.lastTheft;
}

/** What thieves and watchmen do to the mood. */
export function watchMoods(s: GameState, t: number) {
  const out: { label: string; value: number }[] = [], l = s.lastTheft;
  if (l && !l.caught && t < l.at + THEFT_TALK_MS) out.push({ label: "A thief got away", value: THEFT_MOOD });
  const w = watchedHomes(s);
  if (w > 0) out.push({ label: `Safe streets (${Math.round(w * 100)}% of homes watched)`, value: WATCHED_MOOD * w });
  return out;
}
