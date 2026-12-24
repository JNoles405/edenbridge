import { describe, expect, it } from "vitest";
import { BUILDINGS, THEFT_FINE, THEFT_TICK_MS, advance, lawTheftMult, newGame, resolveThefts, theftChance, watchMoods, watchOver, watchReach, watchedHomes, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 1);
function town(watched = false, coins = 20_000): GameState {
  const s = newGame(7, T0), th = s.buildings[0];
  th.level = 5;
  for (let k = 0; k < 4; k++) s.buildings.push({ id: s.nextId++, type: "house", level: 1, x: th.x - 6, y: th.y + k * 2 });
  if (watched) s.buildings.push({ id: s.nextId++, type: "watchhouse", level: 1, x: th.x - 9, y: th.y, workers: BUILDINGS.watchhouse.workers });
  s.resources.coins = coins;
  return s;
}
/** Thefts over many ticks, each from the same town. */
function year(s: GameState, n = 400) {
  let tried = 0, caught = 0;
  for (let k = 1; k <= n; k++) {
    const r = resolveThefts(structuredClone(s), T0 + k * THEFT_TICK_MS);
    if (r) { tried++; if (r.caught) caught++; }
  }
  return { tried, caught };
}

describe("thieves and the watch", () => {
  it("leaves small and poor towns alone", () => {
    const small = town();
    small.buildings[0].level = 2;
    expect(theftChance(small)).toBe(0);
    expect(theftChance(town(false, 200))).toBe(0);
  });
  it("comes more to rich, unhappy towns, and half as often under the law", () => {
    const s = town();
    expect(theftChance(s)).toBeGreaterThan(theftChance(town(false, 1000)));
    expect(theftChance({ ...s, contentment: 20 })).toBeGreaterThan(theftChance({ ...s, contentment: 80 }));
    expect(lawTheftMult({ ...s, laws: [{ id: "watch", at: T0 }] })).toBe(0.5);
  });
  it("catches most thieves where watchmen see, and few where they do not", () => {
    const out = year(town()), eye = year(town(true));
    expect(out.tried).toBeGreaterThan(100);
    expect(out.caught / out.tried).toBeLessThan(0.2);
    expect(eye.caught / eye.tried).toBeGreaterThan(0.75);
  });
  it("needs people in the watch house, and reaches only so far", () => {
    const s = town(true), house = s.buildings.find((b) => b.type === "house")!, w = s.buildings.find((b) => b.type === "watchhouse")!;
    expect(watchOver(s, house)).toBe(1);
    expect(watchedHomes(s)).toBe(1);
    expect(watchOver({ ...s, buildings: s.buildings.map((b) => (b === w ? { ...b, workers: 0 } : b)) }, house)).toBe(0);
    expect(watchOver(s, { ...house, x: w.x + 2 + watchReach(1) + 1 })).toBe(0);
  });
  it("takes a little, never more than there is, or pays a fine", () => {
    const s = town();
    for (let k = 1; k < 200; k++) {
      const x = structuredClone(s), r = resolveThefts(x, T0 + k * THEFT_TICK_MS);
      if (!r) continue;
      if (r.caught) expect(x.resources.coins).toBe(20_000 + THEFT_FINE * 5);
      else expect(x.resources[r.res]).toBe(s.resources[r.res] - r.n);
      expect(r.n).toBeLessThanOrEqual(300);
    }
  });
  it("comes round in the running game, and people talk about it", () => {
    let s = town();
    s = advance(s, T0 + 10 * THEFT_TICK_MS);
    expect(s.lastTheft).toBeDefined();
    const got = { ...s, lastTheft: { ...s.lastTheft!, caught: false } };
    expect(watchMoods(got, got.lastTheft.at + 1).map((m) => m.value)).toEqual([-4]);
    expect(watchMoods(got, got.lastTheft.at + 7 * 3_600_000)).toEqual([]);
  });
});
