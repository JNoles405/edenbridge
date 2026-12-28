// A townsperson's day: up at home, to work, out to the market at noon, an
// evening at the tavern or the chapel or with friends, and home to bed. The map
// walks people through it (render/errands.ts) and their card lists it. It
// follows from the town, the person and the date: nothing is stored, and it
// changes nothing in the town. Pure.

import { BUILDINGS, isHome, type BuildingType } from "./config";
import { hash } from "./families";
import type { Building, GameState } from "./sim";

/** One day of the town's sun, in real time. (Seasons keep their own time.) */
export const TOWN_DAY_MS = 24 * 60_000;
/** How far through the day the town is: 0 dawn, 0.7 dusk, night from 0.76. The offset opens a new town in mid-morning. */
export const dayPhase = (now: number) => (now / TOWN_DAY_MS + 0.18) % 1;
export const dayIndex = (now: number) => Math.floor(now / TOWN_DAY_MS + 0.18);

const CLOCK: [number, number][] = [[0, 6], [0.5, 13], [0.7, 19], [0.76, 20.5], [1, 30]];
/** The hour of a time of day, 6 at dawn and on to 30, six the next morning. */
export function hoursAt(phase: number): number {
  let i = 0;
  while (i < CLOCK.length - 2 && CLOCK[i + 1][0] <= phase) i++;
  const [a, h] = CLOCK[i], [b, k] = CLOCK[i + 1];
  return h + ((phase - a) / (b - a)) * (k - h);
}
/** The hour the town's clock shows, to the quarter: "8:15". */
export function clockOf(phase: number): string {
  const q = Math.round(hoursAt(phase) * 4) % 96;
  return `${Math.floor(q / 4)}:${String((q % 4) * 15).padStart(2, "0")}`;
}

export type StopKind = "home" | "work" | "market" | "green" | "visit" | "tavern" | "chapel" | "show";
export interface Stop { /** When it begins, as a share of the day. */ at: number; kind: StopKind; to: Building; text: string }
/** Whoever the day belongs to: `key` is their own number, the same every day. */
export interface Dayfolk { key: number; home: Building | null; work: Building | null }

const MARKETS: BuildingType[] = ["bakery", "tradepost", "warehouse", "fishery", "dairy"];
const GREENS: BuildingType[] = ["fountain", "garden", "statue", "park", "ornament", "midwinter", "gardens"];
const SHOWS: BuildingType[] = ["theatre", "museum", "bathhouse"];
const KIND_TEXT: Record<StopKind, (b: Building) => string> = {
  home: () => "At home", work: (b) => `At work: ${BUILDINGS[b.type].name.toLowerCase()}`,
  market: (b) => ({ bakery: "Buying bread at the bakery", fishery: "Buying fish by the river", dairy: "Buying cheese at the dairy" } as Partial<Record<BuildingType, string>>)[b.type] ?? "Looking over the wares for sale",
  green: (b) => (b.type === "park" ? "Looking at the animals" : `Taking the air by the ${BUILDINGS[b.type].name.toLowerCase()}`), visit: () => "Calling on friends",
  tavern: () => "An evening at the tavern", chapel: () => "At the chapel", show: (b) => (b.type === "theatre" ? "A night at the theatre" : b.type === "bathhouse" ? "A soak at the bathhouse" : "Looking round the museum"),
};

/** Their day, first stop first. Empty for somebody with neither a home nor work. */
export function dayPlan(s: GameState, w: Dayfolk, day: number): Stop[] {
  const base = w.home ?? w.work;
  if (!base) return [];
  const r = (n: number) => hash(s.seed, w.key, n), today = (n: number) => hash(s.seed, w.key, day, n);
  const up = s.buildings.filter((b) => b.level >= 1 && !b.fire && !b.flood), of = (types: BuildingType[]) => up.filter((b) => types.includes(b.type));
  // The places nearest home are the likeliest.
  const pick = (list: Building[], n: number) => {
    const near = list.filter((b) => b.id !== w.work?.id).map((b) => ({ b, d: Math.hypot(b.x - base.x, b.y - base.y) })).sort((p, q) => p.d - q.d || p.b.id - q.b.id).slice(0, 3);
    return near.length ? near[Math.floor(today(n) * near.length)].b : null;
  };
  const out: Stop[] = [], late = (r(1) - 0.5) * 0.04;
  const add = (at: number, kind: StopKind, to: Building | null) => { if (to && out.at(-1)?.to.id !== to.id) out.push({ at: Math.max(0, at + (out.length ? late : 0)), kind, to, text: KIND_TEXT[kind](to) }); };
  const friends = up.filter((b) => isHome(b.type) && b.id !== w.home?.id);
  add(0, w.home ? "home" : "work", base);
  if (w.work) {
    add(0.05, "work", w.work);
    if (today(2) < 0.6) add(0.34, "market", pick(of(MARKETS), 3));
    add(0.42, "work", w.work);
  } else {
    add(0.08, "green", pick(of(GREENS), 4));
    add(0.26, "market", pick(of(MARKETS), 3));
    add(0.44, "visit", pick(friends, 5));
  }
  // Somebody whose wish came true spends most evenings where it did (wishes.ts).
  const kept = s.wishes?.kept.find((k) => k.key === w.key && k.at), glad = kept && today(8) < 0.7 ? up.find((b) => b.id === kept.at) : undefined;
  const eve = today(6);
  const [kind, to]: [StopKind, Building | null] = eve < 0.45 ? ["tavern", pick(of(["tavern"]), 7)] : eve < 0.6 ? ["chapel", pick(of(["chapel", "cathedral"]), 7)] : eve < 0.75 ? ["show", pick(of(SHOWS), 7)] : ["visit", pick(friends, 7)];
  if (glad) add(0.63, glad.type === "tavern" ? "tavern" : glad.type === "chapel" || glad.type === "cathedral" ? "chapel" : "green", glad);
  else add(0.63, kind, to);
  add(0.735, w.home ? "home" : "work", base);
  return out;
}

export const stopAt = (plan: Stop[], phase: number): Stop | null => plan.findLast((x) => x.at <= phase) ?? plan[0] ?? null;
