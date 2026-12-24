import { describe, expect, it } from "vitest";
import { BALLISTA_GUARD, ENGINES, advance, ballistaDefence, ballistaSpots, campFoe, campsAt, engineRoom, foeOf, guardOf, haulBlocker, makeEngine, marchOnCamp, marchOnPlace, newGame, noForce, soften, strengthenPlan, strengthenWalls, wallDefence, wallReport, LOST_PLACES, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 1);
function town(th = 8): GameState {
  const s = newGame(7, T0), h = s.buildings[0];
  h.level = th;
  s.buildings.push({ id: s.nextId++, type: "siege", level: 1, x: h.x - 9, y: h.y, workers: 4 });
  for (const r of ["coins", "stone", "planks", "iron", "tools", "bread"] as const) s.resources[r] = 9000;
  s.army = { ready: { ...noForce(), spear: 60, bow: 40 } };
  return s;
}
/** A closed ring of wall round the Town Hall, a house inside. */
function walled(th = 8) {
  const s = town(th), h = s.buildings[0], a = h.x - 5, b = h.x + 9, c = h.y - 5, d = h.y + 9;
  s.buildings = s.buildings.filter((x) => x.type === "townhall");
  for (let x = a; x <= b; x++) for (let y = c; y <= d; y++) if (x === a || x === b || y === c || y === d) s.buildings.push({ id: s.nextId++, type: "wall", level: 1, x, y });
  s.buildings.push({ id: s.nextId++, type: "house", level: 1, x: h.x - 3, y: h.y });
  return s;
}
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("siege engines", () => {
  it("are built one at a time, for a price, up to the room there is", () => {
    let s = ok(makeEngine(town(), "catapult", T0));
    expect(s.resources.iron).toBe(9000 - ENGINES.catapult.cost.iron!);
    expect(makeEngine(s, "ballista", T0).ok).toBe(false);
    let t = T0;
    for (let k = 1; k < engineRoom(s); k++) { t += ENGINES.catapult.seconds * 1000; s = ok(makeEngine(s, "catapult", t)); }
    s = advance(s, t + ENGINES.catapult.seconds * 1000);
    expect(s.engines).toEqual({ catapult: 3, ballista: 0 });
    expect(makeEngine(s, "catapult", s.time).ok).toBe(false);
  });
  it("catapults take a tenth each off a foe, four at most", () => {
    const f = foeOf(7, 1, 200);
    expect(soften(f, 0)).toBe(f);
    expect(soften(f, 2).strength).toBe(160);
    expect(soften(f, 9).strength).toBe(120);
    const s = { ...town(), engines: { catapult: 2, ballista: 0 } };
    expect(haulBlocker(s, { ...noForce(), spear: 5 }, 2)).toBeTruthy();
    expect(haulBlocker(s, { ...noForce(), spear: 6 }, 2)).toBeNull();
    expect(haulBlocker(s, { ...noForce(), spear: 60 }, 3)).toBeTruthy();
  });
  it("go on a long march, and come home: all of them after a win, half after a defeat", () => {
    const s = { ...town(), engines: { catapult: 2, ballista: 0 } }, p = LOST_PLACES.find((x) => x.ring === 1)!, send = { ...noForce(), spear: 60, bow: 40 };
    const plain = ok(marchOnPlace(s, p.id, send, "hold", T0)), hauled = ok(marchOnPlace(s, p.id, send, "hold", T0, 2));
    expect(hauled.army!.march!.returns - T0).toBeCloseTo((plain.army!.march!.returns - T0) * 1.25, -1);
    expect(hauled.engines!.catapult).toBe(0);
    const home = advance(hauled, hauled.army!.march!.returns);
    expect(home.lastBattle).toMatchObject({ won: true, engines: 2 });
    expect(home.engines!.catapult).toBe(2);
    const weak = ok(marchOnPlace(s, LOST_PLACES.find((x) => x.ring === 3)!.id, { ...noForce(), spear: 6 }, "hold", T0, 2));
    expect(advance(weak, weak.army!.march!.returns).engines!.catapult).toBe(1);
  });
  it("help against a camp", () => {
    let s: GameState = { ...town(), engines: { catapult: 3, ballista: 0 } }, t = T0;
    while (!campsAt(s, t).length) t += 3_600_000;
    s = { ...s, time: t };
    const c = campsAt(s, t)[0], foe = campFoe(s, c);
    const r = ok(marchOnCamp(s, c.id, { ...noForce(), spear: 60 }, "hold", false, t, 3));
    expect(r.lastBattle!.strength).toBe(Math.round(foe.strength * 0.7));
  });
  it("ballistas need wall to stand on", () => {
    expect(ballistaDefence({ ...town(), engines: { catapult: 0, ballista: 3 } })).toBe(0);
    const s = walled(), armed = { ...s, engines: { catapult: 0, ballista: 3 } };
    expect(guardOf(armed) - guardOf(s)).toBe(3 * BALLISTA_GUARD);
    expect(new Set(ballistaSpots(armed)).size).toBe(3);
    // Four of them: one on each side of the town, not all on the side built first.
    const four = { ...s, engines: { catapult: 0, ballista: 4 } }, h = s.buildings[0], at = ballistaSpots(four).map((id) => s.buildings.find((b) => b.id === id)!);
    expect(at.some((b) => b.x < h.x) && at.some((b) => b.x > h.x + 2) && at.some((b) => b.y < h.y) && at.some((b) => b.y > h.y + 2)).toBe(true);
  });
});

describe("stronger walls", () => {
  it("strengthens as much as the stores can pay for, and defends better", () => {
    const s = walled(), n = wallReport(s).walls, plan = strengthenPlan(s);
    expect(plan).toMatchObject({ grade: 2, n, of: n });
    const two = ok(strengthenWalls(s, T0));
    expect(wallReport(two).grade).toBe(2);
    expect(wallDefence(two)).toBe(Math.round(wallDefence(s) * 1.5));
    const poor = { ...s, resources: { ...s.resources, stone: 105 } };
    expect(strengthenPlan(poor)).toMatchObject({ n: 5, of: n });
    const some = ok(strengthenWalls(poor, T0));
    expect(some.buildings.filter((b) => b.type === "wall" && b.level === 2)).toHaveLength(5);
    expect(some.resources.stone).toBeLessThan(20);
  });
  it("waits for the Town Hall, and stops at the third grade", () => {
    expect(strengthenWalls(walled(4), T0).ok).toBe(false);
    const two = ok(strengthenWalls(walled(6), T0));
    expect(strengthenWalls(two, T0).ok).toBe(false);
    const top = { ...two, buildings: two.buildings.map((b) => (b.type === "wall" ? { ...b, level: 3 } : b)) };
    expect(strengthenPlan(top)).toBeNull();
    expect(wallDefence(top)).toBe(wallDefence(walled(6)) * 2);
  });
});
