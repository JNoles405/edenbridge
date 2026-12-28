import { describe, expect, it } from "vitest";
import { MAZE_MOST_S, MAZE_N, analyze, dayOf, drawMaze, fastest, friendMazesLeft, gateAt, gateTile, growMaze, mazeBlocker, mazeLeft, mazeOf, mazeOfDay, mazePay, mazeUnready, newGame, parOf, readMaze, stepsOf, thankMaze, walkMaze, wayOut, writeMaze, type GameState } from ".";
import { MazeRun } from "../render/maze";
import { P } from "../render/draw";

const T0 = Date.UTC(2026, 0, 1, 1);
const town = (): GameState => { const s = newGame(7, T0); s.buildings.push({ id: 900, type: "maze", level: 1, x: 0, y: 0 }); return s; };
const ok = (r: ReturnType<typeof drawMaze>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the hedge maze", () => {
  it("is grown with a long way out, every corner within reach, the same for everybody on a day", () => {
    for (let d = 0; d < 200; d++) {
      const text = mazeOfDay(20_000 + d), m = readMaze(text)!;
      expect(writeMaze(m)).toBe(text);
      expect(stepsOf(m), `day ${d}`).toBeGreaterThanOrEqual(16);
      expect(parOf(m)).toBeLessThan(MAZE_MOST_S * 1000);
      expect(fastest(m)).toBeLessThan(parOf(m) / 2);
    }
    expect(mazeOfDay(20_001)).not.toBe(mazeOfDay(20_002));
  });
  it("reads only what is a maze", () => {
    for (const bad of ["", "99." + "0".repeat(43), "1.xyz", "1." + "0".repeat(42), null, 5, {}]) expect(readMaze(bad)).toBeNull();
    for (let g = 0; g < 52; g++) expect(gateAt(gateTile(g).tile)).toBe(g);
    expect(gateAt(0)).toBeNull();
  });
  it("pays once a day for the gardener's, and for three of the friends'", () => {
    let s = town();
    const day = mazeOfDay(dayOf(T0, s)), p = readMaze(day)!, th = analyze(s).townhallLevel, coins = s.resources.coins;
    expect(walkMaze(s, "day", growMaze(3), parOf(p), T0).ok, "not today's").toBe(false);
    expect(walkMaze(s, "day", day, 500, T0).ok, "too fast to be true").toBe(false);
    s = ok(walkMaze(s, "day", day, parOf(p), T0));
    expect(s.resources.coins - coins).toBe(mazePay("day", th, true));
    expect(mazeLeft(s, T0)).toBe(0);
    s = ok(walkMaze(s, "day", day, parOf(p), T0));
    expect(s.resources.coins - coins, "the second time is for fun").toBe(mazePay("day", th, true));
    for (let i = 0; i < 4; i++) s = ok(walkMaze(s, "friend", growMaze(i), 170_000, T0));
    expect(s.resources.coins - coins).toBe(mazePay("day", th, true) + 3 * mazePay("friend", th, false));
    expect(friendMazesLeft(s, T0)).toBe(0);
    expect(mazeOf(s).walked).toBe(6);
  });
  it("may be opened only once its maker has found the way out of it as it stands", () => {
    let s = town();
    const plan = growMaze(5), p = readMaze(plan)!;
    expect(mazeUnready(mazeOf(s))).toBe("Draw a maze first");
    s = ok(drawMaze(s, plan, T0));
    expect(mazeUnready(mazeOf(s))).toBe("Find your own way out of it first");
    s = ok(walkMaze(s, "own", plan, parOf(p), T0));
    expect(mazeUnready(mazeOf(s))).toBeNull();
    expect(ok(drawMaze(s, plan, T0)).maze!.own, "the same plan").toBeGreaterThan(0);
    s = ok(drawMaze(s, growMaze(6), T0));
    expect(mazeUnready(mazeOf(s))).toBe("Find your own way out of it first");
    expect(walkMaze(s, "own", plan, parOf(p), T0).ok).toBe(false);
    expect(ok(thankMaze(s, 3, T0)).maze!.visitors).toBe(3);
    expect(thankMaze(s, 0, T0).ok).toBe(false);
    // A script that empties the box for ever is stopped; the next day it opens again.
    let t = s, n = 0;
    for (; n < 40; n++) { const r = thankMaze(t, 1, T0); if (!r.ok) break; t = r.state; }
    expect(n).toBe(30);
    expect(thankMaze(t, 1, T0 + 86_400_000).ok).toBe(true);
    expect(mazeBlocker(newGame(7, T0))).toBe("Needs a hedge maze");
  });
  it("can be walked from the middle to the gate, by thumb and by arrow keys, and never through a hedge", () => {
    for (let seed = 1; seed <= 40; seed++) for (const keys of [false, true]) {
      const plan = growMaze(seed), m = readMaze(plan)!, way = wayOut(m)!, run = new MazeRun(plan), u = { x: 0, y: 0, down: true, hit: false, up: false, lean: 0, keys: undefined as { x: number; y: number } | undefined };
      let k = 1, t = 0;
      for (; !run.over && t < 170; t += 1 / 60) {
        const n = way[Math.min(k, way.length - 1)], tx = (n % MAZE_N) + 0.5, ty = Math.floor(n / MAZE_N) + 0.5, dx = tx - run.x, dy = ty - run.y;
        if (Math.hypot(dx, dy) < 0.18 && k < way.length - 1) k++;
        const [px, py] = P(dx, dy), far = Math.hypot(px, py) || 1;
        if (keys) { u.down = false; u.keys = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: Math.sign(dx) } : { x: -Math.sign(dy), y: Math.sign(dy) }; }
        else { u.x = 180 + (px / far) * 90; u.y = 210 + (py / far) * 90; }
        run.step(1 / 60, u);
        const on = Math.floor(run.y) * MAZE_N + Math.floor(run.x);
        if (!run.out) expect(m.hedge[on], `seed ${seed}`).toBe(false);
      }
      expect(run.out, `seed ${seed} ${keys} at ${k} of ${way.length}`).toBe(true);
      expect(run.ms, `seed ${seed}`).toBeGreaterThanOrEqual(fastest(m));
      expect(run.ms, `seed ${seed}`).toBeLessThan(parOf(m));
    }
  });
  it("turns into an opening when held slantwise, and does not stick at a crossing", () => {
    // An open field with the gate half way along the right-hand side: along the hedge, leaning on it, and out.
    const hedge = readMaze(growMaze(1))!.hedge.map((_, i) => { const x = i % MAZE_N, y = Math.floor(i / MAZE_N); return !x || !y || x === MAZE_N - 1 || y === MAZE_N - 1; });
    const run = new MazeRun(writeMaze({ gate: 13 + 6, hedge })), hold = (x: number, y: number, s: number) => { for (let t = 0; t < s && !run.over; t += 1 / 60) run.step(1 / 60, { x: 0, y: 0, down: false, hit: false, up: false, lean: 0, keys: { x, y } }); };
    hold(1, 0, 6);
    expect([Math.floor(run.x), Math.floor(run.y)], "in the corner").toEqual([13, 1]);
    hold(0, 1, 9);
    expect(run.out).toBe(true);
    // Any direction, held anywhere: it either moves or has a hedge in the way.
    for (let seed = 1; seed <= 12; seed++) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const m = new MazeRun(growMaze(seed)), at: number[] = [];
      for (let i = 0; i < 900 && !m.out; i++) { m.step(1 / 60, { x: 0, y: 0, down: false, hit: false, up: false, lean: 0, keys: { x, y } }); at.push(m.x, m.y); }
      if (m.out) continue;
      const gx = Math.sign(x + 2 * y), gy = Math.sign(2 * y - x), tx = Math.floor(m.x), ty = Math.floor(m.y);
      expect([m.hedge[ty * MAZE_N + tx + gx], m.hedge[(ty + gy) * MAZE_N + tx]], `seed ${seed} held ${x} ${y}`).toEqual([true, true]);
      expect(at.slice(-2), "at rest").toEqual(at.slice(-8, -6));
    }
  });
});
