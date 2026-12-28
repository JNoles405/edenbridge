// Dice between two players (the tavern's rules, dice.ts): three dice each, and
// each has their turn when they are in the town. Nobody has to shake the cups
// again: a doubt lifts them, the loser gives up a die, and the next round lies
// ready, with the last one kept for the other to see. The dice are thrown and
// held by the server (server/duel.ts). Pure.

import type { Result } from "./commands";
import { DICE_EACH, HABITS, NEW_DICE, higher, thereAre, type DiceBid, type DiceEnd } from "./dice";
import { dayOf } from "./daily";
import { advance, analyze, type GameState } from "./sim";

export type DuelSeat = 0 | 1;
export interface DuelSaid extends DiceBid { who: DuelSeat; /** What they chose to do as they said it: a number in HABITS. */ habit?: number }
export interface DuelRound { cups: [number[], number[]]; said: DuelSaid[]; end: DiceEnd }
export interface Duel { cups: [number[], number[]]; turn: DuelSeat; round: number; said: DuelSaid[]; /** The round before, cups up. */ last?: DuelRound; over?: { won: DuelSeat; /** The other never came back. */ left?: true } }
/** What one of the two may see. They are always 0 to themselves. */
export interface DuelView { mine: number[]; theirs: number; myTurn: boolean; round: number; said: DuelSaid[]; last?: DuelRound; over?: { won: boolean; left?: true } }

/** Games one player may have going, and may sit down to in a day. */
export const DUEL_TABLES = 3, DUELS_A_DAY = 6;
/** More prizes in a day than anybody can have waiting: only a script asks for so many. */
export const DUEL_PRIZES_A_DAY = 30;
/** After this long without a word the other may take the game. */
export const DUEL_REST_MS = 2 * 86_400_000;
export const DUEL_WIN = 60, DUEL_LOSE = 20;
export const duelPrize = (th: number, won: boolean) => (won ? DUEL_WIN : DUEL_LOSE) * Math.max(1, th);

type Roll = () => number;
const cup = (n: number, roll: Roll) => Array.from({ length: n }, () => 1 + Math.floor(roll() * 6)).sort((a, b) => a - b);
/** `roll` gives numbers from 0 up to 1. */
export const newDuel = (first: DuelSeat, roll: Roll): Duel => ({ cups: [cup(DICE_EACH, roll), cup(DICE_EACH, roll)], turn: first, round: 0, said: [] });
export const duelDice = (d: Duel) => d.cups[0].length + d.cups[1].length;

export function duelBid(d: Duel, seat: DuelSeat, count: number, face: number, habit?: number): Duel | string {
  if (d.over) return "That game is over";
  if (d.turn !== seat) return "It is their turn";
  if (!Number.isInteger(count) || !Number.isInteger(face) || face < 1 || face > 6 || count < 1 || count > duelDice(d)) return "There are not that many dice";
  if (!higher(d.said.at(-1), count, face)) return "Say more dice, or as many of a higher face";
  const h = Number.isInteger(habit) && habit! >= 0 && habit! < HABITS.length ? { habit } : {};
  return { ...d, turn: (1 - seat) as DuelSeat, said: [...d.said, { who: seat, count, face, ...h }] };
}
/** "I don't believe you": the cups go up, whoever was wrong loses a die and begins the next round. */
export function duelCall(d: Duel, seat: DuelSeat, roll: Roll): Duel | string {
  if (d.over) return "That game is over";
  if (d.turn !== seat) return "It is their turn";
  const bid = d.said.at(-1);
  if (!bid) return "Nobody has said anything yet";
  const there = thereAre(d.cups, bid.face), loser = (there >= bid.count ? seat : bid.who) as DuelSeat;
  const last: DuelRound = { cups: d.cups, said: d.said, end: { caller: seat, bid: { who: bid.who, count: bid.count, face: bid.face }, there, loser } };
  const n = d.cups.map((c, i) => c.length - (i === loser ? 1 : 0));
  if (!n[loser]) return { cups: [[], []], turn: loser, round: d.round + 1, said: [], last, over: { won: (1 - loser) as DuelSeat } };
  return { cups: [cup(n[0], roll), cup(n[1], roll)], turn: loser, round: d.round + 1, said: [], last };
}
/** Whether the other has kept this seat waiting too long. */
export const duelLeft = (d: Duel, seat: DuelSeat, movedAt: number, now: number) => !d.over && d.turn !== seat && now - movedAt >= DUEL_REST_MS;

const turned = (seat: DuelSeat, i: number) => (seat ? 1 - i : i) as DuelSeat;
export function duelView(d: Duel, seat: DuelSeat): DuelView {
  const said = (l: DuelSaid[]) => l.map((b) => ({ ...b, who: turned(seat, b.who) }));
  const last = d.last && { cups: [d.last.cups[seat], d.last.cups[1 - seat]] as [number[], number[]], said: said(d.last.said), end: { caller: turned(seat, d.last.end.caller), loser: turned(seat, d.last.end.loser), there: d.last.end.there, bid: { ...d.last.end.bid, who: turned(seat, d.last.end.bid.who) } } };
  return { mine: d.cups[seat], theirs: d.cups[1 - seat].length, myTurn: !d.over && d.turn === seat, round: d.round, said: said(d.said), ...(last ? { last } : {}), ...(d.over ? { over: { won: d.over.won === seat, ...(d.over.left ? { left: true as const } : {}) } } : {}) };
}

/** What a finished game is worth, given out once by the server. */
export function settleDuel(state: GameState, won: boolean, now: number): Result {
  const s = structuredClone(advance(state, now)), k = (s.dice ??= structuredClone(NEW_DICE));
  const day = dayOf(now, s), today = k.friends?.day === day ? (k.friends.today ?? 0) : 0;
  if (today >= DUEL_PRIZES_A_DAY) return { ok: false, error: "Nobody plays that many games in a day" };
  k.friends = { played: (k.friends?.played ?? 0) + 1, won: (k.friends?.won ?? 0) + (won ? 1 : 0), day, today: today + 1 };
  s.resources.coins += duelPrize(analyze(s).townhallLevel, won);
  return { ok: true, state: s };
}
