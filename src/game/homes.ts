// Homes that grow with their street. Nobody orders it and nothing is paid: when
// a home has what the next step wants around it, the people in it make it finer
// a town day later (`Building.fine`, 1 to 3), and when those things are taken
// away it slips back a step at a time. A finer home pays more tax and people are
// proud of it. Levels are what the player builds; this is what a good street
// builds by itself. Pure.

import { BUILDINGS, SMOKE, SMOKE_RADIUS, isHome, type BuildingType } from "./config";
import { chronicle } from "./chronicle";
import { gap, wellCovers } from "./fire";
import type { Building, GameState } from "./sim";

export type Want = "water" | "green" | "shop" | "air" | "door" | "sight" | "evening";
export interface WantDef { step: 1 | 2 | 3; label: string; /** Said when it is missing. */ fix: string; types?: BuildingType[]; /** Empty tiles it may stand away. */ within?: number; /** What “Show me” builds. */ build?: BuildingType }

/** What a home wants, in the order it wants it. Each step wants everything of the steps before it too. */
export const WANTS: Record<Want, WantDef> = {
  water: { step: 1, label: "Water close by", fix: "Build a well within reach.", build: "well" },
  green: { step: 1, label: "Something green", fix: "Plant a garden, flower bed, orchard or park within 2 tiles.", types: ["garden", "flowerbed", "orchard", "park", "gardens"], within: 2, build: "garden" },
  shop: { step: 2, label: "A shop or an inn", fix: "Build a bakery, tavern, pottery or trading post within 6 tiles.", types: ["bakery", "tavern", "tradepost", "pottery"], within: 6, build: "bakery" },
  door: { step: 2, label: "A paved street at the door", fix: "Tap a road beside it and pave the street with cobbles." },
  air: { step: 2, label: "Clean air", fix: "Workshops with smoking chimneys must stand 2 tiles away or more. Move the home or the workshop." },
  sight: { step: 3, label: "Something fine to look at", fix: "Raise a statue, fountain or ornament within 4 tiles.", types: ["statue", "fountain", "ornament", "midwinter", "colossus"], within: 4, build: "statue" },
  evening: { step: 3, label: "Somewhere to go of an evening", fix: "Build a chapel, school, museum, theatre, bathhouse or university within 8 tiles.", types: ["chapel", "school", "museum", "theatre", "bathhouse", "university", "cathedral"], within: 8, build: "chapel" },
};
export const WANT_IDS = Object.keys(WANTS) as Want[];
export const FINEST = 3;
/** How long a home takes over a step, up or down: one town day. */
export const GROW_MS = 24 * 60_000;
export const FINE_NAMES = ["Plain", "Tidy", "Handsome", "Grand"];
/** What the steps are worth: a home's taxes, and the town's mood when every home is Grand. */
export const FINE_TAX = [1, 1.04, 1.1, 1.2], FINE_MOOD = 6;

export const fineOf = (b: Pick<Building, "fine">) => b.fine ?? 0;
export const fineMult = (b: Pick<Building, "fine">) => FINE_TAX[fineOf(b)];
const growable = (b: Building) => isHome(b.type) && b.level >= 1;

const besideRoad = (r: Building, b: Building) => gap(r, b) === 0 && ((r.x >= b.x && r.x < b.x + BUILDINGS[b.type].size) || (r.y >= b.y && r.y < b.y + BUILDINGS[b.type].size));

export function hasWant(s: GameState, b: Building, w: Want): boolean {
  if (w === "water") return wellCovers(s, b);
  if (w === "door") return s.buildings.some((r) => r.type === "road" && r.level >= 1 && (r.paved ?? 1) > 1 && besideRoad(r, b));
  if (w === "air") return !s.buildings.some((o) => SMOKE[o.type] && o.level >= 1 && gap(o, b) < SMOKE_RADIUS);
  const { types, within } = WANTS[w];
  return s.buildings.some((o) => o.level >= 1 && types!.includes(o.type) && gap(o, b) <= within!);
}

/** The step a home's surroundings are good for. */
export function fineFor(s: GameState, b: Building): number {
  for (let step = 1; step <= FINEST; step++) if (WANT_IDS.some((w) => WANTS[w].step === step && !hasWant(s, b, w))) return step - 1;
  return FINEST;
}

/** What still keeps a home from its next step. */
export const lacks = (s: GameState, b: Building): Want[] =>
  fineOf(b) >= FINEST ? [] : WANT_IDS.filter((w) => WANTS[w].step <= fineOf(b) + 1 && !hasWant(s, b, w));

/** Where “Show me” goes for something missing: a thing to build near the home, or the road at its door. */
export function wantShow(s: GameState, b: Building, w: Want): { build: BuildingType; near: number } | { id: number } | undefined {
  if (WANTS[w].build) return { build: WANTS[w].build!, near: b.id };
  const other = w === "door" ? s.buildings.find((r) => r.type === "road" && r.level >= 1 && besideRoad(r, b)) : s.buildings.find((o) => SMOKE[o.type] && o.level >= 1 && gap(o, b) < SMOKE_RADIUS);
  return other && { id: other.id };
}

/** Homes that would have one thing fewer to wait for with such a building beside them. */
export const waitingFor = (s: GameState, type: BuildingType) => {
  const w = WANT_IDS.filter((k) => WANTS[k].types?.includes(type) || WANTS[k].build === type);
  return w.length ? s.buildings.filter((b) => growable(b) && lacks(s, b).some((x) => w.includes(x))).length : 0;
};
/** Homes at each step. */
export const fineCounts = (s: GameState) => s.buildings.filter(growable).reduce((n, b) => { n[fineOf(b)]++; return n; }, [0, 0, 0, 0]);
/** Steps taken by all the homes together. */
export const fineSteps = (s: GameState) => s.buildings.reduce((n, b) => n + (growable(b) ? fineOf(b) : 0), 0);
/** The home with the least left to wait for, for a hint. */
export function nearestStep(s: GameState): { b: Building; want: Want } | null {
  let best: { b: Building; want: Want; n: number } | null = null;
  for (const b of s.buildings) {
    if (!growable(b) || fineOf(b) >= FINEST) continue;
    const l = lacks(s, b);
    if (l.length && (!best || l.length < best.n)) best = { b, want: l[0], n: l.length };
  }
  return best;
}

export function fineMood(s: GameState) {
  const homes = s.buildings.filter(growable);
  return homes.length ? FINE_MOOD * homes.reduce((n, b) => n + fineOf(b), 0) / (homes.length * FINEST) : 0;
}

/** Set each home growing or slipping, as what stands around it now says. Mutates `s`. */
export function watchHomes(s: GameState, t: number) {
  for (const b of s.buildings) {
    if (!isHome(b.type)) continue;
    const fine = fineOf(b), good = b.level >= 1 ? fineFor(s, b) : 0, to = good > fine ? fine + 1 : good < fine ? fine - 1 : fine;
    if (to === fine) delete b.grow;
    else if (b.grow?.to !== to) b.grow = { to, at: t + GROW_MS };
  }
}

export const nextHomes = (s: GameState, t: number) => s.buildings.reduce((m, b) => (b.grow && b.grow.at > t ? Math.min(m, b.grow.at) : m), Infinity);

const FIRST = ["", "The first garden fence went up in the town, painted white.", "A cottage has been made over by the people in it, with a rose arch at the gate. The neighbours have noticed.", "The first grand house of the town stands finished, balustrade and all. Nobody was asked to build it."];

/** Homes whose day has come take their step. Mutates `s`. */
export function resolveHomes(s: GameState, t: number) {
  for (const b of s.buildings) {
    if (!b.grow || b.grow.at > t) continue;
    const { to } = b.grow;
    delete b.grow;
    if (to > 0) b.fine = to; else delete b.fine;
    if (to > (s.finest ?? 0)) { s.finest = to; chronicle(s, t, FIRST[to]); }
  }
  watchHomes(s, t);
}

