// Asking a neighbour town for goods. The three towns run by the game
// (bridges.ts) will each lend a hand now and then: they send a cart, which
// takes a while to arrive. Friends send more and sooner, but asking uses a
// point of the friendship, and a town that has just helped wants a rest, so
// this fills a gap and never replaces a workshop. (Asking other players is
// asks.ts.) Pure.

import { neighbourTowns, type Neighbour } from "./bridges";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { ORDER_VALUE, RESOURCES, RESOURCE_META, type Resource, type ResourceBag } from "./config";
import { MAX_FRIENDSHIP, friendshipOf } from "./quests";
import { advance, analyze, type GameState } from "./sim";

/** Towns answer from this Town Hall level, when they start sending requests of their own. */
export const AID_TOWNHALL = 2;
/** What the towns can spare, and the friendship it takes before they part with it. */
export const AID_GOODS: Partial<Record<Resource, number>> = {
  wood: 0, stone: 0, grain: 0, planks: 0, bread: 0, fish: 0,
  wool: 2, hops: 2, iron: 2, cloth: 4, ale: 4, tools: 4, glass: 6, books: 6,
};
/** A cart carries goods worth this many coins per Town Hall level, and a tenth more for each point of friendship. */
export const AID_VALUE = 60, AID_FRIEND = 0.1;
/** What a town makes itself, it sends half as much again of. */
export const AID_OWN = 1.5;
/** The road takes this long, less this for each point of friendship. */
export const AID_TRIP_MS = 60 * 60_000, AID_QUICKER_MS = 4 * 60_000;
/** One town helps once in this long, counted from the asking. */
export const AID_REST_MS = 12 * 3_600_000;
/** Friendship each request uses. A town with none to lose still helps. */
export const AID_COST = 1;

export interface Aid {
  good: Resource;
  amount: number;
  /** When it was asked for, and when the cart arrives. */
  at: number;
  due: number;
  /** What was unloaded, once it is here (less than was sent if the stores were full). */
  got?: number;
}

const townOf = (s: GameState, id: number) => neighbourTowns(s.seed).find((t) => t.id === id);
/** The cart on its way from this town, if there is one. */
export const cartFrom = (s: GameState, id: number) => { const a = s.aid?.[id]; return a && a.got === undefined ? a : undefined; };
/** Every cart on the road, with the town it comes from. */
export const cartsComing = (s: GameState) => neighbourTowns(s.seed).flatMap((town) => { const aid = cartFrom(s, town.id); return aid ? [{ town, aid }] : []; }).sort((a, b) => a.aid.due - b.aid.due);

/** What this town would send now: how much, and how long it takes. */
export function aidOffer(s: GameState, townhall: number, town: Neighbour, good: Resource) {
  const friends = Math.min(MAX_FRIENDSHIP, friendshipOf(s, town.id));
  const value = AID_VALUE * townhall * (1 + AID_FRIEND * friends) * (town.sells === good ? AID_OWN : 1);
  return { amount: Math.max(5, Math.round(value / (ORDER_VALUE[good] ?? 1) / 5) * 5), ms: AID_TRIP_MS - AID_QUICKER_MS * friends };
}

export function aidBlocker(s: GameState, a: { townhallLevel: number; storage: number }, id: number, good: Resource, now: number): string | null {
  const town = townOf(s, id), needs = AID_GOODS[good];
  if (!town) return "No such town";
  if (s.challenge) return "Not in a scenario";
  if (a.townhallLevel < AID_TOWNHALL) return `From Town Hall level ${AID_TOWNHALL}`;
  if (needs === undefined) return "They have none to spare";
  if ((s.rivals ?? []).some((r) => r.id === id)) return "Rivals do not help each other";
  if (cartFrom(s, id)) return "Their cart is on the road";
  if (town.wants === good) return "They are short of it too";
  if (friendshipOf(s, id) < needs) return `Needs ${needs} friendship`;
  const last = s.aid?.[id];
  if (last && now < last.at + AID_REST_MS) return "They helped you lately";
  if (s.resources[good] >= a.storage) return "No room in the stores";
  return null;
}

/** Ask a town for a cart of goods. */
export function askTown(state: GameState, id: number, good: Resource, now: number): Result {
  const s = advance(state, now), a = analyze(s), why = aidBlocker(s, a, id, good, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), town = townOf(s, id)!, { amount, ms } = aidOffer(s, a.townhallLevel, town, good);
  next.aid = { ...next.aid, [id]: { good, amount, at: now, due: now + ms } };
  next.friendship = { ...next.friendship, [id]: Math.max(0, friendshipOf(s, id) - AID_COST) };
  chronicle(next, now, `The town asked ${town.name} for ${RESOURCE_META[good].label.toLowerCase()}, and a cart set out.`);
  return { ok: true, state: next };
}

/** When the next cart arrives. */
export const nextAid = (s: GameState, t: number) => Math.min(Infinity, ...Object.values(s.aid ?? {}).filter((x) => x.got === undefined && x.due > t).map((x) => x.due));

/** Unload the carts that are here. Mutates `s`; called by `advance`. */
export function resolveAid(s: GameState, a: { storage: number }, t: number): void {
  for (const [id, x] of Object.entries(s.aid ?? {})) {
    if (x.got !== undefined || x.due > t) continue;
    x.got = Math.max(0, Math.min(x.amount, Math.floor(a.storage - s.resources[x.good])));
    s.resources[x.good] += x.got;
    const what = RESOURCE_META[x.good].label.toLowerCase(), town = townOf(s, Number(id))?.name ?? "a neighbour";
    chronicle(s, t, x.got < x.amount ? `A cart came from ${town} with ${x.amount} ${what}, but there was only room for ${x.got}.` : `A cart came from ${town} with ${x.got} ${what}.`);
  }
}

/** The goods a price needs and the stores lack. Coins are not something to ask for. */
export function goodsMissing(have: Record<Resource, number>, cost: ResourceBag): ResourceBag {
  const out: ResourceBag = {};
  for (const r of RESOURCES) if (r !== "coins" && (cost[r] ?? 0) > have[r]) out[r] = Math.ceil(cost[r]! - have[r]);
  return out;
}
