// Daily gifts and streaks: once a day (the player's own: day.ts) the town may claim a gift.
// Claiming on consecutive days builds a streak through a seven-day cycle whose
// gifts grow; the seventh day is the best. Missing a day starts the cycle over.
// Pure: the day comes from `now`, never the clock.

import type { ResourceBag } from "./config";
import type { GameState } from "./sim";

export const DAY_MS = 86_400_000;
/** The day at `t`: the common one, or with a town given, that town's own, which turns at its player's midnight (day.ts). */
export const dayOf = (t: number, s?: Pick<GameState, "zone">) => Math.floor((t - (s?.zone?.west ?? 0) * 60_000) / DAY_MS);
/** How long until the next day here, in words: "in 4h 25m". The common day turns in the middle of somebody's evening, so never call it "tomorrow". */
export function nextDayIn(now: number, s?: Pick<GameState, "zone">): string {
  const min = Math.ceil(((dayOf(now, s) + 1) * DAY_MS + (s?.zone?.west ?? 0) * 60_000 - now) / 60_000), h = Math.floor(min / 60), m = min % 60;
  return `in ${[h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ")}`;
}

export interface Daily {
  /** Days in a row claimed so far (1 after the first claim). */
  streak: number;
  /** dayOf() of the last claim. */
  last: number;
}

export interface Gift {
  bag: ResourceBag;
  reputation?: number;
}

/** The seven-day cycle. Goods grow with the Town Hall level (see giftFor). */
export const DAILY_GIFTS: Gift[] = [
  { bag: { coins: 100, wood: 50 } },
  { bag: { coins: 150, stone: 60 } },
  { bag: { coins: 200, bread: 60 } },
  { bag: { coins: 250, planks: 40 } },
  { bag: { coins: 300, wood: 100, stone: 100 } },
  { bag: { coins: 400, bread: 100, fish: 60 } },
  { bag: { coins: 800, planks: 100 }, reputation: 3 },
];

/** What a claim on `now` would continue: the streak it makes and the cycle day (0..6). */
export function nextClaim(s: GameState, now: number): { available: boolean; streak: number; index: number } {
  const today = dayOf(now, s), d = s.daily;
  if (d && d.last === today) return { available: false, streak: d.streak, index: (d.streak - 1) % 7 };
  const streak = d && d.last === today - 1 ? d.streak + 1 : 1;
  return { available: true, streak, index: (streak - 1) % 7 };
}

/** A gift scaled by the Town Hall level: +25% per level above 1. */
export function giftFor(index: number, townhallLevel: number): Gift {
  const g = DAILY_GIFTS[index], k = 1 + 0.25 * Math.max(0, townhallLevel - 1);
  const bag: ResourceBag = {};
  for (const [r, v] of Object.entries(g.bag)) bag[r as keyof ResourceBag] = Math.round((v as number) * k);
  return { bag, reputation: g.reputation };
}
