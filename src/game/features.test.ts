// Tests for the features added after the first big round (game.test.ts holds the rest).
import { describe, expect, it } from "vitest";
import {
  CENTER, CONTENT_PER_SHIFT, NIGHT_SHIFT_MOOD_CAP, NIGHT_SHIFT_MULT, analyze, moodFactors, newGame, outputMult, setShift,
  type Building, type GameState,
} from "./index";

export const T0 = Date.UTC(2026, 0, 1);
export const HOUR = 3_600_000;
export const SEED = 42;

/** A new city with these finished buildings added (ids assigned from nextId). */
export function town(extra: Omit<Building, "id">[], seed = SEED): GameState {
  const s = newGame(seed, T0);
  for (const b of extra) s.buildings.push({ ...b, id: s.nextId++ });
  return s;
}

export function ok(r: { ok: true; state: GameState } | { ok: false; error: string }): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe("night shifts", () => {
  const base = () => town([
    { type: "quarry", level: 1, x: CENTER, y: CENTER - 3, workers: 0 },
    { type: "garden", level: 1, x: CENTER - 3, y: CENTER },
  ]);

  it("raises a workplace's output and costs mood per shift, capped", () => {
    const s0 = base();
    const q = s0.buildings.find((b) => b.type === "quarry")!;
    const s1 = ok(setShift(s0, q.id, true, T0));
    const q1 = s1.buildings.find((b) => b.id === q.id)!;
    expect(outputMult(s1, q1) / outputMult(s0, q)).toBeCloseTo(NIGHT_SHIFT_MULT);
    const f = moodFactors(s1, analyze(s1), 1, T0).find((x) => x.label === "A night shift");
    expect(f?.value).toBe(CONTENT_PER_SHIFT);
    // Many shifts never cost more than the cap.
    const many = structuredClone(s1);
    for (let i = 0; i < 10; i++) many.buildings.push({ id: 900 + i, type: "quarry", level: 1, x: 2 + i * 3, y: 2, nightShift: true });
    const fm = moodFactors(many, analyze(many), 1, T0).find((x) => x.label.endsWith("night shifts"));
    expect(fm?.value).toBe(NIGHT_SHIFT_MOOD_CAP);
    // Back to days.
    const s2 = ok(setShift(s1, q.id, false, T0));
    expect(s2.buildings.find((b) => b.id === q.id)!.nightShift).toBeUndefined();
    expect(s1.buildings.find((b) => b.id === q.id)!.nightShift).toBe(true); // input untouched
  });

  it("refuses buildings that make nothing, and repeats", () => {
    const s0 = base();
    const garden = s0.buildings.find((b) => b.type === "garden")!;
    expect(setShift(s0, garden.id, true, T0)).toEqual({ ok: false, error: "Only workshops and fields can work at night" });
    const q = s0.buildings.find((b) => b.type === "quarry")!;
    expect(setShift(s0, q.id, false, T0)).toEqual({ ok: false, error: "Already working days only" });
    expect(setShift(s0, 9999, true, T0)).toEqual({ ok: false, error: "No such building" });
  });
});

describe("honours", () => {
  it("names the town by its residents, pays each title's purse once, and never takes a title back", async () => {
    const { TITLES, titleFor, resolveHonours } = await import("./index");
    expect(titleFor(0)).toBe(0);
    expect(titleFor(TITLES[2].residents)).toBe(2);
    const s = town([]);
    const coins = s.resources.coins;
    // Jump straight to Town: Village's and Town's purses both arrive.
    const fake = { ...analyze(s), residents: TITLES[2].residents };
    const g = resolveHonours(s, fake, T0);
    expect(g.title).toBe(2);
    expect(s.title).toBe(2);
    expect(s.resources.coins).toBe(coins + TITLES[1].purse + TITLES[2].purse);
    // Fewer residents later: the title stays and nothing more is paid.
    const again = resolveHonours(s, { ...fake, residents: 0 }, T0);
    expect(again.title).toBeUndefined();
    expect(s.title).toBe(2);
    expect(s.resources.coins).toBe(coins + TITLES[1].purse + TITLES[2].purse);
  });

  it("awards each achievement once, with a point of reputation, through advance()", async () => {
    const { advance } = await import("./index");
    const s0 = town([{ type: "house", level: 1, x: CENTER, y: CENTER - 3 }]);
    s0.resources.coins = 20_000;
    const s1 = advance(s0, T0 + 1000);
    expect(s1.achievements).toEqual(expect.arrayContaining(["first_home", "rich"]));
    expect(s1.reputation).toBe(s1.achievements!.length);
    expect(s0.achievements).toBeUndefined(); // input untouched
    const s2 = advance(s1, T0 + 2000);
    expect(s2.achievements!.length).toBe(s1.achievements!.length);
    expect(s2.reputation).toBe(s1.reputation);
    expect(s2.chronicle!.filter((e) => e.text.startsWith("Honour earned")).length).toBe(s1.achievements!.length);
  });
});

describe("burghers and new goods", () => {
  it("townhouses pay 40% of their taxes with no luxuries, all of them with cloth and ale, and use them up", async () => {
    const { advance, analyze: an, LUX_BASE } = await import("./index");
    const make = (cloth: number, ale: number) => {
      const s = town([{ type: "townhouse", level: 1, x: CENTER, y: CENTER - 3 }]);
      Object.assign(s.resources, { bread: 400, cloth, ale });
      return s;
    };
    const none = make(0, 0), full = make(500, 500);
    const th = none.buildings.find((b) => b.type === "townhouse")!;
    const tax = an(none).reports.get(th.id)!.produces.coins!;
    const a0 = advance(none, T0 + HOUR), a1 = advance(full, T0 + HOUR);
    expect(a0.luxury).toEqual({ cloth: 0, ale: 0 });
    expect(a1.luxury).toEqual({ cloth: 1, ale: 1 });
    expect(a1.resources.cloth).toBeCloseTo(500 - 3, 0);
    expect(a1.resources.ale).toBeCloseTo(500 - 3, 0);
    // The difference is the 60% that the luxuries add (mood is the same in both towns).
    const extra = (a1.resources.coins - a0.resources.coins) / tax;
    expect(extra).toBeGreaterThan((1 - LUX_BASE) * 0.85);
    expect(extra).toBeLessThan((1 - LUX_BASE) * 1.25);
  });

  it("a sheep farm and a weaver turn wool into cloth", async () => {
    const { advance } = await import("./index");
    const s0 = town([
      { type: "house", level: 1, x: CENTER, y: CENTER - 3 },
      { type: "house", level: 1, x: CENTER, y: CENTER + 4 },
      { type: "sheepfarm", level: 1, x: CENTER + 4, y: CENTER, workers: 3 },
      { type: "weaver", level: 1, x: CENTER - 3, y: CENTER, workers: 3 },
    ]);
    s0.resources.bread = 400;
    const s1 = advance(s0, T0 + 2 * HOUR);
    expect(s1.resources.cloth).toBeGreaterThan(10);
    expect(s0.resources.cloth).toBe(0);
  });

  it("upgrades to level 6 and above need tools, lower ones do not", async () => {
    const { upgradeCost } = await import("./index");
    expect(upgradeCost("quarry", 5).tools).toBeUndefined();
    expect(upgradeCost("quarry", 6).tools).toBeGreaterThan(0);
    expect(upgradeCost("townhall", 6).tools).toBeGreaterThan(0);
    expect(upgradeCost("road", 6).tools).toBeUndefined();
  });

  it("an old save with none of the new goods runs and gains them at zero", async () => {
    const { advance } = await import("./index");
    const s0 = town([]);
    for (const r of ["wool", "cloth", "hops", "ale", "iron", "tools"] as const) delete (s0.resources as Partial<Record<string, number>>)[r];
    const s1 = advance(s0, T0 + HOUR);
    expect(s1.resources.tools).toBe(0);
    expect(Number.isFinite(s1.resources.coins)).toBe(true);
  });
});
