import { describe, expect, it } from "vitest";
import { analyze, insideOf, newGame, interiorOf, type Building, type GameState } from ".";

const T0 = Date.UTC(2026, 0, 5, 8);
let id = 700;
const put = (s: GameState, type: Building["type"], level = 1, more: Partial<Building> = {}) => { const b = { id: id++, type, level, x: 2, y: 2 + (id % 30), ...more } as Building; s.buildings.push(b); return b; };

describe("looking inside", () => {
  it("opens only finished buildings that have a room", () => {
    const s = newGame(7, T0);
    expect(interiorOf(s.buildings.find((b) => b.type === "townhall")!)).toBe("townhall");
    expect(interiorOf(put(s, "tavern", 0))).toBeNull();
    expect(interiorOf(put(s, "house"))).toBe("home");
    expect(interiorOf(put(s, "road"))).toBeNull();
  });
  it("shows the family at home, children small, and changes nothing", () => {
    const s = newGame(7, T0), home = put(s, "house", 3), before = JSON.stringify(s);
    const seen = insideOf(s, analyze(s), home, T0);
    expect(seen.length).toBeGreaterThan(1);
    for (const p of seen) expect(!!p.small).toBe(p.part === "child");
    expect(insideOf(s, analyze(s), home, T0)).toEqual(seen);
    expect(JSON.stringify(s)).toBe(before);
  });
  it("seats the council in the hall, with Hale there either way and only once", () => {
    const s = newGame(7, T0), hall = s.buildings.find((b) => b.type === "townhall")!;
    const names = () => insideOf(s, analyze(s), hall, T0).filter((p) => p.part !== "guest");
    expect(names().map((p) => [p.name, p.part])).toEqual([["Steward Hale", "head"]]);
    s.council = { steward: "bram", treasurer: "hale" };
    expect(names().map((p) => p.role)).toEqual(["Steward", "Treasurer"]);
    expect(names().filter((p) => p.name === "Steward Hale").length).toBe(1);
  });
  it("puts children, not workers, at the desks, and nobody at work in a strike", () => {
    const s = newGame(7, T0);
    for (let i = 0; i < 6; i++) put(s, "house", 3);
    const school = put(s, "school"), kids = insideOf(s, analyze(s), school, T0).filter((p) => p.part === "child");
    expect(kids.length).toBeGreaterThan(0);
    expect(kids.length).toBeLessThanOrEqual(6);
    const inn = put(s, "tavern", 1, { strike: { since: T0 } as unknown as Building["strike"] });
    expect(insideOf(s, analyze(s), inn, T0)).toEqual([]);
  });
});
