// The weekend contest: eight teams, three rounds, one a day from Friday to
// Sunday (UTC). A guild is one team, and so is a town with no guild. Seats
// nobody has taken are held by teams from the neighbouring valleys, so there is
// always somebody to beat, and a newcomer takes over one that is still in. What
// everybody scored decides the rest: the bracket is worked out, never stored
// (src/server/tour.ts keeps the scores). Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { nextDayIn } from "./daily";
import { roll } from "./fire";
import { PASTIMES, type PastimeId } from "./pastimes";
import { advance, type GameState } from "./sim";
import { weekEndsAt, weekOf } from "./weekly";

export type ContestId = "race" | "arrow" | "cook";
export const CONTESTS: Record<ContestId, { name: string; icon: string; game: PastimeId; cup: string; text: string }> = {
  race: { name: "The river race", icon: "🛶", game: "steer", cup: "The Golden Oar", text: "Bring the barge home with the most goods aboard and the fewest holes in her." },
  arrow: { name: "The archery match", icon: "🏹", game: "shoot", cup: "The Golden Arrow", text: "Five arrows each, and a wind that takes no sides." },
  cook: { name: "The great cook-off", icon: "🍲", game: "cook", cup: "The Golden Ladle", text: "As many good dishes as you can send out before the candle burns down." },
};
export const CONTEST_IDS = Object.keys(CONTESTS) as ContestId[];
export const TOUR_ROUNDS = 3, TOUR_SEATS = 8, TOUR_TRIES = 3, TOUR_TOWNHALL = 2;
export const ROUND_NAMES = ["First round", "Semi-final", "Final"] as const;
const DAY = 24 * 3_600_000;

export const contestOf = (week: number): ContestId => CONTEST_IDS[((week % CONTEST_IDS.length) + CONTEST_IDS.length) % CONTEST_IDS.length];
/** The round being played now, or -1 on a weekday. */
export const roundAt = (now: number) => { const left = Math.floor((weekEndsAt(now) - now - 1) / DAY); return left < TOUR_ROUNDS ? TOUR_ROUNDS - 1 - left : -1; };
export const roundEndsAt = (now: number) => weekEndsAt(now) - (TOUR_ROUNDS - 1 - roundAt(now)) * DAY;
/** When this week's contest begins. */
export const tourStartsAt = (now: number) => weekEndsAt(now) - TOUR_ROUNDS * DAY;
/** Rounds of that week's contest which are over. */
export const roundsDone = (week: number, now: number) => (weekOf(now) > week ? TOUR_ROUNDS : Math.max(0, roundAt(now)));

/** A team in a seat. It plays from round `from`: before that the seat was a valley team's. */
export interface TourEntry { slot: number; team: string; name: string; from: number }
/** What each team has scored, round by round. */
export type TourScores = Record<string, number[]>;

const VALLEY = [
  "Reedham Rowers", "The Fell Foxes", "Saltmarsh Crew", "The Millstones", "Harrow Hounds", "Lantern Row", "The Kingfishers", "The Old Oaks",
  "Copper Kettles", "The Windward Nine", "Brackwater Eels", "The Tollkeepers", "Thistle Hill", "The Ferrymen", "Nettlecombe", "The Night Bakers",
];
export const valleyTeam = (week: number, slot: number) => VALLEY[(Math.floor(roll(3, week, 401) * VALLEY.length) + slot * 5) % VALLEY.length];
/** What a valley team scores: a little better each round, and in the final close to a gold. */
export function valleyScore(week: number, slot: number, round: number) {
  const [bronze, silver, gold] = PASTIMES[CONTESTS[contestOf(week)].game].marks, r = roll(5, week, slot * 4 + round);
  const [a, b] = [[bronze * 0.8, silver * 0.85], [silver * 0.7, (silver + gold) / 2], [silver, gold * 1.04]][round];
  return Math.round(a + (b - a) * r);
}
/** What a team is worth: its best member in full, and a tenth of each of the next four. */
export const teamScore = (bests: number[]) => { const [top = 0, ...rest] = [...bests].sort((a, b) => b - a); return top + Math.floor(rest.slice(0, 4).reduce((n, x) => n + x, 0) / 10); };

const seat = (entries: TourEntry[], slot: number) => entries.find((e) => e.slot === slot);
export function scoreIn(week: number, slot: number, round: number, entries: TourEntry[], scores: TourScores) {
  const e = seat(entries, slot);
  return e && round >= e.from ? scores[e.team]?.[round] ?? 0 : valleyScore(week, slot, round);
}
/** The seats still in at each stage: all eight, then four, two and the champion, as far as `done` rounds have settled it. */
export function bracket(week: number, group: number, entries: TourEntry[], scores: TourScores, done: number): number[][] {
  const out = [Array.from({ length: TOUR_SEATS }, (_, i) => group * TOUR_SEATS + i)];
  for (let r = 0; r < done; r++) {
    const next: number[] = [];
    for (let i = 0; i < out[r].length; i += 2) {
      const [a, b] = [out[r][i], out[r][i + 1]], x = scoreIn(week, a, r, entries, scores), y = scoreIn(week, b, r, entries, scores);
      // A draw goes to players over a valley team, and else to the upper seat.
      next.push(x !== y ? (x > y ? a : b) : !seat(entries, a) && seat(entries, b) ? b : a);
    }
    out.push(next);
  }
  return out;
}
export const groupOf = (slot: number) => Math.floor(slot / TOUR_SEATS);
/** Players are spread out, so that they meet late. */
const SPREAD = [0, 4, 2, 6, 1, 5, 3, 7];
/** The seat a new team gets in this round: one a valley team still holds. */
export function freeSlot(week: number, round: number, entries: TourEntry[], scores: TourScores): number {
  for (let g = 0; ; g++) {
    const rounds = bracket(week, g, entries, scores, round), free = SPREAD.map((i) => g * TOUR_SEATS + i).filter((s) => rounds[round].includes(s) && !seat(entries, s));
    // Against a valley team if there is one to meet.
    if (free.length) return free.find((s) => !seat(entries, metIn(rounds, s, round)!)) ?? free[0];
  }
}
/** Who a seat meets in a round, once that is known. */
export const metIn = (rounds: number[][], slot: number, round: number) => { const i = rounds[round]?.indexOf(slot) ?? -1; return i < 0 ? null : rounds[round][i ^ 1] ?? null; };
/** 1 the champion, 2 the other finalist, 3 out in the semi-final, 4 out in the first round. */
export function placeOf(week: number, slot: number, entries: TourEntry[], scores: TourScores) {
  const r = bracket(week, groupOf(slot), entries, scores, TOUR_ROUNDS);
  return r[3].includes(slot) ? 1 : r[2].includes(slot) ? 2 : r[1].includes(slot) ? 3 : 4;
}

/** For each level of the Town Hall in coins, and reputation, by place. */
export const TOUR_PRIZES = [{ coins: 400, reputation: 10 }, { coins: 250, reputation: 6 }, { coins: 150, reputation: 3 }, { coins: 60, reputation: 1 }] as const;

/** This town's part in one weekend. With an account the server keeps the scores and this is a copy, for the notices. */
export interface Tour { week: number; slot: number; from: number; best: number[]; tries: number[]; cloud?: boolean; /** Knocked out, as far as the server has said. */ out?: boolean }

export const ME = "me";
/** The bracket of a town that plays without an account: itself against the valleys. */
export const ownEntries = (s: GameState): { entries: TourEntry[]; scores: TourScores } =>
  (s.tour ? { entries: [{ slot: s.tour.slot, team: ME, name: s.name || "Your town", from: s.tour.from }], scores: { [ME]: s.tour.best } } : { entries: [], scores: {} });
export const cupsOf = (s: GameState, id: ContestId) => s.cups?.[id] ?? 0;

function award(s: GameState, week: number, place: number, now: number) {
  const c = CONTESTS[contestOf(week)], p = TOUR_PRIZES[place - 1], hall = Math.max(1, s.buildings.find((b) => b.type === "townhall")?.level ?? 1);
  s.resources.coins += p.coins * hall;
  s.reputation = (s.reputation ?? 0) + p.reputation;
  if (place === 1) {
    const id = contestOf(week);
    s.cups = { ...s.cups, [id]: cupsOf(s, id) + 1 };
    chronicle(s, now, `${c.name} was won, and ${c.cup.replace(/^The/, "the")} came home on somebody's shoulders.`);
  } else if (place === 2) chronicle(s, now, `The town came second in ${c.name.replace(/^The/, "the")}, and says it was the wind.`);
}
/** The place a town without an account came in, in a contest that is over and not paid yet. */
export function ownResult(s: GameState, now: number): number | null {
  const t = s.tour;
  if (!t || t.cloud || t.week >= weekOf(now)) return null;
  const { entries, scores } = ownEntries(s);
  return placeOf(t.week, t.slot, entries, scores);
}
/** Collect the prize of a contest played without an account. */
export function claimTour(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), place = ownResult(s, now);
  if (place === null) return { ok: false, error: "Nothing to collect" };
  award(s, s.tour!.week, place, now);
  delete s.tour;
  return { ok: true, state: s };
}
/** The prize of a contest the server kept. */
export function tourPrize(state: GameState, week: number, place: number, now: number): Result {
  if (!TOUR_PRIZES[place - 1]) return { ok: false, error: "No such place" };
  const s = structuredClone(advance(state, now));
  award(s, week, place, now);
  if (s.tour && s.tour.week <= week) delete s.tour;
  return { ok: true, state: s };
}

/** Why this town cannot play a round now, or null. */
export function tourBlocker(s: GameState, now: number): string | null {
  const round = roundAt(now), t = s.tour?.week === weekOf(now) ? s.tour : null;
  if (round < 0) return "It begins on Friday";
  if ((s.buildings.find((b) => b.type === "townhall")?.level ?? 0) < TOUR_TOWNHALL) return `Needs Town Hall ${TOUR_TOWNHALL}`;
  if (!t) return null;
  if (t.cloud ? t.out : tourOut(s, now)) return "Out of this one. There is another next weekend";
  return t.tries[round] >= TOUR_TRIES ? (round < TOUR_ROUNDS - 1 ? `All three tries are used: the next round starts ${nextDayIn(now)}` : `All three tries are used: the result is out ${nextDayIn(now)}`) : null;
}
function tourOut(s: GameState, now: number) {
  const { entries, scores } = ownEntries(s), round = roundAt(now), t = s.tour!;
  return !bracket(t.week, groupOf(t.slot), entries, scores, round)[round].includes(t.slot);
}
/** Play a round without an account. */
export function playTour(state: GameState, score: number, now: number): Result {
  if (!(score >= 0)) return { ok: false, error: "No such score" };
  let s = structuredClone(advance(state, now));
  if (ownResult(s, now) !== null) { const r = claimTour(s, now); if (r.ok) s = r.state; }
  const why = tourBlocker(s, now), week = weekOf(now), round = roundAt(now);
  if (why) return { ok: false, error: why };
  if (s.tour?.week !== week) s.tour = { week, slot: freeSlot(week, round, [], {}), from: round, best: [0, 0, 0], tries: [0, 0, 0] };
  s.tour.best[round] = Math.max(s.tour.best[round], Math.min(PASTIMES[CONTESTS[contestOf(week)].game].top, Math.floor(score)));
  s.tour.tries[round]++;
  return { ok: true, state: s };
}
/** Keep the server's word on how this town stands. */
export const noteTour = (s: GameState, tour: Tour | null): GameState => { const n = { ...s }; if (tour) n.tour = { ...tour, cloud: true }; else if (n.tour?.cloud) delete n.tour; return n; };

/** What the contest wants of the player: a round to play, or a result to hear. */
export const tourAsks = (s: GameState, now: number): "play" | "result" | null =>
  (s.challenge ? null : ownResult(s, now) !== null ? "result" : !tourBlocker(s, now) && !(s.tour?.week === weekOf(now) && s.tour.tries[roundAt(now)] > 0) ? "play" : null);
