// Under the town: a cutaway of the earth, six places wide and four deep. It starts
// from the Town Hall's own cellar and is dug out one place at a time, next to
// what is dug already. A dug place can be made a larder (food laid by, eaten when
// the stores are bare), a store, mushroom beds, or, right under the street, a
// stair to one of the town's workplaces. Five old rooms lie somewhere down there;
// the wall sounds hollow beside one. What lies where is settled by the seed. Pure.

import { earnBoost } from "./boosts";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { BUILDINGS, type ResourceBag } from "./config";
import { hash } from "./families";
import { seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export const UNDER_COLS = 6, UNDER_ROWS = 4;
/** The Town Hall's cellar: dug before the game began. */
export const FIRST_CELL = 2;
/** The Town Hall that lets the town dig this deep. */
export const DEPTH_TOWNHALL = [4, 5, 6, 8];
export const UNDER_TOWNHALL = DEPTH_TOWNHALL[0];

export type UnderKind = "larder" | "store" | "beds" | "stair";
export type OldRoom = "bath" | "library" | "hoard" | "crystal" | "shrine";
export const UNDER_KINDS: Record<UnderKind, { name: string; cost: ResourceBag; text: string }> = {
  larder: { name: "Larder", cost: { planks: 40, stone: 20 }, text: "Keeps 400 bread and fish apart from the stores. The town eats from it when the stores run out." },
  store: { name: "Cool store", cost: { planks: 50, stone: 40 }, text: "The town can store 4% more of everything." },
  beds: { name: "Mushroom beds", cost: { planks: 20, grain: 30 }, text: "A crop to pick every three hours. It goes into the pot like bread." },
  stair: { name: "Stair", cost: { planks: 30, stone: 30 }, text: "Comes up inside a workplace of your choosing, and its goods go under the street: it makes 10% more." },
};
export const UNDER_KIND_IDS = Object.keys(UNDER_KINDS) as UnderKind[];
export const OLD_ROOMS: Record<OldRoom, { name: string; story: string; gain: string; mood: number }> = {
  bath: { name: "The old baths", story: "Warm water, still running, and a fish made of a thousand little stones.", gain: "People come down to soak their feet: +2 mood for good", mood: 2 },
  library: { name: "The lost library", story: "Somebody walled up their books rather than lose them. The candle was still on the table.", gain: "+10 reputation, and an hourglass on the shelf", mood: 0 },
  hoard: { name: "The paymaster's hoard", story: "Nobody hides this much and forgets. Something must have happened.", gain: "Coins, by the barrow", mood: 0 },
  crystal: { name: "The crystal hollow", story: "One candle, and the whole room answers.", gain: "+8 reputation, and +1 mood for good", mood: 1 },
  shrine: { name: "The sleeping king", story: "A king of somewhere, with moss on both shoulders. The candles were not old.", gain: "+5 reputation, and +1 mood for good", mood: 1 },
};
const OLD_IDS = Object.keys(OLD_ROOMS) as OldRoom[];

export interface UnderCell { kind?: UnderKind; /** Whose floor a stair comes up through. */ to?: number; /** When the beds were last picked. */ at?: number }
export interface Under {
  /** The places dug, by number: row by row from the left. */
  dug: Record<number, UnderCell>;
  dig?: { cell: number; until: number };
  food: { bread: number; fish: number };
}
const NEW: Under = { dug: { [FIRST_CELL]: {} }, food: { bread: 0, fish: 0 } };
export const underOf = (s: Pick<GameState, "under">): Under => s.under ?? NEW;

export const rowOf = (c: number) => Math.floor(c / UNDER_COLS), colOf = (c: number) => c % UNDER_COLS;
export const isCell = (c: number) => Number.isInteger(c) && c >= 0 && c < UNDER_COLS * UNDER_ROWS;
export const besides = (c: number) => [colOf(c) > 0 ? c - 1 : -1, colOf(c) < UNDER_COLS - 1 ? c + 1 : -1, c - UNDER_COLS, c + UNDER_COLS].filter(isCell);

const maps = new Map<number, Map<number, OldRoom>>();
/** Where the old rooms are: one in the second row to find early, the rest deeper. */
export function oldRooms(seed: number): Map<number, OldRoom> {
  let m = maps.get(seed);
  if (m) return m;
  m = new Map();
  const names = [...OLD_IDS].sort((a, b) => hash(seed, OLD_IDS.indexOf(a), 503) - hash(seed, OLD_IDS.indexOf(b), 503));
  [1, 2, 2, 3, 3].forEach((row, i) => {
    const free = Array.from({ length: UNDER_COLS }, (_, c) => row * UNDER_COLS + c).filter((c) => !m!.has(c) && !besides(c).some((n) => m!.has(n)));
    m!.set(free[Math.floor(hash(seed, i, 509) * free.length)], names[i]);
  });
  if (maps.size > 50) maps.clear();
  maps.set(seed, m);
  return m;
}
export const isRock = (seed: number, c: number) => c !== FIRST_CELL && !oldRooms(seed).has(c) && hash(seed, c, 521) < 0.12 + 0.12 * rowOf(c);
/** An old room beside something dug: it can be heard through the wall. */
export const hollow = (s: GameState, c: number) => oldRooms(s.seed).has(c) && !underOf(s).dug[c] && besides(c).some((n) => underOf(s).dug[n]);

const MIN = 60_000;
export function digPlan(seed: number, c: number) {
  const row = rowOf(c), hard = isRock(seed, c) ? 2 : 1;
  return { cost: { coins: 200 * (row + 1) * hard, planks: 15 * (row + 1) } as ResourceBag, ms: 10 * MIN * (row + 1) * hard, stone: 20 * (row + 1) * hard * hard };
}
export function cellBlocker(s: GameState, c: number, th: number): string | null {
  const u = underOf(s);
  if (!isCell(c)) return "There is no such place";
  if (th < DEPTH_TOWNHALL[rowOf(c)]) return `Needs Town Hall ${DEPTH_TOWNHALL[rowOf(c)]} to dig this deep`;
  if (u.dug[c]) return "Already dug";
  if (!besides(c).some((n) => u.dug[n])) return "Dig next to what is dug already";
  return u.dig ? "The diggers are busy" : null;
}

const pay = (s: GameState, cost: ResourceBag) => { for (const [r, v] of Object.entries(cost) as [keyof typeof s.resources, number][]) s.resources[r] -= v; };
const open = (state: GameState, now: number) => { const s = advance(state, now), next = structuredClone(s); next.under = structuredClone(underOf(s)); return { next, u: next.under, a: analyze(s) }; };

export function digUnder(state: GameState, cell: number, now: number): Result {
  const { next, u, a } = open(state, now), why = cellBlocker(next, cell, a.townhallLevel), plan = digPlan(next.seed, cell);
  if (why) return { ok: false, error: why };
  if (!canAfford(next.resources, plan.cost)) return { ok: false, error: "Not enough goods" };
  pay(next, plan.cost);
  u.dig = { cell, until: now + plan.ms };
  return { ok: true, state: next };
}

/** The wall comes down: whatever is behind it is the town's. */
export function breakThrough(state: GameState, now: number): Result & { found?: OldRoom; coins?: number } {
  const { next, u, a } = open(state, now), d = u.dig;
  if (!d) return { ok: false, error: "Nobody is digging" };
  if (d.until > now) return { ok: false, error: "The diggers are not through yet" };
  delete u.dig;
  u.dug[d.cell] = {};
  next.resources.stone = Math.max(next.resources.stone, Math.min(a.storage, next.resources.stone + digPlan(next.seed, d.cell).stone));
  const found = oldRooms(next.seed).get(d.cell);
  let coins = 0;
  if (found) {
    const th = Math.max(1, a.townhallLevel);
    coins = found === "hoard" ? 500 * th : 60 * th;
    next.resources.coins += coins;
    if (found === "library") { next.reputation = (next.reputation ?? 0) + 10; earnBoost(next, "small"); }
    if (found === "crystal") next.reputation = (next.reputation ?? 0) + 8;
    if (found === "shrine") next.reputation = (next.reputation ?? 0) + 5;
    chronicle(next, now, `The diggers broke through under the town and found ${OLD_ROOMS[found].name.replace(/^The/, "the")}. ${OLD_ROOMS[found].story}`);
  }
  return { ok: true, state: next, found, coins };
}

/** Workplaces a stair could come up in: those that make something. */
export const stairTargets = (s: GameState) => { const had = new Set(Object.values(underOf(s).dug).map((c) => c.to)); return s.buildings.filter((b) => b.level >= 1 && BUILDINGS[b.type].workers && BUILDINGS[b.type].produces && !had.has(b.id)); };

/** Make something of a dug place, or clear it out (`kind` null). A stair needs a workplace over it. */
export function fitUnder(state: GameState, cell: number, kind: UnderKind | null, to: number, now: number): Result {
  const { next, u } = open(state, now), c = u.dug[cell];
  if (!c) return { ok: false, error: "Nothing is dug there" };
  if (oldRooms(next.seed).has(cell)) return { ok: false, error: "Leave the old room as it is" };
  if (kind === null) {
    if (!c.kind) return { ok: false, error: "It is empty already" };
    if (c.kind === "larder" && u.food.bread + u.food.fish > (larders(next) - 1) * LARDER_ROOM) return { ok: false, error: "Take the food back up first" };
    u.dug[cell] = {};
    return { ok: true, state: next };
  }
  if (!Object.hasOwn(UNDER_KINDS, kind)) return { ok: false, error: "There is no such room" };
  if (c.kind) return { ok: false, error: "Clear it out first" };
  if (kind === "stair" && rowOf(cell) !== 0) return { ok: false, error: "A stair must start right under the street" };
  if (kind === "stair" && !stairTargets(next).some((b) => b.id === to)) return { ok: false, error: "Choose a workplace for the stair" };
  if (!canAfford(next.resources, UNDER_KINDS[kind].cost)) return { ok: false, error: "Not enough goods" };
  pay(next, UNDER_KINDS[kind].cost);
  u.dug[cell] = { kind, ...(kind === "stair" ? { to } : kind === "beds" ? { at: now } : {}) };
  return { ok: true, state: next };
}

export const LARDER_ROOM = 400;
const count = (s: Pick<GameState, "under">, k: UnderKind) => (s.under ? Object.values(s.under.dug).filter((c) => c.kind === k).length : 0);
export const larders = (s: Pick<GameState, "under">) => count(s, "larder");
export const larderFood = (s: Pick<GameState, "under">) => underOf(s).food.bread + underOf(s).food.fish;

/** Put food by, or with a minus take it back up. As much as there is, and as there is room for. */
export function stockLarder(state: GameState, good: "bread" | "fish", amount: number, now: number): Result {
  const { next, u, a } = open(state, now);
  if (!larders(next)) return { ok: false, error: "There is no larder" };
  const n = amount > 0 ? Math.floor(Math.min(amount, next.resources[good], larders(next) * LARDER_ROOM - larderFood(next))) : -Math.ceil(Math.min(-amount, u.food[good], Math.max(0, a.storage - next.resources[good])));
  if (!n) return { ok: false, error: amount > 0 ? "There is no more to put by, or no room for it" : "There is nothing to take, or no room upstairs" };
  u.food[good] += n;
  next.resources[good] -= n;
  if (u.food[good] < 0) u.food[good] = 0;
  return { ok: true, state: next };
}
/** The stores are bare and people are still hungry: up it comes. Mutates `s`. Returns what was eaten. */
export function eatFromLarder(s: GameState, need: number): { bread: number; fish: number } {
  const f = s.under?.food;
  if (!f || need <= 0 || !larders(s)) return { bread: 0, fish: 0 };
  const half = Math.min(f.fish, need / 2), bread = Math.min(f.bread, need - half), fish = Math.min(f.fish, need - bread);
  s.under = { ...s.under!, food: { bread: f.bread - bread, fish: f.fish - fish } };
  return { bread, fish };
}

export const BEDS_MS = 3 * 60 * MIN;
export const bedsRipe = (c: UnderCell, now: number) => c.kind === "beds" && now >= (c.at ?? 0) + BEDS_MS;
export const bedsCrop = (th: number) => 15 * th;
/** Pick every bed that is ready. */
export function pickBeds(state: GameState, now: number): Result & { got?: number } {
  const { next, u, a } = open(state, now), ripe = Object.values(u.dug).filter((c) => bedsRipe(c, now));
  if (!ripe.length) return { ok: false, error: "Nothing is ready to pick" };
  for (const c of ripe) c.at = now;
  const got = ripe.length * bedsCrop(a.townhallLevel);
  next.resources.bread = Math.max(next.resources.bread, Math.min(a.storage, next.resources.bread + got));
  return { ok: true, state: next, got };
}

export const STAIR_GAIN = 0.1, STORE_GAIN = 0.04;
export const underStorage = (s: Pick<GameState, "under">) => 1 + STORE_GAIN * count(s, "store");
/** The workplaces with a stair under them. */
export const stairsTo = (s: Pick<GameState, "under">) => new Set(s.under ? Object.values(s.under.dug).map((c) => c.to).filter((x) => x !== undefined) : []);
export const foundRooms = (s: GameState): OldRoom[] => (s.under ? [...oldRooms(s.seed)].filter(([c]) => s.under!.dug[c]).map(([, r]) => r) : []);
export const LARDER_MOOD = 3;
export function underMood(s: GameState, now: number): { label: string; value: number }[] {
  if (!s.under) return [];
  const out: { label: string; value: number }[] = [], rooms = foundRooms(s).reduce((n, r) => n + OLD_ROOMS[r].mood, 0);
  if (rooms) out.push({ label: "The old rooms under the town", value: rooms });
  if (seasonAt(s, now).season === "winter" && larderFood(s) >= LARDER_ROOM / 2) out.push({ label: "Food laid by for the winter", value: LARDER_MOOD });
  return out;
}

/** What there is to do down there now, most pressing first, or null. */
export function underCall(s: GameState, a: Pick<Analysis, "townhallLevel">, now: number): "start" | "through" | "ripe" | "stock" | "idle" | null {
  if (a.townhallLevel < UNDER_TOWNHALL || s.challenge) return null;
  if (!s.under) return "start";
  const u = s.under, season = seasonAt(s, now).season;
  if (u.dig && u.dig.until <= now) return "through";
  if (Object.values(u.dug).some((c) => bedsRipe(c, now))) return "ripe";
  if (season === "autumn" && larders(s) && larderFood(s) < (larders(s) * LARDER_ROOM) / 2 && s.resources.bread + s.resources.fish > 200) return "stock";
  return !u.dig && Array.from({ length: UNDER_COLS * UNDER_ROWS }, (_, c) => c).some((c) => hollow(s, c) && !cellBlocker(s, c, a.townhallLevel)) ? "idle" : null;
}
