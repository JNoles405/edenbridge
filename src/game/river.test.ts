import { describe, expect, it } from "vitest";
import {
  BUILDINGS, MAP_SIZE, PLOTS, RIVER_EAST, SEASON_MS, advance, analyze, checkPlacement, floodRisk, gap, newGame, place, seasonAt, spanAlongX, suggestSpot, terrainAt, terrainOf, wheelSide,
  type Building, type BuildingType, type GameState,
} from "./index";

const T0 = 1_760_000_000_000;

/** A rich, grown town that owns the whole map. */
function town(seed = 7): GameState {
  const s = newGame(seed, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = 6;
  s.land = Array.from({ length: PLOTS * PLOTS }, (_, i) => i);
  s.drained = s.land;
  for (const r of Object.keys(s.resources)) s.resources[r as keyof typeof s.resources] = 9000;
  return s;
}
let id = 5000;
const put = (s: GameState, type: BuildingType, x: number, y: number, level = 1, workers?: number): Building => {
  const b: Building = { id: ++id, type, level, x, y, ...(BUILDINGS[type].workers ? { workers: workers ?? 99 } : {}) };
  s.buildings.push(b);
  return b;
};
/** The first spot this may be built. */
function free(s: GameState, type: BuildingType, ok: (x: number, y: number) => boolean = () => true) {
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) if (ok(x, y) && !checkPlacement(s, type, x, y)) return { x, y };
  throw new Error(`no room for a ${type}`);
}

describe("bridges", () => {
  it("cross the river and join the far bank to the Town Hall", () => {
    const s = town(), terrain = terrainOf(s), hall = s.buildings.find((b) => b.type === "townhall")!;
    const y = hall.y + 1;
    let t = s, x = hall.x - 1;
    const lay = (type: "bridge") => {
      const r = place(t, type, x, y, T0);
      if (!r.ok) throw new Error(`${type} at ${x},${y}: ${r.error}`);
      t = r.state;
    };
    while (terrainAt(terrain, x, y) !== "water") { if (!t.buildings.some((b) => b.x === x && b.y === y)) put(t, "road", x, y); x--; }
    expect(checkPlacement(t, "road", x, y)).toMatch(/bridge/);
    const wet = (i: number, j: number) => terrainAt(terrain, i, j) === "water";
    const mid = terrain.findIndex((_, i) => { const u = i % MAP_SIZE, v = Math.floor(i / MAP_SIZE); return u < RIVER_EAST && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => wet(u + a, v + b)); });
    expect(mid).toBeGreaterThan(0);
    expect(checkPlacement(t, "bridge", mid % MAP_SIZE, Math.floor(mid / MAP_SIZE)), "not from the middle").toMatch(/bank/);
    let spans = 0;
    while (terrainAt(terrain, x, y) === "water") { lay("bridge"); spans++; x--; }
    expect(spans).toBeGreaterThan(1);
    put(t, "road", x, y);
    const cottage = { x: x - 2, y };
    const home = put(t, "house", cottage.x, cottage.y);
    expect(analyze(t).reports.get(home.id)!.connected).toBe(true);
    // Take one span away and the far bank is cut off.
    const cut = { ...t, buildings: t.buildings.filter((b) => b.type !== "bridge" || b.x !== x + 2) };
    expect(analyze(cut).reports.get(home.id)!.connected).toBe(false);
    expect(analyze(t).buildersBusy).toBe(0);
    expect(t.buildings.filter((b) => b.type === "bridge").some((b) => floodRisk(t, b))).toBe(false);
  });

  it("only go on water, and turn to face their road", () => {
    const s = town();
    expect(checkPlacement(s, "bridge", 24, 20)).toBeTruthy();
    const none = () => false;
    expect(spanAlongX((x) => x === 4, none, 5, 5)).toBe(true);
    expect(spanAlongX((_, y) => y === 4, none, 5, 5)).toBe(false);
    expect(spanAlongX(none, (_, y) => y === 6, 5, 5)).toBe(false);
  });
});

describe("the watermill", () => {
  const winterOf = (s: GameState) => { let t = s.time; while (seasonAt(s, t).season !== "winter") t += SEASON_MS; return t + 1000; };

  it("needs the river at its front corner, where the wheel hangs", () => {
    for (const seed of [7, 11, 523]) {
      const s = town(seed), at = free(s, "watermill"), terrain = terrainOf(s), side = wheelSide(terrain, at.x, at.y);
      expect(side).not.toBe(0);
      expect(terrainAt(terrain, side < 0 ? at.x - 1 : at.x + 2, at.y + 1)).toBe("water");
      expect(at.x).toBeLessThan(RIVER_EAST);
      const spot = suggestSpot(s, "watermill");
      expect(spot && checkPlacement(s, "watermill", spot.x, spot.y)).toBeNull();
    }
  });

  it("drives workshops in reach, by level and crew, but not in winter", () => {
    const s = town(), at = free(s, "watermill");
    for (let i = 0; i < 12; i++) put(s, "house", 40, 40, 6); // people to work
    const mill = put(s, "watermill", at.x, at.y), saw = put(s, "sawmill", at.x + 3, at.y), far = put(s, "sawmill", at.x + 20, at.y);
    // Joined up without roads in the way: every tile between is road.
    const hall = s.buildings.find((b) => b.type === "townhall")!;
    for (let x = 0; x < MAP_SIZE; x++) put(s, "road", x, at.y + 2);
    for (let y = 0; y < MAP_SIZE; y++) { put(s, "road", hall.x - 1, y); put(s, "road", 42, y); }
    expect(gap(mill, saw)).toBeLessThan(4);
    const rep = (g: GameState, b: Building) => analyze(g).reports.get(b.id)!;
    expect(rep(s, mill).active).toBe(true);
    expect(rep(s, saw).mill).toBeCloseTo(1.15);
    expect(rep(s, far).mill).toBe(1);
    expect(rep({ ...s, time: winterOf(s) }, saw).mill).toBe(1);
    mill.level = 5;
    expect(rep(s, saw).mill).toBeCloseTo(1.21);
    mill.workers = 0;
    expect(rep(s, saw).mill).toBe(1);
  });
});

describe("barges", () => {
  it("run once there are two landings with crews, and help raw goods near either", () => {
    const s = town();
    const a = free(s, "landing"), b = free(s, "landing", (_, y) => y > a.y + 8);
    for (let i = 0; i < 12; i++) put(s, "house", 40, 40, 6);
    const hall = s.buildings.find((v) => v.type === "townhall")!;
    for (const at of [a, b]) for (let x = 0; x < MAP_SIZE; x++) put(s, "road", x, at.y + 2);
    for (let y = 0; y < MAP_SIZE; y++) { put(s, "road", hall.x - 1, y); put(s, "road", 42, y); }
    const wood = put(s, "woodcutter", a.x + 3, a.y), bakery = put(s, "bakery", a.x + 3, a.y);
    const one = put(s, "landing", a.x, a.y);
    const rep = (v: Building) => analyze(s).reports.get(v.id)!;
    expect(rep(one).active).toBe(true);
    expect(rep(wood).barge).toBe(1);
    const two = put(s, "landing", b.x, b.y, 3);
    expect(rep(wood).barge).toBeCloseTo(1.1);
    expect(rep(bakery).barge).toBe(1);
    two.workers = 0;
    expect(rep(wood).barge).toBe(1);
  });

  it("a town with the river at work plays on through a year", () => {
    const s = town(), at = free(s, "watermill");
    put(s, "watermill", at.x, at.y);
    const end = advance(s, T0 + SEASON_MS * 4);
    expect(Object.values(end.resources).every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
  });
});
