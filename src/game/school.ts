// The school: timed courses that turn ordinary residents into skilled workers
// of one trade. A skilled crew works faster; the bonus grows with the share of
// that trade's jobs held by skilled residents. One course at a time, paid up
// front, finishing on its own (an event in advance()), like a study.

import { BUILDINGS, FIELD_TYPES, levelScale, type BuildingType, type ResourceBag } from "./config";
// Types only: sim imports mood, which imports this module.
import type { GameState } from "./sim";

export type Trade = "farming" | "woodcraft" | "masonry" | "milling" | "fishing" | "crafts";

export interface TradeDef {
  name: string;
  icon: string;
  /** The workplaces this trade staffs. */
  types: BuildingType[];
}

export const TRADES: Record<Trade, TradeDef> = {
  farming: { name: "Farming", icon: "🌾", types: [...FIELD_TYPES, "apiary"] },
  woodcraft: { name: "Woodcraft", icon: "🪓", types: ["woodcutter", "sawmill"] },
  masonry: { name: "Masonry and mining", icon: "⛏️", types: ["quarry", "mine"] },
  milling: { name: "Baking and brewing", icon: "🍞", types: ["bakery", "brewery"] },
  fishing: { name: "Fishing", icon: "🎣", types: ["fishery"] },
  crafts: { name: "Fine crafts", icon: "⚒️", types: ["weaver", "smithy", "glassworks", "jeweller", "printer"] },
};
export const TRADE_ORDER = Object.keys(TRADES) as Trade[];

/** A fully skilled crew works this much faster. */
export const SKILL_BONUS = 0.25;
/** A course takes this long and teaches COURSE_SEATS residents per school level (scaled). */
export const COURSE_MS = 20 * 60_000;
export const COURSE_SEATS = 4;
export const COURSE_COST: ResourceBag = { coins: 150, bread: 30 };

export interface School {
  skilled: Partial<Record<Trade, number>>;
  course?: { trade: Trade; seats: number; startedAt: number; endsAt: number };
}

export const tradeOf = (type: BuildingType): Trade | undefined => TRADE_ORDER.find((t) => TRADES[t].types.includes(type));

/** Jobs in finished workplaces of a trade. */
export function tradeJobs(s: GameState, trade: Trade) {
  let n = 0;
  for (const b of s.buildings) {
    if (b.level < 1 || !TRADES[trade].types.includes(b.type)) continue;
    n += Math.round((BUILDINGS[b.type].workers ?? 0) * levelScale(b.level));
  }
  return n;
}

/** Share of a trade's jobs held by skilled residents, 0..1. */
export function skillShare(s: GameState, trade: Trade) {
  const jobs = tradeJobs(s, trade);
  return jobs === 0 ? 0 : Math.min(1, (s.school?.skilled[trade] ?? 0) / jobs);
}

/** Output multiplier from skilled workers for a workplace type. */
export function skillMult(s: GameState, type: BuildingType) {
  const t = tradeOf(type);
  return t && s.school ? 1 + SKILL_BONUS * skillShare(s, t) : 1;
}

/** Residents a course teaches: by the best finished school's level. 0 with no school. */
export function courseSeats(s: GameState) {
  const lvl = Math.max(0, ...s.buildings.filter((b) => b.type === "school").map((b) => b.level));
  return lvl < 1 ? 0 : Math.round(COURSE_SEATS * levelScale(lvl));
}

/** Why this course cannot start now, or null. Does not check the cost. */
export function courseBlocker(s: GameState, trade: Trade): string | null {
  if (courseSeats(s) === 0) return "Build a school first";
  if (s.school?.course) return "A course is already under way";
  if ((s.school?.skilled[trade] ?? 0) >= tradeJobs(s, trade)) return tradeJobs(s, trade) === 0 ? `No ${TRADES[trade].name.toLowerCase()} jobs to train for` : "Every job in this trade is already skilled";
  return null;
}

/** Finish the course if its time has come. Mutates `s`; returns the course finished, if any. */
export function resolveSchool(s: GameState, t: number): School["course"] | undefined {
  const c = s.school?.course;
  if (!c || c.endsAt > t) return undefined;
  const skilled = { ...s.school!.skilled };
  skilled[c.trade] = (skilled[c.trade] ?? 0) + c.seats;
  s.school = { skilled };
  return c;
}
