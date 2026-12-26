import { describe, expect, it } from "vitest";
import { QUARTER_CAP, analyze, clearQuarter, inQuarterDress, layQuarter, newGame, paintQuarter, postcardOf, quarterBlocker, quarterCost, quarterKinds, quarterMult, quarterRoom, type BuildingType, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 5, 12);
function town(hall = 4): GameState {
  const s = newGame(11, T0), h = s.buildings.find((b) => b.type === "townhall")!;
  h.level = hall;
  s.resources.coins = 50_000;
  return s;
}
/** A box just beside the hall, with these standing in it (wherever, for the test's sake). */
function withBox(s: GameState, types: BuildingType[]) {
  const h = s.buildings.find((b) => b.type === "townhall")!, box = { x0: h.x - 6, y0: h.y - 2, x1: h.x - 1, y1: h.y + 4 };
  s.buildings = s.buildings.filter((b) => b.type === "townhall");
  types.forEach((type, i) => s.buildings.push({ id: s.nextId++, type, level: 1, x: box.x0 + (i % 3) * 2, y: box.y0 + Math.floor(i / 3) * 2, workers: 0 }));
  return box;
}
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("town districts", () => {
  it("come with the Town Hall, one more every second level", () => {
    expect([3, 4, 5, 6, 8, 10].map((l) => quarterRoom(town(l)))).toEqual([0, 1, 1, 2, 3, 4]);
    const s = town(4), box = withBox(s, []);
    const n = ok(layQuarter(s, "craft", box, T0));
    expect(n.resources.coins).toBe(50_000 - quarterCost(s));
    expect(quarterBlocker(n, { ...box, x0: 0 })).toMatch(/level 6/);
    n.buildings.find((b) => b.type === "townhall")!.level = 6;
    expect(quarterBlocker(n, box)).toMatch(/runs into/);
    expect(quarterBlocker(n, { ...box, x1: box.x0 + 2 })).toMatch(/Too small/);
    expect(quarterBlocker(n, { x0: 0, y0: 0, x1: 5, y1: 5 })).toMatch(/outside your land/);
  });
  it("help what belongs there, by how many kinds stand together", () => {
    expect([0, 1, 2, 3, 6, 12].map((n) => Math.round((quarterMult(n) - 1) * 100))).toEqual([0, 0, 3, 6, 15, 15]);
    const s = town(), box = withBox(s, ["house", "house", "garden", "statue", "smithy"]), n = ok(layQuarter(s, "noble", box, T0)), a = analyze(n);
    expect(quarterKinds(n, n.quarters![0]).sort()).toEqual(["garden", "house", "statue"]);
    const of = (t: BuildingType) => a.reports.get(n.buildings.find((b) => b.type === t)!.id)!.quarter;
    expect(of("house")).toBeCloseTo(1.06);
    expect(of("smithy")).toBe(1);
    expect(of("townhall")).toBe(1);
    expect(1 + QUARTER_CAP).toBeCloseTo(quarterMult(99));
  });
  it("paint the roofs that nobody painted, and only while asked", () => {
    const s = town(), box = withBox(s, ["house", "townhouse", "smithy"]), n = ok(layQuarter(s, "noble", box, T0));
    const [, house, town2, smithy] = n.buildings;
    town2.dress = { roof: "teal" };
    expect(inQuarterDress(n, house).dress?.roof).toBe("violet");
    expect(inQuarterDress(n, town2).dress?.roof).toBe("teal");
    expect(inQuarterDress(n, smithy)).toBe(smithy);
    expect(postcardOf(n).quarters).toEqual(n.quarters);
    const plain = ok(paintQuarter(n, n.quarters![0].id, false, T0));
    expect(inQuarterDress(plain, house)).toBe(house);
    expect(ok(clearQuarter(plain, n.quarters![0].id, T0)).quarters).toBeUndefined();
  });
});
