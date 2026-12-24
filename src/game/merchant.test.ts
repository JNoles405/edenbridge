import { describe, expect, it } from "vitest";
import { BUILDINGS, PRICE_MS, advise, analyze, netRates, buyMaterials, lotsBought, merchantBlocker, merchantLot, newGame, type BuildingType, type GameState } from ".";

const T0 = Date.UTC(2026, 0, 5, 8);
function town(th = 4, post = true): GameState {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  const road = s.buildings.find((b) => b.type === "road")!;
  let id = 9000;
  // Tests stand buildings anywhere: only the road and the crew matter.
  if (post) s.buildings.push({ id: id++, type: "tradepost" as BuildingType, x: road.x - BUILDINGS.tradepost.size, y: road.y, level: 1, workers: 2 });
  s.buildings.push({ id: id++, type: "house", x: road.x + 1, y: road.y, level: 5 });
  s.buildings.push({ id: id++, type: "warehouse", x: road.x, y: road.y + 1, level: 5, workers: 0 });
  s.resources.coins = 100_000;
  return s;
}

describe("builders' merchant", () => {
  it("sells building goods for coins, dearer with every lot, and calms down when prices change", () => {
    const s = town(), first = merchantLot(s, 4, "stone", T0);
    const r = buyMaterials(s, "stone", T0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.resources.stone).toBeCloseTo(s.resources.stone + first.amount);
    expect(r.state.resources.coins).toBeCloseTo(100_000 - first.coins);
    expect(s.merchant).toBeUndefined();
    expect(merchantLot(r.state, 4, "stone", T0).coins).toBeGreaterThan(first.coins);
    expect(merchantLot(r.state, 4, "wood", T0).coins).toBe(merchantLot(s, 4, "wood", T0).coins);
    expect(lotsBought(r.state, "stone", T0 + PRICE_MS)).toBe(0);
  });
  it("the steward points to a bigger store, or to the merchant", () => {
    const s = town(4), tips = () => { const a = analyze(s); return advise(s, a, netRates(s, a)).map((t) => t.text).join("\n"); };
    s.resources.stone = 0;
    expect(tips()).toMatch(/merchant sells it/);
    s.buildings = s.buildings.filter((b) => b.type !== "warehouse");
    s.buildings.find((b) => b.type === "townhall")!.level = 7;
    expect(tips()).toMatch(/more than the stores can hold/);
  });
  it("says why not", () => {
    const bare = town(4, false);
    expect(merchantBlocker(bare, analyze(bare), "stone", T0)).toMatch(/Trading Post/);
    const s = town();
    expect(merchantBlocker(s, analyze(s), "tools", T0)).toMatch(/level 5/);
    s.resources.stone = analyze(s).storage;
    expect(merchantBlocker(s, analyze(s), "stone", T0)).toMatch(/room/);
    s.resources.coins = 0;
    expect(merchantBlocker(s, analyze(s), "wood", T0)).toMatch(/coins/);
  });
});
