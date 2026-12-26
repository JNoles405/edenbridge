// The steward's chores: what the player has told the steward to see to, and the
// rules for it. Every half hour, and while the player is away too, the steward
// goes round once and does what needs doing, through the same commands the
// player would use. A better steward can mind more chores. Pure but for
// workChores, which changes the state it is given.

import { MARKETS, caravanBlocker, caravanLoad, marketPrice, maxCaravans, tripTime } from "./caravans";
import { supplyColony, supplyOf } from "./colony";
import { fulfilOrder, nextLevelCost, sendCaravan, settleStrike, startResearch, upgrade, upgradeBlocker, type Result } from "./commands";
import { repairing } from "./buckets";
import { BUILDINGS, RESOURCES, RESOURCE_META, type Resource, type ResourceBag } from "./config";
import { strikePay } from "./mood";
import { ordersDue, refreshOrders } from "./orders";
import { TECHS, TECH_ORDER, researchBlocker } from "./research";
import { advance, analyze, buildersOf, jobsAt, type Analysis, type GameState } from "./sim";
import { stewardLevel } from "./steward";

export type Chore = "crews" | "strikes" | "repairs" | "orders" | "caravans" | "larder" | "studies";
export const CHORES: Record<Chore, { icon: string; name: string; text: string }> = {
  crews: { icon: "hammer", name: "Fill the crews", text: "Idle people go to workplaces that are short of hands. A place you emptied stays empty" },
  strikes: { icon: "coins", name: "Settle strikes", text: "Pays the strikers what they ask, and they go back to work" },
  repairs: { icon: "bricks", name: "Mend what burned", text: "Sets a free builder to repair buildings a fire has damaged" },
  orders: { icon: "orders", name: "Fill the orders", text: "Sends off any order the stores can spare" },
  caravans: { icon: "cart", name: "Keep caravans moving", text: "Loads the good that fetches most, and hires guards on risky roads" },
  larder: { icon: "wheat", name: "Feed the settlement", text: "Sends bread to the second town when its larder is half empty" },
  studies: { icon: "book", name: "Keep the scholars busy", text: "Starts the cheapest open study when nothing is being studied. Either-or studies are left to you" },
};
export const CHORE_IDS = Object.keys(CHORES) as Chore[];
/** Steward levels that each bring room for one more chore. */
export const CHORE_LEVELS = [3, 5, 7, 9, 11, 13, 15];
/** What is always left in the stores: this share of a full store of every good, and these coins. */
export const KEEP_GOODS = [0.1, 0.2, 0.4], KEEP_COINS = [500, 2000, 10_000];
export const ROUND_MS = 30 * 60_000;
const LOG = 12;

export interface Chores { on: Chore[]; goods: number; coins: number; /** All that was ever done. */ count: number; done: { at: number; chore: Chore; text: string }[] }

export const choreRoom = (s: GameState) => { const { level } = stewardLevel(s); return CHORE_LEVELS.filter((l) => level >= l).length; };
/** The steward level that brings the next chore, or null when there is room for all. */
export const nextChoreLevel = (s: GameState) => CHORE_LEVELS[choreRoom(s)] ?? null;
export const choresOf = (s: GameState): Chores => s.chores ?? { on: [], goods: KEEP_GOODS[1], coins: KEEP_COINS[0], count: 0, done: [] };

export function setChore(state: GameState, chore: Chore, on: boolean, now: number): Result {
  if (!Object.hasOwn(CHORES, chore)) return { ok: false, error: "No such chore" };
  const s = advance(state, now), c = choresOf(s);
  if (s.challenge) return { ok: false, error: "The steward stayed at home" };
  if (on === c.on.includes(chore)) return { ok: true, state: s };
  if (on && c.on.length >= choreRoom(s)) {
    const at = nextChoreLevel(s);
    return { ok: false, error: c.on.length ? `Your steward can mind ${c.on.length} for now${at ? `: one more at level ${at}` : ""}` : `Your steward takes on chores from level ${CHORE_LEVELS[0]}` };
  }
  const next = structuredClone(s);
  next.chores = { ...structuredClone(c), on: on ? [...c.on, chore] : c.on.filter((x) => x !== chore) };
  // They start at once, so that the player sees what it does.
  if (on) workChores(next, now, [chore]);
  return { ok: true, state: next };
}

export function setChoreRules(state: GameState, goods: number, coins: number, now: number): Result {
  if (!KEEP_GOODS.includes(goods) || !KEEP_COINS.includes(coins)) return { ok: false, error: "Pick one of the rules" };
  const s = advance(state, now);
  return { ok: true, state: { ...s, chores: { ...choresOf(s), goods, coins } } };
}

/** The next round, for the simulation's calendar. */
export const nextChores = (s: GameState, t: number) => (s.chores?.on.length ? (Math.floor(t / ROUND_MS) + 1) * ROUND_MS : Infinity);

/** What may be spent of a good. */
const spare = (s: GameState, a: Analysis, r: Resource) => s.resources[r] - (r === "coins" ? choresOf(s).coins : choresOf(s).goods * a.storage);
const canSpare = (s: GameState, a: Analysis, cost: ResourceBag) => (Object.entries(cost) as [Resource, number][]).every(([r, n]) => spare(s, a, r) >= n);
const lower = (r: Resource) => RESOURCE_META[r].label.toLowerCase();

type Did = { state: GameState; text: string } | null;
/** One thing done for a chore, or null when there is nothing to do or it cannot be spared. */
const DO: Record<Chore, (s: GameState, a: Analysis, t: number) => Did> = {
  crews(s, a) {
    if (a.idle <= 0) return null;
    let left = a.idle, sent = 0;
    const next = structuredClone(s);
    const short = next.buildings.filter((b) => b.level >= 1 && !b.strike && (b.workers ?? 0) > 0 && (b.workers ?? 0) < jobsAt(b.type, b.level))
      // The emptiest crews first.
      .sort((x, y) => (x.workers! / jobsAt(x.type, x.level)) - (y.workers! / jobsAt(y.type, y.level)) || x.id - y.id);
    for (const b of short) {
      const take = Math.min(left, jobsAt(b.type, b.level) - b.workers!);
      b.workers = b.workers! + take;
      left -= take;
      sent += take;
      if (!left) break;
    }
    return sent ? { state: next, text: `Found work for ${sent} ${sent === 1 ? "person" : "people"}` } : null;
  },
  strikes(s, a, t) {
    for (const b of s.buildings) {
      if (!b.strike || !canSpare(s, a, { coins: strikePay(a, b) })) continue;
      const r = settleStrike(s, b.id, t);
      if (r.ok) return { state: r.state, text: `Settled the strike at the ${BUILDINGS[b.type].name.toLowerCase()} for ${Math.round(strikePay(a, b))} coins` };
    }
    return null;
  },
  repairs(s, a, t) {
    if (a.buildersBusy >= buildersOf(s)) return null;
    for (const b of s.buildings) {
      if (!repairing(b) || b.construction || upgradeBlocker(s, b.id) || !canSpare(s, a, nextLevelCost(s, b))) continue;
      const r = upgrade(s, b.id, t);
      if (r.ok) return { state: r.state, text: `Set the builders to mend the ${BUILDINGS[b.type].name.toLowerCase()}` };
    }
    return null;
  },
  orders(s, a, t) {
    for (const [i, slot] of (s.orders ?? []).entries()) {
      if (!slot.order || slot.order.expiresAt <= t || !canSpare(s, a, slot.order.wants)) continue;
      const r = fulfilOrder(s, i, t);
      if (r.ok) return { state: r.state, text: `Filled an order for ${slot.order.coins} coins` };
    }
    return null;
  },
  caravans(s, a, t) {
    if ((s.caravans?.length ?? 0) >= maxCaravans(s)) return null;
    const most = caravanLoad(a);
    let best: { market: number; good: Resource; n: number; worth: number; risk: number; name: string } | null = null;
    for (const m of MARKETS) for (const good of m.buys) {
      const n = Math.floor(Math.min(most, spare(s, a, good)));
      // A wagon less than half full is not worth the horses.
      if (n < most / 2 || caravanBlocker(s, a, m, good, n)) continue;
      const worth = (marketPrice(s, m, good, t) * n) / tripTime(m, a.horses);
      if (!best || worth > best.worth) best = { market: m.id, good, n, worth, risk: m.risk, name: m.name };
    }
    if (!best) return null;
    // Guards take a share of the coins; robbers take half.
    const r = sendCaravan(s, best.market, best.good, best.n, best.risk >= 0.25, t);
    const sent = r.ok ? r : sendCaravan(s, best.market, best.good, best.n, false, t);
    return sent.ok ? { state: sent.state, text: `Sent ${best.n} ${lower(best.good)} to ${best.name}` } : null;
  },
  larder(s, a, t) {
    const c = s.colony, n = supplyOf(s);
    if (!c || n < 1 || c.larder > n || spare(s, a, "bread") < n) return null;
    const r = supplyColony(s, t);
    return r.ok ? { state: r.state, text: `Sent ${Math.round(n)} bread to ${c.name}` } : null;
  },
  studies(s, a, t) {
    if (s.research?.current) return null;
    const worth = (cost: ResourceBag) => RESOURCES.reduce((sum, r) => sum + (cost[r] ?? 0), 0);
    const open = TECH_ORDER.filter((id) => !TECHS[id].or && !researchBlocker(s, id, a.townhallLevel)).sort((x, y) => worth(TECHS[x].cost) - worth(TECHS[y].cost));
    if (!open.length || !canSpare(s, a, TECHS[open[0]].cost)) return null;
    const r = startResearch(s, open[0], t);
    return r.ok ? { state: r.state, text: `Set the scholars to ${TECHS[open[0]].name}` } : null;
  },
};

/** One round of the town at `t`. Changes `s`; returns how many things were done. */
export function workChores(s: GameState, t: number, only?: Chore[]): number {
  const on = (only ?? s.chores?.on ?? []).slice(0, choreRoom(s));
  if (!on.length || s.challenge) return 0;
  const was = s.time;
  let did = 0;
  // The commands bring a town up to date first: this one already is.
  s.time = t;
  if (on.includes("orders") && ordersDue(s, t)) refreshOrders(s, analyze(s), t);
  for (const chore of on) for (let i = 0; i < 4; i++) {
    const r = DO[chore](s, analyze(s), t);
    if (!r) break;
    for (const k of Object.keys(s)) if (!(k in r.state)) delete (s as unknown as Record<string, unknown>)[k];
    Object.assign(s, r.state);
    const c = (s.chores = structuredClone(choresOf(s)));
    c.count++;
    c.done = [{ at: t, chore, text: r.text }, ...c.done].slice(0, LOG);
    did++;
    if (chore === "crews" || chore === "larder" || chore === "studies") break;
  }
  s.time = was;
  return did;
}
