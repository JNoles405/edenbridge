import { describe, expect, it } from "vitest";
import {
  BELL_MULT, BOOST_MAX, BUILDINGS, CENTER, DAY_MS, ORDERS_PER_GLASS, STARTER, advance, analyze, bestGlass, blowHorn, boostCount, boostsGained, carryOver, claimDaily, fulfilOrder, hurryBuilding, hurryStudy, modifierMult, newGame, ringBell, studiesOf, waitsOf,
  type GameState, type Result,
} from "./index";
import { earnBoost } from "./boosts";

const T0 = Date.UTC(2026, 0, 5, 8), MIN = 60_000;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
/** A town with a building going up (90 minutes) and a study under way (3 hours). */
function town(): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = 4;
  s.goal = 99;
  s.buildings.push({ id: s.nextId++, type: "road", level: 1, x: CENTER, y: CENTER + 3 });
  s.buildings.push({ id: 500, type: "sawmill", level: 1, x: CENTER + 6, y: CENTER, workers: 0, construction: { toLevel: 2, startedAt: T0, endsAt: T0 + 90 * MIN } });
  s.research = { done: [], current: { id: "crop_rotation", startedAt: T0, endsAt: T0 + 180 * MIN } };
  s.boosts = { small: 2, silver: 1, gold: 3, horn: 1, bell: 2 };
  return s;
}
const ends = (s: GameState) => s.buildings.find((b) => b.id === 500)!.construction?.endsAt;

describe("hourglasses and power-ups", () => {
  it("takes its minutes off one building, and spends one glass", () => {
    const s = town(), before = JSON.stringify(s), n = ok(hurryBuilding(s, 500, "gold", T0 + 1));
    expect(ends(n)).toBe(T0 + 30 * MIN);
    expect([boostCount(n, "gold"), studiesOf(n)[0].endsAt]).toEqual([2, T0 + 180 * MIN]);
    expect(JSON.stringify(s)).toBe(before);
  });

  it("finishes a building by the town's own clock, never before now", () => {
    const n = ok(hurryBuilding(ok(hurryBuilding(town(), 500, "gold", T0 + 1)), 500, "gold", T0 + 2));
    expect(ends(n)).toBeGreaterThan(T0 + 2);
    const done = advance(n, T0 + 5000);
    expect(ends(done)).toBeUndefined();
    expect(done.buildings.find((b) => b.id === 500)!.level).toBe(2);
  });

  it("works on a study, and three glasses finish it", () => {
    let s = town();
    for (let i = 0; i < 3; i++) s = ok(hurryStudy(s, "crop_rotation", "gold", T0 + 1 + i));
    expect(advance(s, T0 + 5000).research!.done).toContain("crop_rotation");
    expect(hurryStudy(s, "crop_rotation", "gold", T0 + 10)).toMatchObject({ ok: false });
  });

  it("halves everything at once with the horn", () => {
    const n = ok(blowHorn(town(), T0));
    expect([ends(n), studiesOf(n)[0].endsAt]).toEqual([T0 + 45 * MIN, T0 + 90 * MIN]);
    expect(blowHorn(n, T0 + 1)).toMatchObject({ ok: false });
  });

  it("rings the bell for twenty minutes, one at a time", () => {
    const n = ok(ringBell(town(), T0));
    expect(modifierMult(n, "sawmill", T0 + MIN)).toBe(BELL_MULT);
    expect(modifierMult(n, "house", T0 + MIN)).toBe(1);
    expect(ringBell(n, T0 + MIN)).toMatchObject({ ok: false, error: "The bell is still ringing" });
    expect(modifierMult(advance(n, T0 + 21 * MIN), "sawmill", T0 + 21 * MIN)).toBe(1);
  });

  it("refuses what cannot be done, and spends nothing", () => {
    const s = town();
    expect(hurryBuilding({ ...s, boosts: {} }, 500, "small", T0)).toMatchObject({ ok: false });
    expect(hurryBuilding(s, s.buildings[0].id, "small", T0)).toMatchObject({ ok: false });
    expect(hurryStudy(s, "masonry", "small", T0)).toMatchObject({ ok: false });
    const idle = newGame(7, T0);
    expect(blowHorn(idle, T0)).toMatchObject({ ok: false });
    expect(waitsOf(idle, T0)).toEqual([]);
  });

  it("offers the smallest glass that is enough, or the largest there is", () => {
    const s = town();
    expect([bestGlass(s, 4 * MIN), bestGlass(s, 10 * MIN), bestGlass(s, 5 * 60 * MIN), bestGlass({ ...s, boosts: {} }, MIN)]).toEqual(["small", "silver", "gold", null]);
  });

  it("gives every town a few to begin with, and more for playing", () => {
    let s = newGame(7, T0);
    for (const [k, v] of Object.entries(STARTER)) expect(boostCount(s, k as "small")).toBe(v);
    const from = s;
    for (let d = 0; d < 7; d++) s = ok(claimDaily(s, T0 + d * DAY_MS));
    expect(boostsGained(from, s)).toEqual([["small", 2], ["silver", 2], ["gold", 1], ["horn", 1], ["bell", 1]]);
    s = town(); s.filled = ORDERS_PER_GLASS - 1; s.orders = [{ order: { from: "x", wants: { wood: 1 }, coins: 1, reputation: 1 } as never, readyAt: 0 } as never];
    expect(boostsGained(s, ok(fulfilOrder(s, 0, T0)))).toEqual([["silver", 1]]);
  });

  it("gives a gold hourglass and a horn when the Town Hall grows", () => {
    const s = town();
    s.buildings[0].construction = { toLevel: 5, startedAt: T0, endsAt: T0 + MIN };
    const n = advance(s, T0 + 2 * MIN);
    expect(analyze(n).townhallLevel).toBe(5);
    expect(boostsGained(s, n)).toEqual([["gold", 1], ["horn", 1]]);
  });

  it("keeps twenty at most, goes with the player to another town, and stays out of challenges", () => {
    const s = town();
    earnBoost(s, "small", 99);
    expect(boostCount(s, "small")).toBe(BOOST_MAX);
    const other = newGame(8, T0);
    carryOver(s, other);
    expect(other.boosts).toEqual(s.boosts);
    const c = { ...s, challenge: {} as never };
    earnBoost(c, "gold");
    expect(boostCount(c, "gold")).toBe(0);
    expect(Object.values(BUILDINGS).some((b) => b.workers)).toBe(true);
  });
});
