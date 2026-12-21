// Bridges: trade with neighbouring towns. For now the neighbours are run by
// the game itself (three towns decided by the seed); the same shape will carry
// real players' cities once there is a server.
//
// Build a Trading Post, pay to build a bridge to a neighbour, then set a
// standing route: every hour the town sends ROUTE_UNIT × volume of the good the
// neighbour wants, and gets back what it is worth in the good they sell, plus
// ROUTE_GAIN. Routes run inside the simulation like a workshop, so they count
// in the rates, run while you are away, and stall when the goods run out.

import { ORDER_VALUE, type Resource, type ResourceBag } from "./config";
import { roll } from "./fire";
import type { Analysis, GameState } from "./sim";
import { routeFriendMult } from "./quests";

export interface Neighbour {
  id: number;
  name: string;
  /** What they buy from us. */
  wants: Resource;
  /** What they pay us in. */
  sells: Resource;
  /** Building the bridge. */
  cost: ResourceBag;
  blurb: string;
}

export interface BridgeState {
  /** Neighbour ids with a finished bridge. */
  open: number[];
  /** Route volume per neighbour id (0 = closed, up to MAX_VOLUME). */
  volume: Record<number, number>;
}

export const ROUTE_UNIT = 20;
export const ROUTE_GAIN = 1.15;
export const MAX_VOLUME = 3;

const NAMES = ["Ashford", "Willowmere", "Thornhill", "Brackenfold", "Stonemere", "Elmsreach"];
const BLURBS = ["a quarry town in the hills", "a fishing village by the lake", "a timber town in the deep woods",
  "a farming valley", "a market town on the old road", "a mill town on the river"];
const TRADE_GOODS: Resource[] = ["wood", "stone", "grain", "planks", "bread", "fish"];

/** The three neighbours of this map. Pure: decided by the seed alone. */
export function neighbourTowns(seed: number): Neighbour[] {
  const out: Neighbour[] = [];
  const used = new Set<number>();
  for (let i = 0; out.length < 3 && i < 50; i++) {
    const n = Math.floor(roll(seed, i, 41) * NAMES.length);
    if (used.has(n)) continue;
    used.add(n);
    const wants = TRADE_GOODS[Math.floor(roll(seed, i, 43) * TRADE_GOODS.length)];
    let sells = TRADE_GOODS[Math.floor(roll(seed, i, 47) * TRADE_GOODS.length)];
    if (sells === wants) sells = TRADE_GOODS[(TRADE_GOODS.indexOf(wants) + 1 + out.length) % TRADE_GOODS.length];
    const k = out.length;
    out.push({
      id: k + 1, name: NAMES[n], wants, sells, blurb: BLURBS[n],
      cost: { coins: 300 + 200 * k, stone: 100 + 50 * k, planks: 40 + 30 * k },
    });
  }
  return out;
}

/** Goods per hour one unit of volume sends and brings back. */
export function routeRates(nb: Neighbour) {
  const out = ROUTE_UNIT;
  const back = (ROUTE_UNIT * (ORDER_VALUE[nb.wants] ?? 1) / (ORDER_VALUE[nb.sells] ?? 1)) * ROUTE_GAIN;
  return { out, back };
}

/** A working Trading Post: routes run only while one is staffed and on the road. */
export const tradeOpen = (s: GameState, a: Analysis) =>
  s.buildings.some((b) => b.type === "tradepost" && a.reports.get(b.id)?.active && (a.reports.get(b.id)?.staffed ?? 0) > 0 && !b.strike && !b.fire && !b.flood);

/** The routes running now, as per-hour flows. */
export function activeRoutes(s: GameState, a: Analysis) {
  if (!s.bridges || !tradeOpen(s, a)) return [];
  return neighbourTowns(s.seed)
    .filter((nb) => s.bridges!.open.includes(nb.id) && (s.bridges!.volume[nb.id] ?? 0) > 0 && !(s.rivals ?? []).some((r) => r.id === nb.id))
    .map((nb) => {
      const v = s.bridges!.volume[nb.id];
      const r = routeRates(nb);
      return { nb, send: r.out * v, get: r.back * v * routeFriendMult(s, nb.id) };
    });
}
