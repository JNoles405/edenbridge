// Daughter towns: the prestige loop. A town at the top (Town Hall 10) can send
// settlers to found a new town. The new town starts small again but keeps the
// family's honours and a lasting legacy: more output from every workplace and
// a bigger purse to start with. Pure, like the rest of src/game: the seed and
// the time are passed in.

import { carryOver } from "./towns";
import { HEIRLOOMS, heirloomChoices, heirloomsOf, type HeirloomId } from "./heirlooms";
import { chronicle } from "./chronicle";
import { loreOf, type LandId } from "./lands";
import { advance, analyze, newGame, type GameState } from "./sim";
import type { Result } from "./commands";
import { nameProblem } from "./commands";

/** Town Hall level needed to found a daughter town. */
export const LEGACY_TOWNHALL = 10;
/** Output bonus for each town founded before this one... */
export const LEGACY_OUTPUT = 0.1;
/** ...up to this much. */
export const LEGACY_CAP = 0.5;
/** Extra coins to start with, for each town before. */
export const LEGACY_COINS = 2000;

export interface Legacy {
  /** Towns founded before this one. */
  generation: number;
  /** The towns before, oldest first, as they were when the settlers left. */
  ancestors: { name: string; residents: number; foundedAt?: number; leftAt: number }[];
  /** Heirlooms the family has carried, one per daughter town (heirlooms.ts). */
  heirlooms?: HeirloomId[];
}

/** Every workplace's output multiplier from the town's ancestry. */
export const legacyMult = (s: GameState) => 1 + Math.min(LEGACY_CAP, LEGACY_OUTPUT * (s.legacy?.generation ?? 0));

export function daughterBlocker(s: GameState): string | null {
  if (analyze(s).townhallLevel < LEGACY_TOWNHALL) return `Needs Town Hall level ${LEGACY_TOWNHALL}`;
  return null;
}

/**
 * Found a daughter town: a new city on a fresh map (from `seed`), keeping the
 * island (or on another land), difficulty, honours and legacy. The old town is left behind.
 */
export function foundDaughterTown(state: GameState, seed: number, name: string, now: number, heirloom?: HeirloomId, land?: LandId): Result {
  const s = advance(state, now);
  const blocked = daughterBlocker(s);
  if (blocked) return { ok: false, error: blocked };
  const problem = nameProblem(name);
  if (problem) return { ok: false, error: problem };
  const n = name.trim().replace(/\s+/g, " ");
  const mother = s.name ?? "Edenbridge";
  if (n === mother) return { ok: false, error: "Give the new town its own name" };
  if (heirloom && !heirloomChoices(s).includes(heirloom)) return { ok: false, error: "The family already has that heirloom" };
  const next = newGame(seed, now, { island: land ?? s.island, difficulty: s.difficulty });
  const ancestors = [...(s.legacy?.ancestors ?? []), { name: mother, residents: analyze(s).residents, foundedAt: s.foundedAt ?? s.seasonEpoch, leftAt: now }];
  const heirlooms = [...heirloomsOf(s), ...(heirloom ? [heirloom] : [])];
  next.legacy = { generation: ancestors.length, ancestors, ...(heirlooms.length ? { heirlooms } : {}) };
  next.name = n;
  next.foundedAt = now;
  if (s.achievements?.length) next.achievements = [...s.achievements];
  if (s.reputation) next.reputation = s.reputation;
  carryOver(s, next);
  // The other towns, and what they all know, are the player's and not the town's.
  if (s.others) next.others = s.others;
  if (s.landsSeen) next.landsSeen = true;
  const lore = loreOf(s);
  if (lore.length) next.lore = lore;
  next.resources.coins += LEGACY_COINS * ancestors.length;
  chronicle(next, now, `Settlers from ${mother} founded ${n}. They brought the old town's honours, and its craft: +${Math.round((legacyMult(next) - 1) * 100)}% from every workplace.${heirloom ? ` They carried ${HEIRLOOMS[heirloom].name.toLowerCase()}.` : ""}`);
  return { ok: true, state: next };
}
