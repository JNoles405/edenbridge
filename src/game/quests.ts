// Neighbour quests. Each neighbour town always has one request open: deliver
// an amount of a good within QUEST_MS. Delivering pays coins and a point of
// reputation and raises friendship with that town; letting it run out costs a
// point of friendship and a new request comes. Friendship (0..MAX_FRIENDSHIP)
// adds FRIEND_ROUTE_BONUS per point to what that town's bridge route brings
// back. Requests are decided by the seed, the town and the request number.

import { BUILDINGS, ORDER_VALUE, type Resource, type ResourceBag } from "./config";
import { roll } from "./fire";
import { neighbourTowns, type Neighbour } from "./bridges";
import type { GameState } from "./sim";

export const QUEST_MS = 24 * 3_600_000;
export const MAX_FRIENDSHIP = 10;
export const FRIEND_ROUTE_BONUS = 0.03;
/** Requests begin once the Town Hall reaches this level. */
export const QUEST_TOWNHALL = 2;

export interface QuestSlot {
  /** Request number with this town (0, 1, 2…). */
  n: number;
  /** When the current request was made. */
  since: number;
}

export interface Quest {
  town: Neighbour;
  n: number;
  good: Resource;
  amount: number;
  reward: ResourceBag;
  until: number;
}

const GOODS: Resource[] = ["wood", "planks", "stone", "bread", "fish", "cloth", "ale", "tools"];
const r10 = (n: number) => Math.max(10, Math.round(n / 10) * 10);

export const friendshipOf = (s: GameState, id: number) => s.friendship?.[id] ?? 0;
export const routeFriendMult = (s: GameState, id: number) => 1 + FRIEND_ROUTE_BONUS * friendshipOf(s, id);

/** The request a town is making now, or null before quests start. */
export function questOf(s: GameState, town: Neighbour, th: number): Quest | null {
  const slot = s.quests?.[town.id];
  if (!slot) return null;
  // Only goods the player's town can make (so every request can be met);
  // half the time it is what the neighbour trades for anyway.
  const made = new Set(s.buildings.flatMap((b) => Object.keys(BUILDINGS[b.type].produces ?? {})));
  const can = GOODS.filter((g) => made.has(g));
  if (!can.length) return null;
  const pick = roll(s.seed, town.id, slot.n, 131);
  const good = pick < 0.5 && can.includes(town.wants) ? town.wants : can[Math.floor(roll(s.seed, town.id, slot.n, 137) * can.length)];
  const value = ORDER_VALUE[good] ?? 1;
  const amount = r10((40 + 35 * th) * (1 + 0.1 * Math.min(10, slot.n)) / Math.sqrt(value));
  const coins = r10(amount * value * 2.5);
  return { town, n: slot.n, good, amount, reward: { coins }, until: slot.since + QUEST_MS };
}

export const questsOf = (s: GameState, th: number) =>
  neighbourTowns(s.seed).map((t) => questOf(s, t, th)).filter((q): q is Quest => !!q);

/** Start requests once the town is big enough; let lapsed ones run out. Mutates `s`. Returns the towns whose request lapsed. */
export function resolveQuests(s: GameState, th: number, now: number): string[] {
  if (th < QUEST_TOWNHALL && !s.quests) return [];
  const lapsed: string[] = [];
  s.quests ??= {};
  for (const t of neighbourTowns(s.seed)) {
    const q = (s.quests[t.id] ??= { n: 0, since: now });
    while (now >= q.since + QUEST_MS) {
      q.since += QUEST_MS;
      q.n += 1;
      s.friendship ??= {};
      s.friendship[t.id] = Math.max(0, friendshipOf(s, t.id) - 1);
      lapsed.push(t.name);
    }
  }
  return lapsed;
}

/** Hand over the goods for a town's request. Mutates `s`. */
export function deliverQuest(s: GameState, q: Quest, now: number) {
  s.resources[q.good] -= q.amount;
  for (const [r, v] of Object.entries(q.reward) as [Resource, number][]) s.resources[r] += v;
  s.reputation = (s.reputation ?? 0) + 1;
  s.friendship ??= {};
  s.friendship[q.town.id] = Math.min(MAX_FRIENDSHIP, friendshipOf(s, q.town.id) + 1);
  s.quests![q.town.id] = { n: q.n + 1, since: now };
}
