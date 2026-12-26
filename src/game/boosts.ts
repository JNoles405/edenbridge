// Time-savers and power-ups: things a player earns by playing and keeps until
// they are wanted. Three hourglasses take minutes off one building or one
// study under way; the builders' horn halves the wait for everything under way
// at once; the work bell hurries every workplace for a while. They belong to
// the player, so they travel between towns (towns.ts), and a scenario or a
// weekly challenge, where scores are compared, neither gives nor takes them.
// What spends them is in hurry.ts. Pure.

import type { GameState } from "./sim";

const MIN = 60_000;
export type Glass = "small" | "silver" | "gold";
export type BoostId = Glass | "horn" | "bell";
export const GLASS_ORDER: Glass[] = ["small", "silver", "gold"];
export const BOOST_ORDER: BoostId[] = [...GLASS_ORDER, "horn", "bell"];
/** What an hourglass takes off. */
export const GLASS_MS: Record<Glass, number> = { small: 5 * MIN, silver: 15 * MIN, gold: 60 * MIN };
/** The bell: how much faster every workplace is, and for how long. */
export const BELL_MULT = 1.5, BELL_MS = 20 * MIN, BELL_LABEL = "The work bell";
/** The most of one kind a player can keep. */
export const BOOST_MAX = 20;
/** Orders to a silver hourglass. */
export const ORDERS_PER_GLASS = 5;

export const BOOSTS: Record<BoostId, { name: string; many: string; icon: string; text: string; earn: string }> = {
  small: { name: "small hourglass", many: "small hourglasses", icon: "⏳", text: "Takes 5 minutes off one building or study.", earn: "One for every job under Things to do, every favour in the street, and every gold score in the games." },
  silver: { name: "silver hourglass", many: "silver hourglasses", icon: "⏳", text: "Takes 15 minutes off one building or study.", earn: `One for every ${ORDERS_PER_GLASS} orders filled, and for every request from a neighbour town.` },
  gold: { name: "gold hourglass", many: "gold hourglasses", icon: "⏳", text: "Takes an hour off one building or study.", earn: "One each time the Town Hall gains a level, and on the seventh daily gift in a row." },
  horn: { name: "builders' horn", many: "builders' horns", icon: "📣", text: "Halves the time left on everything being built and studied.", earn: "One each time the Town Hall gains a level, and on the sixth daily gift in a row." },
  bell: { name: "work bell", many: "work bells", icon: "🔔", text: "Every workplace works half as fast again for 20 minutes.", earn: "One on the fourth daily gift in a row." },
};

export type Boosts = Partial<Record<BoostId, number>>;
/** What a town that has never had any starts with. */
export const STARTER: Boosts = { small: 3, silver: 1, horn: 1, bell: 1 };
/** With each daily gift of the seven-day cycle. */
export const DAILY_BOOSTS: BoostId[] = ["small", "small", "silver", "bell", "silver", "horn", "gold"];

export const boostsOf = (s: GameState): Boosts => (s.challenge ? {} : s.boosts ?? STARTER);
export const boostCount = (s: GameState, id: BoostId) => boostsOf(s)[id] ?? 0;
export const glassesOf = (s: GameState) => GLASS_ORDER.reduce((n, g) => n + boostCount(s, g), 0);

/** Put some by. Mutates `s`. */
export function earnBoost(s: GameState, id: BoostId, n = 1) {
  if (s.challenge) return;
  s.boosts = { ...boostsOf(s), [id]: Math.min(BOOST_MAX, boostCount(s, id) + n) };
}

/** Take one out. Mutates `s`. */
export function spendBoost(s: GameState, id: BoostId) {
  s.boosts = { ...boostsOf(s), [id]: boostCount(s, id) - 1 };
}

/** The glass to offer first: the smallest that finishes it, or else the largest the player has. */
export function bestGlass(s: GameState, left: number): Glass | null {
  const own = GLASS_ORDER.filter((g) => boostCount(s, g) > 0);
  return own.find((g) => GLASS_MS[g] >= left) ?? own[own.length - 1] ?? null;
}

/** What `b` has that `a` had not: for telling the player what they were given. */
export const boostsGained = (a: GameState, b: GameState): [BoostId, number][] =>
  BOOST_ORDER.map((id): [BoostId, number] => [id, boostCount(b, id) - boostCount(a, id)]).filter(([, n]) => n > 0);
