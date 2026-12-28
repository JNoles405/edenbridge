import { describe, expect, it } from "vitest";
import {
  BOARD_H, BOARD_W, CLOCK_MOOD, clockGoing, clockLeft, clockRuns, dayBoard, dayOf, fitClock, fitProblem, hoursAt, hushClock, makeBoard, newGame, readFitted, spotOf, stand, trainOf, workBoard, writeFitted, KEY_TEETH, type GameState,
} from "./index";

const NOW = 1_800_000_000_000, DAY = 86_400_000;
const town = (): GameState => { const s = newGame(NOW, 7); s.buildings.push({ id: 900, type: "clock", level: 1, x: 2, y: 2 } as GameState["buildings"][number]); return s; };

describe("the works of the clock", () => {
  it("always has a way, with wheels to spare", () => {
   
    for (let i = 0; i < 60; i++) {
      const long = [1, 3, 5][i % 3], b = makeBoard(i + 1, long);
      expect(b.way).toHaveLength(long);
      expect(clockRuns(b, b.way)).toBe(true);
      expect(b.cogs.length).toBeGreaterThan(long);
      for (const p of [...b.pegs, b.key, b.hand]) { expect(p[0]).toBeGreaterThan(20); expect(p[0]).toBeLessThan(BOARD_W - 20); expect(p[1]).toBeGreaterThan(20); expect(p[1]).toBeLessThan(BOARD_H - 20); }
      // Without any one of them the hand stands still.
      for (let k = 0; k < long; k++) expect(clockRuns(b, b.way.filter((_, j) => j !== k))).toBe(false);
    }
  });
  it("knows teeth in teeth from too close and too far", () => {
    expect(stand([0, 0], 20, [60, 0], 20)).toBe("mesh");
    expect(stand([0, 0], 20, [66, 0], 20)).toBe("clear");
    expect(stand([0, 0], 20, [54, 0], 20)).toBe("clash");
  });
  it("turns each wheel against the one before, and jams in a ring of three", () => {
    const b = { key: [60, 60] as const, hand: [300, 200] as const, pegs: [[120, 60], [90, 60 + 30 * Math.sqrt(3)]] as [number, number][], cogs: [20, 20], way: [] };
    expect(trainOf(b, [[0, 0]])).toMatchObject({ turns: [-1, 0, 1, 0], jam: false, runs: false });
    expect(trainOf(b, [[0, 0], [1, 1]]).jam).toBe(true);
    expect(fitProblem(b, [[0, 0]], 1, 0)).toMatch(/in use/);
    expect(fitProblem(b, [[0, 0]], 0, 1)).toMatch(/on that peg/);
    // Straight from the key the hand would run backwards.
    expect(trainOf({ ...b, hand: [60, 120] }, []).runs).toBe(false);
    expect(spotOf(b, 2)).toEqual([60, 60]);
    expect(KEY_TEETH).toBe(20);
  });
  it("is set going by three works, pays for each once, and then runs for good", () => {
    let s = town();
    expect(fitClock(s, "work", "0:0,0:1", NOW).ok).toBe(false);
    expect(fitClock(s, "day", writeFitted(dayBoard(1).way), NOW).ok).toBe(false);
    for (let k = 0; k < 3; k++) {
      expect(clockGoing(s)).toBe(false);
      const was = s.resources.coins, r = fitClock(s, "work", writeFitted(workBoard(k).way), NOW);
      if (!r.ok) throw new Error(r.error);
      expect(r.state.resources.coins).toBeGreaterThan(was);
      s = r.state;
    }
    expect(clockGoing(s)).toBe(true);
    expect(CLOCK_MOOD).toBeGreaterThan(0);
    expect(fitClock(s, "work", writeFitted(workBoard(2).way), NOW).ok).toBe(false);
    expect(clockLeft(s, NOW)).toBe(0);
    expect(clockLeft(s, NOW + DAY)).toBe(1);
    expect(clockGoing({ ...s, buildings: [] })).toBe(false);
  });
  it("pays for a repair once a day", () => {
    const s: GameState = { ...town(), clock: { works: 3, day: 0, today: false, kept: 0 } }, d = dayOf(NOW, s), way = writeFitted(dayBoard(d).way);
    const r = fitClock(s, "day", way, NOW);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.resources.coins).toBeGreaterThan(s.resources.coins);
    expect(r.state.clock).toMatchObject({ kept: 1, today: true });
    const again = fitClock(r.state, "day", way, NOW);
    expect(again.ok && again.state.resources.coins).toBe(r.state.resources.coins);
    // Begun before midnight, finished after; but not two days late.
    expect(fitClock(s, "day", writeFitted(dayBoard(d - 1).way), NOW).ok).toBe(true);
    expect(fitClock(s, "day", writeFitted(dayBoard(d - 2).way), NOW).ok).toBe(false);
  });
  it("reads only what it wrote, and holds the bell", () => {
    expect(readFitted("0:1,2:3")).toEqual([[0, 1], [2, 3]]);
    for (const x of ["", "a", "0:1,", "10:1", 3, null]) expect(readFitted(x)).toBeNull();
    const r = hushClock(town(), true, NOW);
    expect(r.ok && r.state.clock?.hush).toBe(true);
  });
  it("tells the hours", () => { expect(hoursAt(0)).toBe(6); expect(hoursAt(0.5)).toBe(13); expect(hoursAt(0.999)).toBeLessThan(30); });
});
