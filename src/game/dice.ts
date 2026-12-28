// Dice at the tavern: three cups, three dice under each, and nobody shows
// theirs. Say how many of one face you think there are under all the cups; the
// next one says more, or says "I don't believe you", and every cup is lifted.
// Whoever was wrong loses a die. The last with a die in the cup wins.
//
// The regulars are villagers, the same six for years, and each has a habit that
// comes out when they name a face they have none of. It is not certain, but it is
// often enough to be worth writing down, and the notebook does that. Pure.

import type { Result } from "./commands";
import { isHome } from "./config";
import { dayOf } from "./daily";
import { draw, householdOf } from "./families";
import { contentmentOf } from "./mood";
import { advance, analyze, type GameState } from "./sim";

export const DICE_TOWNHALL = 3;
export const DICE_EACH = 3;
/** Games a day that are played for money. After that it is for the pleasure of it. */
export const DICE_A_DAY = 3;
export const DICE_WIN = 45, DICE_LOSE = 8;
const REGULARS = 6;

/** Things people do with their hands and faces while they name a number. */
export const HABITS = ["hums a little tune", "looks at the ceiling", "taps the cup twice", "strokes their chin", "smiles at you", "takes a long sip", "straightens their collar", "scratches an ear"] as const;

export interface Regular { key: number; name: string; surname: string }
export interface DiceBid { who: number; count: number; face: number }
export interface DiceSaid extends DiceBid { /** What they did as they said it: a number in HABITS. You do nothing. */ habit?: number }
export interface DiceEnd { /** Who would not believe it, and who had said it. */ caller: number; bid: DiceBid; /** How many there were. */ there: number; loser: number }
export interface DiceGame {
  n: number;
  foes: [Regular, Regular];
  /** You first, then the two of them. */
  cups: number[][];
  turn: number;
  round: number;
  said: DiceSaid[];
  /** The cups are up: what came of it. */
  end?: DiceEnd;
  over?: "won" | "lost";
  /** Not one of the day's games for money. */
  free?: boolean;
}
/** For each regular, by habit: how often they had none of the face they named, and how often they had some. */
export type DiceNotes = Record<number, Record<number, [number, number]>>;
export interface Dice { day: number; plays: number; played: number; won: number; live?: DiceGame; notes: DiceNotes; /** Games with other players (duel.ts). */ friends?: { played: number; won: number; /** Prizes taken today. */ day?: number; today?: number } }
export const NEW_DICE: Dice = { day: 0, plays: 0, played: 0, won: 0, notes: {} };
export const diceOf = (s: Pick<GameState, "dice">): Dice => s.dice ?? NEW_DICE;
export const diceLeft = (s: GameState, now: number) => DICE_A_DAY - (s.dice?.day === dayOf(now, s) ? s.dice.plays : 0);
export const dicePrize = (th: number, won: boolean) => (won ? DICE_WIN : DICE_LOSE) * th;

/** The six who are always there. */
export function regulars(s: GameState, now: number): Regular[] {
  const all: (Regular & { d: number })[] = [];
  for (const b of s.buildings) if (isHome(b.type) && b.level >= 1) {
    const fam = householdOf(s, b, now);
    fam.members.forEach((m, j) => { if (m.stage !== "child") all.push({ key: b.id * 16 + j, name: m.name, surname: fam.surname, d: draw(s.seed, b.id * 16 + j, 8101) }); });
  }
  const out: Regular[] = [];
  for (const { key, name, surname } of all.sort((a, b) => a.d - b.d)) if (out.length < REGULARS && !out.some((r) => r.name === name)) out.push({ key, name, surname });
  return out;
}
export function diceBlocker(s: GameState, now: number): string | null {
  if (s.challenge) return "Not in this town";
  if (analyze(s).townhallLevel < DICE_TOWNHALL) return `Needs Town Hall ${DICE_TOWNHALL}`;
  if (!s.buildings.some((b) => b.type === "tavern" && b.level >= 1)) return "Needs a tavern";
  return regulars(s, now).length < 2 ? "Nobody is in yet: the town needs a few grown-ups with homes" : null;
}

/** What each of them does when they have none, and when they have some. */
export function habitsOf(seed: number, key: number): { none: number; some: number } {
  const none = Math.floor(draw(seed, key, 8111) * HABITS.length), some = (none + 1 + Math.floor(draw(seed, key, 8117) * (HABITS.length - 1))) % HABITS.length;
  return { none, some };
}
/** How often the habit is the true one. */
export const TELL = 0.8;
function habitNow(seed: number, key: number, has: boolean, r: number, r2: number): number {
  const h = habitsOf(seed, key);
  if (r < TELL) return has ? h.some : h.none;
  return r2 < 0.4 ? (has ? h.none : h.some) : Math.floor(r2 * 997) % HABITS.length;
}

const total = (g: DiceGame) => g.cups.reduce((n, c) => n + c.length, 0);
export const thereAre = (cups: number[][], face: number) => cups.flat().filter((d) => d === face).length;
/** Higher than the last: more dice, or as many of a higher face. */
export const higher = (was: Pick<DiceBid, "count" | "face"> | undefined, count: number, face: number) => !was || count > was.count || (count === was.count && face > was.face);
export const lastBid = (g: DiceGame): DiceSaid | undefined => g.said.at(-1);
/** The chance of `need` or more of one face among `n` dice nobody can see. */
export function chance(n: number, need: number): number {
  if (need <= 0) return 1;
  let p = 0, c = 1;
  for (let k = 0; k <= n; k++) { if (k >= need) p += c * (1 / 6) ** k * (5 / 6) ** (n - k); c = (c * (n - k)) / (k + 1); }
  return p;
}

/** What somebody with these dice does: a bid, or null for "I don't believe you". `nerve` 0 to 1: how readily they make things up. */
export function decide(mine: number[], all: number, was: DiceBid | undefined, nerve: number, r: (k: number) => number): { count: number; face: number } | null {
  const own = (f: number) => mine.filter((d) => d === f).length, odds = (count: number, f: number) => chance(all - mine.length, count - own(f));
  const could: { count: number; face: number; p: number }[] = [];
  for (let f = 1; f <= 6; f++) for (let c = 1; c <= all; c++) if (higher(was, c, f)) { could.push({ count: c, face: f, p: odds(c, f) }); break; }
  const now = was ? odds(was.count, was.face) : 1, best = could.reduce((a, b) => (b.p + r(b.face) * 0.05 > a.p + r(a.face) * 0.05 ? b : a), { count: 0, face: 0, p: -1 });
  if (best.p < 0 || (was && now < 0.18 + 0.2 * (1 - nerve)) || (was && 1 - now > best.p)) return null;
  // Now and then something out of thin air, to keep people guessing.
  const wild = could.filter((x) => own(x.face) === 0 && x.p > 0.2);
  return wild.length && r(9) < 0.18 + 0.3 * nerve ? wild[Math.floor(r(10) * wild.length)] : best;
}

const inPlay = (g: DiceGame, i: number) => g.cups[i].length > 0;
const nextUp = (g: DiceGame, i: number) => { let j = i; do j = (j + 1) % 3; while (!inPlay(g, j)); return j; };
function deal(s: GameState, g: DiceGame, sizes: number[]) {
  g.cups = sizes.map((n, i) => Array.from({ length: n }, (_, k) => 1 + Math.floor(draw(s.seed, g.n, g.round, i * 10 + k, 8123) * 6)).sort((a, b) => a - b));
}
/** Every cup up: who was wrong, and what the notebook learns. */
function lift(s: GameState, g: DiceGame, caller: number) {
  const bid = lastBid(g)!, there = thereAre(g.cups, bid.face), loser = there >= bid.count ? caller : bid.who, notes = s.dice!.notes;
  g.end = { caller, bid: { who: bid.who, count: bid.count, face: bid.face }, there, loser };
  for (const b of g.said) if (b.who && b.habit !== undefined) {
    const row = ((notes[g.foes[b.who - 1].key] ??= {})[b.habit] ??= [0, 0]);
    row[g.cups[b.who].includes(b.face) ? 1 : 0]++;
  }
}
/** The others have their turns, until it is yours or the cups go up. */
function others(s: GameState, g: DiceGame) {
  while (g.turn !== 0 && !g.end) {
    const i = g.turn, foe = g.foes[i - 1], step = g.said.length, r = (k: number) => draw(s.seed, g.n * 100 + g.round, step * 31 + k, i, 8161);
    const d = decide(g.cups[i], total(g), lastBid(g), draw(s.seed, foe.key, 8167), r);
    if (!d) { lift(s, g, i); return; }
    g.said.push({ who: i, ...d, habit: habitNow(s.seed, foe.key, g.cups[i].includes(d.face), r(11), r(12)) });
    g.turn = nextUp(g, i);
  }
}

const begin = (state: GameState, now: number) => { const s = structuredClone(advance(state, now)); s.dice ??= structuredClone(NEW_DICE); return { s, k: s.dice }; };

export function sitDice(state: GameState, now: number): Result {
  const { s, k } = begin(state, now), why = diceBlocker(s, now), day = dayOf(now, s);
  if (why) return { ok: false, error: why };
  if (k.live && !k.live.over) return { ok: false, error: "You have a game going" };
  if (k.day !== day) { k.day = day; k.plays = 0; }
  const n = k.played, who = regulars(s, now).map((x, i) => ({ x, d: draw(s.seed, n, i, 8171) })).sort((a, b) => a.d - b.d).map((o) => o.x), free = k.plays >= DICE_A_DAY;
  k.played++;
  if (!free) k.plays++;
  const g: DiceGame = { n, foes: [who[0], who[1]], cups: [], turn: 0, round: 0, said: [], ...(free ? { free } : {}) };
  deal(s, g, [DICE_EACH, DICE_EACH, DICE_EACH]);
  k.live = g;
  return { ok: true, state: s };
}

export function bidDice(state: GameState, count: number, face: number, now: number): Result {
  const { s, k } = begin(state, now), g = k.live;
  if (!g || g.over) return { ok: false, error: "You are not at the table" };
  if (g.end) return { ok: false, error: "The cups are up: shake again first" };
  if (!Number.isInteger(count) || !Number.isInteger(face) || face < 1 || face > 6 || count < 1 || count > total(g)) return { ok: false, error: "There are not that many dice" };
  if (!higher(lastBid(g), count, face)) return { ok: false, error: "Say more dice, or as many of a higher face" };
  g.said.push({ who: 0, count, face });
  g.turn = nextUp(g, 0);
  others(s, g);
  return { ok: true, state: s };
}
export function callDice(state: GameState, now: number): Result {
  const { s, k } = begin(state, now), g = k.live;
  if (!g || g.over || g.end) return { ok: false, error: "There is nothing to doubt" };
  if (!g.said.length) return { ok: false, error: "Nobody has said anything yet" };
  lift(s, g, 0);
  return { ok: true, state: s };
}
/** A die less for whoever was wrong, and shake again; or the game is over. */
export function shakeDice(state: GameState, now: number): Result & { won?: boolean; coins?: number } {
  const { s, k } = begin(state, now), g = k.live;
  if (!g?.end || g.over) return { ok: false, error: "The cups are still down" };
  const { loser } = g.end, sizes = g.cups.map((c, i) => c.length - (i === loser ? 1 : 0)), lost = !sizes[0], won = !sizes[1] && !sizes[2];
  delete g.end;
  g.said = [];
  if (lost || won) {
    const coins = g.free ? 0 : dicePrize(analyze(s).townhallLevel, won);
    g.over = won ? "won" : "lost";
    g.cups = sizes.map((n) => Array<number>(n).fill(1));
    if (won) { k.won++; if (!g.free) s.contentment = Math.min(100, contentmentOf(s) + 1); }
    s.resources.coins += coins;
    return { ok: true, state: s, won, coins };
  }
  g.round++;
  deal(s, g, sizes);
  // Whoever was wrong begins; if that was their last die, the one after them.
  g.turn = sizes[loser] ? loser : nextUp(g, loser);
  others(s, g);
  return { ok: true, state: s };
}

/** What the notebook says of a habit: how often it went with having none. Null until it has been seen. */
export function noted(s: Pick<GameState, "dice">, key: number, habit: number | undefined): { none: number; seen: number } | null {
  const row = habit === undefined ? undefined : diceOf(s).notes[key]?.[habit];
  return row ? { none: row[0], seen: row[0] + row[1] } : null;
}
