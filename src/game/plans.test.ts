import { describe, expect, it } from "vitest";
import { newGame, advance, type GameState } from "./sim";
import { MOST_PLANS, pausePlans, planAt, planBlocker, planFirst, plansCost, plansOf, plansWait, rubOut } from "./plans";
import { checkPlacement, place } from "./commands";
import type { BuildingType } from "./config";

const T = 1_700_000_000_000, MIN = 60_000;
function town(level = 3): GameState {
  const s = newGame(7, T);
  s.buildings.find((b) => b.type === "townhall")!.level = level;
  Object.assign(s.resources, { coins: 0, wood: 0, stone: 0, planks: 0 });
  return s;
}
const ok = (r: ReturnType<typeof planAt>) => { if (!r.ok) throw new Error(r.error); return r.state; };
/** The first `n` free spots for a kind of building, clear of one another. */
function draw(s: GameState, type: BuildingType, n: number) {
  for (let y = 0; y < 40 && n; y++) for (let x = 0; x < 40 && n; x++) if (!planBlocker(s, type, x, y)) { s = ok(planAt(s, type, x, y, s.time)); n--; }
  return s;
}

describe("town plans", () => {
  it("need no goods to draw, and cannot overlap", () => {
    const s = draw(town(), "house", 3), [p] = plansOf(s);
    expect(plansOf(s)).toHaveLength(3);
    expect(planBlocker(s, "garden", p.x, p.y)).toBe("Tile occupied");
    expect(checkPlacement(s, "garden", p.x, p.y)).toBeNull();
    expect(plansCost(s).coins).toBeGreaterThan(0);
    expect(plansWait(s)).toMatchObject({ for: "goods", plan: p });
    expect(planBlocker(town(1), "house", p.x, p.y)).toMatch(/Town Hall/);
  });
  it("are built in order as goods and builders allow, while the player is away", () => {
    let s = draw(town(), "house", 4);
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    const before = s.buildings.length;
    const soon = advance(s, T + 1000);
    // Two builders: two begun, two waiting.
    expect(soon.buildings.length - before).toBe(2);
    expect(plansWait(soon)?.for).toBe("builder");
    const later = advance(soon, T + 60 * MIN);
    expect(later.buildings.length - before).toBe(4);
    expect(later.plans).toBeUndefined();
    expect(later.planned).toBe(4);
    expect(later.buildings.slice(before).every((b) => b.level === 1)).toBe(true);
    expect(s.buildings.length).toBe(before);
  });
  it("wait for the dear one rather than starve it", () => {
    let s = draw(draw(town(), "statue", 1), "flowerbed", 2);
    s = { ...s, resources: { ...s.resources, coins: 100, wood: 100 } };
    expect(plansOf(advance(s, T + 1000))).toHaveLength(3);
    s = ok(planFirst(s, "flowerbed", T + 1000));
    expect(plansOf(s).map((p) => p.type)).toEqual(["statue"]);
  });
  it("can be paused, rubbed out, and built over", () => {
    let s = ok(pausePlans(draw(town(), "house", 3), true, T));
    s = { ...s, resources: { ...s.resources, coins: 5000, wood: 5000 } };
    expect(plansOf(advance(s, T + 30 * MIN))).toHaveLength(3);
    const [a, b] = plansOf(s);
    s = ok(rubOut(s, a.id, null, T));
    expect(plansOf(s)).toHaveLength(2);
    s = ok(place(s, "garden", b.x, b.y, T));
    s = ok(pausePlans(s, false, T));
    expect(s.plans?.some((p) => p.id === b.id) ?? false).toBe(false);
    s = ok(rubOut(draw(town(), "house", 2), 0, "house", T));
    expect(s.plans).toBeUndefined();
    expect(MOST_PLANS).toBeGreaterThan(20);
  });
  it("carry a bridge across water tile by tile", () => {
    let s = town(), n = 0;
    for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) if (n < 2 && !planBlocker(s, "bridge", x, y)) { s = ok(planAt(s, "bridge", x, y, T)); n++; }
    expect(plansOf(s).length).toBe(n);
  });
  it("cost no time to look at over a week away", () => {
    const s = draw(town(), "statue", 5), at = performance.now();
    advance(s, T + 7 * 24 * 60 * MIN);
    expect(performance.now() - at).toBeLessThan(8000);
  });
});
