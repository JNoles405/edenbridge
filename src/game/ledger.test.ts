import { describe, expect, it } from "vitest";
import {
  BUILDINGS, CENTER, MOST_RAISES, advance, analyze, canAfford, dropRaise, fillJobs, ledgerOf, nextLevelCost, newGame, openJobs, planAt, queueRaises, raiseFirst, raisesOf, raisesWait, raisedTo, wrongWith,
  type BuildingType, type GameState, type Resource, type Result,
} from "./index";

const T0 = Date.UTC(2026, 0, 5, 8), MIN = 60_000, HOUR = 60 * MIN;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
const RICH = 1e5;
/** A town with a road row and places along it. */
function town(hall = 5, places: [BuildingType, number][] = [["house", 1], ["house", 1], ["farm", 1], ["woodcutter", 1]]): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = hall;
  s.goal = 99;
  for (let i = -8; i <= 8; i++) if (!s.buildings.some((b) => b.x === CENTER + i && b.y === CENTER + 3)) s.buildings.push({ id: s.nextId++, type: "road", level: 1, x: CENTER + i, y: CENTER + 3 });
  places.forEach(([type, level], i) => s.buildings.push({ id: 500 + i, type, level, x: CENTER - 8 + i * 3, y: CENTER + 4, ...(BUILDINGS[type].workers ? { workers: 0 } : {}) }));
  for (const r of Object.keys(s.resources) as Resource[]) s.resources[r] = RICH;
  return s;
}
const at = (s: GameState, id: number) => s.buildings.find((b) => b.id === id)!;

describe("upgrades waiting their turn", () => {
  it("starts at once what goods and hands allow, and keeps the rest", () => {
    const s = town(), before = JSON.stringify(s), n = ok(queueRaises(s, [500, 501, 502, 503], T0));
    expect(JSON.stringify(s)).toBe(before);
    const busy = analyze(n).buildersBusy;
    expect(busy).toBeGreaterThan(0);
    expect(n.buildings.filter((b) => b.construction).length + raisesOf(n).length).toBe(4);
  });

  it("works down the list while the player is away, and pays for each", () => {
    const n = ok(queueRaises(town(), [500, 501, 502, 503, 500], T0)), later = advance(n, T0 + 12 * HOUR);
    expect([500, 501, 502, 503].map((id) => at(later, id).level)).toEqual([3, 2, 2, 2]);
    expect(raisesOf(later)).toEqual([]);
  });

  it("waits for goods, in order, and says what is missing", () => {
    const s = town();
    s.resources.stone = s.resources.wood = 0;
    s.buildings = s.buildings.filter((b) => b.id !== 503);
    const n = ok(queueRaises(s, [502, 500], T0)), w = raisesWait(n);
    expect(raisesOf(n)).toEqual([502, 500]);
    expect(w).toMatchObject({ for: "goods", id: 502 });
    const rich = structuredClone(n);
    rich.resources.wood = rich.resources.stone = RICH;
    expect(advance(rich, T0 + 1000).buildings.find((b) => b.id === 502)!.construction).toBeTruthy();
  });

  it("passes over what is held up, and never goes beyond the Town Hall", () => {
    const s = town(1);
    s.buildings[0].level = 2; at(s, 500).level = 2;
    const n = ok(queueRaises(s, [500, 501], T0));
    expect(raisesOf(n)).toEqual([500]);
    expect(at(n, 501).construction).toBeTruthy();
    expect(raisesWait(n)).toMatchObject({ for: "held", id: 500 });
    expect(at(advance(n, T0 + 10 * HOUR), 500).level).toBe(2);
  });

  it("lets planned buildings go first", () => {
    const s = town();
    s.resources.coins = 0;
    const planned = ok(planAt(s, "house", CENTER + 4, CENTER + 4, T0)), n = ok(queueRaises(planned, [500], T0));
    expect(raisesWait(n)).toEqual({ for: "plans" });
  });

  it("can be reordered, thinned and emptied, and forgets what was pulled down", () => {
    const s = town();
    s.resources.wood = s.resources.coins = 0;
    let n = ok(queueRaises(s, [500, 501, 502], T0));
    n = ok(raiseFirst(n, 2, T0));
    expect(raisesOf(n)).toEqual([502, 500, 501]);
    n = ok(dropRaise(n, 1, T0));
    expect(raisesOf(n)).toEqual([502, 501]);
    n.buildings = n.buildings.filter((b) => b.id !== 502);
    n.resources.wood = n.resources.coins = RICH;
    expect(at(advance(n, T0 + 1000), 501).construction).toBeTruthy();
    expect(raisesOf(ok(dropRaise(ok(queueRaises(s, [500, 501], T0)), -1, T0)))).toEqual([]);
    expect(dropRaise(town(), 0, T0)).toMatchObject({ ok: false });
  });

  it("refuses past the last level, past a full list, and what is not there", () => {
    const s = town(), top = BUILDINGS.house.maxLevel;
    s.resources.coins = 0;
    at(s, 500).level = top - 1;
    const n = ok(queueRaises(s, [500, 500], T0));
    expect(raisedTo(n, at(n, 500))).toBe(top);
    expect(queueRaises(n, [500], T0)).toMatchObject({ ok: false, error: "Max level" });
    expect(queueRaises(s, [999], T0)).toMatchObject({ ok: false });
    expect(queueRaises(s, [], T0)).toMatchObject({ ok: false });
    n.raises = Array(MOST_RAISES).fill(501);
    expect(queueRaises(n, [502], T0)).toMatchObject({ ok: false });
  });

  it("never spends what is not there", () => {
    const s = town();
    for (const r of Object.keys(s.resources) as Resource[]) s.resources[r] = 150;
    let n = ok(queueRaises(s, [500, 501, 502, 503, 500, 501], T0));
    for (let h = 0; h < 20; h++) { n = advance(n, T0 + h * HOUR); for (const v of Object.values(n.resources)) expect(v).toBeGreaterThanOrEqual(-1e-6); }
    expect(canAfford(n.resources, {})).toBe(true);
    expect(nextLevelCost(n, at(n, 500))).toBeTruthy();
  });
});

describe("the ledger", () => {
  it("lists every building once, roads aside", () => {
    const s = town(), rows = ledgerOf(s, analyze(s));
    expect(rows[0].type).toBe("townhall");
    expect(rows.flatMap((r) => r.all).length).toBe(s.buildings.filter((b) => b.type !== "road").length);
    expect(rows.find((r) => r.type === "house")!.all.length).toBe(2);
  });

  it("says what is wrong", () => {
    const s = town(), a = analyze(s);
    expect(wrongWith(s, a, at(s, 502))).toBe("Nobody works here");
    at(s, 500).x = 1; at(s, 500).y = 1;
    expect(wrongWith(s, analyze(s), at(s, 500))).toBe("No road to the Town Hall");
    s.buildings.push({ id: 600, type: "bakery", level: 1, x: CENTER + 4, y: CENTER + 4, workers: 1 });
    s.resources.grain = 0;
    expect(wrongWith(s, analyze(s), at(s, 600))).toBe("Out of grain");
  });

  it("fills empty jobs with idle people, food first, and no more than there are", () => {
    const s = town(), a = analyze(s), n = ok(fillJobs(s, T0));
    expect(openJobs(s, a)[0].b.type).toBe("farm");
    const put = n.buildings.reduce((k, b) => k + (b.workers ?? 0), 0) - s.buildings.reduce((k, b) => k + (b.workers ?? 0), 0);
    expect(put).toBe(Math.min(a.idle, openJobs(s, a).reduce((k, x) => k + x.n, 0)));
    expect(analyze(n).idle).toBe(a.idle - put);
    if (analyze(n).idle === 0) expect(fillJobs(n, T0)).toMatchObject({ ok: false });
  });
});
