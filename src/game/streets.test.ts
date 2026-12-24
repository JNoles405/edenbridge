import { describe, expect, it } from "vitest";
import { PAVING, PAVE_HAUL, analyze, migrate, newGame, pave, pavePlan, pavedOf, streetOf, type GameState } from ".";

const T0 = Date.UTC(2026, 0, 5, 8);
function town(th = 6): GameState {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  Object.assign(s.resources, { coins: 1e6, stone: 1e6 });
  return s;
}
const roads = (s: GameState) => s.buildings.filter((b) => b.type === "road");
const go = (s: GameState, id: number) => { const r = pave(s, id, T0); if (!r.ok) throw new Error(r.error); return r.state; };

describe("streets", () => {
  it("paves one straight street, then the town, a surface at a time", () => {
    const s = town(), id = roads(s)[1].id, street = streetOf(s, analyze(s), id);
    expect(street.length).toBeGreaterThan(2);
    expect(new Set(street.map((b) => b.x)).size === 1 || new Set(street.map((b) => b.y)).size === 1).toBe(true);
    const one = go(s, id);
    expect(roads(one).filter((b) => pavedOf(b) === 2).length).toBe(street.length);
    expect(one.resources.stone).toBe(1e6 - street.length * PAVING[2].cost.stone!);
    const all = go(one, 0);
    expect(roads(all).every((b) => pavedOf(b) === 2)).toBe(true);
    expect(roads(go(all, 0)).every((b) => pavedOf(b) === 3)).toBe(true);
    expect(pave(go(all, 0), 0, T0).ok).toBe(false);
    expect(roads(s).every((b) => pavedOf(b) === 1)).toBe(true);
  });
  it("goes as far as the stores do, nearest the Town Hall first, and waits for the Town Hall's level", () => {
    const s = town();
    s.resources.stone = PAVING[2].cost.stone! * 3;
    expect(pavePlan(s, analyze(s))!.n).toBe(3);
    expect(roads(go(s, 0)).filter((b) => pavedOf(b) === 2).length).toBe(3);
    const small = town(2);
    expect(pave(small, 0, T0)).toEqual({ ok: false, error: "Cobbles: from Town Hall 3" });
  });
  it("cheers homes on the street and speeds workshops by how much of the way is paved", () => {
    const s = town(), r = roads(s);
    // A home and a workshop beside the ring of starter roads, wherever there is a free side.
    const occ = analyze(s).occupancy, free = (x: number, y: number) => [0, 1].every((i) => [0, 1].every((j) => !occ[(y + j) * 48 + x + i]));
    const spots = r.flatMap((b) => [[b.x + 1, b.y], [b.x - 2, b.y]]).filter(([x, y]) => free(x, y));
    const far = spots.find(([x, y]) => Math.abs(x - spots[0][0]) + Math.abs(y - spots[0][1]) > 3)!;
    s.buildings.push({ id: 900, type: "house", level: 1, x: spots[0][0], y: spots[0][1] }, { id: 901, type: "woodcutter", level: 1, x: far[0], y: far[1], workers: 4 });
    const before = analyze(s), after = analyze(go(go(s, 0), 0)), half = analyze(go(s, 0));
    expect(before.reports.get(901)!.paving).toBe(1);
    expect(half.reports.get(901)!.paving).toBeCloseTo(1 + PAVE_HAUL);
    expect(after.reports.get(901)!.paving).toBeCloseTo(1 + 2 * PAVE_HAUL);
    expect(after.reports.get(901)!.produces.wood! / before.reports.get(901)!.produces.wood!).toBeCloseTo(1 + 2 * PAVE_HAUL);
    expect(after.reports.get(900)!.harmony - before.reports.get(900)!.harmony).toBeCloseTo(PAVING[3].harmony);
  });
  it("leaves old saves on packed earth", () => {
    expect(roads(migrate(town())).every((b) => pavedOf(b) === 1)).toBe(true);
  });
});
