// Fairs that friends come to. A host names a kind of fair and an hour, and for
// two hours the town's green is full of other towns' stalls. Any player may
// send one stall to a fair; two neighbours always come, so nobody holds a fair
// alone. When it is over the host is paid for every stall, and every guest
// sells the better the fuller the fair was. Anyone who is there while it is
// open may walk round it, once, for a ribbon and a purse. The server keeps the
// fairs and the stalls (src/server/together.ts). Pure.

import { neighbourTowns } from "./bridges";
import { chronicle } from "./chronicle";
import { ORDER_VALUE, RESOURCE_META, type Resource } from "./config";
import type { Result } from "./commands";
import { roll } from "./fire";
import { advance, analyze, type GameState } from "./sim";

export const FAIR_TOWNHALL = 2;
export const FAIR_MS = 2 * 3_600_000;
/** How long from now a fair may be set to open, in minutes. */
export const FAIR_STARTS = [15, 60, 180, 480, 1440];
export const FAIR_MAX_STALLS = 8;
/** Coins to hold one, the host's share of each stall, and the purse for walking round, all for each Town Hall level. */
export const FAIR_COST = 100;
export const FAIR_HOST_COINS = 45;
export const FAIR_PURSE = 30;
/** Sold for this times what it cost, and this much more for each other stall there. */
export const STALL_SALE = 1.2;
export const STALL_EACH = 0.08;
/** A stall that suits the fair does this much better, for guest and host. */
export const STALL_LIKED = 1.25;
export const FAIR_MOOD = 4;
export const FAIR_MOOD_EACH = 1.5;

export type StallId = "pies" | "toys" | "pots" | "minstrels" | "puppets";
export type FairTheme = "food" | "craft" | "music";
export const STALLS: Record<StallId, { name: string; good: Resource; amount: number }> = {
  pies: { name: "Pie stall", good: "bread", amount: 30 },
  toys: { name: "Toy stall", good: "planks", amount: 20 },
  pots: { name: "Pottery stall", good: "stone", amount: 40 },
  minstrels: { name: "Minstrels", good: "coins", amount: 80 },
  puppets: { name: "Puppet show", good: "wood", amount: 50 },
};
export const STALL_IDS = Object.keys(STALLS) as StallId[];
export const FAIRS: Record<FairTheme, { name: string; likes: StallId[]; note: string }> = {
  food: { name: "Food fair", likes: ["pies"], note: "Pies sell best." },
  craft: { name: "Craft fair", likes: ["toys", "pots"], note: "Toys and pottery sell best." },
  music: { name: "Music fair", likes: ["minstrels", "puppets"], note: "Minstrels and puppets do best." },
};
export const isStall = (v: unknown): v is StallId => typeof v === "string" && Object.hasOwn(STALLS, v);
export const isTheme = (v: unknown): v is FairTheme => typeof v === "string" && Object.hasOwn(FAIRS, v);

export interface GuestFair { id: number; host: string; theme: FairTheme; opensAt: number; endsAt: number }
export interface FairStall { fair: number; sender: string; kind: StallId; size: number }
/** The town's own fair, as its map draws it and its mood feels it. */
export interface HomeFair { id: number; theme: FairTheme; opensAt: number; endsAt: number; stalls: { from: string; kind: StallId }[] }

/** What a stall costs a town of this Town Hall level. */
export const stallCost = (kind: StallId, size: number): { good: Resource; amount: number } => ({ good: STALLS[kind].good, amount: STALLS[kind].amount * size });
const worth = (kind: StallId, size: number) => STALLS[kind].amount * size * (STALLS[kind].good === "coins" ? 1 : ORDER_VALUE[STALLS[kind].good] ?? 1);
const liked = (theme: FairTheme, kind: StallId) => (FAIRS[theme].likes.includes(kind) ? STALL_LIKED : 1);
/** The two neighbours who always come, and what they bring. */
export function neighbourStalls(seed: number, fair: number): { from: string; kind: StallId }[] {
  return neighbourTowns(seed).slice(0, 2).map((t, i) => ({ from: t.name, kind: STALL_IDS[Math.floor(roll(seed, fair, 9100 + i) * STALL_IDS.length)] }));
}
/** What a guest's stall sells for at a fair with `stalls` stalls from players in all. */
export const stallTakings = (theme: FairTheme, kind: StallId, size: number, stalls: number) =>
  Math.round(worth(kind, size) * (STALL_SALE + STALL_EACH * Math.max(0, stalls + 1)) * liked(theme, kind));
/** What the host is paid at the end. */
export const hostTakings = (theme: FairTheme, kinds: StallId[], townhall: number) => Math.round(kinds.reduce((n, k) => n + FAIR_HOST_COINS * townhall * liked(theme, k), 0));

export const fairCost = (s: GameState) => FAIR_COST * analyze(s).townhallLevel;
export function fairProblem(s: GameState, theme: unknown, minutes: unknown): string | null {
  if (!isTheme(theme)) return "Pick a kind of fair";
  if (!FAIR_STARTS.includes(minutes as number)) return "Pick when it opens";
  if (analyze(s).townhallLevel < FAIR_TOWNHALL) return `Needs Town Hall ${FAIR_TOWNHALL}`;
  if (s.resources.coins < fairCost(s)) return "Not enough coins";
  return null;
}

/** The town's own fair is open at `t`. */
export const fairOpen = (s: GameState, t: number) => (s.guestFair && s.guestFair.opensAt <= t && t < s.guestFair.endsAt ? s.guestFair : null);
export const fairMood = (s: GameState, t: number) => { const f = fairOpen(s, t); return f ? FAIR_MOOD + FAIR_MOOD_EACH * Math.min(FAIR_MAX_STALLS, f.stalls.length) : 0; };

/** Announce a fair: the coins are paid now. */
export function announceFair(state: GameState, fair: GuestFair, now: number): Result {
  const s = advance(state, now), cost = fairCost(s);
  if (s.resources.coins < cost) return { ok: false, error: "Not enough coins" };
  const next = structuredClone(s);
  next.resources.coins -= cost;
  next.guestFair = { id: fair.id, theme: fair.theme, opensAt: fair.opensAt, endsAt: fair.endsAt, stalls: neighbourStalls(s.seed, fair.id) };
  chronicle(next, now, `The town cried a ${FAIRS[fair.theme].name.toLowerCase()} to every road out of the valley.`);
  return { ok: true, state: next };
}
/** The host's fair as the server has it now (null: none). Unchanged, the very same state comes back. */
export function syncFair(state: GameState, fair: GuestFair | null, stalls: { from: string; kind: StallId }[], now: number): Result {
  const want: HomeFair | undefined = fair ? { id: fair.id, theme: fair.theme, opensAt: fair.opensAt, endsAt: fair.endsAt, stalls: [...neighbourStalls(state.seed, fair.id), ...stalls] } : undefined;
  if (JSON.stringify(want) === JSON.stringify(state.guestFair)) return { ok: true, state };
  const next = structuredClone(advance(state, now));
  if (want) next.guestFair = want;
  else delete next.guestFair;
  return { ok: true, state: next };
}

export function sendStall(state: GameState, kind: StallId, to: string, now: number): Result {
  if (!isStall(kind)) return { ok: false, error: "Pick a stall" };
  const s = advance(state, now), c = stallCost(kind, analyze(s).townhallLevel);
  if (s.resources[c.good] < c.amount) return { ok: false, error: `Not enough ${RESOURCE_META[c.good].label.toLowerCase()}` };
  const next = structuredClone(s);
  next.resources[c.good] -= c.amount;
  chronicle(next, now, `A cart set out for the fair at ${to} with our ${STALLS[kind].name.toLowerCase()}.`);
  return { ok: true, state: next };
}

/** What the server hands back once fairs are over. */
export interface FairReturns {
  hosted: { fair: GuestFair; kinds: StallId[] }[];
  sent: { fair: GuestFair; hostName: string; kind: StallId; size: number; stalls: number }[];
}
export function fairReturns(state: GameState, r: FairReturns, now: number): Result {
  if (!r.hosted.length && !r.sent.length) return { ok: false, error: "No fair has ended" };
  const next = structuredClone(advance(state, now)), th = analyze(next).townhallLevel;
  let rep = 0;
  for (const h of r.hosted) {
    const kinds = [...neighbourStalls(next.seed, h.fair.id).map((x) => x.kind), ...h.kinds], coins = hostTakings(h.fair.theme, kinds, th);
    next.resources.coins += coins;
    rep += Math.min(5, 1 + h.kinds.length);
    if (next.guestFair?.id === h.fair.id) delete next.guestFair;
    chronicle(next, now, `The ${FAIRS[h.fair.theme].name.toLowerCase()} is over: ${kinds.length} stalls paid ${coins.toLocaleString("en")} coins for their pitches.`);
  }
  for (const x of r.sent) {
    const coins = stallTakings(x.fair.theme, x.kind, x.size, x.stalls);
    next.resources.coins += coins;
    rep += 1;
    chronicle(next, now, `Our ${STALLS[x.kind].name.toLowerCase()} came home from ${x.hostName} with ${coins.toLocaleString("en")} coins.`);
  }
  next.reputation = (next.reputation ?? 0) + rep;
  return { ok: true, state: next };
}

/** Walk round an open fair, at home or away: once each. */
export function walkFair(state: GameState, fair: GuestFair, now: number): Result {
  if (now < fair.opensAt || now >= fair.endsAt) return { ok: false, error: "The fair is not open" };
  if (state.fairWalks?.last.includes(fair.id)) return { ok: false, error: "You have your ribbon from this fair" };
  const next = structuredClone(advance(state, now));
  next.fairWalks = { count: (state.fairWalks?.count ?? 0) + 1, last: [...(state.fairWalks?.last ?? []), fair.id].slice(-20) };
  next.resources.coins += FAIR_PURSE * analyze(next).townhallLevel;
  return { ok: true, state: next };
}
