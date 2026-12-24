// Livestock: the cows of the dairies and the sheep of the sheep farms are real
// animals. A farm turns out what its share of a full herd gives. Animals can be
// bought and sold; every spring calves and lambs are born where there is room;
// all winter they eat hay (grain), and a hungry winter costs part of the herd.
// Wolves nobody drives off take a few. The last pair of a kind always lives, so
// a herd can grow back. A save from before all this starts with full herds. Pure.

import { BUILDINGS, SEASON_MS, levelScale, type BuildingType, type Resource } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { seasonAt } from "./seasons";
import { advance, type Building, type GameState } from "./sim";

export type Stock = "cow" | "sheep";
export interface StockDef {
  at: BuildingType;
  name: string;
  many: string;
  young: string;
  icon: string;
  /** Animals one farm holds at level 1 (grows with levelScale). */
  room: number;
  buy: number;
  sell: number;
  /** Grain eaten by one animal in an hour of winter. */
  hay: number;
}
export const STOCK: Record<Stock, StockDef> = {
  cow: { at: "dairy", name: "cow", many: "cows", young: "calves", icon: "🐄", room: 6, buy: 120, sell: 70, hay: 2.5 },
  sheep: { at: "sheepfarm", name: "sheep", many: "sheep", young: "lambs", icon: "🐑", room: 10, buy: 50, sell: 30, hay: 1 },
};
export const STOCKS = Object.keys(STOCK) as Stock[];
export const stockOf = (type: BuildingType) => STOCKS.find((k) => STOCK[k].at === type);

/** Young born in spring to each animal that ate all winter. */
export const BIRTHS = 0.4;
/** The share of a herd lost to a winter with no hay at all. */
export const STARVED = 0.5;
/** Nothing takes the last pair. */
export const PAIR = 2;
export const WOLF_TAKE = 3;
/** Calves and lambs are small until this long after they are born. */
export const YOUNG_MS = 2 * SEASON_MS;

export interface Spring { at: number; born: Partial<Record<Stock, number>>; lost: Partial<Record<Stock, number>> }

const roomAt = (k: Stock, level: number) => (level >= 1 ? Math.round(STOCK[k].room * levelScale(level)) : 0);
/** Animals of a kind the town has room for. */
export const roomOf = (s: GameState, k: Stock) => s.buildings.reduce((n, b) => n + (b.type === STOCK[k].at ? roomAt(k, b.level) : 0), 0);
/** The animals it keeps: never more than there is room for. */
export const herdOf = (s: GameState, k: Stock) => Math.min(roomOf(s, k), s.herds?.[k] ?? Infinity);
/** What a farm gives of its best, from how full its byre is (1 for every other building). */
export function stockMult(s: GameState, type: BuildingType) {
  const k = stockOf(type);
  if (!k || !s.herds) return 1;
  const room = roomOf(s, k);
  return room ? herdOf(s, k) / room : 1;
}
/** Grain the herds eat per hour. They graze until winter. */
export const hayNeed = (s: GameState, t: number) => (seasonAt(s, t).season === "winter" ? STOCKS.reduce((n, k) => n + herdOf(s, k) * STOCK[k].hay, 0) : 0);
/** Of the hay the herds have wanted this winter, the share they got. */
export const hayShare = (s: GameState) => (s.hay && s.hay.need > 0 ? Math.min(1, s.hay.got / s.hay.need) : 1);
/** Births if spring came now. */
export function birthsDue(s: GameState, k: Stock) {
  const n = herdOf(s, k);
  return n < PAIR ? 0 : Math.min(roomOf(s, k) - n, Math.floor(n * BIRTHS * hayShare(s)));
}
/** The young ones about the fields, until they are grown. */
export const youngOf = (s: GameState, k: Stock, t: number) => (s.spring && t < s.spring.at + YOUNG_MS ? Math.min(herdOf(s, k), s.spring.born[k] ?? 0) : 0);

/** Old saves get their herds. Mutates `s`. */
export function keepHerds(s: GameState) {
  if (s.herds?.cow !== undefined && s.herds.sheep !== undefined) return;
  s.herds = { cow: s.herds?.cow ?? roomOf(s, "cow"), sheep: s.herds?.sheep ?? roomOf(s, "sheep") };
}

/** An hour's hay (or part of one) out of the barn. Mutates `res` and `s`. */
export function feedHerds(s: GameState, res: Record<Resource, number>, t: number, h: number) {
  const need = hayNeed(s, t) * h;
  if (need <= 0) return;
  const got = Math.min(res.grain, need);
  res.grain -= got;
  s.hay = { need: (s.hay?.need ?? 0) + need, got: (s.hay?.got ?? 0) + got };
}

const some = (k: Stock, n: number) => `${n} ${n === 1 ? STOCK[k].name : STOCK[k].many}`;
const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** New byres are stocked, spring brings the young, wolves take their share. Mutates `s`; runs before the visitors leave. */
export function resolveStock(s: GameState, finished: Building[], t: number, guarded: boolean) {
  keepHerds(s);
  const herds = s.herds as Record<Stock, number>;
  for (const b of finished) {
    const k = stockOf(b.type);
    if (!k) continue;
    // A new farm comes with its animals; building on brings half of what the new stalls hold.
    const room = roomOf(s, k), more = roomAt(k, b.level) - roomAt(k, b.level - 1);
    herds[k] = Math.min(room, Math.min(herds[k], room - more) + (b.level === 1 ? more : Math.ceil(more / 2)));
  }
  const z = seasonAt(s, t);
  if (z.index === 0 && z.startsAt === t && z.year > 1) {
    const born: Spring["born"] = {}, lost: Spring["lost"] = {}, short = 1 - hayShare(s);
    for (const k of STOCKS) {
      const n = herdOf(s, k), young = birthsDue(s, k), dead = Math.max(0, Math.min(n - PAIR, Math.floor(n * STARVED * short)));
      if (n) herds[k] = n - dead + young;
      if (dead) lost[k] = dead;
      if (young) born[k] = young;
    }
    delete s.hay;
    s.spring = { at: t, born, lost };
    const dead = STOCKS.filter((k) => lost[k]), young = STOCKS.filter((k) => born[k]);
    if (dead.length) chronicle(s, t, `There was not hay enough: ${list(dead.map((k) => some(k, lost[k]!)))} did not see the spring.`);
    if (young.length) chronicle(s, t, `${list(young.map((k) => `${born[k]} ${STOCK[k].young}`))} were born this spring.`);
  }
  const v = s.visitor;
  if (v?.kind === "wolves" && v.leavesAt <= t && !guarded) {
    const k: Stock = herdOf(s, "sheep") > PAIR ? "sheep" : "cow", n = herdOf(s, k);
    const took = Math.max(0, Math.min(n - PAIR, 1 + Math.floor(roll(s.seed, Math.floor(t / 60_000), 401) * WOLF_TAKE)));
    if (took) {
      herds[k] = n - took;
      chronicle(s, t, `The wolves went back to the hills with ${some(k, took)}.`);
    }
  }
}

/** Buy animals (`n` above 0) or sell them (below). */
export function tradeStock(state: GameState, k: Stock, n: number, now: number): Result {
  if (!STOCK[k] || !Number.isInteger(n) || n === 0) return { ok: false, error: "Nothing to trade" };
  const s = structuredClone(advance(state, now)), d = STOCK[k];
  keepHerds(s);
  const have = herdOf(s, k);
  if (n > 0) {
    if (have + n > roomOf(s, k)) return { ok: false, error: `No room for more ${d.many}: build or upgrade a ${BUILDINGS[d.at].name.toLowerCase()}` };
    if (s.resources.coins < n * d.buy) return { ok: false, error: "Not enough coins" };
    s.resources.coins -= n * d.buy;
  } else {
    if (have + n < 0) return { ok: false, error: `Not that many ${d.many}` };
    s.resources.coins -= n * d.sell;
  }
  s.herds![k] = have + n;
  return { ok: true, state: s };
}
