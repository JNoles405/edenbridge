// A second settlement on the world map. The town sends settlers to an empty
// valley, names the place and gives it one trade. Its people eat from their
// own larder: while there is bread the settlement grows, and every three hours
// a wagon brings its goods and taxes home. When it is full it can be built up
// from a camp to a village and a town. With an empty larder people leave.
// (A "daughter town" in legacy.ts is something else: a whole new game.)
// Pure: time comes in as `now`.

import { chronicle } from "./chronicle";
import { canAfford, nameProblem, pay, type Result } from "./commands";
import type { Resource, ResourceBag } from "./config";
import { holdingStaffed, holdingSum, type Holding } from "./holding";
import { haulBonus, wagonMult } from "./research";
import { advance, analyze, type Analysis, type GameState } from "./sim";
import { haulMult } from "./stables";
import { VALE_TAXES, taxOf, valeMult, valeRound } from "./vale";
import { gain } from "./wilds";

export type ColonyTrade = "farms" | "weavers" | "glass" | "smiths" | "bees";
/** `load`: what 40 people send home every round. */
export const COLONY_TRADES: Record<ColonyTrade, { name: string; good: Resource; icon: string; load: number }> = {
  farms: { name: "Farms", good: "grain", icon: "🌾", load: 180 },
  weavers: { name: "Weavers", good: "cloth", icon: "🧵", load: 28 },
  glass: { name: "Glassmakers", good: "glass", icon: "🔮", load: 22 },
  smiths: { name: "Smiths", good: "tools", icon: "🔨", load: 16 },
  bees: { name: "Beekeepers", good: "honey", icon: "🍯", load: 24 },
};
export const COLONY_TRADE_ORDER: ColonyTrade[] = ["farms", "weavers", "glass", "smiths", "bees"];
/** What it is at each size: how many people fit, and what building it takes. */
export const COLONY_TIERS: Record<number, { name: string; cap: number; unlockAt: number; cost: ResourceBag }> = {
  1: { name: "Settlers' camp", cap: 40, unlockAt: 6, cost: { coins: 1500, planks: 150, stone: 80, bread: 80 } },
  2: { name: "Village", cap: 90, unlockAt: 7, cost: { coins: 2500, planks: 250, stone: 200, tools: 15 } },
  3: { name: "Town", cap: 160, unlockAt: 8, cost: { coins: 6000, planks: 450, stone: 500, tools: 40 } },
};
export const COLONY_TOP = 3;
export const COLONY_MS = 3 * 3_600_000;
export const COLONY_START = 20;
/** One bread feeds this many of its people for a round; the larder holds this many rounds. */
export const COLONY_FEEDS = 4, COLONY_ROUNDS = 8;
export const COLONY_TAX = 3;
/** What a change of trade costs. */
export const RETRAIN: ResourceBag = { coins: 600, tools: 5 };

export interface Colony { name: string; trade: ColonyTrade; tier: number; folk: number; larder: number; since: number; next: number; /** Its buildings, once it has been visited (holding.ts). */ town?: Holding }

export const colonyEats = (folk: number) => Math.ceil(folk / COLONY_FEEDS);
export const larderRoom = (c: Pick<Colony, "tier">) => COLONY_ROUNDS * colonyEats(COLONY_TIERS[c.tier].cap);
/** Enough bread for the next round? */
export const colonyFed = (c: Colony) => c.larder >= colonyEats(c.folk);
/** How many people fit: what its size allows, and its cottages (holding.ts). */
export const colonyCap = (s: GameState, c: Colony) => COLONY_TIERS[c.tier].cap + holdingSum(s).folk;
/** What the next wagon carries: half without bread, and less when they are cross (vale.ts). */
export function colonyLoad(s: GameState, c: Colony, horses: number): ResourceBag {
  const t = COLONY_TRADES[c.trade], fed = (colonyFed(c) ? 1 : 0.5) * valeMult(s);
  const own = holdingSum(s), haul = haulMult(horses, haulBonus(s)) * wagonMult(s) * (1 + own.haul), work = fed * holdingStaffed(c, own), bag: ResourceBag = { [t.good]: (t.load * c.folk * fed / 40) * haul };
  for (const [r, v] of Object.entries(own.makes) as [Resource, number][]) bag[r] = (bag[r] ?? 0) + v * work * (r === "coins" ? 1 : haul);
  bag.coins = (bag.coins ?? 0) + COLONY_TAX * c.folk * fed * VALE_TAXES[taxOf(s)].coins;
  return Object.fromEntries(Object.entries(bag).map(([r, v]) => [r, Math.round(v as number)])) as ResourceBag;
}

/** Why it cannot be founded, or built up a size, or null (the cost is checked by the command). */
export function colonyBlocker(s: GameState, townhall: number): string | null {
  const c = s.colony, to = (c?.tier ?? 0) + 1, d = COLONY_TIERS[to];
  if (!d) return "It is as big as it can be";
  if (townhall < d.unlockAt) return `Needs Town Hall level ${d.unlockAt}`;
  return c && c.folk < COLONY_TIERS[c.tier].cap ? `First it must fill up: ${c.folk} of ${COLONY_TIERS[c.tier].cap} people` : null;
}
const no = (error: string): Result => ({ ok: false, error });
export const colonyName = (name: string) => name.trim().replace(/\s+/g, " ");

export function foundColony(state: GameState, name: string, trade: ColonyTrade, now: number): Result {
  if (!Object.hasOwn(COLONY_TRADES, trade)) return no("There is no such trade");
  const s = structuredClone(advance(state, now)), why = s.colony ? "You already have a settlement" : colonyBlocker(s, analyze(s).townhallLevel) ?? nameProblem(name), cost = COLONY_TIERS[1].cost;
  if (why) return no(why);
  if (!canAfford(s.resources, cost)) return no("Not enough resources");
  pay(s, cost);
  // The settlers take bread for their first day.
  s.colony = { name: colonyName(name), trade, tier: 1, folk: COLONY_START, larder: 40, since: now, next: now + COLONY_MS };
  chronicle(s, now, `Settlers left with carts and tents to found ${s.colony.name}, a place of ${COLONY_TRADES[trade].name.toLowerCase()}.`);
  return { ok: true, state: s };
}
export function growColony(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), c = s.colony;
  if (!c) return no("There is no settlement yet");
  const why = colonyBlocker(s, analyze(s).townhallLevel);
  if (why) return no(why);
  const d = COLONY_TIERS[c.tier + 1];
  if (!canAfford(s.resources, d.cost)) return no("Not enough resources");
  pay(s, d.cost);
  c.tier++;
  chronicle(s, now, `${c.name} grew into a ${d.name.toLowerCase()}.`);
  return { ok: true, state: s };
}
/** Bread a supply cart would take now: what fits, as far as the stores go. */
export const supplyOf = (s: GameState) => (s.colony ? Math.max(0, Math.min(larderRoom(s.colony) - s.colony.larder, Math.floor(s.resources.bread))) : 0);
export function supplyColony(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), n = supplyOf(s);
  if (!s.colony) return no("There is no settlement yet");
  if (!n) return no(s.resources.bread < 1 ? "There is no bread to send" : "Their larder is full");
  s.resources.bread -= n;
  s.colony.larder += n;
  return { ok: true, state: s };
}
export function retrainColony(state: GameState, trade: ColonyTrade, now: number): Result {
  if (!Object.hasOwn(COLONY_TRADES, trade)) return no("There is no such trade");
  const s = structuredClone(advance(state, now)), c = s.colony;
  if (!c) return no("There is no settlement yet");
  if (c.trade === trade) return no("That is already their trade");
  if (!canAfford(s.resources, RETRAIN)) return no("Not enough resources");
  pay(s, RETRAIN);
  c.trade = trade;
  chronicle(s, now, `${c.name} took up a new trade: ${COLONY_TRADES[trade].name.toLowerCase()}.`);
  return { ok: true, state: s };
}

export const nextColony = (s: GameState, t: number) => (s.colony && s.colony.next > t ? s.colony.next : Infinity);
/** Wagons due by `t` come home, and the people eat, grow or leave. Mutates `s`. */
export function resolveColony(s: GameState, a: Pick<Analysis, "horses" | "storage">, t: number) {
  const c = s.colony;
  while (c && c.next <= t) {
    const base = COLONY_TIERS[c.tier].cap, cap = colonyCap(s, c), eats = colonyEats(c.folk), fed = colonyFed(c);
    gain(s, colonyLoad(s, c, a.horses), a.storage);
    if (fed) {
      c.larder -= eats;
      const full = c.folk >= base;
      c.folk = Math.min(cap, c.folk + Math.ceil(c.folk * 0.12));
      if (!full && c.folk >= base && c.tier < COLONY_TOP) chronicle(s, c.next, `${c.name} is full: ${c.folk} people live there, and more would come.`);
    } else {
      c.larder = 0;
      c.folk = Math.max(COLONY_START / 2, Math.floor(c.folk * 0.9));
    }
    // What their gardens grew goes in after the meal.
    c.larder = Math.max(c.larder, Math.min(larderRoom(c), c.larder + Math.round(holdingSum(s).bread * holdingStaffed(c, holdingSum(s)))));
    valeRound(s);
    c.next += COLONY_MS;
  }
}
