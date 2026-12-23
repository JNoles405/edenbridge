// Weekly challenges: three goals each week (Monday to Monday, UTC), the same
// three for a town all week, picked from the seed. Progress counts from where
// the town stood at the week's start (advance() takes that snapshot on the
// first tick of a new week), so they reward what is done this week.

import { isWay } from "./config";
import { roll } from "./fire";
import { chronicle } from "./chronicle";
import type { GameState } from "./sim";
import { advance } from "./sim";
import type { Result } from "./commands";

export const WEEK_MS = 7 * 24 * 3_600_000;
/** A Monday, 00:00 UTC: weeks are counted from here. */
const WEEK_EPOCH = Date.UTC(2026, 0, 5);
export const weekOf = (t: number) => Math.floor((t - WEEK_EPOCH) / WEEK_MS);
export const weekEndsAt = (t: number) => WEEK_EPOCH + (weekOf(t) + 1) * WEEK_MS;

export type Metric = "reputation" | "levels" | "buildings" | "folk" | "expeditions";

export const CHALLENGES: Record<Metric, { icon: string; text: (n: number) => string; target: number; fromLevel: number }> = {
  reputation: { icon: "⭐", text: (n) => `Win ${n} reputation`, target: 5, fromLevel: 1 },
  levels: { icon: "⬆️", text: (n) => `Raise ${n} building levels (new buildings count)`, target: 6, fromLevel: 1 },
  buildings: { icon: "🏗️", text: (n) => `Put up ${n} new buildings (not roads)`, target: 4, fromLevel: 1 },
  folk: { icon: "🤝", text: (n) => `Help the townsfolk ${n} times`, target: 2, fromLevel: 1 },
  expeditions: { icon: "🧭", text: (n) => `Send out ${n} expeditions`, target: 2, fromLevel: 2 },
};
const METRICS = Object.keys(CHALLENGES) as Metric[];
export const WEEKLY_PICKS = 3;
/** Coins per Town Hall level, and reputation, for each challenge met. */
export const WEEKLY_COINS = 400;
export const WEEKLY_REPUTATION = 2;

export interface Weekly {
  week: number;
  base: Record<Metric, number>;
  claimed: Metric[];
}

const townhallLevel = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;

export function metrics(s: GameState): Record<Metric, number> {
  const built = s.buildings.filter((b) => !isWay(b.type) && b.type !== "townhall");
  return {
    reputation: s.reputation ?? 0,
    levels: s.buildings.reduce((n, b) => (isWay(b.type) ? n : n + b.level), 0),
    buildings: built.length,
    folk: Object.values(s.folk ?? {}).reduce((n, f) => n + (f?.step ?? 0), 0),
    expeditions: s.expeditionSeq ?? 0,
  };
}

/** Start a new week's snapshot if the week has turned (called by advance()). Mutates `s`. */
export function rollWeek(s: GameState, now: number) {
  const week = weekOf(now);
  if (s.weekly?.week !== week) s.weekly = { week, base: metrics(s), claimed: [] };
}

/** This week's challenges for the town, with progress. */
export function weeklyChallenges(s: GameState, now: number) {
  const week = weekOf(now);
  const th = townhallLevel(s);
  const open = METRICS.filter((m) => CHALLENGES[m].fromLevel <= th);
  const picked = [...open].sort((a, b) => roll(s.seed, week, 71, METRICS.indexOf(a)) - roll(s.seed, week, 71, METRICS.indexOf(b))).slice(0, WEEKLY_PICKS);
  const base = s.weekly?.week === week ? s.weekly.base : metrics(s);
  const now_ = metrics(s);
  return picked.map((m) => {
    const c = CHALLENGES[m];
    const progress = Math.max(0, now_[m] - base[m]);
    return { id: m, icon: c.icon, text: c.text(c.target), target: c.target, progress: Math.min(progress, c.target), done: progress >= c.target, claimed: !!s.weekly?.claimed.includes(m) };
  });
}

export const weeklyReward = (s: GameState) => ({ coins: WEEKLY_COINS * Math.max(1, townhallLevel(s)), reputation: WEEKLY_REPUTATION });

export function claimWeekly(state: GameState, id: Metric, now: number): Result {
  const s = advance(state, now);
  const c = weeklyChallenges(s, now).find((x) => x.id === id);
  if (!c) return { ok: false, error: "Not one of this week's challenges" };
  if (c.claimed) return { ok: false, error: "Already claimed" };
  if (!c.done) return { ok: false, error: "Not done yet" };
  const next = structuredClone(s);
  const r = weeklyReward(next);
  next.resources.coins += r.coins;
  next.reputation = (next.reputation ?? 0) + r.reputation;
  next.weekly = { ...next.weekly!, claimed: [...next.weekly!.claimed, id] };
  chronicle(next, now, `The weekly challenge "${c.text}" was met: ${r.coins} coins and ${r.reputation} reputation.`);
  return { ok: true, state: next };
}
