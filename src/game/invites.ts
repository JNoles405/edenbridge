// Invite links. A friend opens /i/<town>, founds a town and signs in: they are
// welcomed with a gift, shown who asked them here, and may walk into that
// town's guild. Once their hall reaches INVITE_TOWNHALL both towns are thanked.
// The server keeps who invited whom and pays the host once (server/social.ts);
// these pure commands change the city.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { advance, analyze, type GameState } from "./sim";
import type { Resource } from "./config";

/** The friend's hall when both towns are thanked. */
export const INVITE_TOWNHALL = 2;
/** For the host, once for each friend: coins for each level of their own hall, and reputation. */
export const INVITE_HOST = { coins: 500, reputation: 2 };
/** For the friend: on arriving, and when their town has taken root. */
export const INVITE_GIFT: Partial<Record<Resource, number>> = { coins: 300, wood: 150, stone: 100 };
export const INVITE_ROOTED: Partial<Record<Resource, number>> = { coins: 600, planks: 60, bread: 80 };

export interface Invited {
  /** The town that sent the link. */
  owner: string;
  name: string;
  guild?: { id: number; name: string; tag: string };
  /** The server knows this town now; without it, the player has yet to sign in. */
  met?: true;
  /** This town was new, so the gifts are due. */
  gift?: true;
  /** The second gift has been given. */
  rooted?: true;
  /** The note has been read and put away. */
  read?: true;
}

/** A link was opened in this browser: remember who sent it. */
export function hearInvite(state: GameState, from: { owner: string; name: string }, now: number): Result {
  if (!from.owner || state.invited?.met) return { ok: false, error: "You have been invited already" };
  const next = structuredClone(advance(state, now));
  next.invited = { owner: from.owner.slice(0, 64), name: from.name.slice(0, 32) || "A friend" };
  return { ok: true, state: next };
}

const give = (s: GameState, what: Partial<Record<Resource, number>>) => {
  const cap = analyze(s).storage;
  for (const [r, v] of Object.entries(what) as [Resource, number][]) s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(cap, s.resources[r] + v));
};

/** The server took the invite: the welcome, and the first gift for a new town. */
export function meetHost(state: GameState, host: { owner: string; name: string; guild?: Invited["guild"] | null; gift: boolean }, now: number): Result {
  if (state.invited?.met) return { ok: false, error: "You have been invited already" };
  const next = structuredClone(advance(state, now));
  next.invited = { owner: host.owner, name: host.name, met: true, ...(host.guild ? { guild: host.guild } : {}), ...(host.gift ? { gift: true as const } : {}) };
  if (host.gift) {
    give(next, INVITE_GIFT);
    chronicle(next, now, `A letter of welcome came from ${host.name}, with a gift for the new town.`);
  }
  return { ok: true, state: next };
}

/** The town has taken root and the host's second gift is due. */
export const rootedDue = (s: GameState, hall = analyze(s).townhallLevel) => !!s.invited?.met && !!s.invited.gift && !s.invited.rooted && hall >= INVITE_TOWNHALL;

export function takeRooted(state: GameState, now: number): Result {
  if (!rootedDue(state)) return { ok: false, error: `This comes when your Town Hall reaches level ${INVITE_TOWNHALL}` };
  const next = structuredClone(advance(state, now));
  next.invited = { ...next.invited!, rooted: true };
  give(next, INVITE_ROOTED);
  chronicle(next, now, `${next.invited.name} heard how the town has grown, and sent a cart of good things.`);
  return { ok: true, state: next };
}

/** Put the note away. */
export function readInvite(state: GameState): Result {
  if (!state.invited) return { ok: false, error: "Nobody has written" };
  return { ok: true, state: { ...state, invited: { ...state.invited, read: true } } };
}

/** Friends who came by this town's link, and whose towns have taken root. */
export function hostThanks(state: GameState, friends: string[], now: number): Result {
  if (!friends.length) return { ok: false, error: "No invites to reward" };
  const next = structuredClone(advance(state, now));
  next.resources.coins += INVITE_HOST.coins * Math.max(1, analyze(next).townhallLevel) * friends.length;
  next.reputation = (next.reputation ?? 0) + INVITE_HOST.reputation * friends.length;
  for (const f of friends) chronicle(next, now, `${f}, founded on your word, has taken root. The settlers sent their thanks.`);
  return { ok: true, state: next };
}
