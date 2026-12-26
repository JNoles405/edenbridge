import { describe, expect, it } from "vitest";
import {
  BUILDINGS, MAP_SIZE, ORDER_LIFETIME_MS, ORDER_REFILL_MS, ORDER_SLOTS, START_RESOURCES, advance, declineOrder, fulfilOrder, grossOutput, analyze, assignWorkers, migrate, generateTerrain, netRates, newGame, place, upgrade,
  deliverFair, FAIR_PREMIUM, FAIR_REPUTATION, ORDER_VALUE, RESOURCES, type Resource,
  BUILD_GROUPS, BUILD_ORDER, BEAUTY_CAP, CHRONICLE_MAX, chronicle, neighbourTowns, buildBridge, setRoute, activeRoutes, routeRates, ROUTE_GAIN, acceptVisitor, dismissVisitor, visitorFor, VISIT_TICK_MS, VISIT_MS, wolvesAbout, type Visitor,
  buildTime, claimGoal, currentGoal, goalMet, GOALS, seasonAdvice,
  startResearch, cancelResearch, TECHS, hasTech, firewoodNeed, careCapacity,
  seasonOutput, checkPlacement, terrainAt, riverside, leveeHolds, SILT_MULT, FLOOD_MS, outputMult, type BuildingType,
  CENTER, CONTENTMENT_START, SEASON_MS, seasonAt, upgradeBlocker, wellCovers, type Building, festivalCost, holdFestival, moodFactors, moodTarget, settleStrike, workMult, type GameState,
  weatherMult,
} from "./index";

const T0 = Date.UTC(2026, 0, 1);
const HOUR = 3_600_000;
const SEED = 42;

function ok(r: ReturnType<typeof place>): GameState {
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

/** Find a free grass spot for a building of size s, adjacent to the starter road ring's top edge. */
function spotAboveRing(state: GameState, size: number) {
  // The ring's top row is y = CENTER - 1; place the building directly above it.
  return { x: CENTER, y: CENTER - 1 - size };
}

describe("terrain", () => {
  it("is deterministic per seed and keeps the centre clear", () => {
    const a = generateTerrain(SEED), b = generateTerrain(SEED);
    expect(a).toBe(b);
    expect(a.length).toBe(MAP_SIZE * MAP_SIZE);
    for (let y = CENTER - 4; y <= CENTER + 6; y++)
      for (let x = CENTER - 4; x <= CENTER + 6; x++) expect(a[y * MAP_SIZE + x]).toBe("grass");
    expect(a.filter((t) => t === "water").length).toBeGreaterThan(50);
    expect(a.filter((t) => t === "forest").length).toBeGreaterThan(50);
  });
});

describe("new game", () => {
  it("starts with a connected town hall and starting resources", () => {
    const s = newGame(SEED, T0);
    const a = analyze(s);
    expect(a.townhallLevel).toBe(1);
    expect(s.resources).toEqual(START_RESOURCES);
    expect(a.storage).toBeGreaterThan(0);
  });
});

describe("construction", () => {
  it("charges cost, uses a builder, and completes exactly at its end time", () => {
    const s0 = { ...newGame(SEED, T0), goal: GOALS.length };
    const { x, y } = spotAboveRing(s0, 2);
    const s1 = ok(place(s0, "house", x, y, T0));
    expect(s1.resources.coins).toBe(START_RESOURCES.coins - 60);
    const house = s1.buildings.at(-1)!;
    expect(house.level).toBe(0);
    const secs = BUILDINGS.house.buildSeconds;
    expect(advance(s1, T0 + secs * 1000 - 1).buildings.at(-1)!.level).toBe(0);
    expect(advance(s1, T0 + secs * 1000).buildings.at(-1)!.level).toBe(1);
  });

  it("takes 5 seconds at most while the town is still on its first goals", () => {
    const s = newGame(SEED, T0), hall = (level: number) => ({ ...s, buildings: s.buildings.map((b) => (b.type === "townhall" ? { ...b, level } : b)) });
    const { x, y } = spotAboveRing(s, 2), built = ok(place(s, "house", x, y, T0));
    expect(advance(built, T0 + 4999).buildings.at(-1)!.level).toBe(0);
    expect(advance(built, T0 + 5000).buildings.at(-1)!.level).toBe(1);
    expect(buildTime(s, "road", 1)).toBe(0);
    expect(buildTime(s, "townhall", 2)).toBe(5);
    expect(buildTime(hall(2), "bakery", 1)).toBe(5);
    // Bigger work, and a town that has learnt the ropes, take their time.
    expect(buildTime(hall(2), "house", 3)).toBeGreaterThan(20);
    expect(buildTime(hall(3), "house", 1)).toBe(20);
    expect(buildTime({ ...s, goal: GOALS.length }, "quarry", 1)).toBe(BUILDINGS.quarry.buildSeconds);
  });

  it("rejects blocked tiles, overlaps and unaffordable builds without changing state", () => {
    const s0 = newGame(SEED, T0);
    const r = place(s0, "house", CENTER, CENTER, T0); // on the town hall
    expect(r.ok).toBe(false);
    const water = generateTerrain(SEED).findIndex((t) => t === "water");
    const r2 = place(s0, "road", water % MAP_SIZE, Math.floor(water / MAP_SIZE), T0);
    expect(r2).toEqual({ ok: false, error: "Roads need a bridge to cross water" });
    const poor = { ...s0, resources: { ...s0.resources, coins: 0 } };
    expect(place(poor, "house", CENTER, CENTER - 3, T0)).toEqual({ ok: false, error: "Not enough resources" });
  });

  it("limits parallel construction to two builders", () => {
    let s = newGame(SEED, T0);
    s = ok(place(s, "garden", CENTER - 3, CENTER, T0));
    s = ok(place(s, "garden", CENTER - 3, CENTER + 1, T0));
    expect(place(s, "garden", CENTER - 3, CENTER + 2, T0)).toEqual({ ok: false, error: "All builders are busy" });
    // Roads need no builder.
    expect(place(s, "road", CENTER - 2, CENTER - 2, T0).ok).toBe(true);
  });

  it("caps building level at the town hall level", () => {
    let s = newGame(SEED, T0);
    s = ok(place(s, "garden", CENTER - 3, CENTER, T0));
    s = advance(s, T0 + HOUR);
    const g = s.buildings.at(-1)!;
    expect(upgrade(s, g.id, T0 + HOUR)).toEqual({ ok: false, error: "Town Hall must reach level 2" });
  });
});

describe("production", () => {
  it("unconnected buildings produce nothing; connected ones do", () => {
    let s = newGame(SEED, T0);
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0)); // touches ring top row
    s = ok(place(s, "woodcutter", CENTER + 8, CENTER + 8, T0)); // far from roads
    s = advance(s, T0 + HOUR);
    const a = analyze(s);
    const [near, far] = s.buildings.slice(-2);
    expect(a.reports.get(near.id)!.active).toBe(true);
    expect(a.reports.get(far.id)!.active).toBe(false);
    expect(a.reports.get(far.id)!.produces).toEqual({});
  });

  it("accrues resources over time and respects storage caps", () => {
    let s = newGame(SEED, T0);
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = advance(s, T0 + 60_000);
    const wood0 = s.resources.wood;
    const rate = netRates(s).wood;
    expect(rate).toBeGreaterThan(0);
    const s2 = advance(s, s.time + HOUR);
    expect(s2.resources.wood - wood0).toBeCloseTo(rate, 0);
    const s3 = advance(s, s.time + 1000 * HOUR); // clamped to 7 days
    expect(s3.resources.wood).toBe(analyze(s3).storage);
  });

  it("offline progress matches online progress (step size does not matter)", () => {
    let s = newGame(SEED, T0);
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = ok(place(s, "farm", CENTER + 2, CENTER - 4, T0));
    let online = s;
    for (let t = 1; t <= 120; t++) online = advance(online, T0 + t * 60_000);
    const offline = advance(s, T0 + 120 * 60_000);
    for (const r of ["wood", "grain", "coins"] as const) expect(offline.resources[r]).toBeCloseTo(online.resources[r], 6);
  });

  it("converters stall without input and unfed houses earn half", () => {
    let s = newGame(SEED, T0);
    s = { ...s, resources: { ...s.resources, bread: 0 } };
    s = ok(place(s, "house", CENTER, CENTER - 3, T0));
    s = advance(s, T0 + HOUR);
    const coinsBefore = s.resources.coins;
    const houseRate = analyze(s).reports.get(s.buildings.at(-1)!.id)!.produces.coins!;
    const thRate = analyze(s).reports.get(1)!.produces.coins!;
    const after = advance(s, s.time + HOUR).resources.coins;
    expect(after - coinsBefore).toBeCloseTo(thRate + houseRate * 0.5, 3);
  });

  it("a finished workplace takes idle residents; the rest stand idle", () => {
    let s = newGame(SEED, T0);
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    // Town hall houses 4; each woodcutter offers 4 jobs.
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = ok(place(s, "woodcutter", CENTER - 3, CENTER, T0));
    s = advance(s, T0 + HOUR);
    const [w1, w2] = s.buildings.filter((b) => b.type === "woodcutter");
    expect(w1.workers).toBe(4);
    expect(w2.workers).toBe(0);
    const a = analyze(s);
    expect(a.workersNeeded).toBe(8);
    expect(a.idle).toBe(0);
    expect(a.workforce).toBeCloseTo(0.5);
    expect(a.reports.get(w2.id)!.produces.wood).toBe(0);
  });

  it("assigning workers moves output between buildings and never mutates", () => {
    let s = newGame(SEED, T0);
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = ok(place(s, "woodcutter", CENTER - 3, CENTER, T0));
    s = advance(s, T0 + HOUR);
    const [w1, w2] = s.buildings.filter((b) => b.type === "woodcutter");
    const before = JSON.stringify(s);
    expect(assignWorkers(s, w2.id, 1, s.time)).toEqual({ ok: false, error: "No idle residents: build cottages" });
    s = ok(assignWorkers(s, w1.id, 2, s.time));
    s = ok(assignWorkers(s, w2.id, 2, s.time));
    const a = analyze(s);
    const full = BUILDINGS.woodcutter.produces!.wood!;
    expect(a.reports.get(w1.id)!.staffed).toBe(2);
    expect(a.reports.get(w2.id)!.staffed).toBe(2);
    const r1 = a.reports.get(w1.id)!;
    expect(r1.produces.wood! / r1.terrainMult / r1.district).toBeCloseTo(full / 2);
    expect(assignWorkers(s, w1.id, 5, s.time)).toEqual({ ok: false, error: "Only 4 jobs here" });
    expect(assignWorkers(s, 1, 1, s.time)).toEqual({ ok: false, error: "Nobody works here" });
    expect(JSON.stringify(s)).not.toBe(before);
    const snap = JSON.stringify(s);
    assignWorkers(s, w1.id, 0, s.time);
    expect(JSON.stringify(s)).toBe(snap);
  });

  it("more assignments than residents are served in building order", () => {
    let s = newGame(SEED, T0);
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = ok(place(s, "woodcutter", CENTER - 3, CENTER, T0));
    s = advance(s, T0 + HOUR);
    // Simulate a lost cottage: both claim 3, only 4 residents exist.
    s = { ...s, buildings: s.buildings.map((b) => (b.type === "woodcutter" ? { ...b, workers: 3 } : b)) };
    const [w1, w2] = s.buildings.filter((b) => b.type === "woodcutter");
    const a = analyze(s);
    expect(a.reports.get(w1.id)!.staffed).toBe(3);
    expect(a.reports.get(w2.id)!.staffed).toBe(1);
    expect(a.idle).toBe(0);
  });

  it("migrates old saves by staffing workplaces in building order", () => {
    let s = newGame(SEED, T0);
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = ok(place(s, "woodcutter", CENTER - 3, CENTER, T0));
    s = advance(s, T0 + HOUR);
    const old = { ...s, buildings: s.buildings.map((b) => { const c = { ...b }; delete c.workers; return c; }) };
    const m = migrate(old);
    expect(m.buildings.filter((b) => b.type === "woodcutter").map((b) => b.workers)).toEqual([4, 0]);
    expect(migrate(m)).toBe(m);
  });
});

describe("orders board", () => {
  /** A town with a staffed woodcutter and farm, so orders ask for wood and grain. */
  function producingTown() {
    let s = newGame(SEED, T0);
    s = ok(place(s, "house", CENTER - 3, CENTER - 1, T0));
    s = advance(s, T0 + 60_000);
    s = ok(place(s, "woodcutter", CENTER + 4, CENTER, s.time));
    s = ok(place(s, "farm", CENTER, CENTER + 4, s.time));
    return advance(s, s.time + 5 * 60_000);
  }

  it("a new city opens with a full board of small, fillable orders", () => {
    const s = newGame(SEED, T0);
    expect(s.orders).toHaveLength(ORDER_SLOTS);
    for (const { order } of s.orders!) {
      expect(order).toBeDefined();
      const goods = Object.entries(order!.wants);
      expect(goods).toHaveLength(1);
      expect(s.resources[goods[0][0] as "wood"]).toBeGreaterThanOrEqual(goods[0][1]!);
      expect(order!.coins).toBeGreaterThan(0);
    }
  });

  it("orders are decided by the seed and order number alone", () => {
    expect(newGame(SEED, T0).orders).toEqual(newGame(SEED, T0).orders);
    const a = producingTown(), b = producingTown();
    expect(a.orders).toEqual(b.orders);
  });

  it("asks only for goods the town makes, in amounts near its output", () => {
    let s = producingTown();
    const gross = grossOutput(analyze(s));
    expect(Object.keys(gross).sort()).toEqual(["grain", "wood"]);
    // Deliver or decline until every slot holds an order posted after the producers came online.
    for (let i = 0; i < ORDER_SLOTS; i++) s = ok(declineOrder(s, i, s.time));
    s = advance(s, s.time + ORDER_REFILL_MS);
    for (const { order } of s.orders!) {
      for (const [k, v] of Object.entries(order!.wants) as [keyof typeof gross, number][]) {
        expect(gross[k]).toBeGreaterThan(0);
        expect(v).toBeGreaterThanOrEqual(Math.min(10, gross[k]! * 0.5) - 5);
        expect(v).toBeLessThanOrEqual(gross[k]! * 1.5 + 5);
      }
    }
  });

  it("delivering pays coins and reputation, takes the goods, and never mutates", () => {
    const s = newGame(SEED, T0);
    const snapshot = structuredClone(s);
    const o = s.orders![0].order!;
    const [k, v] = Object.entries(o.wants)[0] as ["wood", number];
    const r = ok(fulfilOrder(s, 0, T0));
    expect(r.resources.coins).toBe(s.resources.coins + o.coins);
    expect(r.resources[k]).toBe(s.resources[k] - v);
    expect(r.reputation).toBe(1);
    expect(r.orders![0].order).toBeUndefined();
    expect(s).toEqual(snapshot);
    // The slot refills after the wait, with a new order.
    const later = advance(r, T0 + ORDER_REFILL_MS);
    expect(later.orders![0].order!.id).toBeGreaterThan(o.id);
  });

  it("refuses orders it cannot fill and empty slots", () => {
    const s = newGame(SEED, T0);
    const poor = { ...s, resources: { ...s.resources, wood: 0, stone: 0, grain: 0 } };
    expect(fulfilOrder(poor, 0, T0)).toEqual({ ok: false, error: "Not enough goods for this order" });
    const r = ok(declineOrder(s, 1, T0));
    expect(fulfilOrder(r, 1, T0)).toEqual({ ok: false, error: "No order here" });
    expect(declineOrder(r, 1, T0)).toEqual({ ok: false, error: "No order here" });
  });

  it("expired orders are replaced, also while the player is away", () => {
    const s = newGame(SEED, T0);
    const first = s.orders!.map((o) => o.order!.id);
    const later = advance(s, T0 + ORDER_LIFETIME_MS + 1);
    const ids = later.orders!.map((o) => o.order!.id);
    for (const id of ids) expect(first).not.toContain(id);
    for (const o of later.orders!) expect(o.order!.expiresAt).toBeGreaterThan(later.time);
  });

  it("reputation raises what new orders pay", () => {
    const s = newGame(SEED, T0);
    const famous = { ...structuredClone(s), reputation: 25, orders: undefined, orderSeq: 0 };
    const plain = { ...structuredClone(s), reputation: 0, orders: undefined, orderSeq: 0 };
    const a = advance(famous, T0 + 1).orders![0].order!, b = advance(plain, T0 + 1).orders![0].order!;
    expect(a.wants).toEqual(b.wants);
    expect(a.coins).toBeGreaterThanOrEqual(Math.round(b.coins * 1.5) - 5);
  });

  it("old saves without a board get one on load", () => {
    const s = newGame(SEED, T0);
    const old = { ...s } as GameState;
    delete old.orders;
    delete old.orderSeq;
    delete old.reputation;
    const r = advance(old, T0 + 1000);
    expect(r.orders).toHaveLength(ORDER_SLOTS);
    expect(r.reputation).toBe(0);
  });
});

describe("contentment and strikes", () => {
  /** A cottage, a woodcutter and a farm, all staffed, then the bread taken away. */
  function hungryTown() {
    let s = newGame(SEED, T0);
    s = ok(place(s, "house", CENTER - 3, CENTER - 1, T0));
    s = advance(s, T0 + 60_000);
    s = ok(place(s, "woodcutter", CENTER + 4, CENTER, s.time));
    s = ok(place(s, "farm", CENTER, CENTER + 4, s.time));
    s = advance(s, s.time + 5 * 60_000);
    return { ...s, resources: { ...s.resources, bread: 0 } };
  }

  it("work speed follows mood: steady in the middle, faster when happy, slower when miserable", () => {
    expect(workMult(40)).toBe(1);
    expect(workMult(60)).toBe(1);
    expect(workMult(100)).toBeCloseTo(1.2);
    expect(workMult(80)).toBeCloseTo(1.1);
    expect(workMult(0)).toBeCloseTo(0.7);
    expect(workMult(20)).toBeCloseTo(0.85);
  });

  it("a new city starts content, and the mood drifts toward its target", () => {
    const s = newGame(SEED, T0);
    expect(s.contentment).toBe(CONTENTMENT_START);
    const a = analyze(s);
    const target = moodTarget(moodFactors(s, a, 1, T0));
    // Town Hall's 4 residents, none working: 2 idle beyond the grace, 2/4 of the town -> -10; spring air +5.
    expect(target).toBeCloseTo(45);
    const later = advance(s, T0 + HOUR);
    // 30-minute time constant: after an hour, 1 - e^-2 of the gap is closed.
    expect(later.contentment).toBeCloseTo(target + (CONTENTMENT_START - target) * Math.exp(-2), 6);
  });

  it("hunger sours the mood, the biggest crew strikes, and food ends it", () => {
    let s = hungryTown();
    expect(moodFactors(s, analyze(s), 0, s.time).find((f) => f.label === "Food (0% fed)")?.value).toBe(-40);
    s = advance(s, s.time + 4 * HOUR);
    expect(s.contentment!).toBeLessThan(25);
    const strikers = s.buildings.filter((b) => b.strike);
    expect(strikers.length).toBeGreaterThan(0);
    // Woodcutter and farm both have 4 workers: the tie goes to the older building, the woodcutter.
    const first = [...strikers].sort((x, y) => x.strike!.since - y.strike!.since)[0];
    expect(first.type).toBe("woodcutter");
    // A striking workplace makes nothing.
    const wood0 = s.resources.wood;
    expect(netRates(s).wood).toBe(0);
    expect(advance(s, s.time + 60_000).resources.wood).toBe(wood0);
    // Bread back in the stores: the mood recovers past 45 and every strike ends.
    s = { ...s, resources: { ...s.resources, bread: 400 } };
    s = advance(s, s.time + 3 * HOUR);
    expect(s.contentment!).toBeGreaterThanOrEqual(45);
    expect(s.buildings.some((b) => b.strike)).toBe(false);
  });

  it("paying strikers ends the strike at once and never mutates", () => {
    let s = advance(hungryTown(), T0 + 5 * HOUR);
    const b = s.buildings.find((v) => v.strike)!;
    expect(b).toBeDefined();
    const staffed = analyze(s).reports.get(b.id)!.staffed;
    const before = JSON.stringify(s);
    const coins = s.resources.coins;
    const r = settleStrike(s, b.id, s.time);
    expect(JSON.stringify(s)).toBe(before);
    expect(r.ok).toBe(true);
    s = (r as { state: GameState }).state;
    expect(s.buildings.find((v) => v.id === b.id)!.strike).toBeUndefined();
    expect(s.resources.coins).toBe(coins - 30 * staffed);
    expect(s.grievance).toBe(0);
    expect(settleStrike(s, b.id, s.time)).toEqual({ ok: false, error: "No strike here" });
    const broke = { ...s, resources: { ...s.resources, coins: 0 }, buildings: s.buildings.map((v) => (v.id === b.id ? { ...v, strike: { since: s.time } } : v)) };
    expect(settleStrike(broke, b.id, s.time)).toEqual({ ok: false, error: "Not enough coins to pay the strikers" });
  });

  it("a festival costs coins and bread and lifts the mood target for two hours", () => {
    let s = newGame(SEED, T0);
    const a = analyze(s);
    const cost = festivalCost(a);
    expect(cost).toEqual({ coins: 100 + 5 * a.residents, bread: 2 * a.residents });
    s = ok(holdFestival(s, T0));
    expect(s.resources.coins).toBe(START_RESOURCES.coins - cost.coins!);
    expect(s.resources.bread).toBe(START_RESOURCES.bread - cost.bread!);
    expect(moodFactors(s, a, 1, T0 + 1000).find((f) => f.label === "Festival")?.value).toBe(26);
    expect(moodFactors(s, a, 1, T0 + 2 * HOUR + 1)).not.toContainEqual(expect.objectContaining({ label: "Festival" }));
    expect(holdFestival(s, T0 + HOUR)).toEqual({ ok: false, error: "A festival is already on" });
  });

  it("offline catch-up equals online play while the mood is moving and strikes start", () => {
    const s = hungryTown();
    let online = s;
    for (let t = 1; t <= 240; t++) online = advance(online, s.time + t * 60_000);
    const offline = advance(s, s.time + 240 * 60_000);
    expect(offline.contentment!).toBeCloseTo(online.contentment!, 6);
    for (const r of ["wood", "grain", "coins"] as const) expect(offline.resources[r]).toBeCloseTo(online.resources[r], 6);
    expect(offline.buildings.map((b) => b.strike?.since)).toEqual(online.buildings.map((b) => b.strike?.since));
  });

  it("old saves without a mood load as content", () => {
    const s = newGame(SEED, T0);
    delete s.contentment;
    const next = advance(s, T0 + 60_000);
    expect(next.contentment).toBeGreaterThan(55);
    expect(next.contentment).toBeLessThan(CONTENTMENT_START);
  });
});

describe("seasons", () => {
  /** A cottage, a woodcutter and a farm, all staffed, with plenty of bread and wood. */
  function town() {
    let s = newGame(SEED, T0);
    s = ok(place(s, "house", CENTER - 3, CENTER - 1, T0));
    s = advance(s, T0 + 60_000);
    s = ok(place(s, "woodcutter", CENTER + 4, CENTER, s.time));
    s = ok(place(s, "farm", CENTER, CENTER + 4, s.time));
    s = advance(s, s.time + 5 * 60_000);
    return { ...s, resources: { ...s.resources, bread: 900, wood: 900 } };
  }
  const at = (s: GameState, t: number): GameState => ({ ...s, time: t });

  it("every city starts in spring, and a year is four seasons of two hours", () => {
    const s = newGame(SEED, T0);
    expect(SEASON_MS).toBe(2 * HOUR);
    expect(seasonAt(s, T0).season).toBe("spring");
    expect(seasonAt(s, T0 + 2 * HOUR).season).toBe("summer");
    expect(seasonAt(s, T0 + 5 * HOUR).season).toBe("autumn");
    expect(seasonAt(s, T0 + 7 * HOUR)).toMatchObject({ season: "winter", year: 1, endsAt: T0 + 8 * HOUR });
    expect(seasonAt(s, T0 + 8 * HOUR)).toMatchObject({ season: "spring", year: 2 });
  });

  it("farms follow the seasons and woodcutters gain in autumn", () => {
    const s = town();
    // Measured with the weather taken out (it changes every two hours, like a test season).
    const grain = (t: number) => netRates(at(s, t)).grain / weatherMult(s, "farm", t);
    const spring = grain(T0 + 10 * 60_000);
    expect(spring).toBeGreaterThan(0);
    expect(grain(T0 + 3 * HOUR) / spring).toBeCloseTo(1.4 / 1.2);
    expect(grain(T0 + 5 * HOUR) / spring).toBeCloseTo(1 / 1.2);
    expect(grain(T0 + 7 * HOUR)).toBe(0);
    const wood = (t: number) => netRates(at(s, t)).wood / weatherMult(s, "woodcutter", t);
    expect(wood(T0 + 5 * HOUR) / wood(T0 + 10 * 60_000)).toBeCloseTo(1.2);
  });

  it("in winter cottages burn wood and eat more bread, or go cold", () => {
    const s = town();
    const spring = netRates(at(s, T0 + 10 * 60_000)), winter = netRates(at(s, T0 + 7 * HOUR));
    expect(spring.bread - winter.bread).toBeCloseTo(6 * 0.3); // one level-1 cottage eats 6/h, 30% more in winter
    expect(spring.wood - winter.wood).toBeCloseTo(4); // and burns 4 wood an hour
    const a = analyze(s);
    expect(moodFactors(s, a, 1, T0 + 7 * HOUR, 1)).toContainEqual({ label: "Warm hearths", value: 0 });
    expect(moodFactors(s, a, 1, T0 + 7 * HOUR, 0)).toContainEqual({ label: "Cold (0% warm)", value: -40 });
    expect(moodFactors(s, a, 1, T0 + HOUR, 0).some((f) => f.label.startsWith("Cold"))).toBe(false);
    // Winter is harsh: through a winter with no wood, even a fed town strikes over the cold alone.
    // (The woodcutter becomes a quarry: its crew stays busy, but no wood reaches the hearths.)
    const cold = { ...at(s, T0 + 6 * HOUR), buildings: s.buildings.map((b) => (b.type === "woodcutter" ? { ...b, type: "quarry" as const } : b)), resources: { ...s.resources, wood: 0 } };
    const w = advance(cold, T0 + 8 * HOUR - 1);
    expect(w.warm).toBeLessThan(0.5);
    expect(w.fed).toBe(1);
    expect(w.contentment!).toBeLessThan(25);
    const struck = w.buildings.filter((b) => b.strike);
    expect(struck.length).toBeGreaterThan(0);
    // The same town with wood in store stays warm and works through the winter.
    const warm = advance({ ...cold, resources: { ...cold.resources, wood: 900 } }, T0 + 8 * HOUR - 1);
    expect(warm.warm).toBe(1);
    expect(warm.buildings.some((b) => b.strike)).toBe(false);
    // Record when the cold town walked out, for the handover.
    expect((struck[0].strike!.since - (T0 + 6 * HOUR)) / 60_000).toBeLessThan(120);
  });

  it("hearths get wood before a sawmill does", () => {
    const s = town();
    // A finished, staffed sawmill on the road ring, hungry enough to eat all the woodcutter's wood.
    const { x, y } = spotAboveRing(s, BUILDINGS.sawmill.size);
    const mill = { id: s.nextId, type: "sawmill" as const, level: 3, x, y, workers: 99 };
    // One woodcutter left on the job; the rest go to the mill.
    const crews = s.buildings.map((b) => (b.type === "woodcutter" ? { ...b, workers: 1 } : b));
    const winter = { ...at(s, T0 + 6 * HOUR), buildings: [...crews, mill], nextId: s.nextId + 1, resources: { ...s.resources, wood: 0 } };
    expect(analyze(winter).reports.get(mill.id)!.active).toBe(true);
    // The mill alone wants more wood than the woodcutter makes, so the order decides who goes short.
    expect(netRates(winter).wood + 4).toBeLessThan(0);
    const w = advance(winter, T0 + 6 * HOUR + 30 * 60_000);
    expect(w.warm).toBe(1);
    expect(w.resources.planks).toBeGreaterThan(winter.resources.planks);
  });

  it("summer heat troubles homes without shade, and a fountain cancels it", () => {
    let s = town();
    const heat = (st: GameState) => moodFactors(st, analyze(st), 1, T0 + 3 * HOUR).find((f) => f.label.startsWith("Summer heat"));
    expect(heat(s)?.value).toBeCloseTo(-10 * 6 / 6); // the cottage's 6 residents, none shaded
    // A finished fountain beside the cottage (fountains unlock later than this town has got).
    s = { ...s, buildings: [...s.buildings, { id: s.nextId, type: "fountain", level: 1, x: CENTER - 4, y: CENTER + 1 }], nextId: s.nextId + 1 };
    expect(heat(s)).toBeUndefined();
  });

  it("offline catch-up equals online play across season changes", () => {
    const s = { ...town(), resources: { ...town().resources, wood: 20, bread: 40 } };
    const start = T0 + 5 * HOUR; // autumn into winter
    const s0 = at(s, start);
    let online = s0;
    for (let t = 1; t <= 150; t++) online = advance(online, start + t * 60_000);
    const offline = advance(s0, start + 150 * 60_000);
    expect(offline.contentment!).toBeCloseTo(online.contentment!, 6);
    expect(offline.warm!).toBeCloseTo(online.warm!, 6);
    for (const r of ["wood", "grain", "bread", "coins"] as const) expect(offline.resources[r]).toBeCloseTo(online.resources[r], 6);
  });

  it("old saves start their first spring when they next load", () => {
    const s = newGame(SEED, T0);
    delete s.seasonEpoch;
    const next = advance(s, T0 + 60_000);
    expect(next.seasonEpoch).toBe(T0);
  });
});

describe("fire", () => {
  /** Twelve level-2 cottages in two touching rows and a bakery: a fire trap. Wells optional. */
  function packed(seed: number, wells: boolean): GameState {
    const s = newGame(seed, T0);
    let id = s.nextId;
    const bs: Building[] = [];
    for (let i = 0; i < 6; i++) {
      bs.push({ id: id++, type: "house", level: 2, x: CENTER - 6 + i * 2, y: CENTER - 3 });
      bs.push({ id: id++, type: "house", level: 2, x: CENTER - 6 + i * 2, y: CENTER + 4 });
    }
    bs.push({ id: id++, type: "bakery", level: 2, x: CENTER + 4, y: CENTER, workers: 0 });
    if (wells) for (const x of [CENTER - 4, CENTER, CENTER + 4]) for (const y of [CENTER - 4, CENTER + 6]) bs.push({ id: id++, type: "well", level: 1, x, y });
    return { ...s, buildings: [...s.buildings, ...bs], nextId: id, resources: { ...s.resources, bread: 1e5, wood: 1e5 } };
  }
  /** Every fire seen while advancing from `from` to `to` in 5-minute steps, and the final state. */
  function watch(s: GameState, from: number, to: number) {
    const fires = new Map<string, { b: Building; doused: boolean }>();
    s = advance(s, from);
    for (let t = from; t <= to; t += 5 * 60_000) {
      s = advance(s, t);
      for (const b of s.buildings) if (b.fire) fires.set(b.id + ":" + b.fire.since, { b, doused: b.fire.doused });
    }
    return { fires: [...fires.values()], s };
  }
  const levels = (s: GameState) => s.buildings.reduce((n, b) => n + b.level, 0);

  it("fires start only in summer", () => {
    for (let seed = 1; seed <= 10; seed++) {
      expect(watch(packed(seed, false), T0, T0 + 2 * HOUR - 1).fires).toEqual([]); // spring
      // A city whose calendar is at the start of autumn: autumn and winter.
      const autumn = { ...packed(seed, false), seasonEpoch: T0 - 4 * HOUR };
      expect(watch(autumn, T0, T0 + 4 * HOUR - 1).fires).toEqual([]);
    }
  });
  // Fires can keep spreading after summer ends; by an hour later all are out in these towns.
  const FIRE_OUT = 60 * 60_000;

  it("a crowded wooden town burns in summer, losing levels but never buildings", () => {
    let fires = 0, lost = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s0 = packed(seed, false);
      const { fires: f, s } = watch(s0, T0 + 2 * HOUR, T0 + 4 * HOUR + FIRE_OUT);
      fires += f.length;
      lost += levels(s0) - levels(s);
      expect(s.buildings.length).toBe(s0.buildings.length);
      expect(s.buildings.every((b) => b.level >= 1)).toBe(true);
    }
    expect(fires).toBeGreaterThan(10);
    expect(lost).toBeGreaterThan(0);
  });

  it("wells put out fires in reach before they do harm", () => {
    let doused = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const s0 = packed(seed, true);
      const { fires, s } = watch(s0, T0 + 2 * HOUR, T0 + 4 * HOUR + FIRE_OUT);
      for (const { b, doused: d } of fires) {
        expect(d).toBe(wellCovers(s0, b));
        if (d) doused++;
      }
      for (const b of s.buildings) if (wellCovers(s0, b)) expect(b.level).toBe(s0.buildings.find((o) => o.id === b.id)!.level);
    }
    expect(doused).toBeGreaterThan(0);
  });

  it("a burning building makes nothing, cannot be upgraded, and burns out one level down", () => {
    const base = packed(1, false);
    // Two cottages on the road ring (the far ends of the rows have no road and pay nothing anyway).
    const a = analyze(base);
    const [h2, other] = base.buildings.filter((b) => b.type === "house" && a.reports.get(b.id)!.active);
    const h1 = { ...other, level: 1 };
    const coins = netRates(base).coins;
    const fire = { since: T0, endsAt: T0 + 10 * 60_000, doused: false };
    const s = { ...base, buildings: base.buildings.map((b) => (b.id === h2.id ? { ...b, fire } : b.id === h1.id ? { ...h1, fire } : b)) };
    expect(netRates(s).coins).toBeLessThan(coins);
    expect(upgradeBlocker(s, h2.id)).toBe("Wait until the fire is out");
    const after = advance(s, T0 + 10 * 60_000);
    expect(after.buildings.find((b) => b.id === h2.id)).toMatchObject({ level: 1 });
    expect(after.buildings.find((b) => b.id === h2.id)!.fire).toBeUndefined();
    expect(after.buildings.find((b) => b.id === h1.id)).toMatchObject({ level: 1 });
  });

  it("a well built beside a burning building puts the fire out", () => {
    const base = packed(1, false);
    const a = analyze(base);
    const h = base.buildings.find((b) => b.type === "house" && b.level === 2 && a.reports.get(b.id)!.active)!;
    const fire = { since: T0, endsAt: T0 + 30 * 60_000, doused: false };
    let s: GameState = { ...base, goal: GOALS.length, buildings: base.buildings.map((b) => (b.id === h.id ? { ...b, fire } : b)), resources: { ...base.resources, coins: 1e4, stone: 1e4 } };
    // The tile just north of the cottage's footprint.
    s = ok(place(s, "well", h.x, h.y - 1, T0));
    const built = T0 + BUILDINGS.well.buildSeconds * 1000;
    s = advance(s, built);
    expect(s.buildings.find((b) => b.id === h.id)!.fire).toMatchObject({ doused: true, endsAt: built + 5 * 60_000 });
    s = advance(s, built + 5 * 60_000);
    expect(s.buildings.find((b) => b.id === h.id)).toMatchObject({ level: 2 });
    expect(s.buildings.find((b) => b.id === h.id)!.fire).toBeUndefined();
  });

  it("the same city burns the same way online and offline", () => {
    const s0 = advance(packed(3, false), T0 + 2 * HOUR);
    let online = s0;
    for (let t = 1; t <= 150; t++) online = advance(online, s0.time + t * 60_000);
    const offline = advance(s0, s0.time + 150 * 60_000);
    expect(levels(s0) - levels(offline)).toBeGreaterThan(0);
    expect(offline.buildings.map((b) => [b.level, b.fire?.since])).toEqual(online.buildings.map((b) => [b.level, b.fire?.since]));
    expect(offline.contentment!).toBeCloseTo(online.contentment!, 6);
    expect(offline.resources.coins).toBeCloseTo(online.resources.coins, 6);
  });
});

describe("winter sickness", () => {
  /** Six level-2 cottages, a quarry with the biggest crew, optionally a herbalist; the calendar starts at winter. */
  function coldTown(herbalist: boolean, wood = 0): GameState {
    const s = newGame(5, T0);
    let id = s.nextId;
    const bs: Building[] = [];
    for (let i = 0; i < 6; i++) bs.push({ id: id++, type: "house", level: 2, x: CENTER - 6 + i * 2, y: CENTER - 3 });
    bs.push({ id: id++, type: "quarry", level: 3, x: CENTER, y: CENTER + 4, workers: 99 });
    if (herbalist) bs.push({ id: id++, type: "herbalist", level: 1, x: CENTER + 4, y: CENTER, workers: 9 });
    // Wells and drains for the packed street (health.ts), so only the winter cold makes them ill.
    for (const x of [CENTER - 4, CENTER + 2]) bs.push({ id: id++, type: "well", level: 1, x, y: CENTER - 5 }, { id: id++, type: "drain", level: 1, x: x + 1, y: CENTER - 5 });
    return { ...s, seasonEpoch: T0 - 6 * HOUR, buildings: [...s.buildings, ...bs], nextId: id, resources: { ...s.resources, bread: 1e5, wood } };
  }
  /** Sick counts every 10 minutes for `minutes`. */
  function sickness(s: GameState, minutes: number) {
    const out: number[] = [];
    for (let m = 10; m <= minutes; m += 10) {
      s = advance(s, T0 + m * 60_000);
      const a = analyze(s);
      // The sick never work: everyone staffed is healthy.
      const staffed = [...a.reports.values()].reduce((n, r) => n + r.staffed, 0);
      expect(staffed + a.sick).toBeLessThanOrEqual(a.residents);
      out.push(s.sick ?? 0);
    }
    return { out, s };
  }

  it("a cold winter makes residents ill; they cannot work, and it lowers the mood", () => {
    const { out, s } = sickness(coldTown(false), 110);
    expect(Math.max(...out)).toBeGreaterThan(2);
    const a = analyze(s);
    expect(moodFactors(s, a, 1, s.time, 0).find((f) => f.label.startsWith("Sickness"))?.value).toBeCloseTo(-20 * a.sick / a.residents);
  });

  it("warm homes stay healthy, and nobody falls ill outside winter", () => {
    expect(sickness(coldTown(false, 1e5), 110).out.every((n) => n === 0)).toBe(true);
    const autumn = { ...coldTown(false), seasonEpoch: T0 - 4 * HOUR };
    expect(sickness(autumn, 110).out.every((n) => n === 0)).toBe(true);
  });

  it("a herbalist gets the sick back to work faster", () => {
    const without = sickness(coldTown(false), 180).out.reduce((n, x) => n + x, 0);
    const withHerbs = sickness(coldTown(true), 180).out.reduce((n, x) => n + x, 0);
    expect(withHerbs).toBeLessThan(without * 0.75);
  });

  it("sickness clears in spring", () => {
    const { s } = sickness(coldTown(false), 120 + 120);
    expect(s.sick).toBeUndefined();
  });

  it("the same town falls ill the same way online and offline", () => {
    const s0 = coldTown(true);
    let online = s0;
    for (let t = 1; t <= 150; t++) online = advance(online, T0 + t * 60_000);
    const offline = advance(s0, T0 + 150 * 60_000);
    expect(offline.sick).toBeGreaterThan(0);
    expect(offline.sick).toBe(online.sick);
    expect(offline.contentment!).toBeCloseTo(online.contentment!, 6);
    expect(offline.resources.stone).toBeCloseTo(online.resources.stone, 6);
    expect(offline.buildings.map((b) => b.strike?.since)).toEqual(online.buildings.map((b) => b.strike?.since));
  });
});

describe("spring floods", () => {
  /** A free grass spot for `type` near the centre, on the river or away from it. */
  function spot(s: GameState, type: BuildingType, wantRiver: boolean, taken: Building[] = []) {
    const t = generateTerrain(s.seed), n = BUILDINGS[type].size;
    for (let r = 3; r < 20; r++) for (let y = CENTER - r; y <= CENTER + r; y++) for (let x = CENTER - r; x <= CENTER + r; x++) {
      let free = true;
      for (let dy = 0; dy < n && free; dy++) for (let dx = 0; dx < n && free; dx++) if (terrainAt(t, x + dx, y + dy) !== "grass") free = false;
      if (!free) continue;
      const b: Building = { id: 0, type, level: 1, x, y };
      if (riverside(s, b) !== wantRiver) continue;
      if ([...s.buildings, ...taken].some((o) => { const os = BUILDINGS[o.type].size; return x < o.x + os + 1 && o.x < x + n + 1 && y < o.y + os + 1 && o.y < y + n + 1; })) continue;
      return b;
    }
    throw new Error("no spot");
  }
  /** A riverside farm, a riverside cottage and an inland cottage; spring starts at T0. */
  function riverTown(seed = 1): GameState {
    const s0 = newGame(seed, T0);
    const extra: Building[] = [];
    let id = s0.nextId;
    for (const [type, river] of [["farm", true], ["house", true], ["house", false]] as const)
      extra.push({ ...spot(s0, type, river, extra), id: id++, level: 2, workers: 9 });
    return { ...s0, seasonEpoch: T0, buildings: [...s0.buildings, ...extra], nextId: id, resources: { ...s0.resources, bread: 1e5 } };
  }
  /** Minute-by-minute: every flood that starts, by building id. */
  function floodsOver(s: GameState, from: number, minutes: number) {
    const starts: { id: number; at: number }[] = [];
    for (let m = 1; m <= minutes; m++) {
      s = advance(s, from + m * 60_000);
      for (const b of s.buildings) if (b.flood && !starts.some((x) => x.id === b.id && x.at === b.flood!.since)) starts.push({ id: b.id, at: b.flood.since });
    }
    return { starts, s };
  }

  it("in spring the river floods riverside buildings, never inland ones, and costs no level", () => {
    let floods = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const town = riverTown(seed);
      const [farm, house, inland] = town.buildings.slice(-3);
      const { starts, s } = floodsOver(town, T0, 125);
      floods += starts.filter((x) => x.id === farm.id).length;
      // The whole riverside floods together.
      expect(starts.filter((x) => x.id === farm.id).map((x) => x.at)).toEqual(starts.filter((x) => x.id === house.id).map((x) => x.at));
      expect(starts.some((x) => x.id === inland.id)).toBe(false);
      expect(s.buildings.slice(-3).map((b) => b.level)).toEqual([2, 2, 2]);
    }
    expect(floods).toBeGreaterThan(8);
  });

  it("no floods outside spring", () => {
    const summer = { ...riverTown(1), seasonEpoch: T0 - 2 * HOUR };
    expect(floodsOver(summer, T0, 6 * 60).starts).toEqual([]);
  });

  it("a flooded building makes nothing, cannot be upgraded, and dries out after 30 minutes", () => {
    const { starts } = floodsOver(riverTown(1), T0, 125);
    const at = starts[0].at;
    const town = riverTown(1);
    const wet = advance(town, at);
    const house = wet.buildings.find((b) => b.id === town.buildings.at(-2)!.id)!;
    expect(house.flood).toEqual({ since: at, endsAt: at + FLOOD_MS });
    expect(outputMult(wet, house, at)).toBe(0);
    expect(upgradeBlocker(wet, house.id)).toBe("Wait until the water goes down");
    expect(moodFactors(wet, analyze(wet), 1, at, 0)).toContainEqual({ label: "2 flooded", value: -4 });
    const dry = advance(wet, at + FLOOD_MS);
    expect(dry.buildings.find((b) => b.id === house.id)!.flood).toBeUndefined();
  });

  it("a flooded farm is silted: it grows more until the end of summer", () => {
    const town = riverTown(1);
    const farmId = town.buildings.at(-3)!.id;
    const summer = advance(town, T0 + SEASON_MS + 30 * 60_000);
    const farm = summer.buildings.find((b) => b.id === farmId)!;
    expect(farm.silt).toBe(T0 + 2 * SEASON_MS);
    const unsilted = { ...summer, buildings: summer.buildings.map((b) => (b.id === farmId ? { ...b, silt: undefined } : b)) };
    expect(outputMult(summer, farm, summer.time) / outputMult(unsilted, { ...farm, silt: undefined }, summer.time)).toBeCloseTo(SILT_MULT);
    const autumn = advance(summer, T0 + 2 * SEASON_MS + 60_000);
    expect(autumn.buildings.find((b) => b.id === farmId)!.silt).toBeUndefined();
  });

  it("a levee holds the water back, and a protected farm gets no silt", () => {
    const town = riverTown(1);
    const [farm, house] = town.buildings.slice(-3);
    let id = town.nextId;
    // A levee on a free grass tile right beside each riverside building.
    const levees: Building[] = [];
    const t = generateTerrain(town.seed);
    const occupied = (x: number, y: number) => town.buildings.some((o) => { const n = BUILDINGS[o.type].size; return x >= o.x && x < o.x + n && y >= o.y && y < o.y + n; });
    for (const b of [farm, house]) {
      const n = BUILDINGS[b.type].size;
      outer: for (let y = b.y - 1; y <= b.y + n; y++) for (let x = b.x - 1; x <= b.x + n; x++) {
        if (terrainAt(t, x, y) === "grass" && !occupied(x, y) && !levees.some((l) => l.x === x && l.y === y)) { levees.push({ id: id++, type: "levee", level: 1, x, y }); break outer; }
      }
    }
    const held = { ...town, buildings: [...town.buildings, ...levees], nextId: id };
    expect(leveeHolds(held, farm) && leveeHolds(held, house)).toBe(true);
    const { starts, s } = floodsOver(held, T0, 125);
    expect(starts).toEqual([]);
    expect(s.buildings.find((b) => b.id === farm.id)!.silt).toBeUndefined();
  });

  it("the same river floods the same way online and offline", () => {
    const s0 = riverTown(2);
    let online = s0;
    // Through spring and into summer, while the silt still lasts.
    for (let t = 1; t <= 3 * 60; t++) online = advance(online, T0 + t * 60_000);
    const offline = advance(s0, T0 + 3 * 60 * 60_000);
    expect(offline.buildings.map((b) => [b.flood, b.silt, b.level])).toEqual(online.buildings.map((b) => [b.flood, b.silt, b.level]));
    expect(offline.resources.grain).toBeCloseTo(online.resources.grain, 6);
    expect(offline.contentment!).toBeCloseTo(online.contentment!, 6);
    expect(offline.buildings.some((b) => b.silt)).toBe(true);
  });
});

describe("autumn harvest fair", () => {
  /** A town with a farm and a bakery at work, bread and grain in store; spring starts at T0. */
  function foodTown(): GameState {
    const s0 = newGame(SEED, T0);
    let id = s0.nextId;
    const extra: Building[] = [
      { id: id++, type: "farm", level: 2, x: CENTER + 4, y: CENTER - 1, workers: 9 },
      { id: id++, type: "bakery", level: 2, x: CENTER - 3, y: CENTER - 1, workers: 9 },
      { id: id++, type: "house", level: 3, x: CENTER, y: CENTER + 4 },
      { id: id++, type: "house", level: 3, x: CENTER + 4, y: CENTER + 4 },
    ];
    return { ...s0, buildings: [...s0.buildings, ...extra], nextId: id, resources: { ...s0.resources, grain: 400, bread: 400, coins: 1000 } };
  }
  const autumn = T0 + 4 * HOUR;
  const value = (wants: Partial<Record<Resource, number>>) =>
    (Object.entries(wants) as [Resource, number][]).reduce((t, [k, v]) => t + v * (ORDER_VALUE[k] ?? 1), 0);

  it("appears when autumn begins and only then, asking for the town's food", () => {
    let s = foodTown();
    for (let m = 10; m < 4 * 60; m += 10) {
      s = advance(s, T0 + m * 60_000);
      expect(s.fair).toBeUndefined();
    }
    s = advance(s, autumn + 60_000);
    const o = s.fair!.order!;
    expect(s.fair!.year).toBe(1);
    expect(o.postedAt).toBe(autumn);
    expect(o.expiresAt).toBe(autumn + SEASON_MS);
    expect(Object.keys(o.wants).sort()).toEqual(["bread", "grain"]);
    expect(o.reputation).toBe(FAIR_REPUTATION);
  });

  it("pays far better than any ordinary order", () => {
    const s = advance(foodTown(), autumn + 60_000);
    const fair = s.fair!.order!;
    expect(fair.coins / value(fair.wants)).toBeGreaterThan(FAIR_PREMIUM * 0.95);
    for (const slot of s.orders!) if (slot.order) expect(slot.order.coins / value(slot.order.wants)).toBeLessThan(fair.coins / value(fair.wants) * 0.7);
  });

  it("delivering it pays coins and reputation, throws a festival, and it does not come back that year", () => {
    const s = advance(foodTown(), autumn + 60_000);
    const o = s.fair!.order!;
    const r = deliverFair(s, s.time);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const d = r.state;
    expect(d.resources.coins).toBeCloseTo(s.resources.coins + o.coins, 6);
    expect(d.resources.grain).toBeCloseTo(s.resources.grain - o.wants.grain!, 6);
    expect(d.resources.bread).toBeCloseTo(s.resources.bread - o.wants.bread!, 6);
    expect(d.reputation).toBe((s.reputation ?? 0) + FAIR_REPUTATION);
    expect(d.festivalUntil).toBe(s.time + 2 * HOUR);
    expect(d.fair).toEqual({ year: 1, delivered: true });
    expect(deliverFair(d, d.time)).toEqual({ ok: false, error: "There is no fair on" });
    const later = advance(d, autumn + SEASON_MS - 60_000);
    expect(later.fair!.order).toBeUndefined();
    // Next year's autumn brings a new one.
    const next = advance(later, autumn + 4 * SEASON_MS + 60_000);
    expect(next.fair!.year).toBe(2);
    expect(next.fair!.order).toBeDefined();
  });

  it("cannot be delivered without the goods, and is gone when autumn ends", () => {
    const s = advance(foodTown(), autumn + 60_000);
    const poor = { ...s, resources: { ...s.resources, grain: 0 } };
    expect(deliverFair(poor, s.time)).toEqual({ ok: false, error: "Not enough goods for the fair" });
    const winter = advance(s, autumn + SEASON_MS + 60_000);
    expect(winter.fair).toEqual({ year: 1 });
  });

  it("a town away for the whole autumn misses the fair", () => {
    const s = advance(foodTown(), T0 + 3 * HOUR);
    const back = advance(s, autumn + SEASON_MS + 60_000);
    expect(back.fair?.order).toBeUndefined();
  });
});

describe("fishery and fish", () => {
  /** A free grass spot near the centre for a 2×2, by the river or away from it. */
  function spot2(s: GameState, wantRiver: boolean) {
    const t = generateTerrain(s.seed);
    for (let r = 3; r < 20; r++) for (let y = CENTER - r; y <= CENTER + r; y++) for (let x = CENTER - r; x <= CENTER + r; x++) {
      let free = true;
      for (let dy = 0; dy < 2 && free; dy++) for (let dx = 0; dx < 2 && free; dx++) if (terrainAt(t, x + dx, y + dy) !== "grass") free = false;
      if (!free || riverside(s, { id: 0, type: "fishery", level: 1, x, y }) !== wantRiver) continue;
      if (s.buildings.some((o) => { const n = BUILDINGS[o.type].size; return x < o.x + n + 1 && o.x < x + 3 && y < o.y + n + 1 && o.y < y + 3; })) continue;
      return { x, y };
    }
    throw new Error("no spot");
  }
  /** Two cottages and nothing to eat but what we put in store. */
  function hungryTown(bread: number, fish: number): GameState {
    const s0 = newGame(SEED, T0);
    let id = s0.nextId;
    const homes: Building[] = [
      { id: id++, type: "house", level: 2, x: CENTER, y: CENTER + 4 },
      { id: id++, type: "house", level: 2, x: CENTER + 4, y: CENTER + 4 },
    ];
    return { ...s0, buildings: [...s0.buildings, ...homes], nextId: id, resources: { ...s0.resources, bread, fish } };
  }

  it("a fishery must stand on the riverbank", () => {
    const s = { ...newGame(SEED, T0), resources: { ...START_RESOURCES, coins: 5000, wood: 5000 } };
    const inland = spot2(s, false), bank = spot2(s, true);
    expect(place(s, "fishery", inland.x, inland.y, T0)).toEqual({ ok: false, error: "Must be built on the riverbank" });
    expect(place(s, "fishery", bank.x, bank.y, T0).ok).toBe(true);
  });

  it("catches fish, more in spring, less on the winter ice", () => {
    // A map where a riverbank spot touches the starting road ring, so the fishery works.
    let town: GameState | undefined;
    for (let seed = 1; seed < 300 && !town; seed++) {
      const s0 = newGame(seed, T0);
      for (let y = CENTER - 4; y <= CENTER + 5 && !town; y++) for (let x = CENTER - 4; x <= CENTER + 5 && !town; x++) {
        if (checkPlacement(s0, "fishery", x, y) !== null) continue;
        const st = { ...s0, buildings: [...s0.buildings, { id: s0.nextId, type: "fishery" as const, level: 1, x, y, workers: 2 }], nextId: s0.nextId + 1 };
        if (analyze(st).reports.get(s0.nextId)!.active) town = st;
      }
    }
    if (!town) throw new Error("no map with a working riverbank spot");
    const catchOver = (from: number) => {
      const st = advance({ ...town, time: from, resources: { ...town.resources, fish: 0 } }, from + HOUR);
      return st.resources.fish / weatherMult(town!, "fishery", from);
    };
    // (Spring is measured by its rate: on the riverbank, a spring flood can stop the catch for a while.)
    const summer = catchOver(T0 + 2 * HOUR + 10 * 60_000), autumn = catchOver(T0 + 4 * HOUR + 10 * 60_000), winter = catchOver(T0 + 6 * HOUR + 10 * 60_000);
    expect(summer).toBeGreaterThan(30);
    expect(autumn / summer).toBeCloseTo(1, 1);
    expect(winter / summer).toBeCloseTo(0.6, 1);
    expect(seasonOutput("fishery", 0)).toBe(1.2);
  });

  it("cottages eat bread and fish half and half, and either alone keeps them fed", () => {
    const onFish = advance(hungryTown(0, 500), T0 + HOUR);
    expect(onFish.fed).toBeCloseTo(1, 6);
    expect(onFish.resources.fish).toBeLessThan(500);
    expect(moodFactors(onFish, analyze(onFish), onFish.fed!, onFish.time, 1).find((x) => x.label === "Well fed")).toBeDefined();
    const onBread = advance(hungryTown(500, 0), T0 + HOUR);
    expect(onBread.fed).toBeCloseTo(1, 6);
    expect(onBread.varied).toBe(false);
    const mixed = advance(hungryTown(500, 500), T0 + HOUR);
    expect(mixed.resources.bread).toBeLessThan(500);
    expect(500 - mixed.resources.bread).toBeCloseTo(500 - mixed.resources.fish, 6);
    expect(mixed.varied).toBe(true);
    expect(moodFactors(mixed, analyze(mixed), 1, mixed.time, 1)).toContainEqual({ label: "Varied food (bread and fish)", value: 5 });
    // A little bread: it goes, and fish covers the rest.
    const short = advance(hungryTown(2, 500), T0 + HOUR);
    expect(short.resources.bread).toBeCloseTo(0, 6);
    expect(short.fed).toBeCloseTo(1, 6);
    const starving = advance(hungryTown(0, 0), T0 + HOUR);
    expect(starving.fed).toBe(0);
  });

  it("an old save with no fish in store still runs", () => {
    const old = structuredClone(hungryTown(10, 0)) as GameState;
    delete (old.resources as Partial<Record<Resource, number>>).fish;
    const next = advance(old, T0 + HOUR);
    expect(next.resources.fish).toBe(0);
    expect(Number.isNaN(next.resources.bread)).toBe(false);
    expect(migrate(old).resources.fish).toBe(0);
  });
});

describe("research", () => {
  /** A farm town with plenty in store; farm staffed, a big town hall when asked. */
  function studyTown(townhall = 1): GameState {
    const s0 = newGame(SEED, T0);
    let id = s0.nextId;
    const bs = s0.buildings.map((b) => (b.type === "townhall" ? { ...b, level: townhall } : b));
    bs.push({ id: id++, type: "farm", level: 2, x: CENTER + 4, y: CENTER - 1, workers: 9 });
    bs.push({ id: id++, type: "house", level: 3, x: CENTER, y: CENTER + 4 });
    const rich = Object.fromEntries(Object.keys(s0.resources).map((r) => [r, r === "coins" ? 1e5 : 2000])) as GameState["resources"];
    return { ...s0, buildings: bs, nextId: id, resources: rich };
  }
  const go = (r: ReturnType<typeof startResearch>) => { if (!r.ok) throw new Error(r.error); return r.state; };

  it("pays up front, finishes on time on its own, and then farms grow 15% more", () => {
    const s0 = studyTown();
    const s1 = go(startResearch(s0, "crop_rotation", T0));
    expect(s1.resources.coins).toBe(s0.resources.coins - 150);
    expect(s1.resources.grain).toBe(s0.resources.grain - 50);
    expect(s0.research).toBeUndefined(); // never mutates its input
    const farm = s1.buildings.find((b) => b.type === "farm")!;
    const almost = advance(s1, T0 + 10 * 60_000 - 1);
    expect(hasTech(almost, "crop_rotation")).toBe(false);
    const after = advance(s1, T0 + 10 * 60_000);
    expect(hasTech(after, "crop_rotation")).toBe(true);
    expect(after.research!.current).toBeUndefined();
    const t = T0 + 10 * 60_000, without = { ...after, research: { done: [] } };
    expect(outputMult(after, farm, t) / outputMult(without, farm, t)).toBeCloseTo(1.15, 6);
  });

  it("refuses what it cannot do yet", () => {
    const s = studyTown();
    expect(startResearch(s, "millstones", T0)).toEqual({ ok: false, error: "Needs Town Hall level 2" });
    const big = studyTown(2);
    expect(startResearch(big, "millstones", T0)).toEqual({ ok: false, error: "Study Crop Rotation first" });
    const busy = go(startResearch(big, "sharp_axes", T0));
    expect(startResearch(busy, "crop_rotation", T0)).toEqual({ ok: false, error: "The scholars are busy with another study" });
    const done = advance(busy, T0 + HOUR);
    expect(startResearch(done, "sharp_axes", T0 + HOUR)).toEqual({ ok: false, error: "Already studied" });
    expect(go(startResearch(done, "stonecutting", T0 + HOUR)).research!.current!.endsAt).toBe(T0 + HOUR + 30 * 60_000);
    const poor = { ...studyTown(), resources: { ...studyTown().resources, coins: 10 } };
    expect(startResearch(poor, "crop_rotation", T0)).toEqual({ ok: false, error: "Not enough resources" });
  });

  it("cancelling gives half the cost back", () => {
    const t0 = studyTown();
    const s1 = go(startResearch({ ...t0, resources: { ...t0.resources, wood: 500 } }, "fishing_nets", T0));
    const c = cancelResearch(s1, T0 + 60_000);
    if (!c.ok) throw new Error(c.error);
    expect(c.state.research!.current).toBeUndefined();
    expect(c.state.resources.wood).toBeCloseTo(s1.resources.wood + 30, 0);
    expect(cancelResearch(c.state, T0 + 60_000)).toEqual({ ok: false, error: "Nothing is being studied" });
  });

  it("offline equals online across a study finishing", () => {
    const s1 = go(startResearch(studyTown(), "crop_rotation", T0));
    const away = advance(s1, T0 + HOUR);
    let online = s1;
    for (let m = 1; m <= 60; m++) online = advance(online, T0 + m * 60_000);
    for (const r of ["grain", "coins", "bread"] as const) expect(online.resources[r]).toBeCloseTo(away.resources[r], 6);
  });

  it("each study changes its rule", () => {
    const base = studyTown(3);
    const all = { ...base, research: { done: (Object.keys(TECHS) as (keyof typeof TECHS)[]).filter((t) => t !== "golden_age") } };
    // Storage +25%.
    expect(analyze(all).storage / analyze(base).storage).toBeCloseTo(1.25, 2);
    // Town criers: +5 mood.
    expect(moodFactors(all, analyze(all), 1, T0, 1)).toContainEqual({ label: "Town criers", value: 5 });
    // Wells reach 2 tiles further: a cottage 4 tiles from a well is covered only with bucket chains.
    const well: Building = { id: 900, type: "well", level: 1, x: CENTER - 8, y: CENTER - 8 };
    const far: Building = { id: 901, type: "house", level: 1, x: CENTER - 8 + 5, y: CENTER - 8 };
    expect(wellCovers({ ...base, buildings: [...base.buildings, well, far] }, far)).toBe(false);
    expect(wellCovers({ ...all, buildings: [...all.buildings, well, far] }, far)).toBe(true);
    // Thick walls: 30% less firewood. Herb lore: twice the care.
    const winter = 3;
    expect(firewoodNeed(all, analyze(all), winter) / firewoodNeed(base, analyze(base), winter)).toBeCloseTo(0.7, 6);
    const herb: Building = { id: 902, type: "herbalist", level: 1, x: CENTER - 3, y: CENTER - 1, workers: 9 };
    const hb = { ...base, buildings: [...base.buildings, herb] }, ha = { ...all, buildings: [...all.buildings, herb] };
    expect(careCapacity(ha, analyze(ha)) / careCapacity(hb, analyze(hb))).toBeCloseTo(2, 6);
    // Ice fishing: a fishery catches as much in winter as in summer.
    const fish: Building = { id: 903, type: "fishery", level: 1, x: 0, y: 0, workers: 2 };
    const winterT = T0 + 6 * HOUR + 1;
    expect(outputMult(base, fish, winterT) / workMult(CONTENTMENT_START)).toBeCloseTo(seasonOutput("fishery", winter), 6);
    expect(outputMult(all, fish, winterT) / workMult(CONTENTMENT_START)).toBeCloseTo(1.25, 6);
  });
});

describe("guided goals", () => {
  it("start with cottages, pay out when met, and move on one at a time", () => {
    const s0 = newGame(SEED, T0);
    expect(currentGoal(s0)!.title).toBe("Build 2 cottages");
    expect(goalMet(s0, analyze(s0))).toBe(false);
    expect(claimGoal(s0, T0)).toEqual({ ok: false, error: "Not done yet" });
    let id = s0.nextId;
    const homes: Building[] = [
      { id: id++, type: "house", level: 1, x: CENTER, y: CENTER - 3 },
      { id: id++, type: "house", level: 1, x: CENTER + 2, y: CENTER - 3 },
    ];
    const s1 = { ...s0, buildings: [...s0.buildings, ...homes], nextId: id };
    expect(goalMet(s1, analyze(s1))).toBe(true);
    const r = claimGoal(s1, T0);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.goal).toBe(1);
    expect(r.state.resources.coins).toBe(s1.resources.coins + 100);
    expect(s1.goal).toBeUndefined();
    expect(currentGoal(r.state)!.title).toBe("Feed the cottages");
    expect(claimGoal(r.state, T0)).toEqual({ ok: false, error: "Not done yet" });
    const end = { ...s1, goal: GOALS.length };
    expect(currentGoal(end)).toBeUndefined();
    expect(claimGoal(end, T0)).toEqual({ ok: false, error: "Every goal is done" });
  });

  it("every goal's progress can be read on a new town", () => {
    const s0 = newGame(SEED, T0), a = analyze(s0);
    for (const g of GOALS) {
      const [have, want] = g.progress(s0, a);
      expect(have).toBeGreaterThanOrEqual(0);
      expect(want).toBeGreaterThan(0);
    }
  });
});

describe("season warnings", () => {
  it("warn in the last half hour of a season, and only when something needs doing", () => {
    const s0 = newGame(SEED, T0);
    const lateSpring = T0 + 2 * HOUR - 20 * 60_000;
    expect(seasonAdvice(s0, T0 + HOUR, 0)).toBeNull();
    expect(seasonAdvice(s0, lateSpring, 0)).toMatch(/^☀️ Summer in 20 min/);
    const withWell = { ...s0, buildings: [...s0.buildings, { id: 999, type: "well" as const, level: 1, x: CENTER - 5, y: CENTER - 5 }] };
    expect(seasonAdvice(withWell, lateSpring, 0)).toBeNull();
    const lateAutumn = T0 + 6 * HOUR - 10 * 60_000;
    expect(seasonAdvice({ ...s0, resources: { ...s0.resources, wood: 10 } }, lateAutumn, 8)).toMatch(/your wood lasts 1\.3 h/);
    expect(seasonAdvice({ ...s0, resources: { ...s0.resources, wood: 100 } }, lateAutumn, 8)).toBeNull();
  });
});

describe("visitors", () => {
  /** A town with homes, a woodcutter and plenty in store. */
  function visitTown(seed = SEED): GameState {
    const s0 = newGame(seed, T0);
    let id = s0.nextId;
    const bs: Building[] = [
      { id: id++, type: "house", level: 3, x: CENTER, y: CENTER - 3 },
      { id: id++, type: "house", level: 3, x: CENTER + 2, y: CENTER - 3 },
      { id: id++, type: "woodcutter", level: 2, x: CENTER + 4, y: CENTER, workers: 9 },
    ];
    return { ...s0, buildings: [...s0.buildings, ...bs], nextId: id, resources: { ...s0.resources, coins: 5000, bread: 500 } };
  }
  const visits = (s: GameState, hours: number) => {
    const seen: Visitor[] = [];
    for (let m = 5; m <= hours * 60; m += 5) {
      s = advance(s, T0 + m * 60_000);
      if (s.visitor && !seen.some((v) => v.arrivedAt === s.visitor!.arrivedAt)) seen.push(s.visitor);
    }
    return seen;
  };

  it("come on half-hour ticks, stay 20 minutes, and are the same online and offline", () => {
    const seen = visits(visitTown(), 8);
    expect(seen.length).toBeGreaterThan(2);
    expect(seen.length).toBeLessThan(12);
    for (const v of seen) {
      expect((v.arrivedAt - T0) % VISIT_TICK_MS).toBe(0);
      expect(v.leavesAt - v.arrivedAt).toBe(VISIT_MS);
    }
    const away = advance(visitTown(), T0 + 8 * HOUR);
    let online = visitTown();
    for (let m = 1; m <= 480; m++) online = advance(online, T0 + m * 60_000);
    expect(online.resources.wood).toBeCloseTo(away.resources.wood, 6);
    expect(online.visitor).toEqual(away.visitor);
  });

  it("each kind does what it offers", () => {
    const base = visitTown();
    const t = T0 + 60_000;
    const at = (v: Partial<Visitor> & { kind: Visitor["kind"] }) => ({ ...base, time: t, visitor: { arrivedAt: t, leavesAt: t + VISIT_MS, ...v } as Visitor });
    const take = (st: GameState) => { const r = acceptVisitor(st, t); if (!r.ok) throw new Error(r.error); return r.state; };
    // Merchant: coins for goods.
    const m = take(at({ kind: "merchant", gives: { planks: 50 }, wants: { coins: 130 } }));
    expect(m.resources.planks).toBe(base.resources.planks + 50);
    expect(m.resources.coins).toBeCloseTo(base.resources.coins - 130, 0);
    expect(m.visitor).toBeUndefined();
    const full = at({ kind: "merchant", gives: { planks: 50 }, wants: { coins: 130 } });
    full.resources = { ...full.resources, planks: analyze(full).storage };
    expect(acceptVisitor(full, t)).toEqual({ ok: false, error: "No room in storage for the goods" });
    // Bard: an hour of festival.
    expect(take(at({ kind: "bard" })).festivalUntil).toBe(t + HOUR);
    // Inspector: only for a content town.
    expect(acceptVisitor({ ...at({ kind: "inspector", gives: { coins: 100 } }), contentment: 40 }, t))
      .toEqual({ ok: false, error: "The town is too gloomy to impress the inspector (mood 60 needed)" });
    const insp = take({ ...at({ kind: "inspector", gives: { coins: 100 } }), contentment: 80 });
    expect(insp.reputation).toBe((base.reputation ?? 0) + 2);
    // Pilgrims: bread for reputation.
    const p = take(at({ kind: "pilgrims", wants: { bread: 20 } }));
    expect(p.resources.bread).toBeCloseTo(base.resources.bread - 20, 0);
    expect(p.reputation).toBe((base.reputation ?? 0) + 2);
    // Wolves halve woodcutters until hunted; they cannot be waved off.
    const w = at({ kind: "wolves", wants: { coins: 80 } });
    const wc = w.buildings.find((b) => b.type === "woodcutter")!;
    expect(wolvesAbout(w, t)).toBe(true);
    expect(outputMult(w, wc, t) / outputMult(base, wc, t)).toBeCloseTo(0.5, 6);
    expect(dismissVisitor(w, t)).toEqual({ ok: false, error: "Wolves do not leave when asked" });
    expect(wolvesAbout(take(w), t)).toBe(false);
    expect(dismissVisitor(at({ kind: "bard" }), t).ok).toBe(true);
    expect(acceptVisitor(base, t)).toEqual({ ok: false, error: "Nobody is visiting" });
  });

  it("wolves only in autumn and winter, and only with woodcutters", () => {
    for (let seed = 1; seed <= 30; seed++) {
      const s = visitTown(seed), a = analyze(s);
      for (let k = 1; k < 16; k++) {
        const t = T0 + k * VISIT_TICK_MS;
        const v = visitorFor(s, a, t);
        if (v?.kind === "wolves") expect(["autumn", "winter"]).toContain(seasonAt(s, t).season);
      }
    }
  });
});

describe("build bar", () => {
  it("puts every building in exactly one tab", () => {
    const all = BUILD_GROUPS.flatMap((g) => g.types);
    expect([...all].sort()).toEqual([...BUILD_ORDER].sort());
  });
});

describe("districts, decorations and the chronicle", () => {
  it("district bonus counts working neighbours within 2 tiles, capped at 3", () => {
    // Fisheries need roads; use woodcutters beside the starting ring.
    const s0 = newGame(SEED, T0);
    let id = s0.nextId;
    const w = (x: number, y: number): Building => ({ id: id++, type: "woodcutter", level: 1, x, y, workers: 0 });
    const ring = [w(CENTER, CENTER - 3), w(CENTER + 2, CENTER - 3), w(CENTER - 3, CENTER), w(CENTER - 3, CENTER + 2), w(CENTER + 4, CENTER)];
    const st = { ...s0, buildings: [...s0.buildings, ...ring], nextId: id };
    const a = analyze(st);
    for (const b of ring) {
      const r = a.reports.get(b.id)!;
      expect(r.active).toBe(true);
      const near = ring.filter((o) => o !== b && Math.max(o.x - (b.x + 2), b.x - (o.x + 2), o.y - (b.y + 2), b.y - (o.y + 2)) <= 2).length;
      expect(r.district).toBeCloseTo(1 + Math.min(3, near) * 0.05, 6);
    }
  });

  it("decorations add to the mood, up to a cap", () => {
    const s0 = newGame(SEED, T0);
    let id = s0.nextId;
    const deco: Building[] = [];
    const st = (n: number, type: BuildingType) => {
      for (let i = 0; i < n; i++) deco.push({ id: id++, type, level: 1, x: 2 + i, y: 2 });
      return { ...s0, buildings: [...s0.buildings, ...deco], nextId: id };
    };
    const one = st(1, "statue");
    expect(moodFactors(one, analyze(one), 1, T0, 1)).toContainEqual({ label: "Town beauty", value: 2 });
    const many = st(10, "statue");
    expect(moodFactors(many, analyze(many), 1, T0, 1)).toContainEqual({ label: "A beautiful town", value: BEAUTY_CAP });
    expect(moodFactors(s0, analyze(s0), 1, T0, 1).some((f) => f.label.includes("beauty"))).toBe(false);
  });

  it("the chronicle records events with the year and season, and stays short", () => {
    const s = structuredClone(newGame(SEED, T0));
    chronicle(s, T0 + 3 * HOUR, "Something happened.");
    expect(s.chronicle).toEqual([{ t: T0 + 3 * HOUR, when: "Year 1, summer", text: "Something happened." }]);
    for (let i = 0; i < 200; i++) chronicle(s, T0, `e${i}`);
    expect(s.chronicle!.length).toBe(CHRONICLE_MAX);
    expect(s.chronicle!.at(-1)!.text).toBe("e199");
    // A finished study is written down by advance().
    const t0 = { ...newGame(SEED, T0), resources: { ...START_RESOURCES, coins: 1000, grain: 200 } };
    const r = startResearch(t0, "crop_rotation", T0);
    if (!r.ok) throw new Error(r.error);
    const done = advance(r.state, T0 + HOUR);
    expect(done.chronicle?.map((e) => e.text)).toContain("The scholars completed Crop Rotation.");
  });
});

describe("bridges to neighbouring towns", () => {
  const withPost = () => {
    const s0 = newGame(SEED, T0);
    const post: Building = { id: s0.nextId, type: "tradepost", level: 1, x: CENTER, y: CENTER - 3, workers: 2 };
    return { ...s0, buildings: [...s0.buildings, post], nextId: s0.nextId + 1,
      resources: { ...START_RESOURCES, coins: 5000, stone: 500, planks: 500, wood: 400, grain: 400, bread: 400, fish: 400 } };
  };

  it("every map has three different neighbours, decided by the seed", () => {
    const a = neighbourTowns(SEED), b = neighbourTowns(SEED);
    expect(a).toEqual(b);
    expect(a.length).toBe(3);
    expect(new Set(a.map((n) => n.name)).size).toBe(3);
    for (const n of a) expect(n.wants).not.toBe(n.sells);
    expect(neighbourTowns(SEED + 1)).not.toEqual(a);
  });

  it("a bridge needs a trading post and its cost, and opens a route", () => {
    const nb = neighbourTowns(SEED)[0];
    expect(buildBridge(newGame(SEED, T0), nb.id, T0)).toEqual({ ok: false, error: "Build a Trading Post first" });
    const s = withPost();
    const before = JSON.stringify(s);
    const r = buildBridge(s, nb.id, T0);
    if (!r.ok) throw new Error(r.error);
    expect(JSON.stringify(s)).toBe(before);
    expect(r.state.bridges).toEqual({ open: [nb.id], volume: { [nb.id]: 1 } });
    expect(r.state.resources.coins).toBe(s.resources.coins - nb.cost.coins!);
    expect(r.state.chronicle?.at(-1)?.text).toContain(nb.name);
    expect(buildBridge(r.state, nb.id, T0)).toEqual({ ok: false, error: "The bridge is already built" });
    expect(setRoute(r.state, nb.id, 4, T0)).toEqual({ ok: false, error: "Between 0 and 3 loads" });
    expect(setRoute(s, nb.id, 1, T0)).toEqual({ ok: false, error: "There is no bridge to that town" });
  });

  it("a route sends what they want and brings back more than it is worth, online or offline", () => {
    const nb = neighbourTowns(SEED)[0];
    const r = buildBridge(withPost(), nb.id, T0);
    if (!r.ok) throw new Error(r.error);
    const r2 = setRoute(r.state, nb.id, 2, T0);
    if (!r2.ok) throw new Error(r2.error);
    const a = analyze(r2.state);
    expect(a.reports.get(r2.state.nextId - 1)!.staffed).toBe(2);
    const routes = activeRoutes(r2.state, a);
    expect(routes.length).toBe(1);
    const { out, back } = routeRates(nb);
    expect(routes[0].send).toBe(out * 2);
    expect(routes[0].get).toBeCloseTo(back * 2);
    expect(back * (ORDER_VALUE[nb.sells] ?? 1)).toBeCloseTo(out * (ORDER_VALUE[nb.wants] ?? 1) * ROUTE_GAIN);
    const net = netRates(r2.state, a);
    const noRoute = netRates(r.state.bridges ? { ...r2.state, bridges: { ...r2.state.bridges!, volume: { [nb.id]: 0 } } } : r2.state);
    expect(net[nb.wants] - noRoute[nb.wants]).toBeCloseTo(-out * 2);
    expect(net[nb.sells] - noRoute[nb.sells]).toBeCloseTo(back * 2);
    let online = r2.state;
    for (let t = T0 + 10 * 60_000; t <= T0 + HOUR; t += 10 * 60_000) online = advance(online, t);
    const offline = advance(r2.state, T0 + HOUR);
    for (const k of RESOURCES) expect(online.resources[k]).toBeCloseTo(offline.resources[k], 6);
  });

  it("no route runs without a staffed trading post", () => {
    const nb = neighbourTowns(SEED)[0];
    const r = buildBridge(withPost(), nb.id, T0);
    if (!r.ok) throw new Error(r.error);
    const idle = { ...r.state, buildings: r.state.buildings.map((b) => b.type === "tradepost" ? { ...b, workers: 0 } : b) };
    expect(activeRoutes(idle, analyze(idle))).toEqual([]);
  });
});
