// Guild wars, the auction house and disaster relief: the game's side of three
// shared features (the server's side is in src/server/social.ts). Like the
// rest of the social commands the server keeps the shared record and makes
// sure each thing happens once; these pure commands change the city.
//
// Guild wars: each week, goods given to a guild project also count as that
// guild's war score. The three highest guilds of a week win a purse for every
// member who gave that week, claimed once.
//
// The auction house: a lot of goods is put up for coins and runs for
// AUCTION_HOURS. A bid takes its coins out of the bidder's store at once; an
// outbid bid comes back later. When the lot ends the winner gets the goods and
// the seller the coins (or the goods back, with no bids).
//
// Disaster relief: a town on fire, under flood water or just raided can call
// for help. Others send goods; each sender may relieve each town once a day
// and earns a point of reputation for it.

import { RESOURCES, type Resource } from "./config";
import { chronicle } from "./chronicle";
import { DAY_MS } from "./daily";
import { advance, analyze, type GameState } from "./sim";
import type { Result } from "./commands";

/** Prizes per member for 1st, 2nd and 3rd place, times the member's Town Hall level. */
export const WAR_PRIZES = [{ coins: 400, reputation: 3 }, { coins: 250, reputation: 2 }, { coins: 120, reputation: 1 }] as const;
export const AUCTION_HOURS = 6;
export const AUCTION_MS = AUCTION_HOURS * 3_600_000;
/** A new bid must beat the last by this share (and at least one coin). */
export const MIN_RAISE = 0.05;
export const LOT_MAX = 5000;
export const MAX_OPEN_LOTS = 3;
/** Most goods one relief may carry. */
export const RELIEF_MAX = 300;
/** A plea for help stands this long. */
export const PLEA_MS = DAY_MS;

export interface AuctionLot { id: number; seller: string; good: Resource; amount: number; minBid: number; endsAt: number; highBid: number; highBidder: string | null }
export interface AuctionReturns { won: Pick<AuctionLot, "good" | "amount">[]; sold: Pick<AuctionLot, "highBid">[]; unsold: Pick<AuctionLot, "good" | "amount">[]; refunds: number }
export interface Relief { id: number; sender: string; senderName?: string; good: Resource; amount: number }
export type DistressKind = "fire" | "flood" | "raid";

const isGood = (r: unknown): r is Resource => typeof r === "string" && r !== "coins" && (RESOURCES as readonly string[]).includes(r);
const int = (n: unknown, lo: number, hi: number) => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;

function receive(s: GameState, r: Resource, v: number) {
  const cap = analyze(s).storage;
  s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(cap, s.resources[r] + v));
}

/** The least the next bid on a lot may be. */
export const nextBid = (l: Pick<AuctionLot, "minBid" | "highBid">) => l.highBid ? Math.max(l.highBid + 1, Math.ceil(l.highBid * (1 + MIN_RAISE))) : l.minBid;

/** Why a lot is malformed, or null. Shared with the server. */
export function lotProblem(l: { good: unknown; amount: unknown; minBid: unknown }): string | null {
  if (!isGood(l.good)) return "Unknown goods";
  if (!int(l.amount, 1, LOT_MAX)) return `Between 1 and ${LOT_MAX.toLocaleString("en")} goods`;
  if (!int(l.minBid, 1, 1_000_000)) return "Set a starting bid of at least 1 coin";
  return null;
}

/** Put a lot up: its goods leave the store now. */
export function putUpLot(state: GameState, l: { good: Resource; amount: number; minBid: number }, now: number): Result {
  const why = lotProblem(l);
  if (why) return { ok: false, error: why };
  const s = advance(state, now);
  if (s.resources[l.good] < l.amount) return { ok: false, error: "Not enough goods in store" };
  const next = structuredClone(s);
  next.resources[l.good] -= l.amount;
  chronicle(next, now, `${l.amount.toLocaleString("en")} ${l.good} went up for auction.`);
  return { ok: true, state: next };
}

/** Bid on a lot: the coins are held until the lot ends or someone bids higher. */
export function placeBid(state: GameState, l: AuctionLot, amount: number, now: number): Result {
  if (!Number.isInteger(amount) || amount < nextBid(l)) return { ok: false, error: `Bid at least ${nextBid(l).toLocaleString("en")} coins` };
  if (l.endsAt <= now) return { ok: false, error: "That auction has ended" };
  const s = advance(state, now);
  if (s.resources.coins < amount) return { ok: false, error: "Not enough coins" };
  const next = structuredClone(s);
  next.resources.coins -= amount;
  return { ok: true, state: next };
}

/** What the auction house owes this town: lots won, sales, unsold lots and outbid coins. */
export function auctionReturns(state: GameState, r: AuctionReturns, now: number): Result {
  if (!r.won.length && !r.sold.length && !r.unsold.length && !r.refunds) return { ok: false, error: "Nothing from the auction house" };
  const next = structuredClone(advance(state, now));
  for (const w of r.won) receive(next, w.good, w.amount);
  for (const u of r.unsold) receive(next, u.good, u.amount);
  const coins = r.sold.reduce((a, x) => a + x.highBid, 0) + r.refunds;
  next.resources.coins += coins;
  const parts = [
    r.won.length && `won ${r.won.length} ${r.won.length === 1 ? "lot" : "lots"}`,
    r.sold.length && `sold ${r.sold.length} for ${r.sold.reduce((a, x) => a + x.highBid, 0).toLocaleString("en")} coins`,
    r.unsold.length && `${r.unsold.length} unsold came back`,
    r.refunds && `${r.refunds.toLocaleString("en")} coins of outbid bids returned`,
  ].filter(Boolean);
  chronicle(next, now, `From the auction house: ${parts.join(", ")}.`);
  return { ok: true, state: next };
}

/** A guild war prize: `place` is 1, 2 or 3. */
export function warPrize(state: GameState, place: number, week: number, now: number): Result {
  const p = WAR_PRIZES[place - 1];
  if (!p) return { ok: false, error: "No prize for that place" };
  if (state.warClaimed !== undefined && state.warClaimed >= week) return { ok: false, error: "Already claimed" };
  const next = structuredClone(advance(state, now));
  const coins = p.coins * analyze(next).townhallLevel;
  next.resources.coins += coins;
  next.reputation = (next.reputation ?? 0) + p.reputation;
  next.warClaimed = week;
  chronicle(next, now, `The guild came ${["first", "second", "third"][place - 1]} in the week's guild war: ${coins.toLocaleString("en")} coins and ${p.reputation} reputation.`);
  return { ok: true, state: next };
}

/** What has gone wrong in this town that neighbours could help with, or null. */
export function distress(s: GameState, now: number): { kind: DistressKind; text: string } | null {
  if (s.buildings.some((b) => b.fire && b.fire.endsAt > now)) return { kind: "fire", text: "Fire is burning in the town" };
  if (s.buildings.some((b) => b.flood && b.flood.endsAt > now)) return { kind: "flood", text: "Flood water stands in the town" };
  if (s.lastRaid && !s.lastRaid.held && now - s.lastRaid.at < DAY_MS) return { kind: "raid", text: "Bandits raided the stores" };
  return null;
}

/** Why relief cannot be sent, or null. */
export function reliefProblem(s: GameState, good: unknown, amount: unknown): string | null {
  if (!isGood(good)) return "Unknown goods";
  if (!int(amount, 1, RELIEF_MAX)) return `Between 1 and ${RELIEF_MAX}`;
  if (s.resources[good] < (amount as number)) return "Not enough goods";
  return null;
}

/** Send relief to a town in trouble: the goods leave, and the town's thanks add a point of reputation. */
export function sendRelief(state: GameState, good: Resource, amount: number, to: string, now: number): Result {
  const s = advance(state, now);
  const why = reliefProblem(s, good, amount);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  next.resources[good] -= amount;
  next.reputation = (next.reputation ?? 0) + 1;
  chronicle(next, now, `Carts of relief went to ${to}: ${amount.toLocaleString("en")} ${good}.`);
  return { ok: true, state: next };
}

/** Relief arrives from neighbours. */
export function receiveRelief(state: GameState, list: Relief[], now: number): Result {
  if (!list.length) return { ok: false, error: "No relief" };
  const next = structuredClone(advance(state, now));
  for (const r of list) {
    if (!isGood(r.good) || !int(r.amount, 1, RELIEF_MAX)) continue;
    receive(next, r.good, r.amount);
  }
  const from = [...new Set(list.map((r) => r.senderName ?? "a neighbour"))];
  chronicle(next, now, `Relief came from ${from.length === 1 ? from[0] : `${from.length} towns`} in our hour of need.`);
  return { ok: true, state: next };
}
