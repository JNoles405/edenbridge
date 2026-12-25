// Scenarios made by players: the land, the town it starts with, one kind of
// trouble and what each star asks for. Everything is a choice from a list or a
// number in bounds, so a scenario from a stranger can only ever be a town of
// this game. It is played as any other scenario (scenarios.ts) by these rules.
// Pure.

import { SEASON_MS, type BuildingType, type ResourceBag } from "./config";
import type { Scenario } from "./scenarios";
import { AIMS } from "./today";
import type { Island } from "./terrain";

export type MadeTrouble = "none" | "water" | "bands" | "sparks" | "carts";
export type MadeAim = "people" | "roofs" | "work" | "levels" | "coins" | "safe";
export type MadeBan = "fields" | "wood" | "stone" | "fish" | "trade";
export interface Made {
  name: string;
  /** What the maker tells the player. */
  story: string;
  seed: number;
  land: Island;
  /** 0 spring to 3 winter: the season it starts in. */
  season: number;
  minutes: number;
  /** What stands there at the start: an index in MADE_TOWNS. */
  town: number;
  hall: number;
  /** An index in MADE_STORES. */
  stores: number;
  trouble: MadeTrouble;
  /** Minutes between troubles, and how bad they are, 1 to 3. */
  every: number;
  force: number;
  bans: MadeBan[];
  stars: [MadeAim, number][];
}

export const MADE_LANDS: Island[] = ["river", "wildwood", "highlands", "lakeland", "drowned"];
export const MADE_MINUTES = [15, 30, 45, 60, 90];
export const MADE_EVERY = [5, 8, 10, 15];
export const MADE_STORY = 200;
export const MADE_NAME = 32;
export const MADE_TOWNS: { name: string; hall: number; built: BuildingType[] }[] = [
  { name: "Nothing", hall: 1, built: [] },
  { name: "Cottages", hall: 1, built: ["house", "house", "woodcutter"] },
  { name: "Village", hall: 2, built: ["house", "house", "house", "house", "farm", "bakery", "woodcutter", "quarry"] },
  { name: "Big village", hall: 2, built: ["house", "house", "house", "house", "house", "house", "woodcutter", "woodcutter", "farm", "bakery", "fishery", "quarry", "sawmill"] },
];
export const MADE_STORES: { name: string; share: number }[] = [{ name: "Low", share: 0.4 }, { name: "Fair", share: 1 }, { name: "Full", share: 1.7 }];
const PURSE: ResourceBag = { coins: 2000, wood: 800, stone: 420, planks: 220, bread: 240, grain: 80, fish: 50 };

export const TROUBLES: Record<MadeTrouble, { icon: string; name: string; next: string; lost: string; tips: string[] }> = {
  none: { icon: "🏘️", name: "None", next: "", lost: "", tips: [] },
  water: { icon: "🌊", name: "Floods", next: "The water rises", lost: "flooded", tips: ["Whatever stands beside the water floods, unless a levee is within 3 tiles."] },
  bands: { icon: "🛡️", name: "Bandits", next: "The next band", lost: "broke in", tips: ["Each band is stronger than the last. Towers with a full crew defend the town.", "If 3 bands break in, the town falls."] },
  sparks: { icon: "🔥", name: "Sparks", next: "The wind gets up", lost: "burned out", tips: ["Wells put fires out. One that nobody puts out takes a building down a level."] },
  carts: { icon: "⚕️", name: "Fever carts", next: "The next cart", lost: "left without a nurse", tips: ["Each herbalist with a full crew nurses 6 people. Wells and drains near homes keep the fever down."] },
};
export const MADE_AIMS: Record<MadeAim, { name: string; text: (n: number, t: MadeTrouble) => string; most: number }> = {
  people: { name: "People housed", text: (n) => `${n} people housed at the end`, most: 2000 },
  roofs: { name: "Homes and workplaces", text: (n) => `${n} homes and workplaces standing at the end`, most: 200 },
  work: { name: "People at work", text: (n) => `${n} people at work at the end`, most: 1000 },
  levels: { name: "Building levels", text: (n) => `${n} levels in all, of homes and workplaces`, most: 600 },
  coins: { name: "Coins saved", text: (n) => `${n} coins in the store at the end`, most: 50_000 },
  safe: { name: "Losses at most", text: (n, t) => `No more than ${n} ${TROUBLES[t].lost || "lost"}`, most: 200 },
};
export const MADE_BANS: Record<MadeBan, { name: string; types: BuildingType[] }> = {
  fields: { name: "Fields and orchards", types: ["farm", "orchard", "dairy", "hopfarm", "apiary"] },
  wood: { name: "Woodcutters", types: ["woodcutter"] },
  stone: { name: "Quarries", types: ["quarry"] },
  fish: { name: "Fisheries", types: ["fishery"] },
  trade: { name: "Trading posts", types: ["tradepost"] },
};

export const newMade = (seed: number): Made => ({ name: "", story: "", seed, land: "river", season: 0, minutes: 30, town: 1, hall: 2, stores: 1, trouble: "sparks", every: 10, force: 1, bans: [], stars: [["people", 60], ["people", 90], ["safe", 1]] });

/** A scenario from outside, made safe; or null if it is not one. */
export function checkMade(v: unknown): Made | null {
  const m = v as Made | null, whole = (n: unknown, low: number, high: number): n is number => Number.isInteger(n) && (n as number) >= low && (n as number) <= high;
  const line = (x: unknown, most: number) => (typeof x === "string" ? x.trim().replace(/\s+/g, " ").slice(0, most) : null);
  if (!m || typeof m !== "object") return null;
  const name = line(m.name, MADE_NAME), story = line(m.story, MADE_STORY);
  if (!name || story === null || !whole(m.seed, 0, 2 ** 31)) return null;
  if (!MADE_LANDS.includes(m.land) || !whole(m.season, 0, 3) || !MADE_MINUTES.includes(m.minutes) || !whole(m.town, 0, MADE_TOWNS.length - 1) || !whole(m.hall, MADE_TOWNS[m.town].hall, 6) || !whole(m.stores, 0, MADE_STORES.length - 1)) return null;
  if (typeof m.trouble !== "string" || !Object.hasOwn(TROUBLES, m.trouble) || !MADE_EVERY.includes(m.every) || !whole(m.force, 1, 3)) return null;
  if (!Array.isArray(m.bans) || m.bans.length > 5 || !m.bans.every((b) => typeof b === "string" && Object.hasOwn(MADE_BANS, b))) return null;
  if (!Array.isArray(m.stars) || m.stars.length !== 3 || !m.stars.every((x) => Array.isArray(x) && typeof x[0] === "string" && Object.hasOwn(MADE_AIMS, x[0]) && (x[0] !== "safe" || m.trouble !== "none") && whole(x[1], x[0] === "safe" ? 0 : 1, MADE_AIMS[x[0]].most))) return null;
  return { name, story, seed: m.seed, land: m.land, season: m.season, minutes: m.minutes, town: m.town, hall: m.hall, stores: m.stores, trouble: m.trouble, every: m.every, force: m.force, bans: [...new Set(m.bans)], stars: m.stars.map(([a, n]) => [a, n]) };
}

/** The minutes trouble comes at: never in the last three, which would leave no time to answer it. Bands may come to the end. */
export function madeTimes(m: Made): number[] {
  const out: number[] = [];
  if (m.trouble !== "none") for (let t = m.every; t <= m.minutes - (m.trouble === "bands" ? 0 : 3) && out.length < 12; t += m.every) out.push(t);
  return out;
}
export const madeBand = (m: Made, n: number) => Math.round([15, 28, 45][m.force - 1] * (1 + 0.4 * n));
export const madeSparks = (m: Made, n: number) => m.force + Math.floor(n / 2);
/** How bad the fever is, against the plague year's. */
export const madeFever = (m: Made) => [0.5, 1, 1.4][m.force - 1];
/** Minutes the water stands. */
export const madeTide = (m: Made) => [4, 8, 14][m.force - 1];

export function madeRules(m: Made): Scenario {
  const t = TROUBLES[m.trouble], at = madeTimes(m);
  return {
    name: m.name, icon: t.icon, minutes: m.minutes, story: m.story || "The maker left no word of what to expect.",
    task: `Earn the stars before ${m.minutes} minutes are up.`,
    ban: m.bans.flatMap((b) => MADE_BANS[b].types), why: "The maker of this scenario does not allow it",
    tips: [...t.tips, ...(m.bans.length ? [`Not allowed here: ${m.bans.map((b) => MADE_BANS[b].name.toLowerCase()).join(", ")}.`] : [])],
    trouble: at.length ? { at, name: t.next } : undefined,
    stars: m.stars.map(([aim, n]) => ({
      text: MADE_AIMS[aim].text(n, m.trouble),
      met: (r, a, s) => (aim === "safe" ? r.lost <= n : aim === "coins" ? s.resources.coins >= n : AIMS[aim].have(s, a) >= n),
    })),
    tally: t.lost ? (r) => `${r.lost} ${t.lost}` : undefined,
  };
}

export function madeStart(m: Made): { seed: number; island: Island; hall: number; purse: ResourceBag; built: BuildingType[] } {
  return { seed: m.seed, island: m.land, hall: m.hall, built: MADE_TOWNS[m.town].built, purse: Object.fromEntries(Object.entries(PURSE).map(([r, v]) => [r, Math.round(v! * MADE_STORES[m.stores].share)])) };
}
export const madeSeason = (m: Made, now: number) => now - m.season * SEASON_MS;
/** The same scenario or not, however it got here. */
export const sameMade = (a: Made, b: Made) => JSON.stringify(checkMade(a)) === JSON.stringify(checkMade(b));
