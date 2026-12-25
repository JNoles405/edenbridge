// The rival's challenge: once a season a neighbouring lord bets the town cannot
// do something before the season is out. Take the bet and the loser pays; turn
// it down and nobody minds. Progress counts from the moment the bet is taken,
// and it is won the moment the thing is done. Pure.

import { neighbourTowns } from "./bridges";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { foundInAll } from "./finds";
import type { GoalShow } from "./goals";
import { seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type GameState } from "./sim";
import { metrics } from "./weekly";

export const WAGER_TOWNHALL = 3;
/** Coins staked for each Town Hall level. */
export const WAGER_STAKE = 150;
export const WAGER_REPUTATION = 2;
/** With less of the season left than this, the bet runs to the end of the next one. */
export const WAGER_LEAST_MS = 75 * 60_000;

export type WagerKind = "orders" | "levels" | "favours" | "finds" | "people";
export interface Wager {
  /** When the season it belongs to began: one bet a season. */
  season: number;
  town: number;
  kind: WagerKind;
  add: number;
  /** Where the count stood when the bet was taken. */
  from: number;
  until: number;
  stake: number;
  state: "offered" | "on" | "won" | "lost" | "refused";
  /** How it ended has been read; until then no new bet is made. */
  read?: boolean;
}
export interface WagerTally { won: number; lost: number }

const KINDS: Record<WagerKind, { count: (s: GameState, a: Analysis) => number; add: (s: GameState, a: Analysis) => number; open: (s: GameState) => boolean; task: (n: number) => string; taunt: string; show?: GoalShow }> = {
  orders: { count: (s) => s.filled ?? 0, add: () => 4, open: () => true, task: (n) => `Deliver ${n} orders`, taunt: "Your carts could not find their way out of a barn.", show: { panel: "orders" } },
  levels: { count: (s) => metrics(s).levels, add: () => 5, open: () => true, task: (n) => `Raise buildings by ${n} levels in all`, taunt: "I hear your builders are still looking for the ladder." },
  favours: { count: (s) => s.favours?.done ?? 0, add: () => 3, open: (s) => !!s.favours, task: (n) => `Do ${n} favours for the neighbours`, taunt: "I am told your own people do not dare to ask you for an egg.", show: { panel: "favours" } },
  finds: { count: (s) => foundInAll(s), add: () => 4, open: (s) => !!s.finds, task: (n) => `Pick up ${n} finds about the town`, taunt: "You would walk past a gold piece if it lay on your own doorstep.", show: { panel: "finds" } },
  people: { count: (_s, a) => a.residents, add: (_s, a) => Math.max(6, Math.round(a.residents * 0.08)), open: () => true, task: (n) => `Bring in ${n} more residents`, taunt: "Nobody would move to your town. I have asked them.", show: { build: "house" } },
};
const LORDS = ["Lady Maud", "Lord Osric", "Lady Isolde", "Lord Bertram", "Lady Rosamund", "Lord Godwin"];

/** The neighbour who will not leave it alone. */
export function wagerRival(s: GameState, town = neighbourTowns(s.seed)[0]?.id ?? 1) {
  const t = neighbourTowns(s.seed).find((n) => n.id === town);
  return { lord: LORDS[Math.floor(roll(s.seed, town, 8301) * LORDS.length)], town: t?.name ?? "Ashford" };
}
export const wagerProgress = (s: GameState, a: Analysis, w: Wager): [number, number] => [w.state === "offered" ? 0 : Math.max(0, Math.min(w.add, KINDS[w.kind].count(s, a) - w.from)), w.add];
export function wagerText(s: GameState, w: Wager) {
  const k = KINDS[w.kind], who = wagerRival(s, w.town);
  return { ...who, name: `${who.lord} of ${who.town}`, taunt: k.taunt, task: k.task(w.add), show: k.show };
}

const endOf = (s: GameState, now: number) => {
  const z = seasonAt(s, now);
  return z.endsAt - now >= WAGER_LEAST_MS ? z.endsAt : seasonAt(s, z.endsAt + 1).endsAt;
};

/** Settle the bet that is on, and make the season's offer. Called at the end of advance(). Mutates `s`. */
export function resolveWager(s: GameState, now: number) {
  if (s.challenge) return;
  const w = s.wager;
  if (w?.state === "on") {
    const [have, want] = wagerProgress(s, analyze(s), w), t = wagerText(s, w);
    if (have < want && now < w.until) return;
    const tally = (s.wagers ??= { won: 0, lost: 0 });
    if (have >= want) {
      w.state = "won";
      tally.won++;
      s.resources.coins += w.stake;
      s.reputation = (s.reputation ?? 0) + WAGER_REPUTATION;
      chronicle(s, now, `The wager with ${t.name} was won, and ${w.stake.toLocaleString("en")} coins came over the hill with a very short letter.`);
    } else {
      w.state = "lost";
      tally.lost++;
      s.resources.coins = Math.max(0, s.resources.coins - w.stake);
      chronicle(s, now, `The wager with ${t.name} was lost. ${w.stake.toLocaleString("en")} coins went over the hill.`);
    }
    return;
  }
  const z = seasonAt(s, now);
  if (w && (w.season >= z.startsAt || ((w.state === "won" || w.state === "lost") && !w.read))) return;
  const a = analyze(s);
  if (a.townhallLevel < WAGER_TOWNHALL) return;
  const n = Math.round(z.startsAt / 60_000) % 1e6, towns = neighbourTowns(s.seed);
  const open = (Object.keys(KINDS) as WagerKind[]).filter((k) => KINDS[k].open(s) && k !== w?.kind);
  const kind = open[Math.floor(roll(s.seed, n, 8303) * open.length)];
  s.wager = { season: z.startsAt, town: towns[0]?.id ?? 1, kind, add: KINDS[kind].add(s, a), from: 0, until: 0, stake: WAGER_STAKE * a.townhallLevel, state: "offered" };
}

/** When the bet would end if it were taken now. */
export const wagerEnds = (s: GameState, now: number) => (s.wager?.state === "on" ? s.wager.until : endOf(s, now));

/** Take the season's bet or turn it down; or, once it is settled, put the letter away. */
export function answerWager(state: GameState, take: boolean, now: number): Result {
  const s = advance(state, now), w = s.wager;
  if (w && !w.read && (w.state === "won" || w.state === "lost")) {
    const next = structuredClone(s);
    next.wager!.read = true;
    return { ok: true, state: next };
  }
  if (w?.state !== "offered") return { ok: false, error: "There is no wager to answer" };
  if (take && s.resources.coins < w.stake) return { ok: false, error: `You need ${w.stake.toLocaleString("en")} coins to cover the stake` };
  const next = structuredClone(s), v = next.wager!;
  if (!take) v.state = "refused";
  else { v.state = "on"; v.from = KINDS[v.kind].count(s, analyze(s)); v.until = endOf(s, now); }
  return { ok: true, state: next };
}
