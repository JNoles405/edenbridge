// The game's side of the social features (docs/SERVER_PLAN.md, phase 3). The
// server keeps who helped whom, guilds, the market and invites; these pure
// commands change a city when one of those things happens. Like the rest of
// phase 1 the server trusts each player's own save, so every command here
// checks what it can: amounts, goods in store, storage.

import { RESOURCES, type Resource } from "./config";
import { chronicle } from "./chronicle";
import { advance, analyze, type GameState } from "./sim";
import type { Result } from "./commands";

/** Coins the owner gets per Town Hall level for each neighbour's help. */
export const HELP_COINS = 25;
/** Coins the helper gets per own Town Hall level for each help given. */
export const HELPER_COINS = 10;
/** Helps one player may give a day, and one town may receive a day. */
export const HELPS_PER_DAY = 5;
/** Guild bonus on taxes per member (not counting yourself), and its cap. */
export const GUILD_TAX_PER_MEMBER = 0.02;
export const GUILD_TAX_CAP = 0.2;
export const GUILD_MAX_MEMBERS = 20;
/** The inviter's reward when an invited friend founds a city, and the friend's welcome gift. */
export const INVITE_REWARD = { coins: 500, reputation: 2 };
export const INVITE_GIFT = { coins: 300, wood: 150, stone: 100 };
/** Largest single market offer. */
export const MAX_OFFER = 10_000;

export interface MarketOffer {
  id: number;
  seller: string;
  give: Resource;
  giveAmount: number;
  want: Resource;
  wantAmount: number;
}

export interface GuildInfo {
  id: number;
  name: string;
  tag: string;
  members: number;
}

export const guildTaxMult = (s: GameState) =>
  1 + Math.min(GUILD_TAX_CAP, GUILD_TAX_PER_MEMBER * Math.max(0, (s.guild?.members ?? 1) - 1));

const isGood = (r: unknown): r is Resource => typeof r === "string" && (RESOURCES as readonly string[]).includes(r);
const okAmount = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= MAX_OFFER;

/** Why an offer is malformed, or null. Shared with the server. */
export function offerProblem(o: Pick<MarketOffer, "give" | "giveAmount" | "want" | "wantAmount">): string | null {
  if (!isGood(o.give) || !isGood(o.want)) return "Unknown goods";
  if (o.give === "coins") return "Offer goods, not coins";
  if (o.give === o.want) return "Trade one good for another";
  if (!okAmount(o.giveAmount) || !okAmount(o.wantAmount)) return `Amounts from 1 to ${MAX_OFFER.toLocaleString("en")}`;
  return null;
}

/** Add goods up to the storage cap (coins have none). */
function receive(s: GameState, r: Resource, v: number) {
  const cap = analyze(s).storage;
  s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(cap, s.resources[r] + v));
}

/** Put goods up for sale: they leave the store now and wait in the market. */
export function postOffer(state: GameState, o: Omit<MarketOffer, "id" | "seller">, now: number): Result {
  const why = offerProblem(o);
  if (why) return { ok: false, error: why };
  const s = advance(state, now);
  if (s.resources[o.give] < o.giveAmount) return { ok: false, error: "Not enough goods in store" };
  const next = structuredClone(s);
  next.resources[o.give] -= o.giveAmount;
  return { ok: true, state: next };
}

/** An offer withdrawn before anyone took it: the goods come back. */
export function refundOffer(state: GameState, o: MarketOffer, now: number): Result {
  const next = structuredClone(advance(state, now));
  receive(next, o.give, o.giveAmount);
  return { ok: true, state: next };
}

/** Take someone's offer: pay what they want, get what they give. */
export function takeOffer(state: GameState, o: MarketOffer, now: number): Result {
  const why = offerProblem(o);
  if (why) return { ok: false, error: why };
  const s = advance(state, now);
  if (s.resources[o.want] < o.wantAmount) return { ok: false, error: "Not enough to pay" };
  const next = structuredClone(s);
  next.resources[o.want] -= o.wantAmount;
  receive(next, o.give, o.giveAmount);
  chronicle(next, now, `A trader's offer was taken at the market: ${o.giveAmount} ${o.give} for ${o.wantAmount} ${o.want}.`);
  return { ok: true, state: next };
}

/** Collect the payment for offers others took. */
export function collectSales(state: GameState, sold: MarketOffer[], now: number): Result {
  const next = structuredClone(advance(state, now));
  for (const o of sold) receive(next, o.want, o.wantAmount);
  if (sold.length) chronicle(next, now, `Payment came in for ${sold.length} market ${sold.length === 1 ? "sale" : "sales"}.`);
  return { ok: true, state: next };
}

/** Neighbours helped this town: a purse for each help. */
export function receiveHelp(state: GameState, helpers: number, now: number): Result {
  if (!Number.isInteger(helpers) || helpers < 1) return { ok: false, error: "No help to collect" };
  const next = structuredClone(advance(state, now));
  const coins = helpers * HELP_COINS * analyze(next).townhallLevel;
  next.resources.coins += coins;
  chronicle(next, now, `${helpers} ${helpers === 1 ? "neighbour" : "neighbours"} lent a hand: ${coins.toLocaleString("en")} coins.`);
  return { ok: true, state: next };
}

/** Thanks for helping a neighbour. */
export function helpGiven(state: GameState, now: number): Result {
  const next = structuredClone(advance(state, now));
  next.resources.coins += HELPER_COINS * analyze(next).townhallLevel;
  return { ok: true, state: next };
}

/** Joined, left or refreshed a guild (null: no guild). */
export function setGuild(state: GameState, g: GuildInfo | null, now: number): Result {
  const next = structuredClone(advance(state, now));
  if (g) next.guild = g;
  else delete next.guild;
  return { ok: true, state: next };
}

/** Friends who came through this town's invite link and founded a city. */
export function inviteRewards(state: GameState, friends: number, now: number): Result {
  if (!Number.isInteger(friends) || friends < 1) return { ok: false, error: "No invites to reward" };
  const next = structuredClone(advance(state, now));
  next.resources.coins += INVITE_REWARD.coins * friends;
  next.reputation = (next.reputation ?? 0) + INVITE_REWARD.reputation * friends;
  chronicle(next, now, `${friends === 1 ? "A settler" : `${friends} settlers`} came on your word and founded ${friends === 1 ? "a city" : "cities"} nearby.`);
  return { ok: true, state: next };
}

/** A new city founded through a friend's invite gets a welcome gift. */
export function welcomeGift(state: GameState, now: number): Result {
  const next = structuredClone(advance(state, now));
  for (const [r, v] of Object.entries(INVITE_GIFT) as [Resource, number][]) receive(next, r, v);
  chronicle(next, now, "A friend's letter of welcome arrived, with a gift for the new town.");
  return { ok: true, state: next };
}
