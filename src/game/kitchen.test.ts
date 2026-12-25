import { describe, expect, it } from "vitest";
import { ALL_POTS, BUILDINGS, DISHES, DISH_IDS, LARDER, MENU_MS, TRY, advance, analyze, cook, cookSays, dishOf, kitchenNews, menuMood, menuMult, newGame, outputMult, potKey, serveCost, serveDish, type GameState } from "./index";

const T0 = 1_760_000_000_000;
function town(): GameState {
  const s = structuredClone(newGame(7, T0)), th = s.buildings.find((b) => b.type === "townhall")!;
  th.level = 5;
  const road = s.buildings.find((b) => b.type === "road")!;
  // By a road: try the spots round it until the town counts it as joined.
  for (const [dx, dy] of [[1, 0], [-2, 0], [0, 1], [0, -2], [1, -1], [-2, -1]]) {
    const n = structuredClone(s);
    n.buildings.push({ id: 900, type: "tavern", level: 1, x: road.x + dx, y: road.y + dy, workers: BUILDINGS.tavern.workers });
    for (const r of LARDER) n.resources[r] = 400;
    if (analyze(n).reports.get(900)?.active && kitchenNews(n, analyze(n), T0)) return n;
  }
  throw new Error("no room for a tavern");
}

describe("the tavern's kitchen", () => {
  it("has 84 pots, and every dish is one of them and no other's", () => {
    expect(ALL_POTS).toHaveLength(84);
    expect(new Set(ALL_POTS.map(potKey)).size).toBe(84);
    expect(ALL_POTS.filter((p) => dishOf(p)).length).toBe(DISH_IDS.length);
    expect(DISH_IDS.length).toBe(17);
  });
  it("gives a true hint for every bad pot", () => {
    for (const p of ALL_POTS.filter((x) => !dishOf(x))) {
      const says = cookSays(p), of = DISH_IDS.map((d) => DISHES[d].of as string[]);
      expect(says).toBeTruthy();
      if (says.includes("one thing more")) expect(of.some((l) => l.length === 3 && p.every((x) => l.includes(x)))).toBe(true);
      if (says.includes("spoiling")) expect(of.some((l) => l.length === 2 && l.every((x) => p.includes(x as never)))).toBe(true);
    }
  });
  it("cooks, remembers, and serves for a day", () => {
    const s = town(), bad = cook(s, ["fish", "honey"], T0);
    expect(bad.ok && bad.dish).toBe(null);
    if (!bad.ok) return;
    expect(bad.state.kitchen!.tried).toEqual(["fish+honey"]);
    expect(bad.state.resources.honey).toBeCloseTo(s.resources.honey - TRY);
    expect(s.kitchen).toBeUndefined();
    const good = cook(bad.state, ["cheese", "bread"], T0);
    if (!good.ok) throw new Error(good.error);
    expect(good.dish).toBe("toast");
    expect(good.fresh).toBe(true);
    expect(serveDish(good.state, "mead", T0).ok).toBe(false);
    const up = serveDish(good.state, "toast", T0);
    if (!up.ok) throw new Error(up.error);
    expect(up.state.resources.cheese).toBeCloseTo(good.state.resources.cheese - serveCost("toast", analyze(s)).cheese!);
    expect(menuMood(up.state, T0 + 1)).toBe(1);
    expect(kitchenNews(up.state, analyze(up.state), T0)).toBe(null);
    expect(menuMood(advance(up.state, T0 + MENU_MS + 1), T0 + MENU_MS + 1)).toBe(0);
  });
  it("makes the right workplaces quicker, and only those", () => {
    const s = structuredClone(town());
    const farm = { id: 901, type: "farm" as const, level: 1, x: 0, y: 0, workers: 1 }, plain = outputMult(s, farm, T0);
    s.kitchen = { book: ["ploughman"], tried: [], menu: { dish: "ploughman", until: T0 + 10 } };
    expect(outputMult(s, farm, T0) / plain).toBeCloseTo(1.05);
    expect(menuMult(s, "quarry", T0)).toBe(1);
    expect(menuMult(s, "farm", T0 + 10)).toBe(1);
  });
  it("refuses a pot that is not one", () => {
    const s = town();
    for (const p of [["bread"], ["bread", "bread"], ["bread", "wood"], ["bread", "fish", "ale", "hops"], []]) expect(cook(s, p, T0).ok).toBe(false);
  });
});
