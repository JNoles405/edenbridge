// The Midwinter festival: a real-calendar event from 18 December to 2 January
// (UTC), whatever season the town is in. While it lasts:
// - a gift calendar: one gift a day, each a little bigger than the last;
// - a feast: once a day the town may send food, firewood and ale to the
//   Midwinter feast, for coins, reputation and an hour of festival;
// - the Midwinter Tree may be raised in any season (normally winter only);
// - the town is hung with lanterns and a light snow falls (render side).
// Pure: the date comes from `now`.

import { FESTIVAL_MS, ORDER_VALUE, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { DAY_MS, dayOf } from "./daily";
import { advance, analyze, type GameState } from "./sim";

/** First and last day (month 0-11, day of month), UTC. The festival runs across New Year. */
export const MIDWINTER_FROM = { month: 11, day: 18 };
export const MIDWINTER_TO = { month: 0, day: 2 };
/** The feast pays this multiple of its goods' value. */
export const FEAST_PAY = 2.2;
export const FEAST_REPUTATION = 2;
/** Feasts delivered in one festival for the "Midwinter Feast" honour. */
export const FEAST_HONOUR = 3;

export interface Midwinter {
  /** The year the festival began in (its December). */
  year: number;
  /** Gifts opened this festival, and the day of the last. */
  gifts: number;
  lastGift?: number;
  /** Feasts sent this festival, and the day of the last. */
  feasts: number;
  lastFeast?: number;
}

/** The year whose December the festival on `now` began in, or null outside it. */
export function midwinterYear(now: number): number | null {
  const d = new Date(now), m = d.getUTCMonth(), day = d.getUTCDate(), y = d.getUTCFullYear();
  if (m === MIDWINTER_FROM.month && day >= MIDWINTER_FROM.day) return y;
  if (m === MIDWINTER_TO.month && day <= MIDWINTER_TO.day) return y - 1;
  return null;
}
export const isMidwinter = (now: number) => midwinterYear(now) !== null;

/** When the festival on `now` ends (the start of 3 January), or the next one starts. */
export function midwinterEdge(now: number): { open: boolean; at: number } {
  const y = midwinterYear(now);
  if (y !== null) return { open: true, at: Date.UTC(y + 1, MIDWINTER_TO.month, MIDWINTER_TO.day + 1) };
  const yr = new Date(now).getUTCFullYear();
  return { open: false, at: Date.UTC(yr, MIDWINTER_FROM.month, MIDWINTER_FROM.day) };
}

/** This festival's record (fresh if the saved one is from an earlier year). */
function recordOf(s: GameState, year: number): Midwinter {
  return s.midwinter?.year === year ? s.midwinter : { year, gifts: 0, feasts: 0 };
}

const GIFT_GOODS: Resource[] = ["wood", "bread", "planks", "fish", "stone", "wool"];

/** The gift that opening one now would give, or null (outside the festival, or today's is open). */
export function midwinterGift(s: GameState, now: number): { n: number; bag: ResourceBag; reputation: number } | null {
  const y = midwinterYear(now);
  if (y === null) return null;
  const m = recordOf(s, y);
  if (m.lastGift === dayOf(now, s)) return null;
  const th = analyze(s).townhallLevel, n = m.gifts;
  const k = (1 + 0.25 * (th - 1)) * (1 + 0.2 * n);
  const good = GIFT_GOODS[n % GIFT_GOODS.length];
  return { n, bag: { coins: Math.round(120 * k), [good]: Math.round(60 * k) }, reputation: (n + 1) % 4 === 0 ? 2 : 0 };
}

export function openMidwinterGift(state: GameState, now: number): Result {
  const s = advance(state, now);
  const g = midwinterGift(s, now);
  if (!g) return { ok: false, error: isMidwinter(now) ? "Today's gift is already open" : "The Midwinter festival is over" };
  const next = structuredClone(s), cap = analyze(next).storage;
  for (const [r, v] of Object.entries(g.bag) as [Resource, number][])
    next.resources[r] = r === "coins" ? next.resources[r] + v : Math.max(next.resources[r], Math.min(cap, next.resources[r] + v));
  next.reputation = (next.reputation ?? 0) + g.reputation;
  const y = midwinterYear(now)!;
  next.midwinter = { ...recordOf(next, y), gifts: g.n + 1, lastGift: dayOf(now, s) };
  return { ok: true, state: next };
}

/** Today's feast: food and firewood (and ale, once the town brews), scaled by Town Hall level. Null when none is due. */
export function feastOrder(s: GameState, now: number): { wants: ResourceBag; coins: number } | null {
  const y = midwinterYear(now);
  if (y === null || recordOf(s, y).lastFeast === dayOf(now, s)) return null;
  const th = analyze(s).townhallLevel;
  const wants: ResourceBag = { bread: 30 * th, wood: 50 * th };
  if (s.buildings.some((b) => b.type === "fishery" && b.level >= 1)) wants.fish = 15 * th;
  if (s.buildings.some((b) => b.type === "brewery" && b.level >= 1)) wants.ale = 8 * th;
  const value = Object.entries(wants).reduce((a, [r, v]) => a + (v as number) * (ORDER_VALUE[r as Resource] ?? 1), 0);
  return { wants, coins: Math.round(value * FEAST_PAY) };
}

export function sendFeast(state: GameState, now: number): Result {
  const s = advance(state, now);
  const f = feastOrder(s, now);
  if (!f) return { ok: false, error: isMidwinter(now) ? "Today's feast is already sent" : "The Midwinter festival is over" };
  if (!canAfford(s.resources, f.wants)) return { ok: false, error: "Not enough for the feast" };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(f.wants) as [Resource, number][]) next.resources[r] -= v;
  next.resources.coins += f.coins;
  next.reputation = (next.reputation ?? 0) + FEAST_REPUTATION;
  next.festivalUntil = Math.max(next.festivalUntil ?? 0, now) + FESTIVAL_MS / 2;
  const y = midwinterYear(now)!, m = recordOf(next, y);
  next.midwinter = { ...m, feasts: m.feasts + 1, lastFeast: dayOf(now, s) };
  chronicle(next, now, `The town sent its share to the Midwinter feast, and the hall rang with songs (${f.coins.toLocaleString("en")} coins).`);
  return { ok: true, state: next };
}

/** Whether the Midwinter Tree may go up now (winter, or the festival). */
export const midwinterTreeAllowed = (winter: boolean, now: number) => winter || isMidwinter(now);

/** Days left in the festival, counting today (0 outside it). */
export const midwinterDaysLeft = (now: number) => { const e = midwinterEdge(now); return e.open ? Math.ceil((e.at - now) / DAY_MS) : 0; };

