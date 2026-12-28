// The town clock: a tower whose works came in a crate. The key turns one wheel
// and the hand sits on another; the mayor puts loose wheels on the pegs between
// them until the hand goes round, and the right way. Three works set it going
// for good. After that there is a wheel or two to put right every day, and the
// clock runs whether or not anybody does. The table is render/clock.ts. Pure.

import type { Result } from "./commands";
import { dayOf } from "./daily";
import { advance, analyze, type GameState } from "./sim";
import { rng } from "./terrain";

/** Pixels of radius for every tooth, so that any two wheels can turn each other, and the size of the board above the shelf. */
export const TOOTH = 1.5, BOARD_W = 360, BOARD_H = 310;
export const COGS = [12, 16, 20, 24, 28] as const, KEY_TEETH = 20;
export const CLOCK_WORKS = ["The key and the hand", "The striking train", "The long train"] as const;
export const CLOCK_WORK_PAY = 90, CLOCK_DAY_PAY = 40, CLOCK_MOOD = 3;

export type Spot = readonly [number, number];
export interface ClockBoard { key: Spot; hand: Spot; pegs: Spot[]; /** Loose wheels, by their teeth. */ cogs: number[]; /** One way to do it: which wheel is on which peg, from the key on. */ way: Fitted }
/** Wheels on pegs: [peg, wheel]. */
export type Fitted = [number, number][];
export interface Clock { /** Works set going, up to three. */ works: number; day: number; today: boolean; /** Days it was put right, ever. */ kept: number; /** The bell is held still. */ hush?: boolean }

const radius = (teeth: number) => teeth * TOOTH, apart = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** How two wheels stand: teeth in teeth, one on top of the other, or clear. */
export function stand(a: Spot, ta: number, b: Spot, tb: number): "mesh" | "clash" | "clear" {
  const gap = apart(a, b) - radius(ta) - radius(tb);
  return gap < -1 ? "clash" : gap <= 1.5 ? "mesh" : "clear";
}

export interface Train {
  /** Which way each wheel is turned by the key: 1 as the key goes, -1 against it, 0 not at all. By place: the pegs, then the key, then the hand. */
  turns: number[];
  /** Who turns whom, from the key on: [turner, turned]. */
  pairs: [number, number][];
  /** Two wheels push against each other and nothing moves. */
  jam: boolean;
  runs: boolean;
}
export const spotOf = (b: ClockBoard, i: number): Spot => (i < b.pegs.length ? b.pegs[i] : i === b.pegs.length ? b.key : b.hand);
/** What turns, with these wheels on the pegs. */
export function trainOf(b: ClockBoard, on: Fitted): Train {
  const n = b.pegs.length, teeth = Array<number>(n + 2).fill(0), turns = Array<number>(n + 2).fill(0), pairs: [number, number][] = [];
  for (const [p, c] of on) teeth[p] = b.cogs[c];
  teeth[n] = teeth[n + 1] = KEY_TEETH;
  turns[n] = 1;
  let jam = false;
  for (const q = [n]; q.length;) {
    const i = q.shift()!;
    for (let j = 0; j < n + 2; j++) {
      if (j === i || !teeth[j] || stand(spotOf(b, i), teeth[i], spotOf(b, j), teeth[j]) !== "mesh") continue;
      if (!turns[j]) { turns[j] = -turns[i]; pairs.push([i, j]); q.push(j); } else if (turns[j] === turns[i]) jam = true;
    }
  }
  return { turns, pairs, jam, runs: !jam && turns[n + 1] === 1 };
}
/** Why a wheel cannot go on a peg, with these on already. */
export function fitProblem(b: ClockBoard, on: Fitted, peg: number, cog: number): string | null {
  if (!b.pegs[peg] || !b.cogs[cog]) return "There is no such wheel";
  if (on.some(([p]) => p === peg)) return "There is a wheel on that peg";
  if (on.some(([, c]) => c === cog)) return "That wheel is in use";
  const n = b.pegs.length, others: [number, number][] = [...on.map(([p, c]): [number, number] => [p, b.cogs[c]]), [n, KEY_TEETH], [n + 1, KEY_TEETH]];
  return others.some(([i, t]) => stand(b.pegs[peg], b.cogs[cog], spotOf(b, i), t) === "clash") ? "It is too big for that peg" : null;
}
/** Do these wheels stand on the pegs, and does the hand go round as it should? */
export function clockRuns(b: ClockBoard, on: Fitted): boolean {
  const put: Fitted = [];
  for (const [p, c] of on) { if (fitProblem(b, put, p, c)) return false; put.push([p, c]); }
  return trainOf(b, put).runs;
}

/** Every train of wheels from the key to the hand that turns it the right way, up to `most` of them. */
function ways(b: ClockBoard, longest: number, most: number): Fitted[] {
  const found: Fitted[] = [], n = b.pegs.length;
  const go = (on: Fitted, at: Spot, teeth: number) => {
    if (found.length >= most) return;
    if (on.length && stand(at, teeth, b.hand, KEY_TEETH) === "mesh") { if (trainOf(b, on).runs) found.push([...on]); return; }
    if (on.length >= longest) return;
    for (let p = 0; p < n; p++) for (let c = 0; c < b.cogs.length; c++) {
      if (stand(at, teeth, b.pegs[p], b.cogs[c]) !== "mesh" || fitProblem(b, on, p, c)) continue;
      go([...on, [p, c]], b.pegs[p], b.cogs[c]);
    }
  };
  go([], b.key, KEY_TEETH);
  return found;
}

const tenth = (v: number) => Math.round(v * 10) / 10;
/** A board that takes `long` wheels (odd, or the hand would run backwards), with other pegs and wheels to be wrong about. */
export function makeBoard(seed: number, long: number): ClockBoard {
  const r = rng(seed * 2654435761 >>> 0), pick = <T>(a: readonly T[]) => a[Math.floor(r() * a.length)];
  const beside = (from: Spot, sum: number): Spot => { const t = r() * Math.PI * 2; return [tenth(from[0] + Math.cos(t) * sum * TOOTH), tenth(from[1] + Math.sin(t) * sum * TOOTH)]; };
  const inside = (p: Spot, m: number) => p[0] > m && p[0] < BOARD_W - m && p[1] > m && p[1] < BOARD_H - m;
  let spare: ClockBoard | null = null;
  for (let go = 0; go < 4000; go++) {
    const line: [Spot, number][] = [[[tenth(40 + r() * 280), tenth(40 + r() * 230)], KEY_TEETH]], used: number[] = [];
    while (line.length < long + 2) {
      const [from, t] = line[line.length - 1], last = line.length === long + 1, teeth = last ? KEY_TEETH : pick(COGS), to = beside(from, t + teeth);
      if (!inside(to, radius(teeth) + 5) || line.slice(0, -1).some(([p, u]) => apart(p, to) - radius(u) - radius(teeth) < 7)) break;
      line.push([to, teeth]);
      if (!last) used.push(teeth);
    }
    if (line.length < long + 2 || (long > 1 && apart(line[0][0], line[long + 1][0]) < 140)) continue;
    const pegs = line.slice(1, -1).map(([p]) => p), cogs = [...used];
    for (let k = 0; k < 60 && pegs.length < long + (long > 1 ? 3 : 2); k++) {
      const to = beside(pick([line[0][0], line[long + 1][0], ...pegs]), KEY_TEETH + pick(COGS));
      if (inside(to, 26) && [line[0][0], line[long + 1][0]].every((p) => apart(p, to) > 46) && pegs.every((p) => apart(p, to) > 27)) pegs.push(to);
    }
    while (cogs.length < long + 2) cogs.push(pick(COGS));
    // Shuffled, so that the first wheel is not on the first peg.
    const po = pegs.map((_, i) => i).sort(() => r() - 0.5), co = cogs.map((_, i) => i).sort((a, b) => cogs[a] - cogs[b]);
    const b: ClockBoard = { key: line[0][0], hand: line[long + 1][0], pegs: po.map((i) => pegs[i]), cogs: co.map((i) => cogs[i]), way: used.map((_, i): [number, number] => [po.indexOf(i), co.indexOf(i)]) };
    const all = ways(b, long, 13);
    if (!clockRuns(b, b.way) || all.some((w) => w.length < long)) continue;
    spare ??= b;
    // Wheels of one size can change places: that is not another way.
    if (new Set(all.map((w) => w.map(([p, c]) => `${p}:${b.cogs[c]}`).sort().join())).size === 1) return b;
  }
  return spare!;
}

const made = new Map<string, ClockBoard>();
const keep = (key: string, seed: number, long: number) => { let b = made.get(key); if (!b) { if (made.size > 20) made.clear(); made.set(key, (b = makeBoard(seed, long))); } return b; };
export const workBoard = (work: number) => keep(`w${work}`, 41 + work, [1, 3, 5][work] ?? 3);
export const dayBoard = (day: number) => keep(`d${day}`, day + 500, day % 2 ? 5 : 3);

export const clockOfTown = (s: Pick<GameState, "clock">): Clock => s.clock ?? { works: 0, day: 0, today: false, kept: 0 };
export const clockBlocker = (s: GameState): string | null => (s.buildings.some((b) => b.type === "clock" && b.level >= 1) ? null : "Needs a clock tower");
export const clockGoing = (s: GameState) => (s.clock?.works ?? 0) >= CLOCK_WORKS.length && !clockBlocker(s);
export const clockLeft = (s: GameState, now: number) => (!clockGoing(s) || (s.clock!.day === dayOf(now, s) && s.clock!.today) ? 0 : 1);
export const clockMood = (s: GameState) => (clockGoing(s) ? CLOCK_MOOD : 0);

export const writeFitted = (on: Fitted) => on.map((x) => x.join(":")).join(",");
export function readFitted(text: unknown): Fitted | null {
  if (typeof text !== "string" || !/^\d:\d(,\d:\d){0,8}$/.test(text)) return null;
  return text.split(",").map((x) => x.split(":").map(Number) as [number, number]);
}

const bad = (error: string): Result => ({ ok: false, error });
/** The hand goes round: of the next work, or of today's repair. */
export function fitClock(state: GameState, kind: "work" | "day", fitted: string, now: number): Result {
  const s = structuredClone(advance(state, now)), why = clockBlocker(s), on = readFitted(fitted), was = clockOfTown(s), day = dayOf(now, s);
  if (why) return bad(why);
  if (!on) return bad("There are no wheels on the pegs");
  const c: Clock = (s.clock = was.day === day ? { ...was } : { ...was, day, today: false }), th = analyze(s).townhallLevel;
  if (kind === "work") {
    if (c.works >= CLOCK_WORKS.length) return bad("The clock is going already");
    if (!clockRuns(workBoard(c.works), on)) return bad("The hand does not go round");
    c.works++;
    s.resources.coins += CLOCK_WORK_PAY * th;
    // The day it starts is not a day to mend it.
    if (c.works === CLOCK_WORKS.length) c.today = true;
  } else {
    if (c.works < CLOCK_WORKS.length) return bad("Set the clock going first");
    // Whoever began before midnight may finish.
    if (![0, 1].some((d) => clockRuns(dayBoard(day - d), on))) return bad("The hand does not go round");
    if (!c.today) { c.today = true; c.kept++; s.resources.coins += CLOCK_DAY_PAY * th; }
  }
  return { ok: true, state: s };
}
/** Hold the bell still, or let it strike. */
export function hushClock(state: GameState, hush: boolean, now: number): Result {
  const s = structuredClone(advance(state, now)), why = clockBlocker(s);
  if (why) return bad(why);
  s.clock = { ...clockOfTown(s), hush: hush || undefined };
  return { ok: true, state: s };
}
