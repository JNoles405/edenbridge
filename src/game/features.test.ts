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
    const { claimDaily, giftFor, DAY_MS, nextClaim, advance } = await import("./index");
    const s0 = town([]);
    const s1 = ok(claimDaily(s0, T0));
    expect(s1.daily).toEqual({ streak: 1, last: Math.floor(T0 / DAY_MS) });
    expect(s1.resources.coins - s0.resources.coins).toBeGreaterThanOrEqual(giftFor(0, 1).bag.coins!);
    expect(claimDaily(s1, T0 + 1000)).toEqual({ ok: false, error: "Today's gift is already claimed" });
    let s = s1;
    for (let d = 1; d < 6; d++) s = ok(claimDaily(s, T0 + d * DAY_MS));
    // The seventh gift's 3 reputation, plus any honour it completes (other events may also move reputation over the week).
    const before = advance(s, T0 + 6 * DAY_MS);
    s = ok(claimDaily(s, T0 + 6 * DAY_MS));
    expect(s.daily!.streak).toBe(7);
    expect((s.reputation ?? 0) - (before.reputation ?? 0)).toBe(3 + (s.achievements?.length ?? 0) - (before.achievements?.length ?? 0));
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

describe("caravans", () => {
  /** A Town Hall 5 town with a staffed Trading Post and goods in store. */
  async function trader() {
    const s = town([{ type: "tradepost", level: 1, x: CENTER, y: CENTER - 3, workers: 2 }]);
    s.buildings.find((b) => b.type === "townhall")!.level = 5;
    s.resources.wood = 2000; s.resources.tools = 600; s.resources.coins = 5000;
    return s;
  }

  it("leaves with the goods at today's price, comes home with the coins", async () => {
    const { sendCaravan, marketPrice, MARKETS, advance } = await import("./index");
    const s = await trader();
    const salt = MARKETS[0];
    const price = marketPrice(s, salt, "wood", T0);
    expect(price).toBeGreaterThan(0);
    const s1 = ok(sendCaravan(s, salt.id, "wood", 300, false, T0));
    expect(s1.resources.wood).toBe(1700);
    expect(s1.caravans).toHaveLength(1);
    expect(s1.caravans![0]).toMatchObject({ market: 1, good: "wood", amount: 300, coins: Math.round(price * 300), returns: T0 + salt.tripMs });
    const before = advance(s1, T0 + salt.tripMs - 1);
    expect(before.caravans).toHaveLength(1);
    const home = advance(s1, T0 + salt.tripMs);
    expect(home.caravans).toEqual([]);
    expect(home.resources.coins - before.resources.coins).toBeCloseTo(Math.round(price * 300), 0);
    expect(home.caravansDone).toBe(1);
    expect(home.lastCaravan).toMatchObject({ market: 1, robbed: false });
    expect(home.chronicle!.some((e) => e.text.includes("came home from Saltmere"))).toBe(true);
  });

  it("refuses what the rules forbid", async () => {
    const { sendCaravan, MAX_CARAVANS } = await import("./index");
    const s = await trader();
    expect(sendCaravan(s, 99, "wood", 10, false, T0)).toEqual({ ok: false, error: "There is no such market" });
    expect(sendCaravan(s, 1, "tools", 10, false, T0)).toEqual({ ok: false, error: "Saltmere does not buy that" });
    expect(sendCaravan(s, 1, "wood", 501, false, T0)).toEqual({ ok: false, error: "A caravan carries at most 500" });
    expect(sendCaravan(s, 3, "tools", 700, false, T0).ok).toBe(false);
    const low = structuredClone(s); low.buildings.find((b) => b.type === "townhall")!.level = 4;
    expect(sendCaravan(low, 4, "tools", 10, false, T0)).toEqual({ ok: false, error: "Sunreach is reached from Town Hall level 5" });
    const idle = structuredClone(s); idle.buildings.find((b) => b.type === "tradepost")!.workers = 0;
    expect(sendCaravan(idle, 1, "wood", 10, false, T0)).toEqual({ ok: false, error: "A staffed Trading Post is needed to send caravans" });
    let t = s;
    for (let i = 0; i < MAX_CARAVANS; i++) t = ok(sendCaravan(t, 1, "wood", 10, false, T0));
    expect(sendCaravan(t, 1, "wood", 10, false, T0).ok).toBe(false);
  });

  it("guards cost coins up front and keep robbers off; unguarded far caravans are sometimes robbed", async () => {
    const { sendCaravan, robbedOnRoad, guardCost, MARKETS } = await import("./index");
    const s = await trader();
    const far = MARKETS[3];
    const g = ok(sendCaravan(s, far.id, "tools", 100, true, T0));
    expect(g.resources.coins).toBe(5000 - guardCost(g.caravans![0].coins));
    expect(robbedOnRoad(g, g.caravans![0])).toBe(false);
    const robbed = Array.from({ length: 400 }, (_, i) => robbedOnRoad(s, { id: i + 1, market: far.id, good: "tools", amount: 1, coins: 10, departs: T0, returns: T0, guarded: false })).filter(Boolean).length;
    expect(robbed).toBeGreaterThan(30);
    expect(robbed).toBeLessThan(90);
    // Saltmere's road is safe.
    expect(Array.from({ length: 100 }, (_, i) => robbedOnRoad(s, { id: i + 1, market: 1, good: "wood", amount: 1, coins: 10, departs: T0, returns: T0, guarded: false })).some(Boolean)).toBe(false);
  });

  it("prices hold within a price slot and move between slots", async () => {
    const { priceSwing, PRICE_MS } = await import("./index");
    const s = await trader();
    const e = s.seasonEpoch!;
    expect(priceSwing(s, 1, "wood", e + 1)).toBe(priceSwing(s, 1, "wood", e + PRICE_MS - 1));
    const swings = Array.from({ length: 30 }, (_, i) => priceSwing(s, 1, "wood", e + i * PRICE_MS));
    expect(new Set(swings).size).toBeGreaterThan(20);
    expect(Math.min(...swings)).toBeGreaterThanOrEqual(0.75);
    expect(Math.max(...swings)).toBeLessThan(1.35);
  });
});

describe("wonders", () => {
  const rich = (s: GameState) => { for (const r of Object.keys(s.resources) as (keyof GameState["resources"])[]) s.resources[r] = 50_000; return s; };

  it("one of each per town, from its Town Hall level", async () => {
    const { place } = await import("./index");
    const s = rich(town([]));
    s.buildings.find((b) => b.type === "townhall")!.level = 4;
    expect(place(s, "colossus", 5, 5, T0).ok).toBe(false);
    const s1 = ok(place(s, "gardens", CENTER + 5, CENTER, T0));
    expect(place(s1, "gardens", CENTER - 5, CENTER, T0)).toEqual({ ok: false, error: "Limit reached" });
  });

  it("gardens lift the mood, the colossus raises taxes, the observatory speeds studies", async () => {
    const { moodFactors, analyze, wonderTaxMult, startResearch, TECHS } = await import("./index");
    const s = rich(town([
      { type: "gardens", level: 2, x: 5, y: 5 },
      { type: "colossus", level: 3, x: 10, y: 5 },
      { type: "observatory", level: 5, x: 15, y: 5 },
      { type: "farm", level: 1, x: 5, y: 12, workers: 0 },
    ]));
    const a = analyze(s);
    expect(moodFactors(s, a, 1, T0).find((f) => f.label === "Hanging Gardens")?.value).toBe(6);
    expect(wonderTaxMult(s)).toBeCloseTo(1.24);
    const st = ok(startResearch(s, "crop_rotation", T0));
    expect(st.research!.current!.endsAt - T0).toBe(Math.round(TECHS.crop_rotation.minutes * 60_000 * 0.6));
    // A wonder on fire gives nothing until it is out.
    s.buildings.find((b) => b.type === "colossus")!.fire = { since: T0, endsAt: T0 + HOUR, doused: false };
    expect(wonderTaxMult(s)).toBe(1);
  });

  it("taxes really rise with the colossus", async () => {
    const { advance } = await import("./index");
    const homes = (extra: Omit<Building, "id">[]) => town([{ type: "house", level: 3, x: CENTER + 4, y: CENTER }, ...extra]);
    const plain = homes([]), grand = homes([{ type: "colossus", level: 5, x: 5, y: 5 }]);
    const gain = (s: GameState) => advance(s, T0 + HOUR).resources.coins - s.resources.coins;
    expect(gain(grand)).toBeGreaterThan(gain(plain));
  });
});

describe("land", () => {
  it("a new town owns the middle plots; building outside needs bought land", async () => {
    const { landOf, startPlots, place, buyLand, plotOf, landCost, PLOT } = await import("./index");
    const s = town([]);
    for (const r of Object.keys(s.resources) as (keyof GameState["resources"])[]) s.resources[r] = 50_000;
    expect(landOf(s)).toEqual(startPlots());
    // A garden just west of the starting land (column 1 of plots).
    const gx = 2 * PLOT - 1, gy = CENTER;
    const before = place(s, "garden", gx, gy, T0);
    if (before.ok) throw new Error("should be refused");
    expect(["Outside your land: buy that plot first", "Blocked by water", "Blocked by forest", "Blocked by rock"]).toContain(before.error);
    const cost = landCost(s);
    const s1 = ok(buyLand(s, plotOf(gx, gy), T0));
    expect(s1.land).toContain(plotOf(gx, gy));
    expect(s1.resources.coins).toBe(50_000 - cost.coins!);
    expect(landCost(s1).coins!).toBeGreaterThan(cost.coins!);
    expect(buyLand(s1, plotOf(gx, gy), T0)).toEqual({ ok: false, error: "You already own that land" });
    expect(buyLand(s1, plotOf(0, 0), T0)).toEqual({ ok: false, error: "Buy land next to land you own" });
  });

  it("grew without moving anything: old squares and plots keep their numbers, and the ground on them is the same", async () => {
    const { plotAt, plotXY, plotOf, squareKey, squareXY, generateTerrain, terrainOf, PLOTS, MAP_SIZE, OLD_MAP } = await import("./index");
    const all = new Set<number>();
    for (let y = 0; y < PLOTS; y++) for (let x = 0; x < PLOTS; x++) {
      const p = plotAt(x, y);
      if (x < 8 && y < 8) expect(p).toBe(y * 8 + x);
      expect(plotXY(p)).toEqual({ px: x, py: y });
      all.add(p);
    }
    expect([all.size, Math.max(...all)]).toEqual([PLOTS * PLOTS, PLOTS * PLOTS - 1]);
    expect(plotOf(47, 47)).toBe(63);
    for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (squareXY(squareKey(x, y)).x !== x || squareXY(squareKey(x, y)).y !== y) throw new Error(`square ${x},${y}`);
    expect(squareKey(5, 7)).toBe(7 * 48 + 5);
    // What a town dug before the map grew is still where it was dug.
    expect(terrainOf({ seed: 7, shaped: { [30 * 48 + 20]: "water" } })[30 * MAP_SIZE + 20]).toBe("water");
    // Taken from the 48 x 48 map before it grew.
    const print = (seed: number, island: Parameters<typeof generateTerrain>[1]) => { const t = generateTerrain(seed, island); let h = 7; for (let y = 0; y < OLD_MAP; y++) for (let x = 0; x < OLD_MAP; x++) h = Math.imul(h ^ t[y * MAP_SIZE + x].charCodeAt(0), 16777619) >>> 0; return h; };
    const was = {"river:7":3599631715,"river:42":3197906036,"wildwood:7":1123537827,"wildwood:42":1511667234,"highlands:7":1289965422,"highlands:42":3785772552,"lakeland:7":3675875714,"lakeland:42":1944295529,"shore:7":3519169459,"shore:42":4282549142,"dale:7":2892504630,"dale:42":2854390801,"deepwood:7":637136694,"deepwood:42":1899530521,"fen:7":4090223782,"fen:42":2317387986,"coast:7":4270669609,"coast:42":3250281932,"mountain:7":496600711,"mountain:42":3181833609,"drowned:7":68138671,"drowned:42":1299464115,"isle:7":3284610760,"isle:42":3942981508} as Record<string, number>;
    for (const [k, h] of Object.entries(was)) expect([k, print(Number(k.split(":")[1]), k.split(":")[0] as never)]).toEqual([k, h]);
  });

  it("can be built on and dug past the old edge", async () => {
    const { plotAt, startPlots, shapeLand, terrainOf, checkPlacement, place, advance, MAP_SIZE, OLD_MAP } = await import("./index");
    const s = town([]);
    s.buildings.find((b) => b.type === "townhall")!.level = 5;
    Object.assign(s.resources, { coins: 1e5, wood: 1e4, stone: 1e4, planks: 1e4 });
    s.land = [...startPlots(), ...[6, 7, 8, 9, 10, 11].flatMap((x) => [2, 3, 4].map((y) => plotAt(x, y)))].sort((a, b) => a - b);
    let at: [number, number] | null = null;
    for (let y = 12; y < 30 && !at; y++) for (let x = OLD_MAP; x < MAP_SIZE - 3 && !at; x++) if (!checkPlacement(s, "garden", x, y) && !checkPlacement(s, "garden", x + 2, y)) at = [x, y];
    const [x, y] = at!, built = ok(place(s, "garden", x, y, s.time)), dug = ok(shapeLand(built, "dig", x + 2, y, s.time)), after = advance(dug, s.time + 3_600_000);
    expect(terrainOf(after)[y * MAP_SIZE + x + 2]).toBe("water");
    expect(after.ground).toBeUndefined();
    expect(JSON.parse(JSON.stringify(after)).buildings.some((b: { type: string; x: number; y: number }) => b.type === "garden" && b.x === x && b.y === y)).toBe(true);
  });

  it("every plot a level 10 hall allows can be paid for", async () => {
    const { landCost, startPlots, PLOTS, PLOTS_PER_LEVEL } = await import("./index");
    const rest = Array.from({ length: PLOTS * PLOTS }, (_, i) => i).filter((p) => !startPlots().includes(p));
    const at = (n: number) => landCost({ buildings: [], land: [...startPlots(), ...rest.slice(0, n)] }).coins!;
    for (let n = 1; n < 10 * PLOTS_PER_LEVEL; n++) expect(at(n)).toBeGreaterThan(at(n - 1));
    expect(at(10 * PLOTS_PER_LEVEL - 1)).toBeLessThan(150_000);
  });

  it("never suggests a spot on undrained marsh", async () => {
    const { suggestSpot, checkPlacement, wetPlots, landOf, PLOTS } = await import("./index");
    let bogs = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const s = { ...town([]), seed, land: Array.from({ length: PLOTS * PLOTS }, (_, i) => i) };
      bogs += wetPlots(s).filter((p) => landOf(s).includes(p)).length;
      const at = suggestSpot(s, "garden")!, farm = suggestSpot(s, "fishery");
      expect(checkPlacement(s, "garden", at.x, at.y)).toBeNull();
      if (farm) expect(checkPlacement(s, "fishery", farm.x, farm.y)).toBeNull();
    }
    expect(bogs).toBeGreaterThan(0);
  });

  it("old saves keep every plot a building stands on; the Town Hall caps purchases", async () => {
    const { landOf, plotOf, buyLand, buyablePlots, PLOTS_PER_LEVEL } = await import("./index");
    const s = town([{ type: "garden", level: 1, x: 1, y: 1 }]);
    expect(landOf(s)).toContain(plotOf(1, 1));
    let t = town([]);
    for (const r of Object.keys(t.resources) as (keyof GameState["resources"])[]) t.resources[r] = 1e7;
    for (let i = 0; i < PLOTS_PER_LEVEL; i++) t = ok(buyLand(t, buyablePlots(t)[0], T0));
    expect(buyLand(t, buyablePlots(t)[0], T0)).toEqual({ ok: false, error: "Raise the Town Hall to buy more land (6 plots per level)" });
  });
});

describe("weather", () => {
  it("changes every two hours by the seed, with no storms in winter and no snow in summer", async () => {
    const { weatherAt, WEATHER_MS, seasonAt } = await import("./index");
    const s = town([]);
    const seen: Record<string, Set<string>> = {};
    for (let i = 0; i < 2000; i++) {
      const t = s.seasonEpoch! + i * WEATHER_MS + 1;
      const w = weatherAt(s, t);
      expect(weatherAt(s, w.endsAt - 1).kind).toBe(w.kind);
      (seen[seasonAt(s, w.startsAt).season] ??= new Set()).add(w.kind);
    }
    expect(seen.winter.has("storm")).toBe(false);
    expect(seen.summer.has("snow")).toBe(false);
    expect([...seen.spring].sort()).toEqual(["clear", "cloudy", "rain", "storm"]);
  });

  it("rain waters the fields, storms slow outdoor work, and lightning sets a fire as a storm begins", async () => {
    const { weatherAt, weatherMult, lightningTarget, resolveFires, WEATHER_MS, RAIN_MULT, STORM_MULT } = await import("./index");
    const s = town([{ type: "house", level: 2, x: CENTER + 4, y: CENTER }]);
    const find = (k: string) => {
      for (let i = 0; i < 5000; i++) { const t = s.seasonEpoch! + i * WEATHER_MS; if (weatherAt(s, t).kind === k) return t; }
      throw new Error("no " + k);
    };
    const rain = find("rain");
    expect(weatherMult(s, "farm", rain)).toBe(RAIN_MULT);
    expect(weatherMult(s, "bakery", rain)).toBe(1);
    const storm = find("storm");
    expect(weatherMult(s, "quarry", storm)).toBe(STORM_MULT);
    // Find a storm whose lightning strikes, and check a fire starts there.
    let strike = -1;
    for (let i = 0; i < 5000 && strike < 0; i++) {
      const t = s.seasonEpoch! + i * WEATHER_MS;
      if (lightningTarget(s, t, s.buildings.filter((b) => b.type === "house"))) strike = t;
    }
    expect(strike).toBeGreaterThan(0);
    const s2 = structuredClone(s);
    resolveFires(s2, strike);
    expect(s2.buildings.some((b) => b.fire)).toBe(true);
    expect(s2.lightning?.at).toBe(strike);
    // Not mid-storm: only as it begins.
    expect(lightningTarget(s, strike + 60_000, s.buildings)).toBeNull();
  });
});

describe("new-game options", () => {
  it("islands differ the way their blurbs say, and every one leaves the town site clear", async () => {
    const { generateTerrain, ISLANDS, MAP_SIZE } = await import("./index");
    const count = (island: keyof typeof ISLANDS, kind: string) => {
      let n = 0;
      for (let seed = 1; seed <= 20; seed++) n += generateTerrain(seed, island).filter((t) => t === kind).length;
      return n / 20;
    };
    expect(count("wildwood", "forest")).toBeGreaterThan(count("river", "forest") * 1.4);
    expect(count("highlands", "rock")).toBeGreaterThan(count("river", "rock") * 1.5);
    expect(count("lakeland", "water")).toBeGreaterThan(count("river", "water") + 40);
    for (const island of Object.keys(ISLANDS) as (keyof typeof ISLANDS)[]) {
      const t = generateTerrain(5, island);
      for (let y = CENTER - 3; y <= CENTER + 5; y++) for (let x = CENTER - 3; x <= CENTER + 5; x++) expect(t[y * MAP_SIZE + x]).toBe("grass");
    }
    // The default is the river valley, as before.
    expect(generateTerrain(5)).toBe(generateTerrain(5, "river"));
  });

  it("difficulty sets the starting goods, and how often fires and bandits come", async () => {
    const { newGame, fireChance, raidFor, analyze, RAID_TICK_MS, START_RESOURCES } = await import("./index");
    const easy = newGame(9, T0, { difficulty: "easy" }), normal = newGame(9, T0), hard = newGame(9, T0, { difficulty: "hard", island: "highlands" });
    expect(easy.resources.coins).toBe(START_RESOURCES.coins * 2);
    expect(normal.resources.coins).toBe(START_RESOURCES.coins);
    expect(hard.resources.coins).toBe(Math.round(START_RESOURCES.coins * 0.6));
    expect(hard.island).toBe("highlands");
    expect(normal.difficulty).toBeUndefined();
    const house = { id: 99, type: "house" as const, level: 1, x: 5, y: 5 };
    expect(fireChance(hard, house) / fireChance(normal, house)).toBeCloseTo(1.5);
    const raids = (s: GameState) => {
      const t = structuredClone(s);
      t.buildings.find((b) => b.type === "townhall")!.level = 3;
      t.buildings.push({ id: 500, type: "house", level: 3, x: CENTER + 4, y: CENTER });
      return Array.from({ length: 300 }, (_, i) => raidFor(t, analyze(t), t.seasonEpoch! + (i + 1) * RAID_TICK_MS)).filter(Boolean).length;
    };
    expect(raids(easy)).toBeLessThan(raids(normal));
    expect(raids(hard)).toBeGreaterThan(raids(normal));
  });
});

describe("world map", () => {
  it("places the town on land, three neighbours and the markets near it, the same way every time", async () => {
    const { worldPlaces, newGame, MARKETS, UNITS_PER_HOUR, biomeAt, settleable } = await import("./index");
    const s = newGame(7, T0);
    const a = worldPlaces(s, 3), b = worldPlaces(s, 3);
    expect(a).toEqual(b);
    const home = a[0];
    expect(home.kind).toBe("home");
    for (const p of a) expect(settleable(biomeAt(p.x, p.y, 4))).toBe(true);
    expect(a.filter((p) => p.kind === "neighbour")).toHaveLength(3);
    const markets = a.filter((p) => p.kind === "market");
    expect(markets).toHaveLength(MARKETS.length);
    // On every map there is room to draw each town clear of the others.
    for (let seed = 1; seed <= 40; seed++) {
      const p = worldPlaces(newGame(seed, T0), 5);
      for (const [i, q] of p.entries()) for (const o of p.slice(i + 1)) expect(Math.hypot(q.x - o.x, q.y - o.y), `${seed} ${q.name} ${o.name}`).toBeGreaterThanOrEqual(13);
    }
    for (const p of markets) {
      const m = MARKETS.find((x) => x.id === p.id)!;
      // About as far as the trip (pushed onto land if the spot was at sea).
      expect(Math.abs(Math.hypot(p.x - home.x, p.y - home.y) - (m.tripMs / 3_600_000) * UNITS_PER_HOUR)).toBeLessThan(40);
      expect(p.locked).toBe(m.unlockAt > 3);
    }
  });

  it("has a real world: sea at the edges, land in the middle, several kinds of country", async () => {
    const { biomeAt, WORLD_SIZE } = await import("./index");
    expect(["deep", "sea"]).toContain(biomeAt(10, 10));
    const kinds = new Set<string>();
    for (let i = 0; i < 40; i++) for (let j = 0; j < 40; j++) kinds.add(biomeAt(WORLD_SIZE * (0.15 + i * 0.0175), WORLD_SIZE * (0.15 + j * 0.0175), 4));
    for (const k of ["sea", "grass", "forest", "hills", "mountain"]) expect(kinds).toContain(k);
  });

  it("gives every player a fixed spot on land, spread over the world", async () => {
    const { worldPlaces, worldSpot, newGame, WORLD_SIZE, biomeAt, settleable } = await import("./index");
    const s = newGame(7, T0);
    const others = Array.from({ length: 60 }, (_, i) => ({ owner: `user_${i}`, name: `P${i}`, title: "Hamlet", residents: 4 + i }));
    const p = worldPlaces(s, 3, others, "user_me").filter((x) => x.kind === "player");
    expect(p).toHaveLength(60);
    for (const q of p) { expect(settleable(biomeAt(q.x, q.y, 4))).toBe(true); expect(q.x).toBeGreaterThan(0); expect(q.x).toBeLessThan(WORLD_SIZE); }
    expect(worldSpot("user_a")).toEqual(worldSpot("user_a"));
    expect(new Set(p.map((q) => `${q.x},${q.y}`)).size).toBeGreaterThan(55);
    const xs = p.map((q) => q.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(WORLD_SIZE / 3);
  });

  it("shows a caravan halfway out at a quarter of its trip, and at the market at half", async () => {
    const { worldPlaces, caravanPositions, newGame } = await import("./index");
    const s = newGame(7, T0);
    s.caravans = [{ id: 1, market: 1, good: "wood", amount: 100, coins: 100, departs: T0, returns: T0 + 4_000, guarded: false }];
    const places = worldPlaces(s, 3), m = places.find((p) => p.kind === "market" && p.id === 1)!, home = places[0];
    const [q] = caravanPositions(s, places, T0 + 1_000);
    expect(q.x).toBeCloseTo((home.x + m.x) / 2);
    expect(q.heading).toBe("out");
    const [h] = caravanPositions(s, places, T0 + 2_000);
    expect(h.x).toBeCloseTo(m.x);
  });
});

describe("workshop pace", () => {
  it("rush makes more for the same inputs per item; careful makes less from fewer; both cost or spare as stated", async () => {
    const { setPace, PACE, RUSH_MOOD, RUSH_MOOD_CAP, fireChance } = await import("./index");
    // A sawmill with a full crew; enough residents from the starting cottages plus a few more.
    const s0 = town([
      { type: "sawmill", level: 1, x: CENTER + 3, y: CENTER - 3, workers: 2 },
      { type: "house", level: 3, x: CENTER - 4, y: CENTER - 4 },
      { type: "house", level: 3, x: CENTER - 4, y: CENTER + 4 },
    ]);
    const mill = s0.buildings.find((b) => b.type === "sawmill")!;
    const rep = (s: GameState) => analyze(s).reports.get(mill.id)!;
    const r0 = rep(s0);
    expect(r0.produces.planks).toBeGreaterThan(0);
    const rush = ok(setPace(s0, mill.id, "rush", T0)), careful = ok(setPace(s0, mill.id, "careful", T0));
    expect(rep(rush).produces.planks! / r0.produces.planks!).toBeCloseTo(PACE.rush.out);
    expect(rep(rush).consumes.wood! / r0.consumes.wood!).toBeCloseTo(PACE.rush.inputs);
    expect(rep(careful).produces.planks! / r0.produces.planks!).toBeCloseTo(PACE.careful.out);
    // Careful: fewer inputs per plank.
    expect(rep(careful).consumes.wood! / rep(careful).produces.planks!).toBeLessThan(r0.consumes.wood! / r0.produces.planks!);
    // Rush raises the fire risk and costs mood, capped.
    const m1 = rush.buildings.find((b) => b.id === mill.id)!;
    expect(fireChance(rush, m1) / fireChance(s0, mill)).toBeCloseTo(PACE.rush.fire);
    expect(moodFactors(rush, analyze(rush), 1, T0).find((f) => f.label === "A rushed workshop")?.value).toBe(RUSH_MOOD);
    const many = structuredClone(rush);
    for (let i = 0; i < 10; i++) many.buildings.push({ id: 950 + i, type: "sawmill", level: 1, x: 2 + i * 3, y: 2, pace: "rush" });
    expect(moodFactors(many, analyze(many), 1, T0).find((f) => f.label.endsWith("rushed workshops"))?.value).toBe(RUSH_MOOD_CAP);
    // Back to steady; input untouched.
    const back = ok(setPace(rush, mill.id, null, T0));
    expect(back.buildings.find((b) => b.id === mill.id)!.pace).toBeUndefined();
    expect(m1.pace).toBe("rush");
  });

  it("refuses careful work without inputs, homes, and repeats", async () => {
    const { setPace } = await import("./index");
    const s0 = town([{ type: "quarry", level: 1, x: CENTER, y: CENTER - 3, workers: 0 }]);
    const q = s0.buildings.find((b) => b.type === "quarry")!;
    expect(setPace(s0, q.id, "careful", T0).ok).toBe(false);
    expect(setPace(s0, q.id, "rush", T0).ok).toBe(true);
    expect(setPace(s0, q.id, null, T0).ok).toBe(false);
    const hall = s0.buildings.find((b) => b.type === "townhall")!;
    expect(setPace(s0, hall.id, "rush", T0).ok).toBe(false);
  });
});

describe("dilemmas (events with choices)", () => {
  /** A town big enough for dilemmas, at its first dilemma tick that brings one. */
  async function withDilemma() {
    const { advance, DILEMMA_TICK_MS } = await import("./index");
    let s = town([
      { type: "house", level: 3, x: CENTER - 4, y: CENTER - 4 },
      { type: "house", level: 3, x: CENTER - 4, y: CENTER + 4 },
      { type: "sawmill", level: 1, x: CENTER + 3, y: CENTER - 3, workers: 0 },
    ]);
    s.resources = { ...s.resources, coins: 50_000, bread: 5_000, planks: 5_000, wood: 5_000 };
    for (let i = 1; i <= 40 && !s.dilemma; i++) s = advance(s, s.seasonEpoch! + i * DILEMMA_TICK_MS);
    return s;
  }

  it("come on dilemma ticks, the same way for the same seed", async () => {
    const a = await withDilemma(), b = await withDilemma();
    expect(a.dilemma).toBeDefined();
    expect(a.dilemma).toEqual(b.dilemma);
    expect(a.dilemma!.options.length).toBeGreaterThanOrEqual(2);
  });

  it("answering applies the choice once, pays its cost, and writes the chronicle", async () => {
    const { answerDilemma, canChoose } = await import("./index");
    const s = await withDilemma();
    const d = s.dilemma!;
    const o = d.options[0];
    expect(canChoose(s, o)).toBe(true);
    const r = ok(answerDilemma(s, 0, s.time));
    expect(r.dilemma).toBeUndefined();
    for (const [k, v] of Object.entries(o.effect.cost ?? {})) expect(r.resources[k as "coins"]).toBeCloseTo(s.resources[k as "coins"] - v + (o.effect.gives?.[k as "coins"] ?? 0), 0);
    expect(r.chronicle!.at(-1)!.text.startsWith(o.outcome)).toBe(true);
    expect(answerDilemma(r, 0, s.time)).toEqual({ ok: false, error: "Nothing to answer" });
    expect(s.dilemma).toBeDefined(); // input untouched
  });

  it("left unanswered, the town takes the last option when it runs out", async () => {
    const { advance } = await import("./index");
    const s = await withDilemma();
    const d = s.dilemma!;
    const later = advance(s, d.until + 1);
    expect(later.dilemma?.arrivedAt === d.arrivedAt).toBe(false);
    expect(later.chronicle!.some((c) => c.text.includes(d.options.at(-1)!.outcome) && c.text.includes("No answer"))).toBe(true);
  });

  it("a timed modifier changes output until it ends", async () => {
    const { applyOption, modifierMult } = await import("./index");
    const s = town([]);
    const d = { kind: "rush_orders" as const, slot: 1, arrivedAt: T0, until: T0 + 1, options: [{ label: "x", outcome: "x", effect: { modifier: { label: "Rush orders", types: ["sawmill" as const], mult: 1.4, hours: 6 } } }] };
    applyOption(s, d, 0, T0, 1000);
    expect(modifierMult(s, "sawmill", T0 + HOUR)).toBeCloseTo(1.4);
    expect(modifierMult(s, "farm", T0 + HOUR)).toBe(1);
    expect(modifierMult(s, "sawmill", T0 + 7 * HOUR)).toBe(1);
  });
});

describe("neighbour quests", () => {
  async function questTown() {
    const { advance } = await import("./index");
    const s = town([
      { type: "woodcutter", level: 1, x: CENTER + 3, y: CENTER - 3, workers: 0 },
      { type: "quarry", level: 1, x: CENTER - 4, y: CENTER + 3, workers: 0 },
    ]);
    s.buildings.find((b) => b.type === "townhall")!.level = 2;
    s.resources = { ...s.resources, wood: 900, stone: 900, coins: 1000 };
    return advance(s, T0 + 60_000);
  }

  it("each neighbour asks for a good the town makes, the same way each time", async () => {
    const { questsOf, neighbourTowns } = await import("./index");
    const s = await questTown(), again = await questTown();
    const qs = questsOf(s, 2);
    expect(qs.length).toBe(neighbourTowns(s.seed).length);
    for (const q of qs) expect(["wood", "stone"]).toContain(q.good);
    expect(qs).toEqual(questsOf(again, 2));
  });

  it("delivering pays, raises friendship and the route's return, and brings the next request", async () => {
    const { questsOf, fulfilQuest, friendshipOf, routeFriendMult } = await import("./index");
    const s = await questTown();
    const q = questsOf(s, 2)[0];
    const r = ok(fulfilQuest(s, q.town.id, s.time));
    expect(r.resources[q.good]).toBeCloseTo(s.resources[q.good] - q.amount, 0);
    expect(r.resources.coins).toBeCloseTo(s.resources.coins + q.reward.coins!, 0);
    expect(friendshipOf(r, q.town.id)).toBe(1);
    expect(routeFriendMult(r, q.town.id)).toBeCloseTo(1.03);
    expect(questsOf(r, 2).find((x) => x.town.id === q.town.id)!.n).toBe(1);
    const poor = structuredClone(s);
    poor.resources[q.good] = 0;
    expect(fulfilQuest(poor, q.town.id, s.time)).toEqual({ ok: false, error: "Not enough goods" });
  });

  it("a request left a day runs out, costing friendship, and a new one comes", async () => {
    const { questsOf, fulfilQuest, friendshipOf, advance, QUEST_MS } = await import("./index");
    let s = await questTown();
    const q = questsOf(s, 2)[0];
    s = ok(fulfilQuest(s, q.town.id, s.time));
    s = ok(fulfilQuest(s, q.town.id, s.time));
    expect(friendshipOf(s, q.town.id)).toBe(2);
    const later = advance(s, s.time + QUEST_MS + 1000);
    expect(friendshipOf(later, q.town.id)).toBe(1);
    expect(questsOf(later, 2).find((x) => x.town.id === q.town.id)!.n).toBe(3);
    expect(later.chronicle!.some((c) => c.text.includes(q.town.name) && c.text.includes("gave up"))).toBe(true);
  });
});

describe("fine goods", () => {
  it("workshops make 2% of their output as fine goods; careful doubles it, rush halves it; they sell for 40 coins", async () => {
    const { analyze, setPace, sellFine, FINE_VALUE, FINE_RATE } = await import("./index");
    const s = town([{ type: "sawmill", level: 1, x: CENTER + 3, y: CENTER - 3, workers: 0 }]);
    const mill = s.buildings.find((b) => b.type === "sawmill")!;
    mill.workers = analyze(s).reports.get(mill.id)!.jobs;
    const rep = (x: typeof s) => analyze(x).reports.get(mill.id)!.produces;
    const p = rep(s);
    expect(p.fine).toBeCloseTo(p.planks! * FINE_RATE);
    const careful = ok(setPace(s, mill.id, "careful", T0));
    expect(rep(careful).fine).toBeCloseTo(rep(careful).planks! * FINE_RATE * 2);
    const rush = ok(setPace(s, mill.id, "rush", T0));
    expect(rep(rush).fine).toBeCloseTo(rep(rush).planks! * FINE_RATE * 0.5);
    // Producers without inputs make none.
    const wc = town([{ type: "woodcutter", level: 1, x: CENTER + 3, y: CENTER - 3, workers: 4 }]);
    expect(analyze(wc).reports.get(wc.buildings.find((b) => b.type === "woodcutter")!.id)!.produces.fine).toBeUndefined();
    const rich = structuredClone(s);
    rich.resources.fine = 5.7;
    const sold = ok(sellFine(rich, T0));
    expect(sold.resources.coins - rich.resources.coins).toBeCloseTo(5 * FINE_VALUE, 0);
    expect(sellFine(s, T0)).toEqual({ ok: false, error: "No fine goods to sell" });
  });
});

describe("town paths", () => {
  it("chosen once at Town Hall 5: trade pays more, craft upgrades cheaper, faith lifts mood", async () => {
    const { choosePath, payMult, pathCost, upgradeCost, moodFactors, analyze, upgrade } = await import("./index");
    const s = town([]);
    expect(choosePath(s, "trade", T0)).toEqual({ ok: false, error: "Needs Town Hall level 5" });
    s.buildings.find((b) => b.type === "townhall")!.level = 5;
    const trade = ok(choosePath(s, "trade", T0));
    expect(payMult(trade) / payMult(s)).toBeCloseTo(1.15);
    expect(choosePath(trade, "faith", T0)).toEqual({ ok: false, error: "The town has already chosen its path" });
    const craft = ok(choosePath(s, "craft", T0));
    const full = upgradeCost("townhall", 6);
    const cheap = pathCost(craft, full);
    for (const [r, v] of Object.entries(full)) expect(cheap[r as "coins"]).toBe(Math.max(5, Math.round((v! * 0.85) / 5) * 5));
    craft.resources = { ...craft.resources, ...Object.fromEntries(Object.entries(full).map(([r, v]) => [r, v! * 2])) };
    const up = ok(upgrade(craft, craft.buildings.find((b) => b.type === "townhall")!.id, T0));
    expect(up.resources.coins).toBeCloseTo(craft.resources.coins - cheap.coins!, 0);
    const faith = ok(choosePath(s, "faith", T0));
    expect(moodFactors(faith, analyze(faith), 1, T0).find((f) => f.label === "Path of Faith")?.value).toBe(6);
    expect(faith.chronicle!.at(-1)!.text).toContain("Path of Faith");
  });
});

describe("town names", () => {
  it("names and renames the town, writes the chronicle, and refuses bad names", async () => {
    const { renameTown, nameProblem, worldPlaces } = await import("./index");
    const s = town([]);
    const a = ok(renameTown(s, "  Oak   Hollow ", T0));
    expect(a.name).toBe("Oak Hollow");
    expect(a.chronicle!.at(-1)!.text).toContain("named their town Oak Hollow");
    expect(worldPlaces(a, 1)[0].name).toBe("Oak Hollow");
    const b = ok(renameTown(a, "Saint-Brévin", T0));
    expect(b.chronicle!.at(-1)!.text).toContain("Oak Hollow took a new name: Saint-Brévin");
    expect(renameTown(b, "Saint-Brévin", T0)).toEqual({ ok: false, error: "That is already its name" });
    expect(nameProblem("x")).toBe("A name needs at least 2 letters");
    expect(nameProblem("a".repeat(25))).toBe("At most 24 letters");
    expect(nameProblem("<script>")).toBe("Letters, numbers, spaces and ' - . only");
    expect(s.name).toBeUndefined();
  });
});

describe("daughter towns", () => {
  it("needs Town Hall 10, then starts a fresh town that keeps honours and a legacy bonus", async () => {
    const { foundDaughterTown, legacyMult, LEGACY_COINS, newGame, outputMult } = await import("./index");
    const s = town([]);
    expect(foundDaughterTown(s, 99, "Newbridge", T0)).toEqual({ ok: false, error: "Needs Town Hall level 10" });
    const top = structuredClone(s);
    top.buildings.find((b) => b.type === "townhall")!.level = 10;
    top.name = "Oakhollow";
    top.achievements = ["first_house"];
    top.reputation = 7;
    expect(foundDaughterTown(top, 99, "Oakhollow", T0)).toEqual({ ok: false, error: "Give the new town its own name" });
    expect(foundDaughterTown(top, 99, "x", T0).ok).toBe(false);
    const d = ok(foundDaughterTown(top, 99, "Newbridge", T0 + HOUR));
    const fresh = newGame(99, T0 + HOUR);
    expect(d.seed).toBe(99);
    expect(d.name).toBe("Newbridge");
    expect(d.buildings.length).toBe(fresh.buildings.length);
    expect(d.legacy).toMatchObject({ generation: 1, ancestors: [{ name: "Oakhollow", leftAt: T0 + HOUR }] });
    expect(d.achievements).toContain("first_house");
    expect(d.reputation).toBeGreaterThanOrEqual(7); // honours earned on the way add some
    expect(d.resources.coins).toBe(fresh.resources.coins + LEGACY_COINS);
    expect(legacyMult(d)).toBeCloseTo(1.1, 5);
    // The bonus reaches a workplace's output, and caps at +50%.
    const farm = { id: 900, type: "farm" as const, level: 1, x: 0, y: 0 };
    const base = { ...fresh, buildings: [...fresh.buildings, farm] };
    const heir = { ...d, buildings: [...d.buildings, farm], contentment: fresh.contentment };
    expect(outputMult(heir, farm) / outputMult(base, farm)).toBeCloseTo(1.1 * 1.05, 5); // and what the old town learned of its land (lands.ts)
    expect(legacyMult({ ...d, legacy: { generation: 9, ancestors: [] } })).toBeCloseTo(1.5, 5);
    expect(top.legacy).toBeUndefined();
  });
});

describe("advisor", () => {
  it("puts fires first, warns when food runs short, and points at the fix", async () => {
    const { advise, analyze, netRates } = await import("./index");
    const s = town([
      { type: "house", level: 1, x: CENTER + 4, y: CENTER },
      { type: "house", level: 1, x: CENTER + 4, y: CENTER + 2 },
    ]);
    s.resources.bread = 0.5; s.resources.fish = 0; s.resources.grain = 0;
    const a = analyze(s);
    const calm = advise(s, a, netRates(s, a));
    const food = calm.find((x) => x.icon === "🍞");
    expect(food).toMatchObject({ level: 3, fix: { build: "farm" } });
    const burning = structuredClone(s);
    burning.buildings[burning.buildings.length - 1].fire = { since: T0 } as never;
    const b = analyze(burning);
    const list = advise(burning, b, netRates(burning, b));
    expect(list[0]).toMatchObject({ level: 3, icon: "🔥", fix: { id: burning.buildings[burning.buildings.length - 1].id } });
    // Worst first throughout.
    expect(list.map((x) => x.level)).toEqual([...list.map((x) => x.level)].sort((p, q) => q - p));
  });
});

describe("townsfolk", () => {
  it("walks a villager's story step by step and grants the perk at the end", async () => {
    const { helpFolk, folkWaiting, folkMult, folkMood, FOLK, FOLK_WAIT_MS, analyze, outputMult } = await import("./index");
    let s = town([{ type: "farm", level: 1, x: CENTER + 5, y: CENTER }]);
    s.resources.planks = 100; s.resources.grain = 500;
    expect(folkWaiting(s, T0)).toEqual(["bram"]);
    s = ok(helpFolk(s, "bram", T0));
    expect(s.resources.planks).toBe(70);
    expect(s.folk?.bram).toEqual({ step: 1, next: T0 + FOLK_WAIT_MS });
    expect(helpFolk(s, "bram", T0 + 1000)).toEqual({ ok: false, error: "Old Bram is busy for now" });
    expect(folkWaiting(s, T0 + 1000)).toEqual([]);
    const t1 = T0 + FOLK_WAIT_MS;
    s = ok(helpFolk(s, "bram", t1));
    // Step 3 needs a second farm.
    const t2 = t1 + FOLK_WAIT_MS;
    expect(helpFolk(s, "bram", t2)).toEqual({ ok: false, error: "Needs: Two farms" });
    s.buildings.push({ id: s.nextId++, type: "farm", level: 1, x: CENTER + 8, y: CENTER });
    const before = s.buildings.find((b) => b.type === "farm")!;
    const m0 = outputMult(s, before, t2);
    s = ok(helpFolk(s, "bram", t2));
    expect(folkMult(s, "farm")).toBeCloseTo(1.1, 5);
    expect(outputMult(s, before, t2) / m0).toBeCloseTo(1.1, 5);
    expect(s.chronicle!.at(-1)!.text).toContain(FOLK.bram.perk.text);
    expect(helpFolk(s, "bram", t2 + FOLK_WAIT_MS).ok).toBe(false);
    // Ada waits for Town Hall 2; her perk is mood.
    expect(analyze(s).townhallLevel).toBe(1);
    expect(folkWaiting(s, t2 + FOLK_WAIT_MS)).toEqual([]);
    expect(folkMood({ ...s, folk: { ada: { step: 3, next: 0 } } })).toBe(5);
  });
});

describe("expeditions", () => {
  it("sends one party at a time, settles on return, and leads to a ruin after three map pieces", async () => {
    const { startExpedition, returnExpedition, expeditionFind, EXPEDITIONS, FRAGMENTS_FOR_RUIN, RUIN_REWARD } = await import("./index");
    const s = town([]);
    expect(startExpedition(s, "scouts", T0)).toEqual({ ok: false, error: "Needs Town Hall level 2" });
    s.buildings.find((b) => b.type === "townhall")!.level = 2;
    s.resources.bread = 100;
    const out = ok(startExpedition(s, "scouts", T0));
    expect(out.resources.coins).toBe(s.resources.coins - (EXPEDITIONS.scouts.cost.coins ?? 0));
    expect(startExpedition(out, "trek", T0 + 1)).toEqual({ ok: false, error: "A party is already out" });
    expect(returnExpedition(out, T0 + HOUR)).toMatchObject({ ok: false, error: "They are not back yet" });
    const back = returnExpedition(out, T0 + 2 * HOUR);
    expect(back.ok && back.state.expedition).toBeUndefined();
    expect(back.find).toEqual(expeditionFind(out.seed, out.expedition!, 0));
    // Over many rolls every kind of find turns up, treks more often rare.
    const kinds = (k: "scouts" | "trek") => {
      const n: Record<string, number> = {};
      for (let i = 1; i <= 2000; i++) { const f = expeditionFind(7, { kind: k, n: i, from: 0, back: 0 }, 0).kind; n[f] = (n[f] ?? 0) + 1; }
      return n;
    };
    const sc = kinds("scouts"), tr = kinds("trek");
    expect(Object.keys(sc).sort()).toEqual(["fragment", "goods", "rare", "tale"]);
    expect(tr.rare).toBeGreaterThan(sc.rare * 1.2);
    // The last fragment finds the ruin.
    let seq = 0, found = false;
    while (!found && seq < 500) { seq++; const f = expeditionFind(s.seed, { kind: "trek", n: seq, from: 0, back: 0 }, FRAGMENTS_FOR_RUIN - 1); found = f.kind === "fragment" && f.ruin; }
    const last = { ...structuredClone(out), fragments: FRAGMENTS_FOR_RUIN - 1, expedition: { kind: "trek" as const, n: seq, from: T0, back: T0 } };
    const r = ok(returnExpedition(last, T0 + 1));
    expect(r.fragments).toBe(0);
    expect(r.ruins).toBe(1);
    expect(r.resources.fine - last.resources.fine).toBeCloseTo(RUIN_REWARD.fine, 3);
  });
});

describe("fine-craft chains", () => {
  it("turns wood and stone into glass, iron and glass into fine goods, planks and cloth into books", async () => {
    const { BUILDINGS, makesFine } = await import("./index");
    expect(BUILDINGS.glassworks.produces).toEqual({ glass: 19 });
    expect(BUILDINGS.jeweller.consumes).toEqual({ iron: 10, glass: 10 });
    expect(BUILDINGS.printer.consumes).toEqual({ planks: 15, cloth: 10 });
    // The jeweller's output is already fine goods; no fine work on top.
    expect(makesFine("jeweller")).toBe(false);
    expect(makesFine("glassworks")).toBe(true);
  });

  it("makes studies faster with each printing-house level, capped", async () => {
    const { printStudyMult, newGame } = await import("./index");
    const s = newGame(7, T0);
    const add = (levels: number[]) => ({ ...s, buildings: [...s.buildings, ...levels.map((level, i) => ({ id: 900 + i, type: "printer" as const, x: 1 + i * 2, y: 1, level }))] });
    expect(printStudyMult(s)).toBe(1);
    expect(printStudyMult(add([3]))).toBeCloseTo(0.88, 5);
    expect(printStudyMult(add([10, 10]))).toBeCloseTo(0.7, 5);
    expect(printStudyMult(add([0]))).toBe(1);
  });

  it("fills the new goods in on old saves", async () => {
    const { migrate, newGame } = await import("./index");
    const s = newGame(7, T0);
    const { glass: _g, books: _b, ...old } = s.resources;
    void _g; void _b;
    const m = migrate({ ...s, resources: old as typeof s.resources });
    expect(m.resources.glass).toBe(0);
    expect(m.resources.books).toBe(0);
  });
});

describe("disasters with omens", () => {
  /** A town at Town Hall 3 and the first season (from T0) that has a disaster of `kind`. */
  async function findDisaster(kind: string) {
    const { disasterOf, SEASON_MS } = await import("./index");
    const s = town([]);
    s.buildings = s.buildings.map((b) => (b.type === "townhall" ? { ...b, level: 3 } : b));
    for (let k = 0; k < 200; k++) {
      const d = disasterOf(s, T0 + k * SEASON_MS + 1);
      if (d?.kind === kind) return { s, d };
    }
    throw new Error("no " + kind);
  }

  it("shows an omen first, then strikes, then ends", async () => {
    const { omenAt, nextOmenChange } = await import("./index");
    const { s, d } = await findDisaster("drought");
    expect(omenAt(s, d.showAt - 1)).toBeNull();
    expect(omenAt(s, d.showAt)?.phase).toBe("omen");
    expect(omenAt(s, d.strikeAt)?.phase).toBe("strike");
    expect(omenAt(s, d.endsAt)).toBeNull();
    expect(nextOmenChange(s, d.showAt)).toBe(d.strikeAt);
    expect(nextOmenChange(s, d.strikeAt)).toBe(d.endsAt);
  });

  it("withers unwatered fields in a drought, much less with wells enough", async () => {
    const { disasterMult, preparedness } = await import("./index");
    const { s, d } = await findDisaster("drought");
    const fields = { ...s, buildings: [...s.buildings, { id: 801, type: "farm" as const, x: 2, y: 2, level: 1 }, { id: 802, type: "farm" as const, x: 2, y: 6, level: 1 }] };
    expect(disasterMult(fields, "farm", d.strikeAt)).toBe(0.4);
    expect(disasterMult(fields, "bakery", d.strikeAt)).toBe(1);
    expect(disasterMult(fields, "farm", d.showAt)).toBe(1);
    const watered = { ...fields, buildings: [...fields.buildings, { id: 803, type: "well" as const, x: 8, y: 2, level: 1 }] };
    expect(preparedness(watered, "drought")).toEqual({ have: 1, need: 1, ready: true });
    expect(disasterMult(watered, "farm", d.strikeAt)).toBe(0.9);
  });

  it("brings no disasters to a small town, and none in spring", async () => {
    const { disasterOf, seasonAt, SEASON_MS } = await import("./index");
    const small = town([]);
    for (let k = 0; k < 40; k++) expect(disasterOf(small, T0 + k * SEASON_MS + 1)).toBeNull();
    const { s } = await findDisaster("plague");
    for (let k = 0; k < 40; k++) {
      const t = T0 + k * SEASON_MS + 1;
      if (seasonAt(s, t).season === "spring") expect(disasterOf(s, t)).toBeNull();
    }
  });

  it("lets the advisor warn while there is time to prepare", async () => {
    const { advise, analyze, netRates } = await import("./index");
    const { s, d } = await findDisaster("siege");
    const at = { ...s, time: d.showAt + 60_000 };
    const a = analyze(at);
    const tip = advise(at, a, netRates(at, a)).find((x) => x.icon === "🏴");
    expect(tip?.level).toBe(3);
    expect(tip?.fix).toEqual({ build: "watchtower" });
  });
});

describe("smoke", () => {
  it("costs homes near a smithy some tax and the town some mood, and spares homes further off", async () => {
    const { analyze, moodFactors, SMOKE } = await import("./index");
    const s = town([
      { type: "house", x: 10, y: 10, level: 1 },
      { type: "house", x: 30, y: 30, level: 1 },
      { type: "smithy", x: 13, y: 10, level: 1 },
    ]);
    const a = analyze(s);
    const near = a.reports.get(s.buildings.find((b) => b.x === 10)!.id)!;
    const far = a.reports.get(s.buildings.find((b) => b.x === 30)!.id)!;
    expect(near.smoke).toBe(SMOKE.smithy);
    expect(far.smoke).toBe(0);
    // A smithy has no smoke of its own counted.
    expect(a.reports.get(s.buildings.find((b) => b.type === "smithy")!.id)!.smoke).toBe(0);
    const f = moodFactors(s, a, 1, s.time).find((x) => x.label.startsWith("Smoky homes"));
    if (near.active) expect(f?.value).toBeLessThan(0);
  });
});

describe("weekly challenges", () => {
  it("snapshots the town at the week's start and counts from there", async () => {
    const { advance, weekOf, weeklyChallenges, metrics } = await import("./index");
    const s = advance(town([{ type: "house", x: 10, y: 10, level: 1 }]), T0 + 1000);
    expect(s.weekly?.week).toBe(weekOf(T0 + 1000));
    expect(s.weekly?.base).toEqual(metrics(s));
    const list = weeklyChallenges(s, s.time);
    expect(list).toHaveLength(3);
    expect(list.every((c) => c.progress === 0 && !c.done)).toBe(true);
    // Expeditions need Town Hall 2: not offered to a level-1 town.
    expect(list.some((c) => c.id === "expeditions")).toBe(false);
  });

  it("pays a met challenge once, and refuses one not met", async () => {
    const { advance, weeklyChallenges, claimWeekly, weeklyReward } = await import("./index");
    let s = advance(town([]), T0 + 1000);
    const c = weeklyChallenges(s, s.time)[0];
    expect(claimWeekly(s, c.id, s.time + 1).ok).toBe(false);
    // Meet it by hand: move the snapshot back.
    s = { ...s, weekly: { ...s.weekly!, base: { ...s.weekly!.base, [c.id]: s.weekly!.base[c.id] - 50 } } };
    const before = s.resources.coins, rep = s.reputation ?? 0;
    const after = ok(claimWeekly(s, c.id, s.time + 1));
    expect(after.resources.coins).toBeCloseTo(before + weeklyReward(s).coins, 0);
    expect(after.reputation).toBe(rep + 2);
    expect(claimWeekly(after, c.id, after.time + 1).ok).toBe(false);
  });

  it("starts a fresh snapshot when the week turns", async () => {
    const { advance, weekOf, WEEK_MS } = await import("./index");
    const s = advance(town([]), T0 + 1000);
    const later = advance(s, T0 + WEEK_MS + 1000);
    expect(later.weekly?.week).toBe(weekOf(T0 + 1000) + 1);
    expect(later.weekly?.claimed).toEqual([]);
  });
});

describe("midwinter tree", () => {
  it("can only be raised in winter (outside the Midwinter festival)", async () => {
    const { checkPlacement, seasonAt, isMidwinter, SEASON_MS } = await import("./index");
    const s = town([]);
    // T0 is 1 January, inside the real-calendar festival (midwinter.ts), when the tree may go up in any season.
    let t = T0;
    while (isMidwinter(t) || seasonAt(s, t).season === "winter") t += SEASON_MS;
    const notWinter = { ...s, time: t };
    expect(checkPlacement(notWinter, "midwinter", CENTER + 4, CENTER + 4)).toMatch(/Only in winter/);
    while (isMidwinter(t) || seasonAt(s, t).season !== "winter") t += SEASON_MS;
    const winter = { ...s, time: t };
    expect(checkPlacement(winter, "midwinter", CENTER + 4, CENTER + 4)).toBeNull();
  });
});

describe("world events", () => {
  it("come from the date alone, change every two days, and none before they began", async () => {
    const { worldEventAt, nextWorldEventChange, WORLD_EPOCH, WORLD_EVENT_MS } = await import("./index");
    expect(worldEventAt(T0)).toBeNull();
    expect(nextWorldEventChange(T0)).toBe(WORLD_EPOCH);
    const seen = new Set<string>();
    for (let k = 0; k < 40; k++) {
      const t = WORLD_EPOCH + k * WORLD_EVENT_MS + 5;
      const e = worldEventAt(t);
      expect(worldEventAt(t + WORLD_EVENT_MS - 10)).toEqual(e);
      if (e) { expect(e.endsAt).toBe(WORLD_EPOCH + (k + 1) * WORLD_EVENT_MS); seen.add(e.id); } else seen.add("quiet");
      expect(nextWorldEventChange(t)).toBe(WORLD_EPOCH + (k + 1) * WORLD_EVENT_MS);
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it("raise the output of the trades they name", async () => {
    const { worldEventAt, worldOutputMult, worldMood, WORLD_EVENTS, WORLD_EPOCH, WORLD_EVENT_MS } = await import("./index");
    for (let k = 0; k < 40; k++) {
      const t = WORLD_EPOCH + k * WORLD_EVENT_MS + 5, e = worldEventAt(t);
      if (!e) continue;
      const d = WORLD_EVENTS[e.id];
      if (d.types) expect(worldOutputMult(d.types[0], t)).toBe(d.mult);
      expect(worldOutputMult("house", t)).toBe(1);
      expect(worldMood(t)).toBe(d.mood ?? 0);
    }
  });
});

describe("notices", () => {
  it("reports finished buildings, fires, bandits and a returned expedition, and nothing when nothing happened", async () => {
    const { notices } = await import("./index");
    const prev = town([{ type: "house", x: 10, y: 10, level: 0, construction: { toLevel: 1, startedAt: T0, endsAt: T0 + 60_000 } }]);
    expect(notices(prev, prev)).toEqual([]);
    const id = prev.buildings.find((b) => b.type === "house")!.id;
    const next: typeof prev = {
      ...prev, time: T0 + HOUR,
      buildings: prev.buildings.map((b) => (b.id === id ? { ...b, level: 1, construction: undefined, fire: { since: T0, endsAt: T0 + HOUR, doused: false } } : b)),
      raid: { at: T0 + 2 * HOUR, strength: 30 },
      expedition: { kind: "scouts" as const, n: 1, from: T0, back: T0 + 30 * 60_000 },
    };
    const tags = notices(prev, next).map((n) => n.tag);
    expect(tags).toContain("built");
    expect(tags).toContain(`fire-${id}`);
    expect(tags).toContain("raid");
    expect(tags).toContain("expedition");
    // The expedition only once: the next tick does not report it again.
    expect(notices(next, { ...next, time: next.time + 1000 }).map((n) => n.tag)).not.toContain("expedition");
  });
});

describe("merchants", () => {
  it("a merchant's house pays 40% with no luxuries, rising to all of it with ale, books, glass and fine goods", async () => {
    const { advance, analyze: an, LUX_BASE, luxTax, classCounts } = await import("./index");
    const make = (n: number) => {
      const s = town([{ type: "manor", level: 1, x: CENTER, y: CENTER - 3 }]);
      Object.assign(s.resources, { bread: 400, ale: n, books: n, glass: n, fine: n });
      return s;
    };
    const none = make(0), full = make(300);
    const m = none.buildings.find((b) => b.type === "manor")!;
    const tax = an(none).reports.get(m.id)!.produces.coins!;
    const a0 = advance(none, T0 + HOUR), a1 = advance(full, T0 + HOUR);
    expect(a1.luxury).toEqual({ ale: 1, books: 1, glass: 1, fine: 1 });
    expect(a1.resources.books).toBeCloseTo(300 - 2, 0);
    const extra = (a1.resources.coins - a0.resources.coins) / tax;
    expect(extra).toBeGreaterThan((1 - LUX_BASE) * 0.85);
    expect(extra).toBeLessThan((1 - LUX_BASE) * 1.25);
    // Half the luxuries in half measure: the same rule as townhouses.
    expect(luxTax({ cloth: 3, ale: 3 }, { cloth: 1, ale: 0 })).toBeCloseTo(0.7);
    expect(luxTax({ bread: 3 }, {})).toBe(1);
    const counts = classCounts(full);
    expect(counts.find((c) => c.home === "manor")!.n).toBe(10);
    expect(counts.reduce((n, c) => n + c.n, 0)).toBe(an(full).residents);
  });
});

describe("laws", () => {
  it("pass once, stand for good, exclude their opposite, and wait for the council", async () => {
    const { passLaw, lawBlocker, lawWorkMult, lawTaxMult, LAW_COOLDOWN_MS } = await import("./index");
    const s = town([]);
    s.buildings.find((b) => b.type === "townhall")!.level = 5;
    const a = ok(passLaw(s, "longdays", T0));
    expect(lawWorkMult(a, false)).toBeCloseTo(1.15);
    expect(passLaw(a, "longdays", T0 + LAW_COOLDOWN_MS).ok).toBe(false);
    expect(lawBlocker(a, "rest", T0 + LAW_COOLDOWN_MS)).toMatch(/Cannot stand beside/);
    expect(lawBlocker(a, "tithe", T0 + 1000)).toMatch(/still debating/);
    const b = ok(passLaw(a, "tithe", T0 + LAW_COOLDOWN_MS));
    expect(lawTaxMult(b)).toBeCloseTo(1.2);
    const c = ok(passLaw(b, "guildcharter", T0 + 2 * LAW_COOLDOWN_MS));
    expect(lawWorkMult(c, true)).toBeCloseTo(1.15 * 1.12);
    expect(lawWorkMult(c, false)).toBeCloseTo(1.15);
    expect(c.chronicle!.some((e) => e.text.includes("Guild charters"))).toBe(true);
    // Town Hall level gates.
    const low = town([]);
    expect(lawBlocker(low, "tithe", T0)).toMatch(/Town Hall 3/);
  });

  it("move the mood and the taxes the simulation pays", async () => {
    const { passLaw, advance, moodFactors, analyze: an } = await import("./index");
    const s = town([{ type: "house", level: 1, x: CENTER, y: CENTER - 3 }]);
    s.buildings.find((b) => b.type === "townhall")!.level = 3;
    s.resources.bread = 500;
    const taxed = ok(passLaw(s, "tithe", T0));
    expect(moodFactors(taxed, an(taxed), 1, T0).some((f) => f.label === "The tithe" && f.value === -8)).toBe(true);
    // The Town Hall's own income is not a home's tax: compare the cottage's share alone.
    const gain = (x: typeof s) => advance(x, T0 + 10 * 60_000).resources.coins - x.resources.coins;
    const bare = (x: typeof s) => ({ ...x, buildings: x.buildings.filter((b) => b.type !== "house") });
    expect((gain(taxed) - gain(bare(taxed))) / (gain(s) - gain(bare(s)))).toBeCloseTo(1.2, 1);
  });
});

describe("specialised buildings", () => {
  it("choose a path from level 5, once, and change the report", async () => {
    const { specialise, specBlocker, analyze: an, SPEC_COST, towerDefence } = await import("./index");
    const s = town([{ type: "farm", level: 4, x: CENTER + 3, y: CENTER, workers: 6 }, { type: "smithy", level: 5, x: CENTER, y: CENTER - 3, workers: 3 }]);
    s.resources.coins = 5000;
    const farm = s.buildings.find((b) => b.type === "farm")!, smithy = s.buildings.find((b) => b.type === "smithy")!;
    expect(specBlocker(s, farm.id, "granary")).toMatch(/level 5/);
    farm.level = 5;
    const before = an(s).reports.get(farm.id)!.produces.grain!;
    const g = ok(specialise(s, farm.id, "granary", T0));
    expect(g.resources.coins).toBeCloseTo(5000 - SPEC_COST.coins, 0);
    expect(an(g).reports.get(farm.id)!.produces.grain! / before).toBeCloseTo(1.25);
    expect(specialise(g, farm.id, "orchard", T0).ok).toBe(false);
    expect(specBlocker(g, farm.id, "nonsense")).toBe("No such path");
    // The smithy in a town of its own, so the farm does not take its workers.
    const t = town([{ type: "smithy", level: 5, x: CENTER, y: CENTER - 3, workers: 3 }]);
    t.resources.coins = 5000;
    const sm = t.buildings.find((b) => b.type === "smithy")!;
    expect(an(t).reports.get(sm.id)!.staffed).toBeGreaterThan(0);
    const arm = ok(specialise(t, sm.id, "armoury", T0));
    expect(towerDefence(arm)).toBeGreaterThan(towerDefence(t));
    expect(an(arm).reports.get(sm.id)!.produces.tools! / an(t).reports.get(sm.id)!.produces.tools!).toBeCloseTo(0.8);
    void smithy;
  });

  it("a hunting lodge adds fish, an orchard adds beauty", async () => {
    const { specialise, analyze: an, moodFactors } = await import("./index");
    const s = town([{ type: "woodcutter", level: 5, x: CENTER + 3, y: CENTER, workers: 2 }, { type: "farm", level: 5, x: CENTER - 4, y: CENTER, workers: 6 }]);
    s.resources.coins = 5000;
    const wc = s.buildings.find((b) => b.type === "woodcutter")!, farm = s.buildings.find((b) => b.type === "farm")!;
    const h = ok(specialise(s, wc.id, "hunting", T0));
    expect(an(h).reports.get(wc.id)!.produces.fish!).toBeGreaterThan(0);
    const beauty = (x: typeof s) => moodFactors(x, an(x), 1, T0).filter((f) => /beaut/i.test(f.label)).reduce((n, f) => n + f.value, 0);
    const o = ok(specialise(h, farm.id, "orchard", T0));
    expect(beauty(o) - beauty(h)).toBe(3);
  });
});

describe("council", () => {
  it("seats Hale and helped villagers, moves people between seats, and pays wages", async () => {
    const { appoint, appointBlocker, councilWorkMult, councilTaxMult, councilWage, COUNCIL_WAGE, towerDefence, netRates } = await import("./index");
    const s = town([]);
    expect(appointBlocker(s, "steward", "hale")).toMatch(/Town Hall 3/);
    s.buildings.find((b) => b.type === "townhall")!.level = 3;
    expect(appointBlocker(s, "marshal", "rook")).toMatch(/does not know the town/);
    s.folk = { rook: { step: 1, next: 0 } };
    const a = ok(appoint(s, "steward", "hale", T0));
    expect(councilWorkMult(a)).toBeCloseTo(1.05);
    const d0 = towerDefence(a);
    const b = ok(appoint(a, "marshal", "rook", T0));
    expect(towerDefence(b) - d0).toBe(10 * 4 * 3);
    // Hale moves to the treasury; the steward's seat empties.
    const c = ok(appoint(b, "treasurer", "hale", T0));
    expect(c.council).toEqual({ marshal: "rook", treasurer: "hale" });
    expect(councilWorkMult(c)).toBe(1);
    expect(councilTaxMult(c)).toBeCloseTo(1.05);
    expect(councilWage(c)).toBe(2 * COUNCIL_WAGE * 3);
    expect(netRates(c).coins).toBeCloseTo(netRates(s).coins - councilWage(c), 5);
    const e = ok(appoint(c, "marshal", null, T0));
    expect(e.council).toEqual({ treasurer: "hale" });
  });

  it("wages leave the treasury as time passes, never below zero", async () => {
    const { appoint, advance, councilWage } = await import("./index");
    const s = town([]);
    s.buildings.find((b) => b.type === "townhall")!.level = 3;
    const a = ok(appoint(s, "steward", "hale", T0));
    const b = { ...a, council: {} };
    const diff = advance(b, T0 + HOUR).resources.coins - advance(a, T0 + HOUR).resources.coins;
    // Hale's steward bonus touches workplaces only; this town has none, so the gap is the wage.
    expect(diff).toBeCloseTo(councilWage(a), 0);
    const broke = { ...a, resources: { ...a.resources, coins: 0 } };
    expect(advance(broke, T0 + 60_000).resources.coins).toBeGreaterThanOrEqual(0);
  });
});

describe("exploring", () => {
  it("scouts a plot beside known land, reveals its site after a while, and pays a ruin once", async () => {
    const { scout, scoutBlocker, scoutable, siteAt, knownSites, advance, SCOUT_MS, PLOTS } = await import("./index");
    const s = town([]);
    Object.assign(s.resources, { coins: 100_000, bread: 500 });
    // Find a plot next to the start with a ruin, under some seed.
    let seed = 1, plot = -1;
    for (; seed < 400 && plot < 0; seed++) plot = scoutable({ ...s, seed }).find((p) => siteAt(seed, p) === "ruin") ?? -1;
    seed--;
    expect(plot).toBeGreaterThanOrEqual(0);
    const t = { ...s, seed };
    expect(scoutBlocker(t, 0)).toMatch(/next to land you know/);
    const a = ok(scout(t, plot, T0));
    expect(a.scouting!.plot).toBe(plot);
    expect(scoutBlocker(a, scoutable(a)[0])).toMatch(/already out/);
    expect(advance(a, T0 + SCOUT_MS - 1000).explored).toBeUndefined();
    const b = advance(a, T0 + SCOUT_MS + 1000);
    expect(b.explored).toEqual([plot]);
    expect(b.scouting).toBeUndefined();
    expect(knownSites(b).some((k) => k.plot === plot && k.kind === "ruin")).toBe(true);
    expect(b.resources.coins - a.resources.coins).toBeGreaterThan(250);
    expect(b.reputation! - (a.reputation ?? 0)).toBeGreaterThanOrEqual(2); // an achievement may add its own
    // The land beyond is now in sight.
    expect(scoutable(b).length).toBeGreaterThan(scoutable(t).length - 1);
    expect(PLOTS).toBe(12);
  });

  it("a known site boosts the matching building standing on it", async () => {
    const { siteAt, siteMult, PLOT, plotXY, PLOTS } = await import("./index");
    const s = town([]);
    let p = -1;
    for (let q = 0; q < PLOTS * PLOTS && p < 0; q++) if (siteAt(s.seed, q) === "grove") p = q;
    if (p < 0) return; // this seed has no grove: nothing to check
    const { px, py } = plotXY(p);
    const b = { id: 999, type: "woodcutter" as const, x: px * PLOT + 1, y: py * PLOT + 1, level: 1 };
    expect(siteMult(s, b)).toBe(1);
    expect(siteMult({ ...s, explored: [p] }, b)).toBeCloseTo(1.3);
    expect(siteMult({ ...s, explored: [p] }, { ...b, type: "quarry" })).toBe(1);
  });
});

describe("bandit camps", () => {
  const th3 = () => {
    const s = town([{ type: "house", level: 3, x: CENTER, y: CENTER - 3 }]);
    s.buildings.find((b) => b.type === "townhall")!.level = 3;
    s.resources.bread = 1000;
    return s;
  };
  it("come and go with the clock, only from Town Hall 3, and make raids likelier", async () => {
    const { campsAt, campRaidMult, CAMP_TICK_MS, CAMP_LIFE_MS } = await import("./index");
    expect(campsAt(town([]), T0 + 5 * CAMP_TICK_MS)).toEqual([]);
    const s = th3();
    let t = T0, found = campsAt(s, t);
    while (!found.length && t < T0 + 60 * CAMP_TICK_MS) found = campsAt(s, (t += CAMP_TICK_MS));
    expect(found.length).toBeGreaterThan(0);
    const c = found[0];
    expect(campsAt(s, c.until - 1).some((x) => x.id === c.id)).toBe(true);
    expect(campsAt(s, c.until).some((x) => x.id === c.id)).toBe(false);
    expect(c.until - c.since).toBe(CAMP_LIFE_MS);
    expect(campRaidMult(s, t)).toBeGreaterThan(1);
  });

  it("a strong enough force burns a camp for loot; a weak one loses its bread", async () => {
    const { campsAt, attackCamp, attackForce, CAMP_TICK_MS } = await import("./index");
    const s = th3();
    let t = T0, found = campsAt(s, t);
    while (!found.length) found = campsAt(s, (t += CAMP_TICK_MS));
    const c = found[0];
    const weak = ok(attackCamp(s, c.id, t));
    expect(attackForce(s).force).toBeLessThan(c.strength);
    expect(weak.lastCamp).toEqual({ id: c.id, won: false, coins: 0 });
    expect(campsAt(weak, t).some((x) => x.id === c.id)).toBe(true);
    // A town with a marshal-sized garrison: give it enough watchtowers.
    const strong = { ...s, buildings: [...s.buildings, ...[0, 1, 2, 3].map((i) => ({ id: 900 + i, type: "watchtower" as const, x: CENTER - 6 + i * 2, y: CENTER + 4, level: 5, workers: 9 }))] };
    expect(attackForce(strong).force).toBeGreaterThanOrEqual(c.strength);
    const won = ok(attackCamp(strong, c.id, t));
    expect(won.lastCamp!.won).toBe(true);
    expect(won.resources.coins - strong.resources.coins).toBeGreaterThanOrEqual(6 * c.strength);
    expect(campsAt(won, t).some((x) => x.id === c.id)).toBe(false);
    expect(attackCamp(won, c.id, t).ok).toBe(false);
  });
});

describe("diplomacy", () => {
  it("an alliance needs friendship, adds defence, and lapses when friendship falls", async () => {
    const { signAlliance, allyBlocker, towerDefence, advance, ALLY_AT } = await import("./index");
    const s = town([]);
    s.resources.coins = 100_000;
    expect(allyBlocker(s, 1)).toMatch(/friendship/);
    const f = { ...s, friendship: { 1: ALLY_AT } };
    const a = ok(signAlliance(f, 1, T0));
    expect(a.allies).toEqual([1]);
    expect(towerDefence(a)).toBeGreaterThan(towerDefence(f));
    expect(signAlliance(a, 1, T0).ok).toBe(false);
    const lapsed = advance({ ...a, friendship: { 1: 3 } }, T0 + HOUR);
    expect(lapsed.allies).toEqual([]);
  });

  it("a rivalry stops trade, holds one contest a day, and peace costs coins", async () => {
    const { declareRivalry, holdContest, makePeace, rivalScore, CONTEST_MS, analyze } = await import("./index");
    const s = town([{ type: "house", level: 3, x: CENTER, y: CENTER - 3 }]);
    s.resources.coins = 100_000;
    s.bridges = { open: [2], volume: { 2: 2 } };
    const r = ok(declareRivalry(s, 2, T0));
    expect(r.bridges!.volume[2]).toBe(0);
    expect(r.rivals![0].base).toBe(Math.max(20, Math.round(analyze(s).residents * 0.95)));
    // The outcome follows the sizes.
    const w = ok(holdContest(r, 2, T0 + 1000));
    expect(w.lastContest!.won).toBe(analyze(r).residents > rivalScore(r.rivals![0], T0 + 1000));
    expect(holdContest(w, 2, T0 + 2000).ok).toBe(false);
    // Months later the rival has outgrown the town.
    const late = T0 + 60 * CONTEST_MS;
    expect(rivalScore(r.rivals![0], late)).toBeGreaterThan(r.rivals![0].base * 3);
    const p = ok(makePeace(w, 2, T0 + 3000));
    expect(p.rivals).toEqual([]);
    expect(w.resources.coins - p.resources.coins).toBeGreaterThan(0);
  });
});

describe("town history", () => {
  it("samples once a season and writes a gazette for each year that is over", async () => {
    const { advance, gazetteYears, gazetteFor, SEASON_MS } = await import("./index");
    const s = town([{ type: "house", level: 2, x: CENTER, y: CENTER - 3 }]);
    s.seasonEpoch = T0;
    let t = advance(s, T0 + 1000);
    expect(t.history!.length).toBe(1);
    expect(advance(t, T0 + 2000).history!.length).toBe(1);
    expect(gazetteYears(t)).toEqual([]);
    for (let k = 1; k <= 5; k++) t = advance(t, T0 + k * SEASON_MS + 1000);
    expect(t.history!.map((x) => x.season)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(gazetteYears(t)).toEqual([1]);
    const g = gazetteFor(t, 1)!;
    expect(g.year).toBe(1);
    expect(g.headline.length).toBeGreaterThan(5);
    expect(g.lines[0]).toMatch(/^Population \d+ → \d+/);
    expect(gazetteFor(t, 2)).toBeNull();
  });
});
