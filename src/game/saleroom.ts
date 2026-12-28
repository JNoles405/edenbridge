// The saleroom: what a rich town spends its coins on. Every season three lots
// come up, and other bidders want them too. Each bidder has a limit nobody is
// told; how keen they look gives it away. A plain bid goes up one step; a bold
// one goes up four and frightens the others a little. The hammer falls when
// nobody answers, and only the winner pays. Twelve rarities, one of each, to
// stand in the town; when they are all won, a painter comes instead. Pure.

import { BOOSTS, earnBoost, type BoostId } from "./boosts";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { RESOURCE_META, type Resource } from "./config";
import { hash } from "./families";
import { seasonAt } from "./seasons";
import { advance, analyze, type GameState } from "./sim";

export const SALE_TOWNHALL = 7;
export const RARITIES = {
  peacock: { name: "The enamel peacock", text: "Every feather was a different jeweller's. They no longer speak." },
  sphere: { name: "The brass heavens", text: "It shows where every star is, for one night in a year that nobody wrote down." },
  elephant: { name: "The jade elephant", text: "Said to walk at midnight. It has never been found anywhere else in the morning." },
  clock: { name: "The moon clock", text: "It is right twice a month, and very handsome in between." },
  tree: { name: "The silver tree", text: "The golden fruit has been counted. Please do not make us count it again." },
  whale: { name: "The bronze whale", text: "It spouts when it rains. The maker would not say how." },
  swan: { name: "The silver swan", text: "It bows its neck at noon, to nobody in particular." },
  egg: { name: "The jewelled egg", text: "Something rattles inside. Nobody has dared." },
  harp: { name: "The golden harp", text: "It hums by itself when the wind is in the west." },
  chess: { name: "The giants' chess set", text: "Mislaid in the middle of a game. White was losing." },
  pearl: { name: "The great pearl", text: "Still in the shell that made it, and still a little proud." },
  ship: { name: "The silver ship", text: "Every rope is there. So, they say, is a very small captain." },
  stargazer: { name: "The stargazer", text: "Cast by the guilds for a town that knows the whole sky by name. On clear nights the telescope has moved a little." },
} as const;
export type RarityId = keyof typeof RARITIES;
export const RARITY_IDS = Object.keys(RARITIES) as RarityId[];
/** What the saleroom sells: the stargazer has to be earned (night.ts). */
export const SALE_IDS = RARITY_IDS.filter((id) => id !== "stargazer");

export type SaleLot = { kind: "rarity"; id: RarityId } | { kind: "portrait" } | { kind: "load"; good: Resource; n: number } | { kind: "boost"; id: BoostId; n: number };
export interface LiveLot { lot: number; /** The last bid called, and whose: a bidder's number, or -1 for the town. */ price: number; by: number; bold: number }
export interface Sale {
  season: number;
  /** Lots that have gone, to the town or to somebody else. */
  gone: Record<number, "won" | "lost">;
  live?: LiveLot;
  own: RarityId[];
  /** Won, and waiting for a place: the next ornament built is this. */
  fresh?: RarityId;
  portraits: number;
  spent: number;
}
const seasonNo = (s: GameState, t: number) => { const z = seasonAt(s, t); return (z.year - 1) * 4 + z.index; };
/** The sale as it stands this season: a new season brings new lots, and forgets an unfinished one. */
export function saleOf(s: GameState, t: number): Sale {
  const season = seasonNo(s, t), was = s.sale;
  return was?.season === season ? was : { season, gone: {}, own: was?.own ?? [], portraits: was?.portraits ?? 0, spent: was?.spent ?? 0, ...(was?.fresh ? { fresh: was.fresh } : {}) };
}

const LOADS: [Resource, number][] = [["wood", 1200], ["stone", 1200], ["planks", 700], ["tools", 60], ["glass", 70], ["cloth", 90]];
const CHARMS: [BoostId, number][] = [["gold", 2], ["silver", 4], ["horn", 1], ["bell", 3]];
/** The season's three lots. */
export function lotsOf(s: GameState, t: number): SaleLot[] {
  const { season, own, gone, portraits } = saleOf(s, t), r = (n: number) => hash(s.seed, season, n, 601);
  // Worked out from what the town owned when the season began, so a lot that is won does not turn into another.
  const before = gone[0] === "won" && !portraits ? own.slice(0, -1) : own, left = SALE_IDS.filter((id) => !before.includes(id));
  const order = [...left].sort((a, b) => hash(s.seed, season, RARITY_IDS.indexOf(a), 607) - hash(s.seed, season, RARITY_IDS.indexOf(b), 607));
  const [good, n] = LOADS[Math.floor(r(1) * LOADS.length)], [id, m] = CHARMS[Math.floor(r(2) * CHARMS.length)];
  return [order.length ? { kind: "rarity", id: order[0] } : { kind: "portrait" }, { kind: "load", good, n }, { kind: "boost", id, n: m }];
}
export const saleName = (l: SaleLot) => (l.kind === "rarity" ? RARITIES[l.id].name : l.kind === "portrait" ? "Your portrait" : l.kind === "load" ? `${l.n} ${RESOURCE_META[l.good].label.toLowerCase()}` : `${l.n} × ${BOOSTS[l.id].name.toLowerCase()}`);
export const PORTRAIT_REPUTATION = 10, RARITY_REPUTATION = 5;

/** About what a lot is worth: a rarity grows dearer with every one the town owns. */
export function lotWorth(s: GameState, l: SaleLot, th: number, t: number): number {
  const u = saleOf(s, t), size = th / 8;
  return Math.round((l.kind === "rarity" ? 2400 * (1 + 0.4 * u.own.filter((id) => id !== l.id && id !== "stargazer").length) : l.kind === "portrait" ? 12_000 * (1 + 0.05 * Math.min(20, u.portraits)) : l.kind === "load" ? 1300 : 1500) * size / 10) * 10;
}

export const BIDDERS = ["Lady Ashcombe", "The Margrave of Aske", "Master Pym, for the crown", "Dame Corliss", "A gentleman in a mask", "The abbot of Oxbow"];
export interface Bidder { who: number; name: string; limit: number }
/** Three of them for each lot, and how far each will go now. */
export function biddersOf(s: GameState, lot: number, th: number, t: number): Bidder[] {
  const u = saleOf(s, t), worth = lotWorth(s, lotsOf(s, t)[lot], th, t), bold = u.live?.lot === lot ? u.live.bold : 0;
  const who = BIDDERS.map((_, i) => i).sort((a, b) => hash(s.seed, u.season, lot, a, 613) - hash(s.seed, u.season, lot, b, 613)).slice(0, 3);
  return who.map((i) => ({ who: i, name: BIDDERS[i], limit: worth * (0.6 + 0.65 * hash(s.seed, u.season, lot, i, 617)) * SCARE ** bold }));
}
export const SCARE = 0.92, BOLD_STEPS = 4;
export const stepOf = (worth: number) => Math.max(10, Math.round(worth / 20 / 10) * 10);
export type Mind = "keen" | "counting" | "last" | "out";
/** What their face says at a price. */
export const mindAt = (b: Bidder, price: number, step: number): Mind => (b.limit < price + step ? "out" : b.limit < price + 3 * step ? "last" : b.limit < price + 7 * step ? "counting" : "keen");

export interface SaleView { lots: SaleLot[]; worth: number; step: number; bidders: Bidder[]; /** The last bid, or where bidding starts. */ price: number; mine: boolean; plain: number; bold: number; status?: "won" | "lost" }
export function saleView(s: GameState, lot: number, th: number, t: number): SaleView {
  const u = saleOf(s, t), lots = lotsOf(s, t), worth = lotWorth(s, lots[lot], th, t), step = stepOf(worth), live = u.live?.lot === lot ? u.live : null, start = Math.round(worth * 0.4 / 10) * 10, price = live?.price ?? start;
  return { lots, worth, step, bidders: biddersOf(s, lot, th, t), price, mine: live?.by === -1, plain: live ? price + step : start, bold: price + BOLD_STEPS * step, status: u.gone[lot] };
}

export const saleOpen = (s: GameState, th: number) => th >= SALE_TOWNHALL && !s.challenge;

/** Call a bid. Somebody answers it, or the lot is the town's and is paid for. */
export function bidSale(state: GameState, lot: number, bold: boolean, now: number): Result & { won?: SaleLot; paid?: number; answer?: { name: string; price: number } } {
  const s = advance(state, now), a = analyze(s), th = a.townhallLevel;
  if (!saleOpen(s, th)) return { ok: false, error: `The saleroom opens at Town Hall ${SALE_TOWNHALL}` };
  const u = saleOf(s, now), l = lotsOf(s, now)[lot];
  if (!l) return { ok: false, error: "There is no such lot" };
  if (u.gone[lot]) return { ok: false, error: "That lot has gone" };
  if (u.live && u.live.lot !== lot) return { ok: false, error: "Finish the lot you are bidding on first" };
  const v = saleView(s, lot, th, now), offer = bold ? v.bold : v.plain;
  if (s.resources.coins < offer) return { ok: false, error: "Not enough coins for that bid" };
  if (l.kind === "load" && s.resources[l.good] + l.n > a.storage) return { ok: false, error: "There is no room in the stores for it" };
  const next = structuredClone(s), live: LiveLot = { lot, price: offer, by: -1, bold: (u.live?.bold ?? 0) + (bold ? 1 : 0) };
  next.sale = { ...structuredClone(u), live };
  const able = biddersOf(next, lot, th, now).filter((b) => b.limit >= offer + v.step);
  if (able.length) {
    const b = able[Math.floor(hash(s.seed, u.season, lot, offer, 619) * able.length)];
    live.price = offer + v.step;
    live.by = b.who;
    return { ok: true, state: next, answer: { name: b.name, price: live.price } };
  }
  const own = next.sale;
  delete own.live;
  own.gone[lot] = "won";
  own.spent += offer;
  next.resources.coins -= offer;
  if (l.kind === "rarity") {
    own.own.push(l.id);
    own.fresh = l.id;
    if (next.upriver) delete next.upriver.fresh;
    next.reputation = (next.reputation ?? 0) + RARITY_REPUTATION;
    chronicle(next, now, `${RARITIES[l.id].name} was knocked down to the town for ${offer} coins. ${RARITIES[l.id].text}`);
  } else if (l.kind === "portrait") { own.portraits++; next.reputation = (next.reputation ?? 0) + PORTRAIT_REPUTATION; }
  else if (l.kind === "load") next.resources[l.good] += l.n;
  else earnBoost(next, l.id, l.n);
  return { ok: true, state: next, won: l, paid: offer };
}

/** Shake your head: the lot goes to whoever bid last, and costs nothing. */
export function leaveSale(state: GameState, now: number): Result {
  const next = structuredClone(advance(state, now)), u = saleOf(next, now);
  if (!u.live) return { ok: false, error: "You are not bidding on anything" };
  next.sale = { ...u, gone: { ...u.gone, [u.live.lot]: "lost" } };
  delete next.sale.live;
  return { ok: true, state: next };
}

/** Choose which rarity the next ornament will be. */
export function standRarity(state: GameState, id: RarityId, now: number): Result {
  const next = structuredClone(advance(state, now));
  if (!next.sale?.own.includes(id)) return { ok: false, error: "The town does not own that" };
  if (raritiesUp(next).includes(id)) return { ok: false, error: "It stands in the town already" };
  next.sale.fresh = id;
  // The last thing chosen goes up first: a find from the river can still be picked on any ornament.
  if (next.upriver) delete next.upriver.fresh;
  return { ok: true, state: next };
}

/** The rarities that stand in the town. */
export const raritiesUp = (s: GameState): RarityId[] => { const own = s.sale?.own; return own?.length ? own.filter((id) => s.buildings.some((b) => b.type === "ornament" && b.form === `rare_${id}`)) : []; };
export const RARITY_MOOD = 0.5;
export const saleMood = (s: GameState) => RARITY_MOOD * raritiesUp(s).length;

/** Lots nobody has sent off yet, that the town could open the bidding on. */
export const saleCall = (s: GameState, th: number, t: number): boolean => {
  if (!saleOpen(s, th)) return false;
  const u = saleOf(s, t);
  return !!u.live || (!u.gone[0] && s.resources.coins >= lotWorth(s, lotsOf(s, t)[0], th, t));
};
