// The builders' merchant at the Trading Post: building goods for coins. He is
// dear, and each lot of the same good in one price slot (caravans.ts, six
// hours) costs more than the last, so he fills a gap but never replaces a
// quarry. He exists because the balance runs showed towns sitting on 200,000
// coins for a week, short of the stone for their next Town Hall. Pure.

import { ORDER_VALUE, RESOURCE_META, type Resource } from "./config";
import { tradeOpen } from "./bridges";
import { PRICE_MS } from "./caravans";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { seasonEpoch } from "./seasons";
import { advance, analyze, type Analysis, type GameState } from "./sim";

/** What he sells, and the Town Hall level each good needs. */
export const MERCHANT_GOODS = { wood: 3, stone: 3, planks: 3, tools: 5 } as const satisfies Partial<Record<Resource, number>>;
export type MerchantGood = keyof typeof MERCHANT_GOODS;
/** He asks this many times a good's worth, and this much more for each further lot. */
export const MERCHANT_MARKUP = 3, MERCHANT_STEP = 1.35;
/** A lot is worth this many coins per Town Hall level, before the markup. */
export const MERCHANT_LOT = 120;

const slotAt = (s: GameState, t: number) => Math.floor((t - seasonEpoch(s)) / PRICE_MS);
/** Lots of `good` bought since prices last changed. */
export const lotsBought = (s: GameState, good: MerchantGood, t: number) => (s.merchant?.slot === slotAt(s, t) ? s.merchant.bought[good] ?? 0 : 0);

export function merchantLot(s: GameState, townhall: number, good: MerchantGood, t: number) {
  const value = ORDER_VALUE[good] ?? 1, amount = Math.max(5, Math.round((MERCHANT_LOT * townhall) / value / 5) * 5);
  return { amount, coins: Math.round((amount * value * MERCHANT_MARKUP * MERCHANT_STEP ** lotsBought(s, good, t)) / 10) * 10 };
}

export function merchantBlocker(s: GameState, a: Analysis, good: MerchantGood, t: number): string | null {
  if (!Object.hasOwn(MERCHANT_GOODS, good)) return "He does not sell that";
  if (a.townhallLevel < MERCHANT_GOODS[good]) return `From Town Hall level ${MERCHANT_GOODS[good]}`;
  if (!tradeOpen(s, a)) return "Needs a staffed Trading Post";
  const lot = merchantLot(s, a.townhallLevel, good, t);
  if (s.resources[good] + lot.amount > a.storage) return "No room in the stores";
  if (s.resources.coins < lot.coins) return "Not enough coins";
  return null;
}

export function buyMaterials(state: GameState, good: MerchantGood, now: number): Result {
  const s = advance(state, now), a = analyze(s), why = merchantBlocker(s, a, good, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), lot = merchantLot(s, a.townhallLevel, good, now), slot = slotAt(s, now);
  next.resources.coins -= lot.coins;
  next.resources[good] += lot.amount;
  const bought = next.merchant?.slot === slot ? next.merchant.bought : {};
  if (!Object.keys(bought).length) chronicle(next, now, `The builders' merchant sold the town ${lot.amount} ${RESOURCE_META[good].label.toLowerCase()}.`);
  next.merchant = { slot, bought: { ...bought, [good]: (bought[good] ?? 0) + 1 } };
  return { ok: true, state: next };
}
