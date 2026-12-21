import {
  FAIR_HOURS, FAIR_PREMIUM, FAIR_REPUTATION, FAIR_STARTER, ORDER_HOURS, ORDER_LIFETIME_MS, ORDER_PREMIUM, ORDER_SLOTS, ORDER_STARTER_AMOUNT, ORDER_STARTER_GOODS, ORDER_VALUE, REPUTATION_BONUS,
  REPUTATION_BONUS_CAP, RESOURCES, type Resource, type ResourceBag,
} from "./config";
import type { Analysis, GameState } from "./sim";
import { seasonAt } from "./seasons";
import { payMult } from "./research";
import { rng } from "./terrain";

export interface Order {
  id: number;
  wants: ResourceBag;
  /** Coins paid on delivery, reputation bonus included. */
  coins: number;
  reputation: number;
  postedAt: number;
  expiresAt: number;
}

/** The autumn harvest fair of one year: open until autumn ends, or settled. */
export interface Fair {
  year: number;
  order?: Order;
  /** Delivered (the order is gone and will not come back this year). */
  delivered?: boolean;
}

/** A place on the board: an open order, or empty until `readyAt`. */
export interface OrderSlot {
  order?: Order;
  readyAt: number;
}

export const reputationMult = (rep: number) => 1 + Math.min(REPUTATION_BONUS_CAP, rep * REPUTATION_BONUS);

/** Gross hourly output per good (before anything is eaten or converted). */
export function grossOutput(a: Analysis) {
  const out: Partial<Record<Resource, number>> = {};
  for (const r of a.reports.values())
    for (const [k, v] of Object.entries(r.produces) as [Resource, number][]) if (k !== "coins" && v > 0) out[k] = (out[k] ?? 0) + v;
  return out;
}

const round5 = (v: number) => Math.max(5, Math.round(v / 5) * 5);

/**
 * A new order, decided by the city's seed and the order's number alone, so the
 * client and a server validating it agree. Mutates `s.orderSeq`.
 */
export function makeOrder(s: GameState, a: Analysis, now: number): Order {
  const id = (s.orderSeq ?? 0) + 1;
  s.orderSeq = id;
  const r = rng((s.seed ^ Math.imul(id, 0x9e3779b1)) >>> 0);
  const gross = grossOutput(a);
  const goods = RESOURCES.filter((k) => gross[k]);
  const wants: ResourceBag = {};
  if (goods.length === 0) {
    const k = ORDER_STARTER_GOODS[Math.floor(r() * ORDER_STARTER_GOODS.length)];
    wants[k] = round5(ORDER_STARTER_AMOUNT[0] + r() * (ORDER_STARTER_AMOUNT[1] - ORDER_STARTER_AMOUNT[0]));
  }
  else {
    // Shuffle, then take one to three kinds.
    for (let i = goods.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [goods[i], goods[j]] = [goods[j], goods[i]];
    }
    const kinds = 1 + Math.floor(r() * Math.min(3, goods.length));
    for (const k of goods.slice(0, kinds)) {
      const hours = ORDER_HOURS[0] + r() * (ORDER_HOURS[1] - ORDER_HOURS[0]);
      // Never more than most of the storage cap, or the order could not be filled.
      wants[k] = Math.max(10, Math.min(round5(gross[k]! * hours), Math.floor((a.storage * 0.6) / 5) * 5));
    }
  }
  const value = (Object.entries(wants) as [Resource, number][]).reduce((t, [k, v]) => t + v * (ORDER_VALUE[k] ?? 1), 0);
  const premium = ORDER_PREMIUM[0] + r() * (ORDER_PREMIUM[1] - ORDER_PREMIUM[0]);
  return {
    id,
    wants,
    coins: round5(value * premium * reputationMult(s.reputation ?? 0) * payMult(s)),
    reputation: Object.keys(wants).length,
    postedAt: now,
    expiresAt: now + ORDER_LIFETIME_MS,
  };
}

/**
 * The harvest fair's order for this year's autumn: food the town makes (grain
 * and bread), a few hours' worth, at a high premium. Decided by the seed, the
 * year and the town as it stands. Fair ids are negative so they never meet
 * the board's.
 */
export function makeFair(s: GameState, a: Analysis, year: number, startsAt: number, endsAt: number): Order {
  const r = rng((s.seed ^ Math.imul(year, 0x85ebca6b) ^ 0x5fa1) >>> 0);
  const gross = grossOutput(a);
  const wants: ResourceBag = {};
  for (const k of ["grain", "bread"] as const) {
    if (!gross[k]) continue;
    const hours = FAIR_HOURS[0] + r() * (FAIR_HOURS[1] - FAIR_HOURS[0]);
    wants[k] = Math.max(10, Math.min(round5(gross[k]! * hours), Math.floor((a.storage * 0.6) / 5) * 5));
  }
  if (Object.keys(wants).length === 0) Object.assign(wants, FAIR_STARTER);
  const value = (Object.entries(wants) as [Resource, number][]).reduce((t, [k, v]) => t + v * (ORDER_VALUE[k] ?? 1), 0);
  return {
    id: -year,
    wants,
    coins: round5(value * FAIR_PREMIUM * reputationMult(s.reputation ?? 0) * payMult(s)),
    reputation: FAIR_REPUTATION,
    postedAt: startsAt,
    expiresAt: endsAt,
  };
}

/** Whether the fair needs posting (autumn, not yet this year) or withdrawing (autumn over). */
function fairDue(s: GameState, now: number) {
  const season = seasonAt(s, now);
  if (s.fair?.order && s.fair.order.expiresAt <= now) return true;
  return season.season === "autumn" && s.fair?.year !== season.year;
}

/** Post this year's fair in autumn, and take it down when autumn ends. Mutates `s`. */
export function refreshFair(s: GameState, a: Analysis, now: number) {
  if (s.fair?.order && s.fair.order.expiresAt <= now) delete s.fair.order;
  const season = seasonAt(s, now);
  if (season.season === "autumn" && s.fair?.year !== season.year)
    s.fair = { year: season.year, order: makeFair(s, a, season.year, season.startsAt, season.endsAt) };
}

/** True when some slot needs an order posted or withdrawn at `now`. */
export function ordersDue(s: GameState, now: number) {
  if (!s.orders) return true;
  if (fairDue(s, now)) return true;
  return s.orders.some((o) => (o.order ? o.order.expiresAt <= now : o.readyAt <= now));
}

/** Withdraw expired orders and fill empty slots whose time has come. Mutates `s`. */
export function refreshOrders(s: GameState, a: Analysis, now: number) {
  s.orders ??= Array.from({ length: ORDER_SLOTS }, () => ({ readyAt: now }));
  s.reputation ??= 0;
  for (const slot of s.orders) {
    if (slot.order && slot.order.expiresAt <= now) {
      slot.readyAt = slot.order.expiresAt;
      delete slot.order;
    }
    if (!slot.order && slot.readyAt <= now) slot.order = makeOrder(s, a, now);
  }
  refreshFair(s, a, now);
}
