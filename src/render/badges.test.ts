import { describe, expect, it } from "vitest";
import { PLOTS, advance, analyze, landOf, newGame, plotXY, ruinPay, searchRuin, siteAt, siteMarks, siteMult, suggestSpot, terrainOf, type GameState } from "@/game";
import { badgeAt, badgeOn, badgeSpot, siteSpot } from "./badges";

const T = Date.UTC(2026, 0, 1);
const all = [...Array(PLOTS * PLOTS).keys()];
const withSites = (): GameState => ({ ...newGame(12, T), land: all.filter((p) => { const { px, py } = plotXY(p); return px < PLOTS && py < PLOTS; }) });

describe("badges on the map", () => {
  it("a site's marker is found where it is drawn, near or far", () => {
    const s = withSites(), a = analyze(s, terrainOf(s)), marks = siteMarks(s);
    expect(marks.length).toBeGreaterThan(3);
    for (const k of marks) {
      const [x, y] = siteSpot(k.plot);
      expect(badgeAt(s, a, T, x + 8, y, 1, 0)).toEqual({ plot: k.plot, site: k.kind, owned: true });
      expect(badgeAt(s, a, T, x + 20, y, 0.5, 0)).toMatchObject({ plot: k.plot });
    }
    const [x, y] = siteSpot(marks[0].plot);
    expect(badgeAt(s, a, T, x + 25, y, 1, 0)).toBeNull();
  });

  it("wolves over a woodcutter and the Town Hall are found, until they leave", () => {
    const base = newGame(12, T), hall = base.buildings.find((b) => b.type === "townhall")!;
    const s: GameState = { ...base, visitor: { kind: "wolves", arrivedAt: T, leavesAt: T + 1000 } as GameState["visitor"] }, a = analyze(s, terrainOf(s));
    expect(badgeAt(s, a, T, ...badgeSpot(hall, "visitor"), 1, 0)).toEqual({ building: hall, kind: "visitor" });
    expect(badgeOn(s, a, hall, T + 2000)).toBeNull();
  });

  it("the spot offered at a site gets its bonus", () => {
    const s = withSites();
    let tried = 0;
    for (const k of siteMarks(s).filter((o) => o.kind === "meadow" || o.kind === "grove")) {
      const type = k.kind === "meadow" ? "farm" : "woodcutter", at = suggestSpot(s, type, undefined, k.plot);
      if (!at) continue;
      tried++;
      expect(siteMult(s, { id: 99, type, level: 1, x: at.x, y: at.y })).toBeGreaterThan(1);
    }
    expect(tried).toBeGreaterThan(1);
  });

  it("a ruin on bought land pays once, and then loses its marker", () => {
    const s = withSites(), ruin = all.find((p) => siteAt(s.seed, p) === "ruin")!;
    expect(siteMarks(s).some((k) => k.plot === ruin)).toBe(true);
    const before = advance(s, T).resources.coins, r = searchRuin(s, ruin, T);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.resources.coins - before).toBe(ruinPay(s));
    expect(siteMarks(r.state).some((k) => k.plot === ruin)).toBe(false);
    expect(landOf(r.state)).toContain(ruin);
    expect(searchRuin(r.state, ruin, T).ok).toBe(false);
  });
});
