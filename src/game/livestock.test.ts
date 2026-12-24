import { describe, expect, it } from "vitest";
import { BUILDINGS, SEASON_MS, STOCK, advance, birthsDue, hayNeed, herdOf, netRates, newGame, outputMult, resolveStock, roomOf, stockMult, tradeStock, youngOf, type BuildingType, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 1);
function town(types: BuildingType[] = ["dairy", "sheepfarm"]): GameState {
  const s = newGame(7, T0);
  let x = s.buildings[0].x - 8;
  for (const type of types) {
    s.buildings.push({ id: s.nextId++, type, level: 1, x, y: s.buildings[0].y - 6, workers: BUILDINGS[type].workers ?? 0 });
    x += 4;
  }
  s.resources.coins = 5000;
  return s;
}

describe("livestock", () => {
  it("gives an old save full herds, so nothing it makes changes", () => {
    const s = town();
    expect(stockMult(s, "sheepfarm")).toBe(1);
    const next = advance(s, T0 + 1000);
    expect(next.herds).toEqual({ cow: 6, sheep: 10 });
    expect(stockMult(next, "sheepfarm")).toBe(1);
  });
  it("works at the share of a full herd, and only on its own farm", () => {
    const s = { ...town(), herds: { cow: 3, sheep: 10 } }, dairy = s.buildings.find((b) => b.type === "dairy")!, sheep = s.buildings.find((b) => b.type === "sheepfarm")!;
    const full = { ...s, herds: { cow: 6, sheep: 10 } };
    expect(outputMult(s, dairy) / outputMult(full, dairy)).toBeCloseTo(0.5);
    expect(outputMult(s, sheep)).toBe(outputMult(full, sheep));
  });
  it("buys up to the room there is, and sells for less", () => {
    const s = { ...town(), herds: { cow: 4, sheep: 10 } };
    expect(tradeStock(s, "cow", 3, T0).ok).toBe(false);
    const r = tradeStock(s, "cow", 2, T0);
    expect(r.ok && [r.state.herds!.cow, r.state.resources.coins]).toEqual([6, 5000 - 2 * STOCK.cow.buy]);
    const back = tradeStock(s, "cow", -4, T0);
    expect(back.ok && [back.state.herds!.cow, back.state.resources.coins]).toEqual([0, 5000 + 4 * STOCK.cow.sell]);
    expect(tradeStock(s, "cow", -5, T0).ok).toBe(false);
    expect(tradeStock({ ...s, resources: { ...s.resources, coins: 100 } }, "cow", 1, T0).ok).toBe(false);
    expect(s.herds.cow).toBe(4);
  });
  it("stocks a new farm, and half of what an upgrade adds", () => {
    const s = { ...town(["dairy"]), herds: { cow: 0, sheep: 0 } }, b = s.buildings.find((x) => x.type === "dairy")!;
    resolveStock(s, [b], T0 + 1000, false);
    expect(herdOf(s, "cow")).toBe(6);
    b.level = 2;
    resolveStock(s, [b], T0 + 2000, false);
    expect([roomOf(s, "cow"), herdOf(s, "cow")]).toEqual([10, 8]);
  });
  it("eats hay only in winter, and the rates show it", () => {
    const s = { ...town(), herds: { cow: 6, sheep: 10 } }, winter = { ...s, time: T0 + 3 * SEASON_MS + 1 };
    expect(hayNeed(s, T0)).toBe(0);
    expect(hayNeed(winter, winter.time)).toBe(25);
    expect(netRates(winter).grain).toBeCloseTo(-25);
  });
  it("breeds after a fed winter and shrinks after a hungry one, down to a pair", () => {
    const start = { ...town(), herds: { cow: 4, sheep: 5 } };
    const year = (grain: number, herds: { cow: number; sheep: number }) => {
      // Straight into winter, with this much in the barn.
      const s = structuredClone({ ...start, herds, seasonEpoch: T0 - 3 * SEASON_MS });
      s.resources.grain = grain;
      return advance(s, T0 + SEASON_MS + 60_000);
    };
    const fed = year(400, { cow: 4, sheep: 5 });
    expect(fed.herds).toEqual({ cow: 5, sheep: 7 });
    expect(fed.spring!.born).toEqual({ cow: 1, sheep: 2 });
    expect(youngOf(fed, "sheep", fed.time)).toBe(2);
    expect(fed.hay).toBeUndefined();
    expect(year(0, { cow: 4, sheep: 10 }).herds).toEqual({ cow: 2, sheep: 5 });
    expect(year(0, { cow: 2, sheep: 3 }).herds).toEqual({ cow: 2, sheep: 2 });
  });
  it("has no young without a pair, or without room", () => {
    expect(birthsDue({ ...town(), herds: { cow: 1, sheep: 10 } }, "cow")).toBe(0);
    expect(birthsDue({ ...town(), herds: { cow: 1, sheep: 10 } }, "sheep")).toBe(0);
  });
  it("loses a few to wolves nobody drove off", () => {
    const s: GameState = { ...town(), herds: { cow: 6, sheep: 10 }, visitor: { kind: "wolves", arrivedAt: T0, leavesAt: T0 + 1000 } };
    const guarded = structuredClone(s);
    resolveStock(guarded, [], T0 + 1000, true);
    expect(guarded.herds!.sheep).toBe(10);
    resolveStock(s, [], T0 + 1000, false);
    expect(s.herds!.sheep).toBeLessThan(10);
    expect(s.herds!.sheep).toBeGreaterThanOrEqual(7);
    expect(s.herds!.cow).toBe(6);
  });
});
