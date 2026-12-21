// Diplomacy with the three neighbouring towns (bridges.ts). A town that likes
// you enough (friendship, quests.ts) will sign an alliance: its men stand with
// yours against raids and camps, and it lapses if friendship falls. Or you may
// declare a rivalry: no trade runs with a rival, but once a day the two towns
// hold a contest of size, and the winner takes the glory. The rival grows a
// little every day. Making peace costs coins and leaves friendship at nothing.
// Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { neighbourTowns } from "./bridges";
import { friendshipOf } from "./quests";
import type { GameState } from "./sim";
import { advance, analyze } from "./sim";

export const ALLY_AT = 6;
export const ALLY_KEEP = 4;
export const ALLY_DEFENCE = 15;
export const CONTEST_MS = 24 * 3_600_000;
export const RIVAL_GROWTH = 0.04;

export interface Rival { id: number; since: number; base: number; contestAt?: number; wins?: number; losses?: number }

const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
const townName = (s: GameState, id: number) => neighbourTowns(s.seed).find((t) => t.id === id)?.name ?? "the town";

export const isAlly = (s: GameState, id: number) => (s.allies ?? []).includes(id);
export const rivalOf = (s: GameState, id: number) => (s.rivals ?? []).find((r) => r.id === id);
export const allyCost = (s: GameState) => ({ coins: 400 * thOf(s) });
export const peaceCost = (s: GameState) => ({ coins: 300 * thOf(s) });
/** Men the allies send: per ally, ALLY_DEFENCE × Town Hall level. */
export const allyDefence = (s: GameState) => (s.allies ?? []).length * ALLY_DEFENCE * thOf(s);

/** How many people the rival claims now: its starting size, growing each day. */
export const rivalScore = (r: Rival, now: number) => Math.round(r.base * (1 + RIVAL_GROWTH * Math.max(0, now - r.since) / 86_400_000));

export function allyBlocker(s: GameState, id: number): string | null {
  if (!neighbourTowns(s.seed).some((t) => t.id === id)) return "No such town";
  if (isAlly(s, id)) return "Already allies";
  if (rivalOf(s, id)) return "Make peace first";
  if (friendshipOf(s, id) < ALLY_AT) return `They need ${ALLY_AT} friendship first (deliver their requests)`;
  if (s.resources.coins < allyCost(s).coins) return `Needs ${allyCost(s).coins} coins`;
  return null;
}

export function signAlliance(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  const why = allyBlocker(s, id);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  next.resources.coins -= allyCost(next).coins;
  next.allies = [...(next.allies ?? []), id];
  chronicle(next, now, `An alliance was sealed with ${townName(next, id)}. Their men will stand with ours.`);
  return { ok: true, state: next };
}

export function declareRivalry(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  if (!neighbourTowns(s.seed).some((t) => t.id === id)) return { ok: false, error: "No such town" };
  if (isAlly(s, id)) return { ok: false, error: "You cannot be rivals with an ally" };
  if (rivalOf(s, id)) return { ok: false, error: "Already rivals" };
  const next = structuredClone(s);
  const base = Math.max(20, Math.round(analyze(next).residents * 0.95));
  next.rivals = [...(next.rivals ?? []), { id, since: now, base }];
  if (next.bridges?.volume[id]) next.bridges.volume[id] = 0;
  chronicle(next, now, `${townName(next, id)} and the town are rivals now. Trade between them has stopped.`);
  return { ok: true, state: next };
}

export function contestBlocker(s: GameState, id: number, now: number): string | null {
  const r = rivalOf(s, id);
  if (!r) return "Not rivals";
  if (r.contestAt && now - r.contestAt < CONTEST_MS) return "One contest a day";
  return null;
}

/** Hold the day's contest: more residents than the rival's claim wins. */
export function holdContest(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  const why = contestBlocker(s, id, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const r = rivalOf(next, id)!;
  const ours = analyze(next).residents, theirs = rivalScore(r, now);
  r.contestAt = now;
  if (ours > theirs) {
    const coins = 150 * thOf(next);
    r.wins = (r.wins ?? 0) + 1;
    next.resources.coins += coins;
    next.reputation = (next.reputation ?? 0) + 3;
    next.lastContest = { id, won: true, ours, theirs, coins };
    chronicle(next, now, `The town beat ${townName(next, id)} at the fair, ${ours} to ${theirs}, and took a purse of ${coins}.`);
  } else {
    r.losses = (r.losses ?? 0) + 1;
    next.reputation = Math.max(0, (next.reputation ?? 0) - 1);
    next.lastContest = { id, won: false, ours, theirs, coins: 0 };
    chronicle(next, now, `${townName(next, id)} won the day's contest, ${theirs} to ${ours}.`);
  }
  return { ok: true, state: next };
}

export function makePeace(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  if (!rivalOf(s, id)) return { ok: false, error: "Not rivals" };
  if (s.resources.coins < peaceCost(s).coins) return { ok: false, error: `Needs ${peaceCost(s).coins} coins` };
  const next = structuredClone(s);
  next.resources.coins -= peaceCost(next).coins;
  next.rivals = (next.rivals ?? []).filter((r) => r.id !== id);
  next.friendship = { ...(next.friendship ?? {}), [id]: 0 };
  chronicle(next, now, `Peace was made with ${townName(next, id)}. The road is open again.`);
  return { ok: true, state: next };
}

/** Alliances lapse when friendship falls below ALLY_KEEP (mutates; called by advance). */
export function resolveDiplomacy(s: GameState, now: number) {
  for (const id of s.allies ?? []) {
    if (friendshipOf(s, id) >= ALLY_KEEP) continue;
    s.allies = s.allies!.filter((x) => x !== id);
    chronicle(s, now, `${townName(s, id)} has let the alliance lapse: too many promises broken.`);
  }
}
