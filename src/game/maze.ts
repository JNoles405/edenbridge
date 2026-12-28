// The hedge maze: a square of hedges with one way out. The gardener grows a new
// one every day for whoever wants to walk it, and a player may draw their own.
// It can be opened to other players once its maker has found the way out of it,
// so there always is one; what they made of it is kept by the server
// (server/maze.ts). Walking it is in render/maze.ts. Pure.

import type { Result } from "./commands";
import { dayOf } from "./daily";
import { advance, analyze, type GameState } from "./sim";
import { rng } from "./terrain";

/** Tiles to a side, the hedge round the outside included, and the tile everybody sets out from. */
export const MAZE_N = 15, MAZE_START = 7 * MAZE_N + 7;
const INNER = MAZE_N - 2;
/** Tiles a second at a brisk walk, and how long before the gardener comes to fetch you. */
export const MAZE_PACE = 3.1, MAZE_MOST_S = 180;
/** The shortest way out a maze must have before it is opened to others. */
export const MAZE_LEAST = 16;
export const FRIENDS_A_DAY = 3, MAZE_DAY = 45, MAZE_FRIEND = 30, MAZE_THANKS = 12, THANKED_AT_ONCE = 30;
/** The box is emptied so often in a day at most: only a script comes back more. */
export const THANKS_A_DAY = 30;

export interface MazePlan { /** Which of the 52 places on the outside the way out is at. */ gate: number; hedge: boolean[] }
export interface Maze {
  plan: string;
  /** The maker's best time on the plan as it is now, in milliseconds. 0: not walked yet. */
  own: number;
  day: number;
  /** Whether today's maze has been paid for, and how many friends' mazes. */
  today: boolean;
  friends: number;
  /** Mazes walked to the end, and visitors to our own, ever. */
  walked: number;
  visitors: number;
  /** How often the box was emptied today. */
  emptied?: number;
}

/** The outside tile of a gate, and the one just inside it. */
export function gateTile(gate: number): { tile: number; inside: number; dx: number; dy: number } {
  const k = 1 + (gate % INNER), at = (x: number, y: number) => y * MAZE_N + x, last = MAZE_N - 1;
  switch (Math.floor(gate / INNER)) {
    case 0: return { tile: at(k, 0), inside: at(k, 1), dx: 0, dy: -1 };
    case 1: return { tile: at(last, k), inside: at(last - 1, k), dx: 1, dy: 0 };
    case 2: return { tile: at(k, last), inside: at(k, last - 1), dx: 0, dy: 1 };
    default: return { tile: at(0, k), inside: at(1, k), dx: -1, dy: 0 };
  }
}
export function gateAt(tile: number): number | null {
  for (let g = 0; g < INNER * 4; g++) if (gateTile(g).tile === tile) return g;
  return null;
}

export function writeMaze(m: MazePlan): string {
  let bits = "", out = "";
  for (let y = 1; y <= INNER; y++) for (let x = 1; x <= INNER; x++) bits += m.hedge[y * MAZE_N + x] ? "1" : "0";
  bits = bits.padEnd(Math.ceil(bits.length / 4) * 4, "0");
  for (let i = 0; i < bits.length; i += 4) out += parseInt(bits.slice(i, i + 4), 2).toString(16);
  return `${m.gate}.${out}`;
}
export function readMaze(text: unknown): MazePlan | null {
  const m = typeof text === "string" ? /^(\d{1,2})\.([0-9a-f]{43})$/.exec(text) : null;
  if (!m || Number(m[1]) >= INNER * 4) return null;
  const hedge = Array<boolean>(MAZE_N * MAZE_N).fill(true);
  for (let i = 0; i < INNER * INNER; i++) hedge[(1 + Math.floor(i / INNER)) * MAZE_N + 1 + (i % INNER)] = ((parseInt(m[2][i >> 2], 16) >> (3 - (i & 3))) & 1) === 1;
  hedge[MAZE_START] = false;
  hedge[gateTile(Number(m[1])).tile] = false;
  return { gate: Number(m[1]), hedge };
}

/** The shortest way from the middle to the gate, or null if there is none. */
export function wayOut(m: MazePlan): number[] | null {
  const from = new Map<number, number>([[MAZE_START, -1]]), todo = [MAZE_START], end = gateTile(m.gate).tile;
  for (const t of todo) {
    if (t === end) { const way = [t]; while (from.get(way[0])! >= 0) way.unshift(from.get(way[0])!); return way; }
    const x = t % MAZE_N, y = Math.floor(t / MAZE_N);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, n = ny * MAZE_N + nx;
      if (nx < 0 || ny < 0 || nx >= MAZE_N || ny >= MAZE_N || m.hedge[n] || from.has(n)) continue;
      from.set(n, t);
      todo.push(n);
    }
  }
  return null;
}
export const stepsOf = (m: MazePlan) => (wayOut(m)?.length ?? 1) - 1;
/** Nobody gets out faster than this, in milliseconds. */
export const fastest = (m: MazePlan) => Math.round((stepsOf(m) / MAZE_PACE) * 850);
/** A good time for somebody who has not seen it before, in milliseconds. */
export const parOf = (m: MazePlan) => Math.round(14 + stepsOf(m) * 1.1) * 1000;

/** A maze grown from a seed: every corner of it can be reached, and the way out is a long one. */
export function growMaze(seed: number): string {
  const r = rng(seed), hedge = Array<boolean>(MAZE_N * MAZE_N).fill(true), stack = [MAZE_START];
  hedge[MAZE_START] = false;
  while (stack.length) {
    const t = stack[stack.length - 1], x = t % MAZE_N, y = Math.floor(t / MAZE_N);
    const next = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) => x + dx > 0 && y + dy > 0 && x + dx < MAZE_N - 1 && y + dy < MAZE_N - 1 && hedge[(y + dy) * MAZE_N + x + dx]);
    if (!next.length) { stack.pop(); continue; }
    const [dx, dy] = next[Math.floor(r() * next.length)];
    hedge[(y + dy / 2) * MAZE_N + x + dx / 2] = false;
    hedge[(y + dy) * MAZE_N + x + dx] = false;
    stack.push((y + dy) * MAZE_N + x + dx);
  }
  // A few gaps, so that there is more than one way round.
  for (let k = 0; k < 4; k++) {
    const across = r() < 0.5, a = 1 + 2 * Math.floor(r() * 7), b = 2 + 2 * Math.floor(r() * 6);
    hedge[across ? a * MAZE_N + b : b * MAZE_N + a] = false;
  }
  const gates = Array.from({ length: INNER * 4 }, (_, gate) => ({ gate, n: hedge[gateTile(gate).inside] ? 0 : stepsOf({ gate, hedge: hedge.map((h, i) => h && i !== gateTile(gate).tile) }) })).filter((g) => g.n).sort((a, b) => b.n - a.n);
  return writeMaze({ gate: gates[Math.floor(r() * 5)].gate, hedge });
}
/** The gardener's maze of a day, the same for everybody. */
export const mazeOfDay = (day: number) => growMaze(day * 7919 + 13);

export const mazeOf = (s: Pick<GameState, "maze">): Maze => s.maze ?? { plan: "", own: 0, day: 0, today: false, friends: 0, walked: 0, visitors: 0 };
export const mazeBlocker = (s: GameState): string | null => (s.buildings.some((b) => b.type === "maze" && b.level >= 1) ? null : "Needs a hedge maze");
export const mazeLeft = (s: GameState, now: number) => (s.maze?.day === dayOf(now, s) && s.maze.today ? 0 : 1);
export const friendMazesLeft = (s: GameState, now: number) => FRIENDS_A_DAY - (s.maze?.day === dayOf(now, s) ? s.maze.friends : 0);
/** What finding the way out is worth: twice as much inside the good time. */
export const mazePay = (kind: "day" | "friend", th: number, quick: boolean) => (kind === "day" ? MAZE_DAY : MAZE_FRIEND) * th * (quick ? 2 : 1);

const open = (state: GameState, now: number, ours = true): { s: GameState; m: Maze } | string => {
  const s = structuredClone(advance(state, now)), why = ours ? mazeBlocker(s) : null;
  if (why) return why;
  const day = dayOf(now, s), was = mazeOf(s);
  s.maze = was.day === day ? { ...was } : { ...was, day, today: false, friends: 0, emptied: 0 };
  return { s, m: s.maze };
};
const bad = (error: string): Result => ({ ok: false, error });

/** Keep a plan for the town's own maze. A changed plan has to be walked again. */
export function drawMaze(state: GameState, plan: string, now: number): Result {
  const p = readMaze(plan), o = open(state, now);
  if (typeof o === "string") return bad(o);
  if (!p) return bad("That is not a maze");
  const text = writeMaze(p);
  if (o.m.plan !== text) { o.m.plan = text; o.m.own = 0; }
  return { ok: true, state: o.s };
}

/** Out of a maze after `ms`: the gardener's, a friend's (`plan` says which), or our own. */
export function walkMaze(state: GameState, kind: "day" | "friend" | "own", plan: string, ms: number, now: number): Result {
  // A friend's can be walked by whoever has none.
  const p = readMaze(plan), o = open(state, now, kind !== "friend");
  if (typeof o === "string") return bad(o);
  const { s, m } = o;
  if (!p || !wayOut(p)) return bad("There is no way out of that one");
  if (!(ms >= fastest(p)) || ms > MAZE_MOST_S * 1000) return bad("Nobody walks as fast as that");
  if (kind === "own") {
    if (m.plan !== writeMaze(p)) return bad("The hedges have been moved since");
    m.own = m.own ? Math.min(m.own, ms) : ms;
  } else {
    // At midnight the gardener is not that quick: yesterday's still counts for whoever was inside.
    if (kind === "day" && ![0, 1].some((d) => mazeOfDay(dayOf(now, s) - d) === plan)) return bad("That is not today's maze");
    const pays = kind === "day" ? !m.today : m.friends < FRIENDS_A_DAY;
    if (pays) { s.resources.coins += mazePay(kind, analyze(s).townhallLevel, ms <= parOf(p)); if (kind === "day") m.today = true; else m.friends++; }
  }
  m.walked++;
  return { ok: true, state: s };
}

/** What `n` visitors leave in the box by the gate. */
export const mazeThanks = (n: number, th: number) => MAZE_THANKS * n * Math.max(1, th);

/** `n` more visitors found their way out of ours: each left something in the box by the gate. */
export function thankMaze(state: GameState, n: number, now: number): Result {
  const o = open(state, now, false);
  if (typeof o === "string") return bad(o);
  if (!(n >= 1 && n <= THANKED_AT_ONCE)) return bad("Nobody has been");
  if ((o.m.emptied ?? 0) >= THANKS_A_DAY) return bad("The box is empty");
  o.m.emptied = (o.m.emptied ?? 0) + 1;
  o.s.resources.coins += mazeThanks(n, analyze(o.s).townhallLevel);
  o.m.visitors += n;
  return { ok: true, state: o.s };
}
/** Why it cannot be opened to others yet, or null. */
export function mazeUnready(m: Maze): string | null {
  const p = readMaze(m.plan);
  if (!p) return "Draw a maze first";
  if (!wayOut(p)) return "There is no way out";
  if (stepsOf(p) < MAZE_LEAST) return `The way out must be at least ${MAZE_LEAST} steps long`;
  return m.own ? null : "Find your own way out of it first";
}
