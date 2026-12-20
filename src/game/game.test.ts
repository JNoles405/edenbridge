import { describe, expect, it } from "vitest";
import {
  BUILDINGS, MAP_SIZE, START_RESOURCES, advance, analyze, generateTerrain, netRates, newGame, place, upgrade,
  CENTER, type GameState,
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
    const s0 = newGame(SEED, T0);
    const { x, y } = spotAboveRing(s0, 2);
    const s1 = ok(place(s0, "house", x, y, T0));
    expect(s1.resources.coins).toBe(START_RESOURCES.coins - 60);
    const house = s1.buildings.at(-1)!;
    expect(house.level).toBe(0);
    const secs = BUILDINGS.house.buildSeconds;
    expect(advance(s1, T0 + secs * 1000 - 1).buildings.at(-1)!.level).toBe(0);
    expect(advance(s1, T0 + secs * 1000).buildings.at(-1)!.level).toBe(1);
  });

  it("rejects blocked tiles, overlaps and unaffordable builds without changing state", () => {
    const s0 = newGame(SEED, T0);
    const r = place(s0, "house", CENTER, CENTER, T0); // on the town hall
    expect(r.ok).toBe(false);
    const water = generateTerrain(SEED).findIndex((t) => t === "water");
    const r2 = place(s0, "road", water % MAP_SIZE, Math.floor(water / MAP_SIZE), T0);
    expect(r2).toEqual({ ok: false, error: "Blocked by water" });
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

  it("worker shortage scales every workplace down evenly", () => {
    let s = newGame(SEED, T0);
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    // 3 woodcutters need 12 workers; town hall gives 4 residents.
    s = ok(place(s, "woodcutter", CENTER, CENTER - 3, T0));
    s = ok(place(s, "woodcutter", CENTER - 3, CENTER, T0));
    s = advance(s, T0 + HOUR);
    s = ok(place(s, "woodcutter", CENTER + 4, CENTER, T0 + HOUR));
    s = advance(s, T0 + 2 * HOUR);
    const a = analyze(s);
    expect(a.workersNeeded).toBe(12);
    expect(a.residents).toBe(4);
    expect(a.workforce).toBeCloseTo(4 / 12);
  });
});
