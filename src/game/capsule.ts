// The time capsule: a note and a keepsake, buried by the Town Hall with a
// record of how the town stands, and dug up a year later (four seasons). Then
// the old town can be looked at beside the new one. One in the ground at a
// time; an opened one can be looked at until the next is buried. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { SEASON_MS, isWay, type BuildingType } from "./config";
import { advance, analyze, newGame, type Building, type GameState } from "./sim";

export const KEEPSAKES = {
  purse: { name: "A purse of coins", icon: "coins", gives: "The bank lets it grow: 500 coins for each Town Hall level" },
  book: { name: "A book of names", icon: "books", gives: "Everybody who was here is remembered: +6 reputation" },
  doll: { name: "A rag doll", icon: "cloth", gives: "Whoever put it there finds it again: +4 mood for a season" },
} as const;
export type Keepsake = keyof typeof KEEPSAKES;
export const KEEPSAKE_IDS = Object.keys(KEEPSAKES) as Keepsake[];
export const CAPSULE_MS = 4 * SEASON_MS, CAPSULE_NOTE = 140, CAPSULE_TOWNHALL = 4;
export const PURSE_COINS = 500, BOOK_REPUTATION = 6, DOLL_MOOD = 4;

export interface CapsuleFacts { people: number; buildings: number; townhall: number; streets: number }
export interface Capsule {
  at: number; note: string; keep: Keepsake;
  /** Every building as it stood, packed as text so that copying the state stays cheap (see townThen). */
  town: string;
  land?: number[];
  was: CapsuleFacts;
  openedAt?: number;
  /** How the town stood on the day it was dug up. */
  now?: CapsuleFacts;
}

const EXTRAS = ["form", "dress", "look", "paved", "gate", "gateLevel", "fine"] as const;
const pack = (list: Building[]) => JSON.stringify(list.filter((b) => b.level >= 1).map((b) => {
  const more = Object.fromEntries(EXTRAS.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));
  return Object.keys(more).length ? [b.type, b.id, b.x, b.y, b.level, more] : [b.type, b.id, b.x, b.y, b.level];
}));
/** The town of the day it was buried: its buildings on its land, with nothing going on. */
export function townThen(s: GameState, c: Capsule): GameState {
  const rows = JSON.parse(c.town) as [BuildingType, number, number, number, number, Partial<Building>?][];
  const base = newGame(s.seed, c.at, { island: s.island });
  return { ...base, shaped: s.shaped, land: c.land, name: s.name, buildings: rows.map(([type, id, x, y, level, more]) => ({ id, type, x, y, level, ...more })) };
}

const facts = (s: GameState): CapsuleFacts => {
  const a = analyze(s), up = s.buildings.filter((b) => b.level >= 1);
  return { people: a.residents, buildings: up.filter((b) => !isWay(b.type) && b.type !== "wall").length, townhall: a.townhallLevel, streets: up.filter((b) => isWay(b.type)).length };
};

export const capsuleReady = (s: GameState, now: number) => !!s.capsule && !s.capsule.openedAt && now >= s.capsule.at + CAPSULE_MS;
export function buryBlocker(s: GameState): string | null {
  if (s.challenge) return "Not in a challenge town";
  if ((s.buildings.find((b) => b.type === "townhall")?.level ?? 0) < CAPSULE_TOWNHALL) return `Needs Town Hall level ${CAPSULE_TOWNHALL}`;
  if (s.capsule && !s.capsule.openedAt) return "One is in the ground already";
  return null;
}
/** What the notices say: time to dig, or that one could be buried (never pressed again within a year of the last). */
export const capsuleNews = (s: GameState, now: number): "dig" | "bury" | null =>
  capsuleReady(s, now) ? "dig" : !buryBlocker(s) && !(s.capsule?.openedAt && now < s.capsule.openedAt + CAPSULE_MS) ? "bury" : null;

export function buryCapsule(state: GameState, note: string, keep: Keepsake, now: number): Result {
  const s = advance(state, now), why = buryBlocker(s), text = note.trim().slice(0, CAPSULE_NOTE);
  if (why) return { ok: false, error: why };
  if (!text) return { ok: false, error: "Write a note to go in it" };
  const next = structuredClone(s);
  next.capsule = { at: now, note: text, keep, town: pack(s.buildings), ...(s.land ? { land: [...s.land] } : {}), was: facts(s) };
  chronicle(next, now, `A time capsule was buried by the Town Hall, with a note and ${KEEPSAKES[keep].name.toLowerCase()} in it.`);
  return { ok: true, state: next };
}

export function openCapsule(state: GameState, now: number): Result {
  const s = advance(state, now);
  if (!s.capsule || s.capsule.openedAt) return { ok: false, error: "There is no capsule in the ground" };
  if (!capsuleReady(s, now)) return { ok: false, error: "It is not time to dig it up yet" };
  const next = structuredClone(s), c = next.capsule!;
  c.openedAt = now;
  c.now = facts(s);
  if (c.keep === "purse") next.resources.coins += PURSE_COINS * c.now.townhall;
  if (c.keep === "book") next.reputation = (next.reputation ?? 0) + BOOK_REPUTATION;
  chronicle(next, now, `The time capsule was dug up. ${c.was.people} people lived here when it was buried, and ${c.now.people} do now.`);
  return { ok: true, state: next };
}

const dollUntil = (s: GameState) => (s.capsule?.keep === "doll" && s.capsule.openedAt ? s.capsule.openedAt + SEASON_MS : 0);
export const dollMood = (s: GameState, t: number) => (t < dollUntil(s) ? DOLL_MOOD : 0);
export const nextCapsule = (s: GameState, t: number) => { const u = dollUntil(s); return u > t ? u : Infinity; };
