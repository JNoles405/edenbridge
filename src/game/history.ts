// The town's history in numbers, and a gazette for each year gone by.
// advance() takes a sample at the end of every call that has crossed into a
// new season (seasons are SEASON_MS long, four to a year), so the graphs have
// one point per season. A year's gazette is written on demand from the samples
// at either end of it and from the chronicle lines dated in it: nothing extra
// is stored. Pure.

import { BUILDINGS, isWay } from "./config";
import { contentmentOf } from "./mood";
import { seasonAt } from "./seasons";
import type { GameState } from "./sim";
import { analyze } from "./sim";

export interface Sample { t: number; season: number; pop: number; coins: number; rep: number; buildings: number; mood: number }
export const HISTORY_MAX = 160;

/** Record a sample if this season has none yet (mutates; called at the end of advance). */
export function recordHistory(s: GameState, now: number) {
  const k = seasonAt(s, now);
  const season = (k.year - 1) * 4 + k.index;
  const h = s.history ?? [];
  if (h.length && h[h.length - 1].season >= season) return;
  const a = analyze(s);
  s.history = [...h, {
    t: now, season,
    pop: a.residents,
    coins: Math.round(s.resources.coins),
    rep: s.reputation ?? 0,
    buildings: s.buildings.filter((b) => !isWay(b.type) && b.level >= 1).length,
    mood: Math.round(contentmentOf(s)),
  }].slice(-HISTORY_MAX);
}

export interface Gazette { year: number; headline: string; lines: string[]; stories: string[] }

/** Years with a full record: a sample at the start of the year and one after it. */
export function gazetteYears(s: GameState): number[] {
  const h = s.history ?? [];
  const years = new Set<number>();
  for (const x of h) {
    const y = Math.floor(x.season / 4) + 1;
    if (y >= 1 && h.some((o) => Math.floor(o.season / 4) + 1 > y)) years.add(y);
  }
  return [...years].sort((a, b) => b - a);
}

const pct = (a: number, b: number) => (a > 0 ? Math.round(((b - a) / a) * 100) : 0);

/** The gazette for a year, or null if the year is not over or not recorded. */
export function gazetteFor(s: GameState, year: number): Gazette | null {
  const h = s.history ?? [];
  const start = h.find((x) => Math.floor(x.season / 4) + 1 === year);
  const end = h.find((x) => Math.floor(x.season / 4) + 1 > year);
  if (!start || !end) return null;
  const dp = end.pop - start.pop, db = end.buildings - start.buildings, dc = end.coins - start.coins, dr = end.rep - start.rep;
  const stories = (s.chronicle ?? []).filter((e) => e.when.startsWith(`Year ${year},`)).map((e) => e.text);
  const fires = stories.filter((x) => /fire|burn/i.test(x)).length, raids = stories.filter((x) => /bandit|raid/i.test(x)).length;
  const headline =
    dp >= 20 ? `A boom year: ${dp} new townsfolk` :
    dp < 0 ? `A hard year: the town lost ${-dp} people` :
    fires >= 2 ? `A year of fires` :
    raids >= 2 ? `Bandits on every road` :
    db >= 5 ? `A year of building: ${db} new works` :
    `A quiet year in the town`;
  const lines = [
    `Population ${start.pop} → ${end.pop}${start.pop ? ` (${dp >= 0 ? "+" : ""}${pct(start.pop, end.pop)}%)` : ""}.`,
    `${db >= 0 ? db : 0} buildings finished${db < 0 ? ` and ${-db} lost` : ""}; ${end.buildings} standing.`,
    `The treasury ${dc >= 0 ? "grew" : "shrank"} by ${Math.abs(dc).toLocaleString("en")} coins.`,
    `Reputation ${dr >= 0 ? "rose" : "fell"} ${Math.abs(dr)} to ${end.rep}; the mood ended at ${end.mood}.`,
  ];
  return { year, headline, lines, stories: stories.slice(-6) };
}

/** Buildings by kind at the end of the record, for the gazette's back page. */
export const buildingTally = (s: GameState) => {
  const out = new Map<string, number>();
  for (const b of s.buildings) if (!isWay(b.type) && b.level >= 1) out.set(BUILDINGS[b.type].name, (out.get(BUILDINGS[b.type].name) ?? 0) + 1);
  return [...out].sort((a, b) => b[1] - a[1]);
};
