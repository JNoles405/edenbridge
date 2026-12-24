import { describe, expect, it } from "vitest";
import { BATH_CARE, analyze, homeHealth, netRates, newGame, terrainAt, terrainOf, townHealth, waterNear, waterworks, wellCovers, type Building, type GameState } from ".";

const T0 = Date.UTC(2026, 0, 5, 8);
/** A town with no buildings but the hall, and a bank tile with `n` clear grass tiles east of it. */
function bank(n: number) {
  const s = newGame(7, T0), terrain = terrainOf(s);
  s.buildings = s.buildings.filter((b) => b.type === "townhall");
  s.buildings[0].level = 6;
  const hall = s.buildings[0];
  for (let y = 0; y < 46; y++) for (let x = 1; x + n < 46; x++) {
    if (terrainAt(terrain, x - 1, y) !== "water" || Math.abs(y - hall.y - 1) < 6) continue;
    if (Array.from({ length: n }, (_, i) => i).every((i) => [0, 1].every((j) => terrainAt(terrain, x + i, y + j) === "grass" && (i === 0 || [y - 1, y + 2].every((r) => terrainAt(terrain, x + i, r) !== "water"))))) return { s, x, y };
  }
  throw new Error("no bank");
}
let id = 500;
const put = (s: GameState, type: Building["type"], x: number, y: number, more: Partial<Building> = {}) => { const b = { id: id++, type, level: 1, x, y, ...more }; s.buildings.push(b); return b; };

describe("aqueducts", () => {
  it("carry water from the bank, and over one road but not two", () => {
    const { s, x, y } = bank(7);
    put(s, "aqueduct", x, y); put(s, "aqueduct", x + 1, y); put(s, "road", x + 2, y); put(s, "aqueduct", x + 3, y);
    const f = put(s, "fountain", x + 4, y);
    const w = waterworks(s);
    expect(w.heads.size).toBe(1);
    expect(w.spans).toEqual([{ x: x + 2, y, alongX: true, wet: true }]);
    expect(w.fed.has(f.id)).toBe(true);
    s.buildings = s.buildings.filter((b) => !(b.x === x + 1 && b.y === y));
    put(s, "road", x + 1, y);
    expect(waterworks(s).fed.size).toBe(0);
  });
  it("make a fountain as good as a well and a drain", () => {
    const { s, x, y } = bank(7);
    const f = put(s, "fountain", x + 1, y), home = put(s, "house", x + 3, y);
    expect([wellCovers(s, home), homeHealth(s, home).drain]).toEqual([false, false]);
    put(s, "aqueduct", x, y);
    expect(waterworks(s).fed.has(f.id)).toBe(true);
    expect([wellCovers(s, home), waterNear(s, home), homeHealth(s, home).well, homeHealth(s, home).drain]).toEqual([true, true, true, true]);
  });
  it("open the baths: no water, no bathers and no wood burnt", () => {
    const { s, x, y } = bank(7);
    s.buildings[0].x = x + 1; s.buildings[0].y = y + 4;
    const bath = put(s, "bathhouse", x + 1, y, { workers: 3 });
    put(s, "road", x + 1, y + 2); put(s, "road", x + 1, y + 3); put(s, "road", x + 2, y + 2);
    put(s, "house", x + 3, y); put(s, "house", x + 5, y);
    const dry = analyze(s);
    expect(dry.reports.get(bath.id)!.active).toBe(true);
    expect(dry.reports.get(bath.id)!.consumes.wood ?? 0).toBe(0);
    expect(townHealth(s).care).toBe(1);
    put(s, "aqueduct", x, y);
    const wet = analyze(s);
    expect(wet.reports.get(bath.id)!.consumes.wood!).toBeGreaterThan(0);
    expect(wet.reports.get(bath.id)!.produces.coins!).toBeGreaterThan(0);
    expect(townHealth(s).care).toBeCloseTo(1 - BATH_CARE);
    expect(netRates(s, wet).coins).toBeGreaterThan(netRates(s, dry).coins);
  });
});
