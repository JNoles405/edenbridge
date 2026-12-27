// Living fields. A farm left alone grows grain as it always has. From Town
// Hall 3 the mayor may take a field in hand: say what is sown and what follows
// it, up to three crops round and round. A crop grows from seed to harvest (not
// in winter), wheat tires the ground and beans and clover mend it, crows come
// as it ripens unless something keeps them off, and a harvest brought in by
// hand gives more than one left to the farm hands. Every crop pays in grain.
// Pure: time comes in as `now`.

import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { SEASON_MS, type ResourceBag } from "./config";
import { nextSeasonChange, seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";

export const FIELDS_TOWNHALL = 3;
/** Seed to harvest: half a season. */
export const FIELD_GROW_MS = SEASON_MS / 2;
/** A ripe field waits this long for the mayor; then the hands bring it in by themselves. */
export const RIPE_WAIT_MS = 45 * 60_000;
/** Crows come when a crop is this far grown. */
export const CROWS_FROM = 0.6;
export const SOIL_START = 60;
/** The same crop twice running takes this much more out of the ground, and half as much with one other crop between. */
export const TIRED = 12;
/** A harvest brought in by hand is worth this much of the farm's hour. */
export const HARVEST_HOURS = 0.3;

export type FieldCrop = "wheat" | "turnip" | "bean" | "clover";
export const FIELD_CROPS: Record<FieldCrop, { name: string; icon: string; grain: number; soil: number; text: string }> = {
  wheat: { name: "Wheat", icon: "🌾", grain: 1.55, soil: -20, text: "The most grain, and hard on the ground" },
  turnip: { name: "Turnips", icon: "🥕", grain: 1.1, soil: -4, text: "Good food, and easy on the ground" },
  bean: { name: "Beans", icon: "🌱", grain: 1, soil: 8, text: "A fair crop that feeds the ground" },
  clover: { name: "Clover", icon: "🍀", grain: 0.7, soil: 26, text: "Little to thresh. The ground rests and mends" },
};
export const CROP_LIST = Object.keys(FIELD_CROPS) as FieldCrop[];

export type FieldGuard = "scarecrow" | "dog";
export const GUARDS: Record<FieldGuard, { name: string; icon: string; cost: ResourceBag; loss: number; text: string }> = {
  scarecrow: { name: "Scarecrow", icon: "🧥", cost: { coins: 60, cloth: 4, wood: 15 }, loss: 0.06, text: "The clever crows sit on it. Most stay away" },
  dog: { name: "Farm dog", icon: "🐕", cost: { coins: 450, bread: 40 }, loss: 0, text: "Runs at every crow, and loves it" },
};
/** What crows take from an unguarded crop. */
export const CROW_LOSS = 0.2;

export interface Field {
  /** What is sown, one after another, round and round; `at` is the one in the ground. */
  plan: FieldCrop[];
  at: number;
  sown: number;
  ripe: number;
  /** 0 worn out to 100 rich. */
  soil: number;
  guard?: FieldGuard;
  /** The crop before this one and the one before that, and how many harvests there have been. */
  last?: FieldCrop;
  past?: FieldCrop;
  cuts: number;
}

/** When something sown at `t` is ripe: nothing grows in winter. */
export function ripeAt(s: GameState, t: number, grow = FIELD_GROW_MS): number {
  for (let left = grow; ; t = nextSeasonChange(s, t)) {
    const x = seasonAt(s, t);
    if (x.season === "winter") continue;
    if (t + left <= x.endsAt) return t + left;
    left -= x.endsAt - t;
  }
}
/** How far a crop has grown at `t`, 0 to 1. */
export function grownAt(s: GameState, f: Pick<Field, "sown" | "ripe">, t: number): number {
  if (t >= f.ripe) return 1;
  let left = 0;
  for (let u = t; u < f.ripe; u = nextSeasonChange(s, u)) {
    const x = seasonAt(s, u);
    if (x.season !== "winter") left += Math.min(f.ripe, x.endsAt) - u;
  }
  return Math.min(1, Math.max(0, 1 - left / FIELD_GROW_MS));
}
export const cropOf = (f: Field) => f.plan[f.at % f.plan.length];
export const cropAfter = (f: Field) => f.plan[(f.at + 1) % f.plan.length];
/** Worn ground gives little more than half, rich ground a tenth over. */
export const soilMult = (soil: number) => 0.6 + soil / 200;
export const soilWord = (soil: number) => (soil >= 80 ? "Rich" : soil >= 55 ? "Good" : soil >= 30 ? "Tired" : "Worn out");
export const crowsOn = (s: GameState, f: Field, t: number) => seasonAt(s, t).season !== "winter" && grownAt(s, f, t) >= CROWS_FROM;
export const crowLoss = (f: Field) => (f.guard ? GUARDS[f.guard].loss : CROW_LOSS);
/** What a farm's field does to its grain. A field nobody has taken in hand does nothing. */
export function fieldMult(s: GameState, b: Building, t: number): number {
  const f = b.field;
  return f ? FIELD_CROPS[cropOf(f)].grain * soilMult(f.soil) * (crowsOn(s, f, t) ? 1 - crowLoss(f) : 1) : 1;
}
/** What the ground is after this crop. */
export const soilAfter = (f: Field) => Math.min(100, Math.max(0, f.soil + FIELD_CROPS[cropOf(f)].soil - (f.last === cropOf(f) ? TIRED : f.past === cropOf(f) ? TIRED / 2 : 0)));
/** What a plan gives over the years against a field left alone, once the ground has settled; crows not counted. */
export function planYield(plan: FieldCrop[]): { grain: number; soil: number } {
  let f: Field = { plan, at: 0, sown: 0, ripe: 0, soil: SOIL_START, cuts: 0 }, sum = 0, ground = 0;
  const n = plan.length, all = n * 12, from = n * 9;
  for (let i = 0; i < all; i++) {
    if (i >= from) { sum += FIELD_CROPS[cropOf(f)].grain * soilMult(f.soil); ground += f.soil; }
    f = { ...f, soil: soilAfter(f), last: cropOf(f), past: f.last, at: f.at + 1 };
  }
  return { grain: sum / (all - from), soil: Math.round(ground / (all - from)) };
}

export const ripeFields = (s: GameState, t: number) => s.buildings.filter((b) => b.field && b.level >= 1 && t >= b.field.ripe);

function sowNext(s: GameState, f: Field, t: number): Field {
  return { ...f, soil: soilAfter(f), last: cropOf(f), past: f.last, at: (f.at + 1) % f.plan.length, sown: t, ripe: ripeAt(s, t), cuts: f.cuts + 1 };
}

const farmOf = (s: GameState, id: number) => s.buildings.find((b) => b.id === id && b.type === "farm" && b.level >= 1);

/** Take a field in hand, or change what is sown; `all` does the same on every farm. What is in the ground stays there until it is ripe, unless it is only just sown. */
export function plantField(state: GameState, id: number, plan: FieldCrop[], all: boolean, now: number): Result {
  const s = advance(state, now), b = farmOf(s, id);
  if (!b) return { ok: false, error: "That is not a farm" };
  if (analyze(s).townhallLevel < FIELDS_TOWNHALL) return { ok: false, error: `Needs Town Hall ${FIELDS_TOWNHALL}` };
  if (!plan.length || plan.length > 3 || plan.some((c) => !(c in FIELD_CROPS))) return { ok: false, error: "Choose one to three crops" };
  const next = structuredClone(s);
  if (!next.buildings.some((o) => o.field)) chronicle(next, now, "The mayor walked the fields, and asked what should follow the wheat.");
  for (const o of next.buildings) if (o.id === id || (all && o.type === "farm" && o.level >= 1)) sowPlan(next, o, plan, now);
  return { ok: true, state: next };
}
function sowPlan(next: GameState, x: Building, plan: FieldCrop[], now: number) {
  const f = x.field;
  if (!f) x.field = { plan: [...plan], at: 0, sown: now, ripe: ripeAt(next, now), soil: SOIL_START, cuts: 0 };
  else if (grownAt(next, f, now) < 0.1) x.field = { ...f, plan: [...plan], at: 0 };
  else {
    // The crop standing now is finished first; the new round begins after it.
    const here = cropOf(f), at = plan.indexOf(here);
    x.field = at >= 0 ? { ...f, plan: [...plan], at } : { ...f, plan: [...plan], at: 0, sown: now, ripe: ripeAt(next, now) };
  }
}
/** Whether a change of plan would plough the standing crop in. */
export const ploughsIn = (s: GameState, f: Field, plan: FieldCrop[], t: number) => grownAt(s, f, t) >= 0.1 && !plan.includes(cropOf(f));

export function guardField(state: GameState, id: number, guard: FieldGuard, now: number): Result {
  const s = advance(state, now), b = farmOf(s, id);
  if (!b?.field) return { ok: false, error: "Choose what to sow first" };
  if (b.field.guard === guard || b.field.guard === "dog") return { ok: false, error: "The field is guarded" };
  if (!canAfford(s.resources, GUARDS[guard].cost)) return { ok: false, error: "Not enough goods" };
  const next = structuredClone(s);
  for (const [r, n] of Object.entries(GUARDS[guard].cost)) next.resources[r as keyof typeof next.resources] -= n;
  farmOf(next, id)!.field!.guard = guard;
  return { ok: true, state: next };
}

/** The grain a harvest by hand brings, on top of what the farm makes. */
export const harvestOf = (s: GameState, b: Building, perHour: number) => (b.field ? Math.round(perHour * HARVEST_HOURS) : 0);

/** What cutting this field now would bring. */
export const sheaves = (s: GameState, a: Analysis, b: Building, now: number) => harvestOf(s, b, (a.reports.get(b.id)?.produces.grain ?? 0) * fieldMult(s, b, now));

/** Bring in one ripe field, or with id 0 every one of them. */
export function bringIn(state: GameState, id: number, now: number): Result & { grain?: number; /** What there was no room for. */ lost?: number } {
  const s = advance(state, now), cut = ripeFields(s, now).filter((b) => !id || b.id === id);
  if (!cut.length) return { ok: false, error: "Nothing is ripe there" };
  const a = analyze(s), next = structuredClone(s), was = next.resources.grain, all = cut.reduce((n, b) => n + sheaves(s, a, b, now), 0);
  for (const b of cut) {
    next.resources.grain = Math.max(next.resources.grain, Math.min(a.storage, next.resources.grain + sheaves(s, a, b, now)));
    farmOf(next, b.id)!.field = sowNext(next, b.field!, now);
  }
  return { ok: true, state: next, grain: Math.round(next.resources.grain - was), lost: Math.round(all - (next.resources.grain - was)) };
}

/** Farms stand and nobody has said yet what to sow. */
export const fieldsWait = (s: GameState, th: number) => th >= FIELDS_TOWNHALL && !s.buildings.some((b) => b.field) ? s.buildings.find((b) => b.type === "farm" && b.level >= 1) : undefined;

/** Output changes when the crows come and when a crop is cut. */
export function nextField(s: GameState, t: number): number {
  let at = Infinity;
  for (const b of s.buildings) {
    const f = b.field;
    if (!f) continue;
    const crows = f.ripe - (1 - CROWS_FROM) * FIELD_GROW_MS;
    for (const u of [crows, f.ripe + RIPE_WAIT_MS]) if (u > t) at = Math.min(at, u);
    if (f.ripe + RIPE_WAIT_MS <= t) at = Math.min(at, t + 1);
  }
  return at;
}
export function resolveFields(s: GameState, t: number) {
  for (const b of s.buildings) if (b.field && t >= b.field.ripe + RIPE_WAIT_MS) b.field = sowNext(s, b.field, t);
}
