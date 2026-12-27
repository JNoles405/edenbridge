import { describe, expect, it } from "vitest";
import {
  BEDS_MS, FIRST_CELL, LARDER_ROOM, LARDER_MOOD, OLD_ROOMS, SEASON_MS, UNDER_COLS, UNDER_ROWS, analyze, advance, bedsCrop, besides, breakThrough, cellBlocker, digPlan, digUnder, eatFromLarder, fitUnder, foundRooms, hollow, isRock, larderFood, newGame, oldRooms,
  pickBeds, rowOf, stairTargets, stockLarder, underCall, underMood, underOf, type GameState,
} from "./index";

const T0 = 1_760_000_000_000;
function town(seed = 5, th = 8): GameState {
  const s = newGame(seed, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 5000;
  return s;
}
const ok = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error(JSON.stringify(r)); return (r as unknown as { state: GameState }).state; };
const CELLS = Array.from({ length: UNDER_COLS * UNDER_ROWS }, (_, c) => c);

describe("under the town", () => {
  it("hides five different rooms, never two side by side, one of them near the top", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const m = oldRooms(seed);
      expect(new Set(m.values()).size).toBe(5);
      expect([...m.keys()].filter((c) => rowOf(c) === 1)).toHaveLength(1);
      for (const c of m.keys()) { expect(c).not.toBe(FIRST_CELL); expect(besides(c).some((n) => m.has(n))).toBe(false); expect(isRock(seed, c)).toBe(false); }
    }
  });

  it("is dug from the Town Hall's cellar outwards, one place at a time, and no deeper than the Town Hall allows", () => {
    let s = town(5, 4);
    expect(cellBlocker(s, 0, 4)).toBe("Dig next to what is dug already");
    expect(cellBlocker(s, FIRST_CELL + UNDER_COLS, 4)).toMatch(/Town Hall 5/);
    const plan = digPlan(s.seed, 1), coins = s.resources.coins;
    s = ok(digUnder(s, 1, T0));
    expect(s.resources.coins).toBe(coins - plan.cost.coins!);
    expect(digUnder(s, 3, T0).ok).toBe(false);
    expect(breakThrough(s, T0 + plan.ms - 1).ok).toBe(false);
    expect(underCall(s, analyze(s), T0 + plan.ms)).toBe("through");
    s = ok(breakThrough(s, T0 + plan.ms));
    expect(underOf(s).dug[1]).toEqual({});
    expect(cellBlocker(s, 0, 4)).toBeNull();
  });

  it("can all be dug out, and every old room is found, heard first, and pays", () => {
    for (const seed of [3, 12, 77]) {
      let s = town(seed), t = T0, ms = 0, coins = 0;
      for (let k = 0; k < CELLS.length - 1; k++) {
        const c = CELLS.find((x) => !cellBlocker(s, x, 8))!, was = oldRooms(seed).get(c);
        if (was) expect(hollow(s, c)).toBe(true);
        s.resources.coins = s.resources.planks = 5000;
        coins += digPlan(seed, c).cost.coins!; ms += digPlan(seed, c).ms;
        s = ok(digUnder(s, c, t));
        t += digPlan(seed, c).ms;
        const r = breakThrough(s, t);
        expect(r.found).toBe(was);
        s = ok(r);
      }
      expect(foundRooms(s).sort()).toEqual(Object.keys(OLD_ROOMS).sort());
      expect(underMood(s, t).find((m) => /old rooms/.test(m.label))!.value).toBe(4);
      expect(CELLS.some((c) => hollow(s, c))).toBe(false);
      console.log(`under ${seed}: all of it takes ${(ms / 3_600_000).toFixed(1)} h and ${coins} coins`);
    }
  });

  const dug = (s: GameState, ...cells: number[]) => ({ ...s, under: { dug: Object.fromEntries([FIRST_CELL, ...cells].map((c) => [c, {}])), food: { bread: 0, fish: 0 } } }) as GameState;

  it("keeps food for when the stores are bare", () => {
    let s = ok(fitUnder(dug(town(), 1), 1, "larder", 0, T0));
    s = ok(stockLarder(s, "bread", 1000, T0));
    expect(larderFood(s)).toBe(LARDER_ROOM);
    expect(fitUnder(s, 1, null, 0, T0).ok).toBe(false);
    expect(underMood(s, T0 + 3 * SEASON_MS)).toEqual([{ label: "Food laid by for the winter", value: LARDER_MOOD }]);
    s = ok(stockLarder(s, "bread", -100, T0));
    s = ok(stockLarder(s, "fish", 100, T0));
    expect(eatFromLarder(structuredClone(s), 100)).toEqual({ bread: 50, fish: 50 });
    // A home by the hall, with nothing upstairs: it eats from below first, and only then goes hungry.
    const hall = s.buildings.find((b) => b.type === "townhall")!;
    s.buildings.push({ id: 700, type: "road", level: 1, x: hall.x - 1, y: hall.y }, { id: 701, type: "house", level: 3, x: hall.x - 3, y: hall.y, workers: 0 });
    s.resources.bread = s.resources.fish = 0;
    const later = advance(s, T0 + 30 * 60_000);
    expect(larderFood(later)).toBeLessThan(LARDER_ROOM);
    expect(later.resources.bread).toBeGreaterThanOrEqual(0);
  });

  it("adds to the stores, grows mushrooms, and speeds the workplace over a stair", () => {
    let s = dug(town(), 1, 3, 8);
    const cap = analyze(s).storage;
    s = ok(fitUnder(s, 1, "store", 0, T0));
    expect(analyze(s).storage).toBe(Math.round(cap * 1.04));
    s = ok(fitUnder(s, FIRST_CELL, "beds", 0, T0));
    expect(pickBeds(s, T0 + BEDS_MS - 1).ok).toBe(false);
    const r = pickBeds(s, T0 + BEDS_MS);
    expect(r).toMatchObject({ ok: true, got: bedsCrop(8) });
    const hall = s.buildings.find((b) => b.type === "townhall")!;
    s.buildings.push({ id: 800, type: "road", level: 1, x: hall.x - 1, y: hall.y }, { id: 801, type: "woodcutter", level: 1, x: hall.x - 3, y: hall.y, workers: 2 });
    expect(stairTargets(s).map((b) => b.id)).toContain(801);
    if (!oldRooms(s.seed).has(8)) expect(fitUnder(s, 8, "stair", 801, T0).ok).toBe(false);
    expect(fitUnder(s, 3, "stair", 999, T0).ok).toBe(false);
    const before = analyze(s).reports.get(801)!.produces.wood!, after = analyze(ok(fitUnder(s, 3, "stair", 801, T0))).reports.get(801)!.produces.wood!;
    expect(before).toBeGreaterThan(0);
    expect(after / before).toBeCloseTo(1.1);
  });
});
