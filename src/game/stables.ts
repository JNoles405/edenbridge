// Stables and the yearly horse race. Working, fed stables speed up caravans,
// help carts haul raw goods to the workshops, and enter a horse in the
// midsummer race against the three neighbouring towns. Before the race the
// town may prepare its horse (oats and honey, new shoes, a trainer). The race
// is run by itself as an event in advance(): the seed decides the luck, so a
// player who is away gets the same result. Pure.

import { BUILDINGS, FESTIVAL_MS, SEASON_MS, levelScale, type BuildingType, type ResourceBag } from "./config";
import { neighbourTowns } from "./bridges";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { seasonAt } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Building, GameState } from "./sim";

const HOUR = 3_600_000;
const YEAR = SEASON_MS * 4;

/** Raw goods hauled by cart: these workplaces turn out more with horses in town. */
export const HAULED: BuildingType[] = ["woodcutter", "quarry", "mine", "farm", "sheepfarm", "hopfarm", "orchard", "fishery"];
/** Haulage bonus and caravan time saved, at stables level 1 and per level above. */
export const HAUL_BASE = 0.06, HAUL_PER = 0.01;
export const SPEED_BASE = 0.15, SPEED_PER = 0.025;

/**
 * The best working stables' level, scaled by its crew (0 when none works).
 * `works` says whether a building is active (joined to the Town Hall by road).
 */
export function stableLevel(s: GameState, works: (b: Building) => boolean) {
  if (s.resources.grain < 1) return 0; // no oats, no work
  let best = 0;
  for (const b of s.buildings) {
    if (b.type !== "stables" || b.level < 1 || b.strike || b.fire || b.flood || !works(b)) continue;
    const jobs = Math.round((BUILDINGS.stables.workers ?? 1) * levelScale(b.level));
    best = Math.max(best, b.level * Math.min(1, (b.workers ?? 0) / jobs));
  }
  return best;
}

/** Output multiplier for hauled goods at a stables level (0 = no stables). */
export const haulMult = (level: number, bonus = 0) => (level > 0 ? 1 + (HAUL_BASE + bonus + HAUL_PER * Math.max(0, level - 1)) * Math.min(1, level) : 1);
/** Share of a caravan's trip that remains with horses at this level. */
export const tripMult = (level: number) => (level > 0 ? 1 - (SPEED_BASE + SPEED_PER * Math.max(0, level - 1)) * Math.min(1, level) : 1);

// --- The race ---------------------------------------------------------------

export type Prep = "oats" | "shoes" | "trainer";
export const PREPS: Record<Prep, { name: string; icon: string; text: string; cost: ResourceBag }> = {
  oats: { name: "Oats and fruit", icon: "🍎", text: "A rich feed in the last weeks.", cost: { grain: 80, fruit: 20 } },
  shoes: { name: "New shoes", icon: "🧲", text: "Fresh iron on every hoof.", cost: { iron: 15 } },
  trainer: { name: "A trainer", icon: "🧑‍🏫", text: "An old rider who knows the course.", cost: { coins: 400 } },
};
export const PREP_ORDER = Object.keys(PREPS) as Prep[];
export const PREP_SCORE = 7;

export interface Runner { name: string; score: number; ours?: boolean }
export interface RaceResult {
  year: number;
  at: number;
  /** In the order they finished. */
  runners: Runner[];
  /** 1 to 4. */
  place: number;
  coins: number;
  reputation: number;
}
export interface Racing {
  /** Preparations bought for the race of `year`. */
  year: number;
  preps: Prep[];
  /** Races run and won: the horse learns the course. */
  runs: number;
  wins: number;
}

/** The race is run this long into summer; the riders are out on the roads this long after. */
export const RACE_AFTER = HOUR;
export const RACE_SHOW_MS = 5 * 60_000;

/** The next race strictly after `t`, and the year it belongs to. */
export function nextRace(s: GameState, t: number) {
  const z = seasonAt(s, t);
  const at = z.startsAt - z.index * SEASON_MS + SEASON_MS + RACE_AFTER;
  return at > t ? { at, year: z.year } : { at: at + YEAR, year: z.year + 1 };
}

const HORSES = ["Bramble", "Comet", "Thistle", "Old Copper", "Hazel", "Windrush", "Barley", "Swift", "Juniper", "Marigold"];
/** The town's horse keeps one name all its life. */
export const horseName = (s: GameState) => HORSES[Math.floor(roll(s.seed, 3, 211) * HORSES.length)];

export const prepsFor = (s: GameState, year: number): Prep[] => (s.racing?.year === year ? s.racing.preps : []);

/** What the town's horse brings to the start, before the day's luck. */
export const horseForm = (s: GameState, level: number, year: number) =>
  51 + 1.4 * Math.min(10, level) + PREP_SCORE * prepsFor(s, year).length + Math.min(10, 2 * (s.racing?.runs ?? 0));

/** The rivals' form: a little better each year. */
const rivalForm = (s: GameState, id: number, year: number) => 52 + 12 * roll(s.seed, id, 223) + Math.min(14, 1.5 * (year - 1));
/** The day's luck, 0..LUCK. */
const LUCK = 22;

export function raceField(s: GameState, level: number, year: number): Runner[] {
  return [
    { name: horseName(s), score: horseForm(s, level, year) + LUCK * roll(s.seed, year, 227), ours: true },
    ...neighbourTowns(s.seed).map((n) => ({ name: n.name, score: rivalForm(s, n.id, year) + LUCK * roll(s.seed, year * 10 + n.id, 229) })),
  ];
}

/** A rough chance of winning, for the panel: the share of 200 seeded trials won. Never the real roll. */
export function raceOdds(s: GameState, level: number, year: number) {
  const ours = horseForm(s, level, year), theirs = neighbourTowns(s.seed).map((n) => rivalForm(s, n.id, year));
  let won = 0;
  for (let k = 0; k < 200; k++) {
    const me = ours + LUCK * roll(k, 1, 233);
    if (theirs.every((f, i) => me > f + LUCK * roll(k, i + 2, 233))) won++;
  }
  return won / 200;
}

const PRIZE = [1, 0.5, 0.25, 0];
const PRIZE_REP = [5, 2, 1, 0];
export const racePrize = (townhall: number, place: number) => ({ coins: Math.round(400 * (1 + 0.5 * (townhall - 1)) * PRIZE[place - 1]), reputation: PRIZE_REP[place - 1] });

/** Run the race if `t` is its moment and the town has a horse to enter. Mutates `s`. */
export function resolveRace(s: GameState, level: number, townhall: number, t: number): RaceResult | null {
  const z = seasonAt(s, t);
  if (z.index !== 1 || t !== z.startsAt + RACE_AFTER || level <= 0 || s.lastRace?.year === z.year) return null;
  const runners = raceField(s, level, z.year).sort((a, b) => b.score - a.score);
  const place = runners.findIndex((r) => r.ours) + 1;
  const { coins, reputation } = racePrize(townhall, place);
  s.resources.coins += coins;
  s.reputation = (s.reputation ?? 0) + reputation;
  if (place === 1) s.festivalUntil = Math.max(s.festivalUntil ?? 0, t) + FESTIVAL_MS / 2;
  s.racing = { year: z.year, preps: prepsFor(s, z.year), runs: (s.racing?.runs ?? 0) + 1, wins: (s.racing?.wins ?? 0) + (place === 1 ? 1 : 0) };
  s.lastRace = { year: z.year, at: t, runners, place, coins, reputation };
  chronicle(s, t, place === 1
    ? `${horseName(s)} won the midsummer race! The town danced till dawn on ${coins.toLocaleString("en")} coins of prize money.`
    : `${runners[0].name} won the midsummer race; ${horseName(s)} came home ${["", "second", "third", "last"][place - 1]}.`);
  return s.lastRace;
}

/** Tiles the four runners have covered, as shares of the course (0..1), `u` (0..1) of the way through the show. */
export function raceProgress(r: RaceResult, u: number) {
  const best = r.runners[0].score;
  return r.runners.map((x, i) => {
    // The winner is home at u = 0.9; the others as far behind as their scores say (never level).
    const pace = 1 - Math.min(0.16, 0.012 * i + (best - x.score) * 0.0035);
    const w = Math.min(1, u / 0.9);
    // They change places on the way, and the wobble dies away by the finish.
    const wobble = 0.035 * Math.sin(w * 9 + i * 2.1 + r.year) * Math.sin(w * Math.PI);
    return Math.max(0, (u / 0.9) * pace + wobble);
  });
}
