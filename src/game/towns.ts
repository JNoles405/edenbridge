// More than one town. Founding another puts this one by, and the player can go back to it whenever they like: it is
// kept whole inside the save (as text, so it costs nothing until it is wanted), and its clock stands still meanwhile.
// Kept in the save rather than beside it, it goes to the cloud and into a save file with no more to be done.
// Pure: the seed and the time are passed in.

import { nameProblem, type Result } from "./commands";
import { chronicle } from "./chronicle";
import type { Difficulty } from "./difficulty";
import { LANDS, homeLand, loreOf, type LandId } from "./lands";
import { wake } from "./scenarios";
import { advance, analyze, migrate, newGame, type GameState } from "./sim";

/** Towns one player can look after, the one they are in included. */
export const TOWNS_MAX = 3;
/** Coins the older towns send with the settlers, for each land they know. */
export const FOUND_COINS = 500;

export interface PutBy {
  name: string;
  land: LandId;
  hall: number;
  folk: number;
  /** When the player left it. */
  at: number;
  /** The whole town, as a save. */
  data: string;
}

/** What is the player's and not the town's: it goes along to whichever town they are in, or a day's gift could be had in each. */
const PLAYERS = ["daily", "pastimes", "midwinter", "feast", "keepsakes", "tour", "cups", "prizes", "designs", "guild", "warClaimed", "invited", "isle", "isleBoats", "guestFair", "fairWalks", "boosts", "lanterns"] as const;
export function carryOver(from: GameState, to: GameState): void {
  for (const k of PLAYERS) if (from[k] === undefined) delete to[k]; else (to as unknown as Record<string, unknown>)[k] = from[k];
  // The day's count of favours goes along; the favour itself belongs to the people who asked.
  if (from.wishes || to.wishes) to.wishes = { held: to.wishes?.held ?? [], kept: to.wishes?.kept ?? [], done: from.wishes?.done ?? 0, day: from.wishes?.day ?? 0, today: from.wishes?.today ?? 0 };
  const ask = to.walks?.ask;
  if (from.walks || to.walks) { to.walks = { day: 0, heard: 0, done: 0, ...from.walks, ask }; if (!ask) delete to.walks.ask; }
}

const nameOf = (s: GameState) => s.name ?? "Edenbridge";

function putBy(s: GameState): PutBy {
  const a = analyze(s), town = { ...s };
  delete town.others;
  return { name: nameOf(s), land: homeLand(s), hall: a.townhallLevel, folk: a.residents, at: s.time, data: JSON.stringify(town) };
}

const join = (a: LandId[], b: LandId[]) => [...a, ...b.filter((x) => !a.includes(x))];

export function foundBlocker(s: GameState): string | null {
  if (s.challenge) return "Go back to your own town first";
  if ((s.others?.length ?? 0) >= TOWNS_MAX - 1) return `You look after ${TOWNS_MAX} towns already. Give one up first`;
  return null;
}

/** Found another town. This one is put by. */
export function foundTown(state: GameState, seed: number, land: LandId, difficulty: Difficulty, name: string, now: number): Result {
  const why = foundBlocker(state);
  if (why) return { ok: false, error: why };
  const n = name.trim().replace(/\s+/g, " "), problem = nameProblem(n);
  if (problem) return { ok: false, error: problem };
  const s = advance(state, now), taken = [nameOf(s), ...(s.others ?? []).map((o) => o.name)];
  if (taken.includes(n)) return { ok: false, error: "One of your towns has that name already" };
  const next = newGame(seed, now, { island: land, difficulty }), lore = loreOf(s);
  next.name = n;
  next.foundedAt = now;
  next.others = [...(s.others ?? []), putBy(s)];
  if (lore.length) { next.lore = lore; next.resources.coins += FOUND_COINS * lore.length; }
  carryOver(s, next);
  next.landsSeen = true;
  chronicle(next, now, `Settlers from ${nameOf(s)} founded ${n}: ${LANDS[land].name.toLowerCase().replace(/^(?!the )/, "a ")}.`);
  return { ok: true, state: next };
}

/** Go back to a town that was put by. It is as it was left, and this one is put by instead. */
export function goToTown(state: GameState, i: number, now: number): Result {
  if (state.challenge) return { ok: false, error: "Go back to your own town first" };
  const to = state.others?.[i];
  if (!to) return { ok: false, error: "No such town" };
  const s = advance(state, now);
  let town: GameState;
  try { town = wake(migrate(JSON.parse(to.data) as GameState), now); } catch { return { ok: false, error: `${to.name} could not be opened` }; }
  const lore = join(loreOf(town), loreOf(s));
  const next: GameState = { ...town, others: [...state.others!.filter((_, k) => k !== i), putBy(s)], landsSeen: true, ...(lore.length ? { lore } : {}) };
  carryOver(s, next);
  return { ok: true, state: next };
}

/** Give a town up for good. What was learned there stays known. */
export function giveUpTown(state: GameState, i: number): Result {
  const gone = state.others?.[i];
  if (!gone) return { ok: false, error: "No such town" };
  const s = { ...state, others: state.others!.filter((_, k) => k !== i) };
  if (!s.others.length) delete (s as GameState).others;
  try { const lore = join(loreOf(state), loreOf(JSON.parse(gone.data) as GameState)); if (lore.length) s.lore = lore; } catch { /* a town that cannot be read teaches nothing */ }
  return { ok: true, state: s };
}

/** The notice about other lands: once the town has learned its own, if the player has only the one. */
export const landsAsk = (s: GameState, hall: number) => hall >= 5 && !s.landsSeen && !s.others?.length && !s.challenge && !s.legacy;
export const seeLands = (s: GameState): Result => ({ ok: true, state: { ...s, landsSeen: true } });
