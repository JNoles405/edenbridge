// Families and generations. Every home has a household, derived from the seed
// and the home's id (nothing is stored): names, and ages that move on with the
// game's years (four seasons). People age through child, worker and elder; past
// old age a slot passes to a newborn with a new name, so a town sees generations.
// What it changes: when a child comes of age in a town with a school, they join
// the trade shortest of skilled hands (one more skilled worker, as a course
// would give). Elders retiring is flavour only. Pure: time comes in as `now`.

import { BUILDINGS, SEASON_MS, isHome, levelScale } from "./config";
import { chronicle } from "./chronicle";
import { TRADES, TRADE_ORDER, tradeJobs, type Trade } from "./school";
import { seasonAt } from "./seasons";
import { HEALTH_REACH, homeHealth } from "./health";
import type { Analysis, Building, GameState } from "./sim";

export const YEAR_MS = 4 * SEASON_MS;
/** Ages: a child until COME_OF_AGE, an elder from ELDER, and a slot passes on at LIFESPAN. */
export const COME_OF_AGE = 16, ELDER = 60, LIFESPAN = 72;
/** Named members shown per home; the rest are counted as lodgers. */
export const HOUSEHOLD_MAX = 6;

const SURNAMES = ["Miller", "Thatcher", "Ashdown", "Brook", "Cooper", "Fenwick", "Hale", "Marsh", "Penrose", "Reed", "Stone", "Tanner", "Underhill", "Wren", "Yarrow", "Bellamy", "Corwen", "Dunmore", "Elsworth", "Fairley"];
export const NAMES = ["Ada", "Alder", "Ash", "Bea", "Bram", "Cass", "Corin", "Dell", "Eda", "Ellis", "Fern", "Finn", "Gale", "Hazel", "Ives", "Jem", "Kit", "Lark", "Linden", "Mabry", "Nell", "Noel", "Oaken", "Pip", "Quill", "Rowan", "Sage", "Tamsin", "Tobin", "Una", "Vale", "Wynn", "Yew", "Zinnia", "Maren", "Robin", "Sorrel", "Teague", "Hollis", "Emery"];

/** A small seeded hash: the same seed and parts always give the same number. */
export function hash(...parts: number[]) {
  let h = 2166136261;
  for (const p of parts) { h ^= p & 0xffffffff; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return (h >>> 0) / 4294967296;
}

/**
 * The same, stirred until neighbouring numbers have nothing to do with each
 * other. `hash` is fine for one choice among many things, but its answers for 1,
 * 2 and 3 lie close together: use this for dice, cards and anything drawn in a row.
 */
export function draw(...parts: number[]) {
  let h = 0x9e3779b9;
  for (const p of parts) {
    h ^= p & 0xffffffff;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return (h >>> 0) / 4294967296;
}

/** Game years since the town began (fractional). */
export const yearsAt = (s: GameState, t: number) => Math.max(0, (t - (s.seasonEpoch ?? s.time)) / YEAR_MS);

export type Stage = "child" | "worker" | "elder";
export interface Member { name: string; age: number; stage: Stage; generation: number }
export interface Household { surname: string; members: Member[]; lodgers: number }

/** Whole-number starting age for slot `j`: two adults, then children, and sometimes a grandparent. */
function baseAge(seed: number, id: number, j: number) {
  const r = hash(seed, id, j, 7);
  if (j < 2) return 22 + Math.floor(r * 20);
  if (j === 5) return 58 + Math.floor(r * 10);
  return Math.floor(r * 15);
}

/** People a home holds at its level. */
export const homeSize = (b: Building) => Math.round((BUILDINGS[b.type].residents ?? 0) * levelScale(Math.max(1, b.level)));

/** The household of a home at time `t`. */
export function householdOf(s: GameState, b: Building, t: number): Household {
  const years = Math.floor(yearsAt(s, t));
  const size = homeSize(b), shown = Math.min(HOUSEHOLD_MAX, size);
  const members: Member[] = [];
  for (let j = 0; j < shown; j++) {
    const lived = baseAge(s.seed, b.id, j) + years;
    const generation = Math.floor(lived / LIFESPAN), age = lived % LIFESPAN;
    const name = NAMES[Math.floor(hash(s.seed, b.id, j, generation, 3) * NAMES.length)];
    members.push({ name, age, generation, stage: age < COME_OF_AGE ? "child" : age >= ELDER ? "elder" : "worker" });
  }
  return { surname: SURNAMES[Math.floor(hash(s.seed, b.id, 1) * SURNAMES.length)], members, lodgers: size - shown };
}

/** How many named children come of age in years (fromYear, toYear], over every home. */
export function comingOfAge(s: GameState, fromYear: number, toYear: number): { home: Building; name: string }[] {
  const out: { home: Building; name: string }[] = [];
  if (toYear <= fromYear) return out;
  for (const b of s.buildings) {
    if (!isHome(b.type) || b.level < 1) continue;
    const shown = Math.min(HOUSEHOLD_MAX, homeSize(b));
    for (let j = 0; j < shown; j++) {
      const base = baseAge(s.seed, b.id, j);
      // Ages are whole numbers at whole years: a slot turns COME_OF_AGE when base + year ≡ COME_OF_AGE (mod LIFESPAN).
      for (let y = Math.max(fromYear + 1, toYear - LIFESPAN); y <= toYear; y++) {
        const lived = base + y;
        if (lived % LIFESPAN === COME_OF_AGE) {
          const generation = Math.floor(lived / LIFESPAN);
          out.push({ home: b, name: NAMES[Math.floor(hash(s.seed, b.id, j, generation, 3) * NAMES.length)] });
        }
      }
    }
  }
  return out;
}

/** The trade with the most jobs not yet held by skilled hands, if any. */
function neediestTrade(s: GameState): Trade | undefined {
  let best: Trade | undefined, gap = 0;
  for (const t of TRADE_ORDER) {
    const g = tradeJobs(s, t) - (s.school?.skilled[t] ?? 0);
    if (g > gap) { gap = g; best = t; }
  }
  return best;
}

/** Year turns between `from` and `to`: young people come of age; with a school, they join a trade skilled. Mutates `s`. */
export function resolveFamilies(s: GameState, from: number, to: number) {
  const y0 = Math.floor(yearsAt(s, from)), y1 = Math.floor(yearsAt(s, to));
  if (y1 <= y0) return;
  const grown = comingOfAge(s, y0, y1);
  if (!grown.length) return;
  const school = s.buildings.some((b) => b.type === "school" && b.level >= 1);
  let trained = 0;
  if (school) {
    for (let i = 0; i < grown.length; i++) {
      const t = neediestTrade(s);
      if (!t) break;
      s.school = { ...(s.school ?? { skilled: {} }), skilled: { ...(s.school?.skilled ?? {}), [t]: (s.school?.skilled[t] ?? 0) + 1 } };
      trained++;
    }
  }
  const first = grown[0], fam = householdOf(s, first.home, to).surname;
  const rest = grown.length - 1;
  chronicle(s, to, `${first.name} ${fam}${rest ? ` and ${rest} other${rest === 1 ? "" : "s"}` : ""} came of age this year.${trained ? ` The school's teaching shows: ${trained} joined the trades as skilled hands.` : school ? "" : " With a school, they would join the trades already skilled."}`);
}

/** What a home wants next, in plain words: the first thing missing, most pressing first. */
export function homeWants(s: GameState, a: Analysis, b: Building, now: number): string {
  const rep = a.reports.get(b.id);
  if (rep && !rep.connected) return "A road to the rest of the town";
  if (s.resources.bread + s.resources.fish < 1) return "Food: the larder is empty (fish or bread)";
  if (seasonAt(s, now).season === "winter" && s.resources.wood < 20) return "Firewood: it is winter and the woodpile is low";
  const health = homeHealth(s, b);
  if (health.risk > 0) return `Clean water: a crowded street needs ${[!health.well && "a well", !health.drain && "a drain"].filter(Boolean).join(" and ")} within ${HEALTH_REACH} tiles`;
  if (rep && rep.smoke > 0) return "Cleaner air: smoke from a workshop nearby is cutting their taxes";
  const fam = householdOf(s, b, now);
  const schoolUnlocked = a.townhallLevel >= BUILDINGS.school.unlockAt;
  if (fam.members.some((m) => m.stage === "child") && schoolUnlocked && !s.buildings.some((x) => x.type === "school" && x.level >= 1)) return "A school, so the children grow up skilled";
  if (rep && rep.harmony < 5) return "Something pleasant nearby: a garden, flowerbed or fountain";
  return "Nothing pressing: they are content";
}

/** What a member does, for the family view. */
export function memberRole(s: GameState, b: Building, m: Member, j: number): string {
  if (m.stage === "elder") return "retired";
  if (m.stage === "child") {
    if (m.age < 5) return "little one";
    return s.buildings.some((x) => x.type === "school" && x.level >= 1) ? "at school" : "helps at home";
  }
  const trades = TRADE_ORDER.filter((t) => tradeJobs(s, t) > 0);
  if (!trades.length) return "looking for work";
  return `works in ${TRADES[trades[Math.floor(hash(s.seed, b.id, j, 11) * trades.length)]].name.toLowerCase()}`;
}

