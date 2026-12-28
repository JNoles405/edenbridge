// The lantern market. Every other evening, from Town Hall 3, stalls with
// lanterns open in the square. You set out three of your goods, put a price on
// each, and people come by: they buy, or say it is too dear and walk on. What
// they will pay is not known; what they say tells you. Between the four bells
// you may change your prices. An evening is worked out whole from the town, the
// night, the goods and the prices, so the server can check it. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { ORDER_VALUE, RESOURCES, type Resource, type ResourceBag } from "./config";
import { dayOf, nextDayIn } from "./daily";
import { roll } from "./fire";
import { advance, type GameState } from "./sim";
import { NIGHT_DAY_MS } from "./smugglers";

export const LANTERN_TOWNHALL = 3;
/** Opens at dusk and stays till just before dawn. */
const FROM = 0.66, TO = 0.98, OFFSET = 0.18;
/** An evening that began before dawn may be finished a little after it. */
const LATE_MS = 5 * 60_000;
export const LANTERNS_A_DAY = 3;
export const BELLS = 4, GUESTS_A_BELL = 6;
/** What may be asked, as a share of a thing's plain worth. */
export const PRICES = [0.7, 0.9, 1.1, 1.3, 1.6, 2];
export const PRICE_WORDS = ["Giving it away", "Cheap", "Fair", "Good", "Dear", "Very dear"];
/** This many happy customers in an evening lifts the town, for a while. */
export const GOOD_EVENING = 15, LANTERN_MOOD = 3, LANTERN_MOOD_MS = 3 * 60 * 60_000;

export interface Lanterns { day: number; plays: number; night: number; best: number; held: number; mood?: number }

const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
const eveOf = (t: number) => Math.floor(t / NIGHT_DAY_MS + OFFSET - FROM);
const isMarket = (s: GameState, eve: number) => (((eve + s.seed) % 2) + 2) % 2 === 0;
const opensAt = (eve: number) => (eve + FROM - OFFSET) * NIGHT_DAY_MS;
const shutsAt = (eve: number) => (eve + TO - OFFSET) * NIGHT_DAY_MS;

/** Whether the lanterns are lit, which evening it is, and when that changes. */
export function lanternTime(s: GameState, t: number): { open: boolean; night: number; at: number } {
  const eve = eveOf(t);
  if (isMarket(s, eve) && t < shutsAt(eve)) return { open: true, night: eve, at: shutsAt(eve) };
  const next = isMarket(s, eve + 1) ? eve + 1 : eve + 2;
  return { open: false, night: next, at: opensAt(next) };
}

export const lanternsLeft = (s: GameState, t: number) => LANTERNS_A_DAY - (s.lanterns?.day === dayOf(t, s) ? s.lanterns.plays : 0);
export const LANTERN_GOODS: Resource[] = RESOURCES.filter((r) => r !== "coins" && r !== "fine" && ORDER_VALUE[r]);
export const lanternStock = (s: GameState) => LANTERN_GOODS.filter((r) => s.resources[r] >= 1);

/** The three goods people talk of on the way there: they will pay more for these. */
export const talkOf = (s: GameState, night: number): Resource[] =>
  lanternStock(s).map((r) => ({ r, k: roll(s.seed, night, 811, LANTERN_GOODS.indexOf(r)) })).sort((a, b) => b.k - a.k).slice(0, 3).map((o) => o.r);

/** How much people fancy a thing tonight, against its plain worth. */
const fancy = (s: GameState, night: number, r: Resource, hot: boolean) => (hot ? 1.3 : 0.85) + 0.4 * roll(s.seed, night, 821, LANTERN_GOODS.indexOf(r));

/** How many of a thing go in one basket, and the coins for a basket at a price. */
export const basketOf = (s: GameState, r: Resource) => Math.max(1, Math.round((14 + 9 * thOf(s)) / (ORDER_VALUE[r] ?? 1)));
export const basketPrice = (s: GameState, r: Resource, step: number) => Math.max(1, Math.round(basketOf(s, r) * (ORDER_VALUE[r] ?? 1) * PRICES[step]));

export type Said = "bargain" | "fair" | "dear" | "gone";
export interface Guest { bell: number; good: Resource; said: Said; coins: number; amount: number }

/** The whole evening. `prices` holds one step for each good for each bell: three, three, three, three. */
export function eveningOf(s: GameState, night: number, goods: Resource[], prices: number[]): Guest[] {
  const hot = talkOf(s, night), left = new Map(goods.map((r) => [r, Math.floor(s.resources[r])])), out: Guest[] = [];
  const draw = goods.map((r) => (hot.includes(r) ? 1.6 : 1)), all = draw.reduce((a, b) => a + b, 0);
  for (let i = 0; i < BELLS * GUESTS_A_BELL; i++) {
    const bell = Math.floor(i / GUESTS_A_BELL);
    let k = 0, at = roll(s.seed, night, 831, i) * all;
    while (k < goods.length - 1 && at >= draw[k]) at -= draw[k++];
    const good = goods[k], price = PRICES[prices[bell * goods.length + k]], pays = fancy(s, night, good, hot.includes(good)) * (0.85 + 0.35 * roll(s.seed, night, 841, i));
    const amount = Math.min(basketOf(s, good), left.get(good)!);
    if (amount <= 0) { out.push({ bell, good, said: "gone", coins: 0, amount: 0 }); continue; }
    if (pays < price) { out.push({ bell, good, said: "dear", coins: 0, amount: 0 }); continue; }
    left.set(good, left.get(good)! - amount);
    out.push({ bell, good, said: pays > price * 1.3 ? "bargain" : "fair", amount, coins: Math.max(1, Math.round(amount * (ORDER_VALUE[good] ?? 1) * price)) });
  }
  return out;
}

export const takings = (guests: Guest[]) => guests.reduce((n, g) => n + g.coins, 0);
export const happy = (guests: Guest[]) => guests.filter((g) => g.coins > 0).length;

/** Why a stall cannot be held on this evening, or null. */
export function lanternBlocker(s: GameState, night: number, t: number): string | null {
  if (thOf(s) < LANTERN_TOWNHALL) return `The lantern market opens at Town Hall ${LANTERN_TOWNHALL}`;
  if (night !== eveOf(t) && night !== eveOf(t - LATE_MS)) return "The lanterns are out: come back on the next market evening";
  if (!isMarket(s, night) || t >= shutsAt(night) + LATE_MS) return "There is no market tonight";
  if (s.lanterns?.night === night) return "You have held your stall tonight";
  if (lanternsLeft(s, t) <= 0) return `Three evenings a day is enough. There are more ${nextDayIn(t, s)}`;
  return lanternStock(s).length < 3 ? "You need three kinds of goods in store" : null;
}

export function holdLanterns(state: GameState, night: number, goods: Resource[], prices: number[], now: number): Result {
  const s = advance(state, now), why = lanternBlocker(s, night, now);
  if (why) return { ok: false, error: why };
  if (goods.length !== 3 || new Set(goods).size !== 3 || goods.some((r) => !LANTERN_GOODS.includes(r))) return { ok: false, error: "Set out three different goods" };
  if (prices.length !== BELLS * 3 || prices.some((p) => !(p in PRICES))) return { ok: false, error: "Put a price on everything" };
  const guests = eveningOf(s, night, goods, prices), coins = takings(guests), served = happy(guests), next = structuredClone(s);
  for (const g of guests) next.resources[g.good] = Math.max(0, next.resources[g.good] - g.amount);
  next.resources.coins += coins;
  const was = next.lanterns, day = dayOf(now, s), best = Math.max(was?.best ?? 0, coins);
  next.lanterns = { day, plays: (was?.day === day ? was.plays : 0) + 1, night, best, held: (was?.held ?? 0) + 1, mood: served >= GOOD_EVENING ? now + LANTERN_MOOD_MS : was?.mood };
  if (!was) chronicle(next, now, "Lanterns were hung in the square, and the town held its first night stalls.");
  return { ok: true, state: next };
}

export const lanternMood = (s: GameState) => ((s.lanterns?.mood ?? 0) > s.time ? LANTERN_MOOD : 0);
/** What sold of each good, for the talk between bells. */
export const soldOf = (guests: Guest[]): ResourceBag => guests.reduce<ResourceBag>((b, g) => (g.amount ? { ...b, [g.good]: (b[g.good] ?? 0) + g.amount } : b), {});
