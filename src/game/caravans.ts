// Caravans to distant markets. A working Trading Post can send a caravan of
// one good to a far-off market. Each market buys only some goods; its prices
// shift every PRICE_MS (decided by the seed and the slot, so client and server
// agree) and the price is fixed when the caravan leaves. Farther markets pay
// more, take longer and carry a risk of robbers on the road, which hired
// guards remove. The caravan comes back with coins (and reputation from the
// far markets). Pure: rolls come from the seed and the caravan's number.

import { ORDER_VALUE, RESOURCES, type Resource } from "./config";
import { addForce } from "./army";
import { roll } from "./fire";
import { reputationMult } from "./orders";
import { hasTech, payMult, termsMult } from "./research";
import { seasonEpoch } from "./seasons";
import { HERO_PRICE, heroHere } from "./heroes";
import { tripMult } from "./stables";
import { tradeOpen } from "./bridges";
import type { Analysis, GameState } from "./sim";

export interface Market {
  id: number;
  name: string;
  icon: string;
  blurb: string;
  /** Town Hall level needed to reach it. */
  unlockAt: number;
  /** There and back. */
  tripMs: number;
  /** Price over the goods' base value, before the day's swing. */
  premium: number;
  /** Chance that robbers take half the takings, unless guarded. */
  risk: number;
  reputation: number;
  buys: Resource[];
}

const HOUR = 3_600_000;
export const MARKETS: Market[] = [
  { id: 1, name: "Saltmere", icon: "⚓", blurb: "a salt port on the grey coast", unlockAt: 3, tripMs: 2 * HOUR, premium: 1.5, risk: 0, reputation: 0, buys: ["wood", "planks", "grain", "stone"] },
  { id: 2, name: "Highcairn", icon: "⛰️", blurb: "a mining town high in the passes", unlockAt: 3, tripMs: 4 * HOUR, premium: 1.8, risk: 0.05, reputation: 1, buys: ["bread", "fish", "ale", "wool", "fruit", "cheese"] },
  { id: 3, name: "Ambergate", icon: "🏰", blurb: "a walled city of guilds and spires", unlockAt: 4, tripMs: 8 * HOUR, premium: 2.2, risk: 0.1, reputation: 2, buys: ["fine", "cloth", "tools", "iron", "ale", "books", "honey"] },
  { id: 4, name: "Sunreach", icon: "🌴", blurb: "a spice city across the southern sands", unlockAt: 5, tripMs: 12 * HOUR, premium: 2.7, risk: 0.15, reputation: 3, buys: ["fine", "tools", "cloth", "planks", "bread", "glass", "books"] },
];

/** Prices at every market change this often. */
export const PRICE_MS = 6 * HOUR;
/** Goods one caravan carries per Town Hall level. */
export const CARAVAN_LOAD = 100;
/** Guards cost this share of the caravan's takings, paid in coins before it leaves. */
export const GUARD_SHARE = 0.12;
/** Caravans that may be on the road at once. */
export const MAX_CARAVANS = 2;
export const maxCaravans = (s: GameState) => MAX_CARAVANS + (hasTech(s, "caravanserai") ? 1 : 0);

export interface Caravan {
  id: number;
  market: number;
  good: Resource;
  amount: number;
  /** Takings agreed when it left. */
  coins: number;
  departs: number;
  returns: number;
  guarded: boolean;
  /** Soldiers riding along (marches.ts), and whether they were beaten. */
  escort?: import("./marches").Escort;
  robbed?: boolean;
}

export interface CaravanResult {
  id: number;
  market: number;
  at: number;
  coins: number;
  reputation: number;
  robbed: boolean;
}

/** There and back, with the horses the town has (stables.ts). */
export const tripTime = (m: Market, horses: number) => Math.round(m.tripMs * tripMult(horses));

export const marketById = (id: number) => MARKETS.find((m) => m.id === id);
export const caravanLoad = (a: Pick<Analysis, "townhallLevel">) => CARAVAN_LOAD * Math.max(1, a.townhallLevel);

/** The price swing (0.75..1.35) of one good at one market in the price slot holding `t`. */
export function priceSwing(s: GameState, market: number, good: Resource, t: number) {
  const slot = Math.floor((t - seasonEpoch(s)) / PRICE_MS);
  return 0.75 + 0.6 * roll(s.seed, slot, market * 100 + RESOURCES.indexOf(good), 53);
}

/** Coins one unit of `good` fetches at `market` now (0 if the market does not buy it). */
export function marketPrice(s: GameState, m: Market, good: Resource, t: number) {
  if (!m.buys.includes(good)) return 0;
  return (ORDER_VALUE[good] ?? 1) * m.premium * priceSwing(s, m.id, good, t) * reputationMult(s.reputation ?? 0) * payMult(s) * termsMult(s) * (heroHere(s, "rogue", t) ? HERO_PRICE : 1);
}

/** When this price slot ends and prices move again. */
export function nextPriceChange(s: GameState, t: number) {
  const e = seasonEpoch(s);
  return e + (Math.floor((t - e) / PRICE_MS) + 1) * PRICE_MS;
}

export const guardCost = (coins: number) => Math.ceil(coins * GUARD_SHARE);

/** Whether robbers meet this caravan on the road (decided when it leaves). */
export const robbedOnRoad = (s: GameState, c: Caravan) => !c.guarded && (c.escort ? !!c.robbed : roll(s.seed, c.id, 59) < (marketById(c.market)?.risk ?? 0));

/** Why a caravan cannot leave now, or null. */
export function caravanBlocker(s: GameState, a: Analysis, m: Market | undefined, good: Resource, amount: number): string | null {
  if (!m) return "There is no such market";
  if (a.townhallLevel < m.unlockAt) return `${m.name} is reached from Town Hall level ${m.unlockAt}`;
  if (!tradeOpen(s, a)) return "A staffed Trading Post is needed to send caravans";
  if ((s.caravans?.length ?? 0) >= maxCaravans(s)) return `Only ${maxCaravans(s)} caravans can be on the road at once`;
  if (!m.buys.includes(good)) return `${m.name} does not buy that`;
  if (!Number.isInteger(amount) || amount < 1) return "Load at least one";
  if (amount > caravanLoad(a)) return `A caravan carries at most ${caravanLoad(a)}`;
  if (s.resources[good] < amount) return "Not enough goods in store";
  return null;
}

/** Bring home every caravan due by `t`. Mutates `s`; returns what came back. */
export function resolveCaravans(s: GameState, t: number): CaravanResult[] {
  if (!s.caravans?.length) return [];
  const back: CaravanResult[] = [];
  s.caravans = s.caravans.filter((c) => {
    if (c.returns > t) return true;
    const m = marketById(c.market);
    const robbed = robbedOnRoad(s, c);
    const coins = robbed ? Math.floor(c.coins / 2) : c.coins;
    const reputation = robbed ? 0 : (m?.reputation ?? 0);
    if (c.escort && s.army) s.army.ready = addForce(s.army.ready, c.escort.force);
    s.resources.coins += coins;
    s.reputation = (s.reputation ?? 0) + reputation;
    s.caravansDone = (s.caravansDone ?? 0) + 1;
    if (m && m.id === MARKETS[MARKETS.length - 1].id && !robbed) s.farthest = true;
    back.push({ id: c.id, market: c.market, at: t, coins, reputation, robbed });
    return false;
  });
  if (back.length) s.lastCaravan = back[back.length - 1];
  return back;
}
