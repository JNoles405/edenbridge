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

describe("school", () => {
  const base = () => {
    const s = town([
      { type: "house", level: 1, x: CENTER, y: CENTER - 3 },
      { type: "house", level: 1, x: CENTER + 2, y: CENTER - 3 },
      { type: "quarry", level: 1, x: CENTER + 4, y: CENTER, workers: 5 },
      { type: "school", level: 1, x: CENTER - 3, y: CENTER, workers: 2 },
    ]);
    s.resources.bread = 500;
    return s;
  };

  it("a course costs its price, takes its time, then makes the trade's crews faster", async () => {
    const { startCourse, advance, outputMult: om, COURSE_COST, COURSE_MS, COURSE_SEATS, SKILL_BONUS } = await import("./index");
    const s0 = base();
    const q = s0.buildings.find((b) => b.type === "quarry")!;
    const s1 = ok(startCourse(s0, "masonry", T0));
    expect(s1.resources.coins).toBe(s0.resources.coins - COURSE_COST.coins!);
    expect(s1.school!.course!.seats).toBe(COURSE_SEATS);
    const before = om(s1, q, T0);
    const mid = advance(s1, T0 + COURSE_MS - 1000);
    expect(mid.school!.skilled.masonry ?? 0).toBe(0);
    const done = advance(s1, T0 + COURSE_MS + 1000);
    expect(done.school!.skilled.masonry).toBe(COURSE_SEATS);
    expect(done.school!.course).toBeUndefined();
    // 4 of the quarry's 5 jobs skilled: +25% × 4/5. Mood moves a little in the meantime, so compare without it.
    const after = om({ ...done, contentment: s1.contentment }, q, T0 + COURSE_MS + 1000);
    expect(after / before).toBeCloseTo(1 + SKILL_BONUS * (4 / 5), 2);
    expect(done.chronicle!.some((e) => e.text.includes("masonry"))).toBe(true);
  });

  it("never trains more than a trade has jobs for, and refuses without a school or jobs", async () => {
    const { startCourse, advance, COURSE_MS } = await import("./index");
    const s0 = base();
    const s1 = advance(ok(startCourse(s0, "masonry", T0)), T0 + COURSE_MS + 1);
    const s2 = ok(startCourse(s1, "masonry", T0 + COURSE_MS + 1));
    expect(s2.school!.course!.seats).toBe(1); // 5 jobs, 4 already skilled
    const s3 = advance(s2, T0 + 2 * COURSE_MS + 2);
    expect(startCourse(s3, "masonry", T0 + 2 * COURSE_MS + 2)).toEqual({ ok: false, error: "Every job in this trade is already skilled" });
    expect(startCourse(s0, "fishing", T0)).toEqual({ ok: false, error: "No fishing jobs to train for" });
    const noSchool = structuredClone(s0);
    noSchool.buildings = noSchool.buildings.filter((b) => b.type !== "school");
    expect(startCourse(noSchool, "masonry", T0)).toEqual({ ok: false, error: "Build a school first" });
  });

  it("cancelling gives half the cost back and teaches nobody", async () => {
    const { startCourse, cancelCourse, COURSE_COST } = await import("./index");
    const s1 = ok(startCourse(base(), "masonry", T0));
    const s2 = ok(cancelCourse(s1, T0 + 1000));
    expect(s2.school!.course).toBeUndefined();
    expect(s2.resources.coins).toBeGreaterThanOrEqual(s1.resources.coins + COURSE_COST.coins! / 2);
    expect(s2.school!.skilled.masonry ?? 0).toBe(0);
  });
});

describe("daily gifts", () => {
  it("one gift a day; consecutive days build the streak, a missed day starts over", async () => {
    const { claimDaily, giftFor, DAY_MS, nextClaim } = await import("./index");
    const s0 = town([]);
    const s1 = ok(claimDaily(s0, T0));
    expect(s1.daily).toEqual({ streak: 1, last: Math.floor(T0 / DAY_MS) });
    expect(s1.resources.coins - s0.resources.coins).toBeGreaterThanOrEqual(giftFor(0, 1).bag.coins!);
    expect(claimDaily(s1, T0 + 1000)).toEqual({ ok: false, error: "Today's gift is already claimed" });
    let s = s1;
    for (let d = 1; d < 7; d++) s = ok(claimDaily(s, T0 + d * DAY_MS));
    expect(s.daily!.streak).toBe(7);
    expect(s.reputation).toBe(3 + (s.achievements?.length ?? 0)); // the seventh gift's 3, plus honours
    expect(s.achievements).toContain("faithful");
    // Skip a day: back to the first gift.
    const after = ok(claimDaily(s, T0 + 9 * DAY_MS));
    expect(after.daily!.streak).toBe(1);
    expect(nextClaim(after, T0 + 10 * DAY_MS)).toEqual({ available: true, streak: 2, index: 1 });
    expect(nextClaim(s, T0 + 7 * DAY_MS).index).toBe(0); // day 8 starts the cycle again, streak 8
  });
});

describe("bandit raids", () => {
  /** A town at Town Hall 3 with stored goods, and optionally staffed watchtowers. */
  async function raided(towers: number) {
    const s = town(Array.from({ length: towers }, (_, i) => ({ type: "watchtower" as const, level: 1, x: 3 + i * 2, y: 3, workers: 2 })));
    s.buildings.find((b) => b.type === "townhall")!.level = 3;
    s.resources.wood = 1000; s.resources.bread = 400; s.resources.coins = 5000;
    s.raid = { at: T0 + HOUR, strength: 50 };
    return s;
  }

  it("held off by enough defence: a bounty, reputation and the achievement", async () => {
    const { resolveRaids, towerDefence, analyze } = await import("./index");
    const s = await raided(3);
    expect(towerDefence(s)).toBe(60);
    const r = resolveRaids(s, analyze(s), T0 + HOUR)!;
    expect(r).toMatchObject({ held: true, strength: 50, defence: 60, bounty: 200 });
    expect(s.resources.coins).toBe(5200);
    expect(s.resources.wood).toBe(1000);
    expect(s.reputation).toBe(1);
    expect(s.raid).toBeUndefined();
    expect(s.raidsHeld).toBe(1);
  });

  it("not held: a share of every stored good is taken, never coins or buildings", async () => {
    const { resolveRaids, analyze } = await import("./index");
    const s = await raided(1); // 20 defence against 50: share = 0.1 + 0.25 * 0.6 = 0.25
    const n = s.buildings.length, lv = s.buildings.map((b) => b.level);
    const r = resolveRaids(s, analyze(s), T0 + HOUR)!;
    expect(r.held).toBe(false);
    expect(s.resources.wood).toBe(750);
    expect(s.resources.bread).toBe(300);
    expect(s.resources.coins).toBe(5000);
    expect(r.lost).toMatchObject({ wood: 250, bread: 100 });
    expect(s.buildings.length).toBe(n);
    expect(s.buildings.map((b) => b.level)).toEqual(lv);
    // With no defence at all the take is capped.
    const bare = await raided(0);
    resolveRaids(bare, analyze(bare), T0 + HOUR);
    expect(bare.resources.wood).toBe(650);
  });

  it("the militia costs bread and adds defenders for that raid only", async () => {
    const { callMilitia, analyze, militiaSize, defenceOf } = await import("./index");
    const s = await raided(0);
    for (let i = 0; i < 8; i++) s.buildings.push({ id: s.nextId++, type: "house", level: 3, x: 3 + i * 2, y: 8 });
    const size = militiaSize(analyze(s));
    expect(size).toBeGreaterThan(0);
    const s1 = ok(callMilitia(s, T0));
    expect(s1.raid!.militia).toBe(size);
    expect(defenceOf(s1)).toBe(size);
    expect(callMilitia(s1, T0)).toEqual({ ok: false, error: "The militia is already out" });
    const calm = structuredClone(s); delete calm.raid;
    expect(callMilitia(calm, T0)).toEqual({ ok: false, error: "No bandits are coming" });
  });

  it("no bandits below Town Hall 3; above it they come on some ticks, decided by the seed", async () => {
    const { raidFor, analyze, RAID_TICK_MS, RAID_WARN_MS } = await import("./index");
    const s = town([{ type: "house", level: 3, x: 5, y: 5 }]);
    const ticks = Array.from({ length: 40 }, (_, i) => s.seasonEpoch! + (i + 1) * RAID_TICK_MS);
    expect(ticks.every((t) => raidFor(s, analyze(s), t) === null)).toBe(true);
    s.buildings.find((b) => b.type === "townhall")!.level = 3;
    const raids = ticks.map((t) => raidFor(s, analyze(s), t)).filter(Boolean);
    expect(raids.length).toBeGreaterThan(4);
    expect(raids.length).toBeLessThan(30);
    expect(raids[0]!.at % RAID_TICK_MS).toBe((s.seasonEpoch! + RAID_WARN_MS) % RAID_TICK_MS);
    expect(raidFor(s, analyze(s), ticks[3])).toEqual(raidFor(s, analyze(s), ticks[3]));
  });
});
