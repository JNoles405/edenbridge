import { describe, expect, it } from "vitest";
import { analyze, newGame, place, type GameState } from "@/game";
import { findSpot } from "@/sim/bot";
import { cartAt, cartRoutes } from "./carts";

const T0 = Date.UTC(2026, 0, 5, 8);

/** The starter town with a woodcutter and a sawmill placed by the balance bot's spot finder, finished. */
function town(): GameState {
  let s = newGame(7, T0);
  s.resources = { ...s.resources, coins: 9999, wood: 9999, stone: 9999, planks: 999 };
  s.buildings.find((b) => b.type === "townhall")!.level = 2;
  for (const type of ["woodcutter", "sawmill"] as const) {
    const spot = findSpot(s, type);
    if (!spot) throw new Error(`no spot for ${type}`);
    const r = place(s, type, spot.x, spot.y, T0);
    if (!r.ok) throw new Error(r.error);
    s = r.state;
  }
  s.buildings = s.buildings.map((b) => (b.construction ? { ...b, level: 1, construction: undefined, workers: 9 } : b));
  return s;
}

describe("carts", () => {
  it("run from a producer to the building that uses its goods, along the roads", () => {
    const s = town(), a = analyze(s);
    const routes = cartRoutes(s, a);
    const wood = routes.find((r) => r.res === "wood");
    expect(wood).toBeDefined();
    const roads = new Set(s.buildings.filter((b) => b.type === "road").map((b) => `${b.x},${b.y}`));
    for (const [x, y] of wood!.path) expect(roads.has(`${x},${y}`)).toBe(true);
    // Each step moves one tile.
    for (let i = 1; i < wood!.path.length; i++) {
      const [ax, ay] = wood!.path[i - 1], [bx, by] = wood!.path[i];
      expect(Math.abs(ax - bx) + Math.abs(ay - by)).toBe(1);
    }
    expect(cartRoutes(s, a)).toBe(routes);
  });

  it("go out laden and come back empty, staying on the path", () => {
    const s = town(), r = cartRoutes(s, analyze(s))[0];
    let laden = 0, empty = 0;
    for (let t = 0; t < 120_000; t += 250) {
      const c = cartAt(r, t);
      if (c.laden) laden++; else empty++;
      const near = r.path.some(([x, y]) => Math.abs(x + 0.5 - c.x) <= 1 && Math.abs(y + 0.5 - c.y) <= 1);
      expect(near).toBe(true);
    }
    expect(laden).toBeGreaterThan(0);
    expect(empty).toBeGreaterThan(0);
  });
});
