import { describe, expect, it } from "vitest";
import { GAMES, HUNT_MS, LAST_FEW, advance, forestLeft, gameRoom, gameShare, herdOf, huntMult, newGame, resolveWoods, setHunt, terrainOf, wolfCause, type GameState, type HuntPlan } from "./index";

const T0 = 1_700_000_000_000;
function town(lodges = 1, workers = 3): GameState {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  for (let i = 0; i < lodges; i++) s.buildings.push({ id: 900 + i, type: "lodge", x: 30, y: 30 + i * 2, level: 1, workers } as never);
  s.buildings.push({ id: 950, type: "sheepfarm", x: 34, y: 20, level: 4, workers: 0 } as never);
  resolveWoods(s, 4, T0, false);
  return s;
}
/** Only the woods, `n` rounds. */
function rounds(s: GameState, n: number, plan?: HuntPlan) {
  if (plan) s.woods!.plan = plan;
  for (let i = 0; i < n; i++) resolveWoods(s, 4, s.woods!.next, false);
  return s;
}
/** Build over this share of the woods. */
function fell(s: GameState, share: number) {
  const tiles = terrainOf(s).map((k, i) => (k === "forest" ? i : -1)).filter((i) => i >= 0);
  s.buildings = [...s.buildings, ...tiles.slice(0, Math.ceil(tiles.length * share)).map((i, k) => ({ id: 2000 + k, type: "road", x: i % 48, y: Math.floor(i / 48), level: 1 }) as never)];
  return s;
}

describe("the woods", () => {
  it("holds deer and boar by the forest left standing", () => {
    const s = town(0);
    expect(gameRoom(s, "deer")).toBeGreaterThan(gameRoom(s, "boar"));
    expect(gameRoom(fell(town(0), 0.6), "deer")).toBeLessThan(gameRoom(s, "deer"));
  });

  it("lets a fair share go on for good", () => {
    const s = rounds(town(1), 200, "steady");
    expect(gameShare(s)).toBeGreaterThan(0.4);
    for (const g of GAMES) expect(s.woods![g]).toBeGreaterThan(LAST_FEW);
  });

  it("empties under greedy hunting by several lodges, and the bag with it", () => {
    const s = rounds(town(4, 6), 200, "all");
    expect(gameShare(s)).toBeLessThan(0.15);
    expect((s.chronicle ?? []).some((c) => /are gone from the woods/.test(c.text))).toBe(true);
  });

  it("spares more when told to", () => {
    expect(gameShare(rounds(town(2, 4), 60, "spare"))).toBeGreaterThan(gameShare(rounds(town(2, 4), 60, "all")));
  });

  it("brings wolves for the sheep when the woods are cut back, until hunters turn on them", () => {
    const s = fell(town(1), 0.7);
    s.herds = { cow: 0, sheep: 12 };
    expect(wolfCause(s)).toBe("cut");
    rounds(s, 24);
    expect(s.woods!.pack).toBeGreaterThanOrEqual(2);
    expect(herdOf(s, "sheep")).toBeLessThan(12);
    const left = s.woods!.pack;
    rounds(s, 1, "wolves");
    expect(s.woods!.pack).toBe(Math.max(0, left - 2));
    rounds(s, 3, "wolves");
    expect(s.woods!.pack).toBe(0);
  });

  it("keeps wolves away from a town that leaves its woods alone", () => {
    expect(rounds(town(1), 100).woods!.pack).toBe(0);
  });

  it("makes meat and coins by how full the woods are", () => {
    const s = town(1);
    expect(huntMult(s)).toBeGreaterThan(0.8);
    s.woods!.deer /= 4;
    s.woods!.boar /= 4;
    expect(huntMult(s)).toBeLessThan(0.5);
    s.woods!.deer = s.woods!.boar = 0;
    expect(huntMult(s)).toBe(0);
  });

  it("takes orders, and only with a lodge", () => {
    const s = town(1), before = structuredClone(s);
    const r = setHunt(s, "spare", T0 + 1000);
    expect(s).toEqual(before);
    expect(r.ok && r.state.woods!.plan).toBe("spare");
    expect(setHunt(town(0), "spare", T0 + 1000).ok).toBe(false);
    expect(setHunt(s, "nonsense" as HuntPlan, T0 + 1000).ok).toBe(false);
  });

  it("moves with the town's own clock", () => {
    const a = advance(town(1), T0 + 10 * HUNT_MS);
    let b = town(1);
    for (let i = 1; i <= 40; i++) b = advance(b, T0 + (i * HUNT_MS) / 4);
    expect(b.woods!.next).toBe(a.woods!.next);
    expect(b.woods!.deer).toBeCloseTo(a.woods!.deer, 5);
    expect(forestLeft(a).free).toBeGreaterThan(0);
  });
});
