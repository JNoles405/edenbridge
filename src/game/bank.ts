// The town bank. It lends coins for something big, sized by what the town earns,
// and takes them back in four daily payments; a missed payment costs reputation
// and a charge, and is asked for again. A town that owes nothing can put coins
// away for a few days at a little interest, where no bandit can reach them. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { DAY_MS } from "./daily";
import { advance, analyze, netRates, type Analysis, type GameState } from "./sim";

const HOUR = 3_600_000;
export type LoanId = "small" | "fair" | "grand";
/** `hours` of the town's coins, and what the bank wants on top. */
export const LOANS: Record<LoanId, { name: string; hours: number; rate: number; level: number }> = {
  small: { name: "A small loan", hours: 3, rate: 0.08, level: 1 },
  fair: { name: "A fair loan", hours: 8, rate: 0.12, level: 1 },
  grand: { name: "A grand loan", hours: 18, rate: 0.16, level: 4 },
};
export const LOAN_IDS = Object.keys(LOANS) as LoanId[];
export const LOAN_PARTS = 4;
/** Each level of the bank above the first lends and keeps this much more. */
export const BANK_LEVEL = 0.05;
/** A missed payment: reputation lost, the charge on it, and when the clerk calls again. */
export const MISSED = { reputation: 3, charge: 0.1, again: 8 * HOUR };

export type NestId = "day" | "three" | "week";
export const NESTS: Record<NestId, { name: string; days: number; rate: number }> = {
  day: { name: "One day", days: 1, rate: 0.02 },
  three: { name: "Three days", days: 3, rate: 0.08 },
  week: { name: "A week", days: 7, rate: 0.22 },
};
export const NEST_IDS = Object.keys(NESTS) as NestId[];
/** The most the bank will keep: this many hours of the town's coins. */
export const NEST_HOURS = 24;

export interface Loan { id: LoanId; coins: number; /** Each of the payments. */ part: number; left: number; due: number; missed: number; /** Charges for missed payments, added to the next one. */ fee: number }
export interface Nest { id: NestId; coins: number; pays: number; at: number }
export interface Bank { loan?: Loan; nest?: Nest; /** Loans paid back in full. */ cleared: number }
export const bankOf = (s: GameState): Bank => s.bank ?? { cleared: 0 };

/** A bank with a clerk at the counter, or null. */
export const bankOpen = (s: GameState, a: Analysis) => s.buildings.find((b) => b.type === "bank" && a.reports.get(b.id)?.active && (b.workers ?? 0) > 0 && !b.fire && !b.flood && !b.strike) ?? null;
const neat = (n: number) => { const p = 10 ** Math.max(1, Math.floor(Math.log10(Math.max(10, n))) - 1); return Math.round(n / p) * p; };
/** Coins an hour the bank counts on: what comes in, and never less than a town of this size should make. */
export const earns = (s: GameState, a: Analysis) => Math.max(120 * a.townhallLevel, netRates(s, a).coins);
const grown = (s: GameState) => 1 + BANK_LEVEL * ((s.buildings.find((b) => b.type === "bank")?.level ?? 1) - 1);

export function loanOffer(s: GameState, a: Analysis, id: LoanId) {
  const l = LOANS[id], coins = neat(earns(s, a) * l.hours * grown(s));
  return { coins, part: Math.ceil((coins * (1 + l.rate)) / LOAN_PARTS) };
}
export const nestMost = (s: GameState, a: Analysis) => neat(earns(s, a) * NEST_HOURS * grown(s));
/** What clears the loan today: the coins still owed without the interest of the days to come. */
export const clearFor = (l: Loan) => Math.min(l.part * l.left, Math.ceil((l.coins / LOAN_PARTS) * l.left + (l.part - l.coins / LOAN_PARTS))) + l.fee;

const shut = (s: GameState, a: Analysis) => (s.challenge ? "Go back to your own town first" : !bankOpen(s, a) ? "The bank needs a road to the Town Hall and a clerk" : null);
export function loanBlocker(s: GameState, a: Analysis, id: LoanId): string | null {
  const why = shut(s, a);
  if (why) return why;
  if (bankOf(s).loan) return "Pay back the first loan first";
  if (bankOf(s).nest) return "Take your savings out first";
  if ((s.buildings.find((b) => b.type === "bank")?.level ?? 0) < LOANS[id].level) return `The bank must be level ${LOANS[id].level}`;
  return null;
}

export function takeLoan(state: GameState, id: LoanId, now: number): Result {
  const s = advance(state, now), a = analyze(s), why = loanBlocker(s, a, id);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), o = loanOffer(s, a, id);
  next.resources.coins += o.coins;
  next.bank = { ...bankOf(s), loan: { id, coins: o.coins, part: o.part, left: LOAN_PARTS, due: now + DAY_MS, missed: 0, fee: 0 } };
  chronicle(next, now, `The town borrowed ${o.coins.toLocaleString("en")} coins from the bank.`);
  return { ok: true, state: next };
}

/** Pay the whole loan off early. */
export function clearLoan(state: GameState, now: number): Result {
  const s = advance(state, now), l = bankOf(s).loan;
  if (!l) return { ok: false, error: "The town owes nothing" };
  if (s.resources.coins < clearFor(l)) return { ok: false, error: "Not enough coins to clear the loan" };
  const next = structuredClone(s);
  next.resources.coins -= clearFor(l);
  cleared(next, now);
  return { ok: true, state: next };
}
function cleared(s: GameState, t: number) {
  const never = s.bank!.loan!.missed === 0;
  s.bank!.cleared++;
  delete s.bank!.loan;
  if (never) s.reputation = (s.reputation ?? 0) + 1;
  chronicle(s, t, `The bank's loan was paid back in full${never ? ", every payment on the day" : ""}.`);
}

export function nestBlocker(s: GameState, a: Analysis, coins: number): string | null {
  const why = shut(s, a);
  if (why) return why;
  if (bankOf(s).nest) return "The bank is keeping coins for you already";
  if (bankOf(s).loan) return "Pay back the loan first";
  if (!Number.isInteger(coins) || coins < 100) return "At least 100 coins";
  if (coins > nestMost(s, a)) return `The bank will keep ${nestMost(s, a).toLocaleString("en")} coins at most`;
  if (coins > s.resources.coins) return "Not enough coins";
  return null;
}
export function putAway(state: GameState, id: NestId, coins: number, now: number): Result {
  const s = advance(state, now), why = nestBlocker(s, analyze(s), coins);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), n = NESTS[id];
  next.resources.coins -= coins;
  next.bank = { ...bankOf(s), nest: { id, coins, pays: Math.floor(coins * (1 + n.rate)), at: now + n.days * DAY_MS } };
  return { ok: true, state: next };
}
/** Take savings out: with the interest when the time is up, without it before. */
export function takeOut(state: GameState, now: number): Result {
  const s = advance(state, now), n = bankOf(s).nest;
  if (!n) return { ok: false, error: "The bank keeps nothing for you" };
  const next = structuredClone(s);
  next.resources.coins += now >= n.at ? n.pays : n.coins;
  delete next.bank!.nest;
  return { ok: true, state: next };
}

export const nextBank = (s: GameState, t: number) => { const d = s.bank?.loan?.due; return d && d > t ? d : Infinity; };
/** The clerk calls for a payment. Mutates `s`. */
export function resolveBank(s: GameState, t: number) {
  const l = s.bank?.loan;
  if (!l || l.due > t) return;
  const want = l.part + l.fee;
  if (s.resources.coins >= want) {
    s.resources.coins -= want;
    l.left--;
    l.fee = 0;
    if (l.left <= 0) return cleared(s, t);
    l.due += DAY_MS;
    return;
  }
  l.missed++;
  l.fee += Math.ceil(l.part * MISSED.charge);
  l.due += MISSED.again;
  s.reputation = Math.max(0, (s.reputation ?? 0) - MISSED.reputation);
  chronicle(s, t, "The town could not pay the bank, and people talked about it.");
}

/** Something at the bank wants the mayor: savings are ready, or a payment is near and the treasury is short. */
export function bankCalls(s: GameState, t: number): "ready" | "short" | null {
  const { loan, nest } = bankOf(s);
  if (nest && t >= nest.at) return "ready";
  return loan && loan.due - t < 6 * HOUR && s.resources.coins < loan.part + loan.fee ? "short" : null;
}
