import { describe, expect, it } from "vitest";
import {
  BUILDINGS, MAP_SIZE, SEASON_MS, SHIP_AFTER, SHIP_REPUTATION, SHIP_STAY, advance, analyze, buyFromShip, checkPlacement, floodRisk, loadShip, moodFactors, newGame, nextShip,
  outputMult, seasonAt, settlerRoom, shipBonus, shipIn, terrainAt, terrainOf, welcomeSettlers, type Building, type GameState,
} from "./index";

const T0 = 1_000_000_000_000;
/** A town with a harbour joined to the Town Hall (the site itself is not checked here). */
function town(level = 5, workers = 4): GameState {
  const s = newGame(7, T0);
  s.seasonEpoch = T0;
  let id = 500;
  const put = (type: Building["type"], lv: number, x: number, y: number, o = {}) => s.buildings.push({ id: id++, type, level: lv, x, y, ...o });
  for (let k = 26; k < 46; k++) put("road", 1, k, 26);
  s.buildings[0].level = 8;
  put("house", 10, 26, 24); put("house", 10, 28, 24); put("warehouse", 10, 30, 24, { workers: 4 });
  put("harbour", level, 26, 27, { workers });
  put("woodcutter", 5, 30, 27, { workers: 4 }); put("quarry", 5, 32, 27, { workers: 4 });
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 500;
  s.resources.coins = 1_000_000;
  return s;
}
const IN = T0 + SHIP_AFTER;
const ok = (r: ReturnType<typeof loadShip>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the harbour's ships", () => {
  it("call in spring, summer and autumn, never in winter", () => {
    const s = town();
    let t = T0;
    const seen: string[] = [];
    for (let k = 0; k < 6; k++) { t = nextShip(s, t); seen.push(seasonAt(s, t).season); }
    expect(seen).toEqual(["spring", "summer", "autumn", "spring", "summer", "autumn"]);
  });

  it("moor, stay, and leave; the same whether watched or away", () => {
    const s = town();
    expect(shipIn(advance(s, IN - 1))).toBeNull();
    const a = advance(s, IN + 1000);
    expect(shipIn(a)?.leavesAt).toBe(IN + SHIP_STAY);
    expect(shipIn(advance(a, IN + SHIP_STAY + 1))).toBeNull();
    expect(advance(advance(s, IN - 5000), IN + 1000).ship!.sells).toEqual(a.ship!.sells);
    expect(advance(s, T0 + SEASON_MS + SHIP_AFTER + 1).ship!.slot).toBe(1);
  });

  it("need a working harbour", () => {
    expect(advance(town(5, 0), IN + 1000).ship).toBeUndefined();
    const none = town();
    none.buildings = none.buildings.filter((b) => b.type !== "harbour");
    expect(advance(none, IN + 1000).ship).toBeUndefined();
  });

  it("sell their lots once, for coins, into stores with room", () => {
    const s = advance(town(), IN + 1000), [l] = s.ship!.sells;
    const b = ok(buyFromShip(s, 0, s.time));
    expect(b.resources[l.good] - s.resources[l.good]).toBe(l.amount);
    expect(s.resources.coins - b.resources.coins).toBe(l.coins);
    expect(buyFromShip(b, 0, b.time).ok).toBe(false);
    expect(buyFromShip(b, 3, b.time).ok).toBe(false);
    s.resources[l.good] = analyze(s).storage;
    expect(buyFromShip(s, 0, s.time).ok).toBe(false);
    s.resources.coins = 0;
    expect(buyFromShip(s, 1, s.time).ok).toBe(false);
    expect(buyFromShip(b, 1, IN + SHIP_STAY + 1).ok).toBe(false);
  });

  it("each curiosity does what it says", () => {
    const s = advance(town(), IN + 1000), hut = s.buildings.find((b) => b.type === "woodcutter")!;
    const get = (id: "wine" | "seeds" | "tools") => ok(buyFromShip({ ...s, ship: { ...s.ship!, curio: { id, coins: 5 } } }, 2, s.time));
    expect(moodFactors(get("wine"), analyze(s), 1, s.time).some((f) => f.label === "Festival")).toBe(true);
    const farm: Building = { ...hut, id: 9999, type: "farm" }, forge: Building = { ...hut, id: 9998, type: "smithy" };
    expect(outputMult(get("seeds"), farm, s.time) / outputMult(s, farm, s.time)).toBeCloseTo(1.25);
    expect(outputMult(get("tools"), forge, s.time) / outputMult(s, forge, s.time)).toBeCloseTo(1.25);
  });

  it("pay line by line, and a bonus for a full hold", () => {
    let s = advance(town(), IN + 1000);
    const ship = s.ship!, storage = analyze(s).storage, rep = s.reputation ?? 0;
    for (const l of ship.wants) { expect(l.amount).toBeLessThanOrEqual(storage); s.resources[l.good] = storage; }
    let coins = s.resources.coins;
    ship.wants.forEach((l, i) => {
      s = ok(loadShip(s, i, s.time));
      coins += l.coins + (i === ship.wants.length - 1 ? shipBonus(ship) : 0);
      expect(s.resources.coins).toBeCloseTo(coins);
      expect(loadShip(s, i, s.time).ok).toBe(false);
    });
    expect(s.reputation).toBe(rep + SHIP_REPUTATION);
  });

  it("bring settlers, who become residents while the harbour stands", () => {
    const s = advance(town(), IN + 1000);
    s.ship!.settlers = 4;
    const n = analyze(s).residents, w = ok(welcomeSettlers(s, s.time));
    expect(analyze(w).residents).toBe(n + 4);
    expect(welcomeSettlers(w, w.time).ok).toBe(false);
    expect(analyze({ ...w, settlers: 500 }).residents).toBe(n + settlerRoom(5));
    expect(analyze({ ...w, buildings: w.buildings.filter((b) => b.type !== "harbour") }).residents).toBe(n);
  });

  it("the harbour stands on the river, not the lake, and never floods", () => {
    for (const seed of [7, 3, 11]) {
      const s = newGame(seed, T0), terrain = terrainOf(s), size = BUILDINGS.harbour.size;
      s.land = Array.from({ length: 64 }, (_, i) => i);
      s.buildings[0].level = 5;
      let sites = 0;
      for (let y = 0; y + size <= MAP_SIZE; y++) for (let x = 0; x + size <= MAP_SIZE; x++) {
        if (checkPlacement(s, "harbour", x, y)) continue;
        sites++;
        let river = false;
        for (let dy = -1; dy <= size; dy++) for (let dx = -1; dx <= size; dx++) if (x + dx < 23 && terrainAt(terrain, x + dx, y + dy) === "water") river = true;
        expect(river).toBe(true);
        expect(floodRisk(s, { id: 1, type: "harbour", level: 1, x, y })).toBe(false);
      }
      expect(sites).toBeGreaterThan(5);
    }
  });
});
