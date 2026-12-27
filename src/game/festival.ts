// Festivals you plan: pick the food, the music and the games. Each season has a
// favourite of each, which people enjoy more; the same thing twice running is
// enjoyed half as much. The square fills over the first quarter of an hour, and
// when the festival ends the guests' coins and the town's good name are counted.
// A festival nobody planned (a bard, wine from a ship, the harvest fair) has no
// plan and is worth the plain FESTIVAL_BONUS. Pure: time comes in as `now`.

import { festivalLength } from "./crafts";
import { FESTIVAL_BONUS, FESTIVAL_COINS, RESOURCES, type Resource, type ResourceBag, type Season } from "./config";
import { chronicle } from "./chronicle";
import { seasonAt } from "./seasons";
import type { Analysis, GameState } from "./sim";

export type FestPart = "food" | "music" | "games";
export type FestFood = "bread" | "fry" | "harvest" | "roast";
export type FestMusic = "fiddlers" | "minstrels" | "pipes" | "choir";
export type FestGame = "maypole" | "races" | "archery" | "puppets";
export interface FestPlan { food: FestFood; music: FestMusic; games: FestGame }

export interface FestChoice {
  name: string;
  icon: string;
  /** Mood it adds, before the season and habit. */
  mood: number;
  /** Goods for each resident, and goods whatever the size of the town. */
  per: ResourceBag;
  flat?: ResourceBag;
  /** The season that likes it best. */
  season: Season;
  /** Reputation it brings by itself. */
  reputation?: number;
}

export const FEST: { food: Record<FestFood, FestChoice>; music: Record<FestMusic, FestChoice>; games: Record<FestGame, FestChoice> } = {
  food: {
    bread: { name: "Bread and cheese", icon: "🥖", mood: 5, per: { bread: 2 }, season: "spring" },
    fry: { name: "Fish fry", icon: "🐟", mood: 6, per: { fish: 2 }, season: "summer" },
    harvest: { name: "Harvest table", icon: "🍎", mood: 9, per: { bread: 1, fruit: 1 }, season: "autumn" },
    roast: { name: "Roast and ale", icon: "🍖", mood: 9, per: { bread: 1, ale: 1 }, season: "winter" },
  },
  music: {
    fiddlers: { name: "Fiddlers", icon: "🎻", mood: 4, per: { coins: 2 }, season: "spring" },
    minstrels: { name: "Minstrels", icon: "🪕", mood: 7, per: { coins: 5 }, season: "summer" },
    pipes: { name: "Pipes and drums", icon: "🥁", mood: 5, per: { coins: 3 }, season: "autumn" },
    choir: { name: "The choir", icon: "🎶", mood: 6, per: { coins: 2 }, flat: { books: 5 }, season: "winter" },
  },
  games: {
    maypole: { name: "Maypole", icon: "🎀", mood: 5, per: { coins: 1 }, flat: { planks: 20, cloth: 10 }, season: "spring" },
    races: { name: "Sack races", icon: "🏃", mood: 3, per: { coins: 1 }, season: "summer" },
    archery: { name: "Archery", icon: "🎯", mood: 4, per: { coins: 2 }, flat: { wood: 30 }, season: "autumn", reputation: 2 },
    puppets: { name: "Puppet show", icon: "🎭", mood: 5, per: { coins: 2 }, flat: { cloth: 10 }, season: "winter" },
  },
};
export const FEST_PARTS: FestPart[] = ["food", "music", "games"];
export const FEST_PART_NAMES: Record<FestPart, string> = { food: "Food", music: "Music", games: "Games" };

/** What the plain festival of old was: bread, fiddlers and sack races, with the ordinary bonus. */
export const PLAIN_FESTIVAL: FestPlan = { food: "bread", music: "fiddlers", games: "races" };
/** Mood any festival gives before what is laid on. */
export const FEST_BASE = 8;
/** Extra mood for a choice in its own season. */
export const FEST_SEASON = 3;
/** The square is full this long after the start, and thins out over the last stretch. */
export const FEST_FILL_MS = 15 * 60_000;
/** Coins each guest leaves behind. */
export const FEST_SPEND = 4;

export interface Festival { plan: FestPlan; at: number; bonus: number; guests: number }
export interface FestivalResult { at: number; plan: FestPlan; guests: number; coins: number; reputation: number }

export const festChoice = (part: FestPart, id: string) => (FEST[part] as Record<string, FestChoice>)[id] as FestChoice | undefined;
export const validPlan = (p: FestPlan) => FEST_PARTS.every((k) => Object.hasOwn(FEST[k], p[k]));

/** What one choice is worth at time `t`: more in its season, half if the last festival had it too. */
export function festMood(s: GameState, part: FestPart, id: string, t: number): number {
  const c = festChoice(part, id)!;
  return (c.mood + (seasonAt(s, t).season === c.season ? FEST_SEASON : 0)) * (s.lastFestival?.plan[part] === id ? 0.5 : 1);
}
/** The mood a planned festival gives while it runs. */
export const festivalBonus = (s: GameState, plan: FestPlan, t: number) => FEST_BASE + FEST_PARTS.reduce((n, k) => n + festMood(s, k, plan[k], t), 0);

export function festivalCost(a: Analysis, plan: FestPlan = PLAIN_FESTIVAL): ResourceBag {
  const out: ResourceBag = { coins: FESTIVAL_COINS + 2 * a.residents };
  for (const k of FEST_PARTS) {
    const c = festChoice(k, plan[k])!;
    for (const r of RESOURCES) {
      const n = (c.per[r] ?? 0) * a.residents + (c.flat?.[r] ?? 0);
      if (n) out[r] = (out[r] ?? 0) + n;
    }
  }
  return out;
}

/** People from other towns: the better the plan, the more come; friends over a bridge bring theirs. */
export const festivalGuests = (s: GameState, a: Analysis, bonus: number) =>
  Math.round(Math.max(0, bonus - 12) / 20 * a.residents * (1 + 0.15 * (s.bridges?.open.length ?? 0)));
export const festivalReputation = (plan: FestPlan, bonus: number) => Math.max(0, Math.round((bonus - 15) / 5)) + (FEST.games[plan.games].reputation ?? 0);

/** The planned festival under way, or null. */
export const festivalOn = (s: GameState, t: number) => (s.festival && (s.festivalUntil ?? 0) > t ? s.festival : null);
/** The mood any festival gives at `t` (0 when none is on). */
export const festivalMood = (s: GameState, t: number) => ((s.festivalUntil ?? 0) > t ? s.festival?.bonus ?? FESTIVAL_BONUS : 0);

/** How full the square is, 0..1: it fills over FEST_FILL_MS and empties near the end. */
export function festivalCrowd(s: GameState, t: number): number {
  const f = festivalOn(s, t);
  if (!f) return 0;
  const inn = 0.15 + 0.85 * Math.min(1, Math.max(0, t - f.at) / FEST_FILL_MS), out = 0.3 + 0.7 * Math.min(1, (s.festivalUntil! - t) / (FEST_FILL_MS / 2));
  return Math.min(inn, out);
}

/** Begin it (its goods already paid). Mutates `s`. */
export function openFestival(s: GameState, a: Analysis, plan: FestPlan, now: number) {
  const bonus = festivalBonus(s, plan, now);
  s.festival = { plan: { ...plan }, at: now, bonus, guests: festivalGuests(s, a, bonus) };
  s.festivalUntil = now + festivalLength(s);
  chronicle(s, now, `The town held a festival: ${FEST_PARTS.map((k) => festChoice(k, plan[k])!.name.toLowerCase()).join(", ")}.`);
}

/** The end of a planned festival: count the guests' coins. Mutates `s`. */
export function resolveFestival(s: GameState, t: number): FestivalResult | null {
  const f = s.festival;
  if (!f || (s.festivalUntil ?? 0) > t) return null;
  const coins = f.guests * FEST_SPEND, reputation = festivalReputation(f.plan, f.bonus);
  delete s.festival;
  s.resources.coins += coins;
  s.reputation = (s.reputation ?? 0) + reputation;
  s.lastFestival = { at: t, plan: f.plan, guests: f.guests, coins, reputation };
  if (f.guests) chronicle(s, t, `The festival ended. ${f.guests} guests came from other towns and left ${coins.toLocaleString("en")} coins behind.`);
  return s.lastFestival;
}

/** The dearest-liked plan the town can pay for now, for the "Suggest" button; the plain one when it can pay for nothing. */
export function suggestFestival(s: GameState, a: Analysis, t: number): FestPlan {
  let best = PLAIN_FESTIVAL, top = -1;
  for (const food of Object.keys(FEST.food) as FestFood[]) for (const music of Object.keys(FEST.music) as FestMusic[]) for (const games of Object.keys(FEST.games) as FestGame[]) {
    const plan = { food, music, games }, cost = festivalCost(a, plan), v = festivalBonus(s, plan, t);
    if (v > top && (Object.entries(cost) as [Resource, number][]).every(([r, n]) => s.resources[r] >= n)) { best = plan; top = v; }
  }
  return best;
}
