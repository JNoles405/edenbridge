// The smuggler's night market. After dark (on the same 24-minute day as the
// sky), from Town Hall 2, a smuggler offers three lots of goods at well under
// their worth. Each lot can be bought once a night. The risk: the town watch
// may catch the deal. Then the goods are seized, the price is lost, and the
// town's good name suffers. The odds are shown before buying, and rise with
// every deal struck in the same night. Pure: time comes in as `now`.

import { ORDER_VALUE, type Resource } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { roll } from "./fire";
import { advance, analyze, type GameState } from "./sim";

/** One day and night lasts this long, the same clock the sky uses (render/daylight.ts). */
export const NIGHT_DAY_MS = 24 * 60 * 1000;
/** The day's phase is offset so a fresh town opens mid-morning (as daylight.ts does). */
export const PHASE_OFFSET = 0.18;
/** The market is open between these phases of the day: dusk to just before dawn. */
export const NIGHT_FROM = 0.72, NIGHT_TO = 0.98;
export const SMUGGLER_TOWNHALL = 2;
/** Goods sell at this share of their worth. */
export const SMUGGLE_DISCOUNT = 0.45;
/** Chance the watch catches a deal, plus this much more for each deal already struck tonight. */
export const CATCH_BASE = 0.12, CATCH_STEP = 0.08;
/** Reputation lost when a deal is caught. */
export const CAUGHT_REPUTATION = 3;

const GOODS: Resource[] = ["planks", "stone", "tools", "cloth", "ale", "iron", "glass", "books", "wool", "bread"];

const phaseAt = (t: number) => (((t / NIGHT_DAY_MS + PHASE_OFFSET) % 1) + 1) % 1;
/** Whether it is night at `t`. */
export const isNight = (t: number) => { const p = phaseAt(t); return p >= NIGHT_FROM && p < NIGHT_TO; };
/** Which night it is (nights are counted from the epoch; night k begins on day k). */
export const nightIndex = (t: number) => Math.floor(t / NIGHT_DAY_MS + PHASE_OFFSET - NIGHT_FROM);
/** When tonight's market closes, or the next one opens. */
export function nightEdge(t: number) {
  const day = Math.floor(t / NIGHT_DAY_MS + PHASE_OFFSET);
  const at = (ph: number, d: number) => (d + ph - PHASE_OFFSET) * NIGHT_DAY_MS;
  if (isNight(t)) return { open: true, at: at(NIGHT_TO, phaseAt(t) >= NIGHT_FROM ? day : day - 1) };
  const next = at(NIGHT_FROM, day);
  return { open: false, at: next > t ? next : at(NIGHT_FROM, day + 1) };
}

export interface Lot { res: Resource; amount: number; price: number }

const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;

/** Tonight's three lots. */
export function nightLots(s: GameState, t: number): Lot[] {
  const n = nightIndex(t), th = thOf(s);
  const picks: Resource[] = [];
  for (let k = 0; picks.length < 3 && k < 30; k++) {
    const g = GOODS[Math.floor(roll(s.seed, n, 71, k) * GOODS.length)];
    if (!picks.includes(g)) picks.push(g);
  }
  return picks.map((res, k) => {
    const value = ORDER_VALUE[res] ?? 1;
    // About 150 coins' worth per Town Hall level, in round lots.
    const amount = Math.max(5, Math.round((150 * th) / value / 5) * 5);
    return { res, amount, price: Math.max(1, Math.round(amount * value * SMUGGLE_DISCOUNT * (0.9 + 0.2 * roll(s.seed, n, 73, k)))) };
  });
}

/** Deals already struck tonight. */
export const dealsTonight = (s: GameState, t: number) => (s.smuggler?.night === nightIndex(t) ? s.smuggler.bought : []);
/** The chance the next deal tonight is caught. */
export const catchChance = (s: GameState, t: number) => Math.min(0.9, CATCH_BASE + CATCH_STEP * dealsTonight(s, t).length);

export function smuggleBlocker(s: GameState, i: number, t: number): string | null {
  if (thOf(s) < SMUGGLER_TOWNHALL) return `The smuggler comes from Town Hall ${SMUGGLER_TOWNHALL}`;
  if (!isNight(t)) return "The night market opens after dark";
  const lot = nightLots(s, t)[i];
  if (!lot) return "No such lot";
  if (dealsTonight(s, t).includes(i)) return "Already bought tonight";
  if (!canAfford(s.resources, { coins: lot.price })) return "Not enough coins";
  if (s.resources[lot.res] >= analyze(s).storage - 0.5) return "No room in storage for the goods";
  return null;
}

/** Buy lot `i` from the smuggler. The result's state records whether the watch caught it (`lastSmuggle`). */
export function buySmuggled(state: GameState, i: number, now: number): Result {
  const s = advance(state, now);
  const why = smuggleBlocker(s, i, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const lot = nightLots(next, now)[i], n = nightIndex(now);
  const done = dealsTonight(next, now);
  const caught = roll(next.seed, n, 79, done.length, i) < catchChance(next, now);
  next.resources.coins -= lot.price;
  if (caught) {
    next.reputation = Math.max(0, (next.reputation ?? 0) - CAUGHT_REPUTATION);
    chronicle(next, now, `The watch caught a night deal with the smuggler: the ${lot.res} were seized and the town's name suffered.`);
  } else {
    const cap = analyze(next).storage;
    next.resources[lot.res] = Math.max(next.resources[lot.res], Math.min(cap, next.resources[lot.res] + lot.amount));
  }
  next.smuggler = { night: n, bought: [...done, i] };
  next.lastSmuggle = { at: now, caught, res: lot.res, amount: lot.amount };
  return { ok: true, state: next };
}
