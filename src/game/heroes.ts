// The tavern's heroes: travellers with a rare skill, for hire by the day.
// Every OFFER_MS two of them sit in the tavern (the seed decides who). A hired
// hero serves for real days and then moves on, as an event in advance(). Pure.

import { BUILDINGS, type BuildingType, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { seasonEpoch } from "./seasons";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";

export type HeroId = "knight" | "mage" | "ranger" | "barbarian" | "rogue";

export const HERO_DEFENCE = 40;
export const HERO_STUDY = 0.75;
export const HERO_BUILD = 0.8;
export const HERO_PRICE = 1.1;
const HERO_OUTPUT = 1.25;

export const HEROES: Record<HeroId, { name: string; title: string; skill: string; wage: number }> = {
  knight: { name: "Dame Aldith", title: "a knight without a lord", skill: `Adds ${HERO_DEFENCE} to the town's defence.`, wage: 500 },
  mage: { name: "Corvin the Grey", title: "a wandering scholar", skill: "Studies begun while Corvin is here take 25% less time.", wage: 600 },
  ranger: { name: "Fenn Alder", title: "a ranger of the deep woods", skill: "Woodcutters and fisheries work 25% faster, and wolves keep away.", wage: 450 },
  barbarian: { name: "Bjorn Rockbreaker", title: "a giant from the north", skill: "Quarries and mines work 25% faster, and building begun now takes 20% less time.", wage: 600 },
  rogue: { name: "Quick Mirel", title: "who knows every back road", skill: "Caravans sent out are never robbed and fetch 10% better prices.", wage: 500 },
};
export const HERO_ORDER = Object.keys(HEROES) as HeroId[];

/** Who sits in the tavern changes this often. */
export const OFFER_MS = 6 * 3_600_000;
export const DAY = 24 * 3_600_000;
/** Lengths of service offered, and the share of the wage paid for each. */
export const STAYS: { days: number; share: number }[] = [{ days: 1, share: 1 }, { days: 3, share: 0.8 }];
/** What good company does for the town's mood while a tavern has ale. */
export const TAVERN_MOOD = 2;

export interface Hired { id: HeroId; until: number }

export const heroHere = (s: GameState, id: HeroId, t = s.time) => !!s.heroes?.some((h) => h.id === id && h.until > t);

/** The best working tavern's level, or 0. */
export const tavernLevel = (s: GameState, a: Analysis) =>
  s.buildings.reduce((n, b) => (b.type === "tavern" && a.reports.get(b.id)?.active && (a.reports.get(b.id)?.staffed ?? 0) > 0 && !b.strike && !b.fire && !b.flood ? Math.max(n, b.level) : n), 0);
/** Heroes the town can keep at once: 1, then 2 at tavern level 4 and 3 at level 8. */
export const heroRooms = (s: GameState, a: Analysis) => { const l = tavernLevel(s, a); return l >= 8 ? 3 : l >= 4 ? 2 : l >= 1 ? 1 : 0; };
export const tavernMood = (s: GameState, a: Analysis) => (tavernLevel(s, a) > 0 && s.resources.ale >= 1 ? TAVERN_MOOD : 0);

/** The two heroes in the tavern now, and when they are replaced. */
export function heroOffers(s: GameState, t: number): { heroes: HeroId[]; until: number } {
  const e = seasonEpoch(s), slot = Math.floor((t - e) / OFFER_MS), n = HERO_ORDER.length;
  const first = Math.floor(roll(s.seed, slot, 241) * n), step = 1 + Math.floor(roll(s.seed, slot, 251) * (n - 1));
  return { heroes: [HERO_ORDER[first], HERO_ORDER[(first + step) % n]], until: e + (slot + 1) * OFFER_MS };
}

/** Pay for a stay: more in a bigger town. */
export const heroCost = (id: HeroId, days: number, townhall: number): ResourceBag => {
  const share = STAYS.find((x) => x.days === days)?.share ?? 1;
  return { coins: Math.round((HEROES[id].wage * (1 + 0.35 * Math.max(0, townhall - 3)) * days * share) / 10) * 10 };
};

/** Why a hero cannot be hired now, or null. */
export function heroBlocker(s: GameState, a: Analysis, id: HeroId, days: number, t: number): string | null {
  if (!Object.hasOwn(HEROES, id) || !STAYS.some((x) => x.days === days)) return "There is no such hero";
  const rooms = heroRooms(s, a);
  if (rooms === 0) return "A working tavern is needed first";
  if (heroHere(s, id, t)) return "Already in the town's service";
  if (!heroOffers(s, t).heroes.includes(id)) return "Not in the tavern now";
  if ((s.heroes ?? []).filter((h) => h.until > t).length >= rooms) return rooms < 3 ? `No room: ${rooms === 1 ? "one hero" : "two heroes"} at a time until the tavern reaches level ${rooms === 1 ? 4 : 8}` : "No room: three heroes at a time";
  if (s.resources.coins < heroCost(id, days, a.townhallLevel).coins!) return "Not enough coins";
  return null;
}

/** Heroes whose time is up move on. Mutates `s`. */
export function resolveHeroes(s: GameState, t: number) {
  if (!s.heroes?.some((h) => h.until <= t)) return;
  for (const h of s.heroes) if (h.until <= t) chronicle(s, t, `${HEROES[h.id].name} took to the road again.`);
  s.heroes = s.heroes.filter((h) => h.until > t);
}

const HELPS: Partial<Record<BuildingType, HeroId>> = { woodcutter: "ranger", fishery: "ranger", quarry: "barbarian", mine: "barbarian" };
/** Output multiplier from the heroes in service. */
export const heroMult = (s: GameState, type: BuildingType, t: number) => (HELPS[type] && BUILDINGS[type].workers && heroHere(s, HELPS[type], t) ? HERO_OUTPUT : 1);
