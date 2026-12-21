import { describe, expect, it } from "vitest";
import { advance, newGame, type Building, type GameState } from "./index";
import { CROWD_FROM, homeHealth, townHealth } from "./health";
import { homeWants } from "./families";
import { analyze } from "./sim";
import { FIRE_TICK_MS, SEASON_MS } from "./config";

const T0 = Date.UTC(2026, 0, 5, 8);

/** Two rows of `n` cottages, one tile apart (well away from the Town Hall), plus extras. */
function street(n: number, extra: Omit<Building, "id">[] = []): GameState {
  const s = newGame(7, T0);
  let id = s.nextId;
  for (let i = 0; i < n; i++) for (const y of [4, 7]) s.buildings.push({ id: id++, type: "house", level: 1, x: 4 + i * 3, y });
  for (const b of extra) s.buildings.push({ ...b, id: id++ } as Building);
  s.nextId = id;
  return s;
}
const homes = (s: GameState) => s.buildings.filter((b) => b.type === "house");

describe("district health", () => {
  it("a small block is not crowded, so it is healthy", () => {
    const s = street(2);
    expect(homeHealth(s, homes(s)[0])).toMatchObject({ crowd: 3, risk: 0 });
    expect(townHealth(s).risk).toBe(0);
  });

  it("a crowded street with no well or drain is at risk, and each one lowers it", () => {
    const s = street(5);
    const mid = homes(s)[5];
    const h = homeHealth(s, mid);
    expect(h.crowd).toBeGreaterThanOrEqual(CROWD_FROM);
    expect(h.risk).toBeGreaterThan(0);
    const withWell = street(5, [{ type: "well", level: 1, x: 10, y: 10 }]);
    const withBoth = street(5, [{ type: "well", level: 1, x: 10, y: 10 }, { type: "drain", level: 1, x: 11, y: 10 }]);
    const w = homeHealth(withWell, homes(withWell)[5]), b = homeHealth(withBoth, homes(withBoth)[5]);
    expect(w.well).toBe(true);
    expect(w.risk).toBeLessThan(h.risk);
    expect(b).toMatchObject({ well: true, drain: true, risk: 0 });
  });

  it("an at-risk street falls ill outside winter; a served one does not", () => {
    const run = (s: GameState) => {
      s.warm = 1;
      // Spring: start a season in so winter cold plays no part.
      let t = T0 + SEASON_MS;
      let cur = advance(s, t);
      let peak = 0;
      for (let k = 0; k < 60; k++) { t += FIRE_TICK_MS; cur = advance(cur, t); peak = Math.max(peak, cur.sick ?? 0); }
      return peak;
    };
    const sick = run(street(8));
    const water: Omit<Building, "id">[] = [];
    for (let x = 4; x < 30; x += 4) for (const y of [2, 10]) water.push({ type: "well", level: 1, x, y }, { type: "drain", level: 1, x: x + 1, y });
    const served = run(street(8, water));
    expect(townHealth(street(8, water)).risk).toBe(0);
    expect(townHealth(street(8)).risk).toBeGreaterThan(0);
    expect(sick).toBeGreaterThan(0);
    expect(served).toBe(0);
  });

  it("tell the family what the street wants", () => {
    const s = street(5);
    const a = analyze(s), home = homes(s)[5];
    a.reports.set(home.id, { ...a.reports.get(home.id)!, connected: true });
    expect(homeWants(s, a, home, T0)).toMatch(/^Clean water: a crowded street needs a well and a drain/);
  });
});
