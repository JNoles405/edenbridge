// Asking for goods, and talking in the guild. A town asks for one good for a
// day; other towns fill it a load at a time, and whoever sends goods is paid a
// little for the trouble (more warmly thanked if theirs was the last load).
// Guild members talk in ready-made phrases, so there is nothing to moderate.
// The server keeps the shared record (src/server/together.ts). Pure.

import { chronicle } from "./chronicle";
import { ORDER_VALUE, RESOURCES, RESOURCE_META, type Resource } from "./config";
import type { Result } from "./commands";
import { advance, type GameState } from "./sim";

export const ASK_MAX = 1000;
export const GOODS_ASK_MS = 24 * 3_600_000;
export const ASKS_PER_DAY = 3;
/** The sender is paid this share of what the goods are worth. */
export const ASK_THANKS = 0.25;

export interface GoodsAsk { id: number; owner: string; good: Resource; amount: number; filled: number; at: number; until: number }

export function askProblem(good: unknown, amount: unknown): string | null {
  if (!(RESOURCES as readonly string[]).includes(good as string) || good === "coins") return "GoodsAsk for goods, not coins";
  if (!(Number.isInteger(amount) && (amount as number) >= 1 && (amount as number) <= ASK_MAX)) return `Between 1 and ${ASK_MAX.toLocaleString("en")}`;
  return null;
}
export const askLeft = (a: Pick<GoodsAsk, "amount" | "filled">) => Math.max(0, a.amount - a.filled);
export const askThanks = (good: Resource, amount: number) => Math.max(1, Math.round(amount * (ORDER_VALUE[good] ?? 1) * ASK_THANKS));

/** Send goods to a town that asked. `last`: this load finished the request. */
export function sendToAsk(state: GameState, good: Resource, amount: number, to: string, last: boolean, now: number): Result {
  const why = askProblem(good, amount);
  if (why) return { ok: false, error: why };
  const s = advance(state, now);
  if (s.resources[good] < amount) return { ok: false, error: `Not enough ${RESOURCE_META[good].label.toLowerCase()} in store` };
  const next = structuredClone(s), coins = askThanks(good, amount);
  next.resources[good] -= amount;
  next.resources.coins += coins;
  if (last) next.reputation = (next.reputation ?? 0) + 1;
  chronicle(next, now, `${to} had asked for ${RESOURCE_META[good].label.toLowerCase()}. The town sent ${amount.toLocaleString("en")} and had ${coins.toLocaleString("en")} coins in thanks.`);
  return { ok: true, state: next };
}

export type PhraseId = "hello" | "thanks" | "welcome" | "welldone" | "ask" | "sent" | "project" | "fair" | "yes" | "sorry" | "luck" | "night";
/** The phrases, in the order they are offered. `glyph` is a line icon (components/glyph.tsx). */
export const PHRASES: Record<PhraseId, string> = {
  hello: "Good day, all!",
  thanks: "Thank you, friends.",
  welcome: "Welcome to the guild!",
  welldone: "Well done, everyone!",
  ask: "Could anyone spare goods? See my request.",
  sent: "I have sent what I can.",
  project: "Let us finish the guild project today.",
  fair: "There is a fair at my town. Come along!",
  yes: "Yes, count me in.",
  sorry: "Sorry, I have none to spare.",
  luck: "Good luck in the guild war!",
  night: "Good night. Back tomorrow.",
};
export const isPhrase = (v: unknown): v is PhraseId => typeof v === "string" && Object.hasOwn(PHRASES, v);
/** Phrases one player may say in an hour. */
export const PHRASES_PER_HOUR = 20;
export interface GuildNote { id: number; owner: string; phrase: PhraseId; at: number }
