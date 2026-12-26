import { describe, expect, it } from "vitest";
import { BUILDINGS, MAP_SIZE, newGame, type Resource } from ".";
import { ISLE, ISLE_AGES, ISLE_LOAD_MS, ISLE_TYPES, isleAct, isleAge, isleAsks, isleBlocker, isleFit, isleJoined, isleLoad, isleNext, isleNow, isleSpot, isleTerrain, landIsle, newIsle, noteIsle, payIsle, type Isle, type IsleSeat, type IsleType } from "./isle";
import { ORDER_VALUE } from "./config";
import { biomeAt, worldSpot } from "./world";

const T0 = Date.UTC(2026, 0, 5), H = 3_600_000;
const did = (r: ReturnType<typeof isleAct>) => { if ("error" in r) throw new Error(r.error); return r; };
/** Two players who always take the steward's advice. */
function play(seed: number, days: number) {
  let isle = newIsle(seed, worldSpot(`p${seed}`));
  const last = [T0, T0], coins: Record<string, number> = {};
  for (let t = T0; t < T0 + days * 24 * H; t += H / 2) for (const seat of [0, 1] as IsleSeat[]) {
    isle = isleNow(isle, t);
    const n = isleNext(isle, seat, false, false, last[seat], t);
    if (n.do === "boat") { for (const [r, v] of Object.entries(isleLoad(isle, last[seat], t))) coins[r] = (coins[r] ?? 0) + v; last[seat] = t; isle = { ...isle, trips: isle.trips + 1 }; }
    else if (n.do === "build") isle = did(isleAct(isle, seat, { do: "build", type: n.type, ...isleSpot(isle, n.type, seat)! }, t, false)).isle;
    else if (n.do === "join" || n.do === "raise") isle = did(isleAct(isle, seat, { do: n.do, id: n.id }, t, false)).isle;
  }
  return { isle, coins };
}

describe("the shared island", () => {
  it("lies in the sea, all of a piece, with room for everything", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const isle = newIsle(seed * 7919, worldSpot(`town${seed}`)), land = isleTerrain(isle), [x, y] = isle.at;
      expect(["sea", "deep"]).toContain(biomeAt(x, y, 4));
      expect(land.filter((t) => t !== "water").length).toBeGreaterThan(320);
      for (let i = 0; i < MAP_SIZE; i++) for (const k of [i, i * MAP_SIZE, i + MAP_SIZE * (MAP_SIZE - 1), i * MAP_SIZE + MAP_SIZE - 1]) expect(land[k]).toBe("water");
      for (const t of ISLE_TYPES) expect(isleSpot(isle, t, 0), `${t} on ${seed}`).not.toBe(null);
    }
  });
  it("is filled by two players who take the steward's advice, and both keep something to do", () => {
    for (const seed of [3, 11]) {
      const { isle } = play(seed, 30), up = isle.buildings.filter((b) => b.type !== "road" && b.id !== 1);
      expect(isleAge(isle)).toBe(3);
      expect(up).toHaveLength(ISLE_AGES[2].room);
      expect(up.every((b) => b.level === 3 && isleJoined(isle).has(b.id)), JSON.stringify(up.map((b) => [b.type, b.level]))).toBe(true);
      expect(new Set(up.map((b) => b.by)).size).toBe(2);
      // A full boat is worth having, and does not swamp a town.
      const worth = Object.entries(isleLoad(isle, 0, T0 + 40 * 24 * H)).reduce((n, [r, v]) => n + v * (ORDER_VALUE[r as Resource] ?? 1), 0);
      expect(worth).toBeGreaterThan(5000);
      expect(worth).toBeLessThan(30000);
    }
  });
  it("makes more beside the other's buildings, never beside one's own", () => {
    const isle: Isle = { ...newIsle(5, [0, 0]), buildings: [...newIsle(5, [0, 0]).buildings, { id: 90, type: "kcabin", level: 1, x: 20, y: 23, by: 0 }, { id: 91, type: "kglade", level: 2, x: 20, y: 26, by: 0 }] };
    expect(isleFit(isle, "korchard", 18, 23, 1)).toMatchObject({ beside: 2, fit: 1 + 0.2 + 0.16 });
    expect(isleFit(isle, "korchard", 18, 23, 0)).toMatchObject({ beside: 0, fit: 1.16 });
  });
  it("loads each boat by itself, from when a building was finished, and no more than it holds", () => {
    let isle = newIsle(5, [0, 0]);
    const spot = isleSpot(isle, "kcabin", 0)!;
    isle = did(isleAct(isle, 0, { do: "build", type: "kcabin", ...spot }, T0, true)).isle;
    expect(isleLoad(isleNow(isle, T0 + H), T0, T0)).toEqual({});
    isle = isleNow(isle, T0 + H);
    const since = isle.buildings.find((b) => b.type === "kcabin")!.since!;
    expect(isleLoad(isle, 0, since + 2 * H)).toEqual({ coins: 64 });
    expect(isleLoad(isle, since + H, since + 2 * H)).toEqual({ coins: 32 });
    expect(isleLoad(isle, 0, since + 90 * H)).toEqual({ coins: 32 * 12 });
  });
  it("lets nobody pull down, move or crowd what the other built", () => {
    const isle = newIsle(5, [0, 0]), p = isleSpot(isle, "kcabin", 0)!, a = did(isleAct(isle, 0, { do: "build", type: "kcabin", ...p }, T0, false)).isle, id = a.buildings.at(-1)!.id;
    expect(isle.buildings.some((b) => b.id === id), "what came in is untouched").toBe(false);
    for (const act of [{ do: "clear", id }, { do: "move", id, x: p.x + 1, y: p.y }, { do: "build", type: "kloom", ...p }]) expect("error" in isleAct(a, 1, act, T0, false)).toBe(true);
    expect("error" in isleAct(a, 0, { do: "build", type: "kloom", ...isleSpot(a, "kloom", 0)! }, T0, false), "one crew each").toBe(true);
    expect("error" in isleAct(a, 1, { do: "build", type: "kloom", ...isleSpot(a, "kloom", 1)! }, T0, false)).toBe(false);
    expect(did(isleAct(a, 0, { do: "clear", id }, T0, false)).back).toEqual({ coins: 175, planks: 25, stone: 10 });
    expect("error" in isleAct(a, 1, { do: "clear", id }, T0, true), "left alone, it is all yours").toBe(false);
    for (const bad of [null, {}, { do: "build", type: "house", x: 1, y: 1 }, { do: "build", type: "kcabin", x: "a", y: 2 }, { do: "clear", id: 1 }, { do: "path", tiles: [[1, 1], "x", [NaN, 2]] }, { do: "raise", id }]) expect("error" in isleAct(a, 0, bad, T0, false), JSON.stringify(bad)).toBe(true);
    expect(isleBlocker(isle, "ksmokery", CENTRE, CENTRE - 4)).toMatch(/shore/);
  });
  it("is paid from the town's stores and lands its boat there", () => {
    const s = newGame(1, T0), rich = { ...s, resources: { ...s.resources, coins: 5000, planks: 200, stone: 200 } };
    const paid = payIsle(rich, ISLE.kcabin.cost, {}, T0);
    expect(paid.ok && paid.state.resources.coins).toBe(4650);
    expect(payIsle({ ...rich, resources: { ...rich.resources, planks: 0 } }, ISLE.kcabin.cost, {}, T0).ok).toBe(false);
    const home = landIsle(rich, { coins: 100, fish: 20 }, "Gull Rock", T0);
    expect(home.ok && [home.state.resources.coins, home.state.resources.fish, home.state.isleBoats]).toEqual([5100, 20 + s.resources.fish, 1]);
    expect(isleAsks(noteIsle(s, { asked: "Ann" }), T0)).toBe("asked");
    expect(isleAsks(noteIsle(s, { name: "Gull Rock", last: T0, busy: true }), T0 + ISLE_LOAD_MS - 1)).toBe(null);
    expect(isleAsks(noteIsle(s, { name: "Gull Rock", last: T0, busy: true }), T0 + ISLE_LOAD_MS)).toBe("boat");
    for (const t of ISLE_TYPES as IsleType[]) expect(BUILDINGS[t].maxLevel).toBe(ISLE_AGES.length);
  });
});
const CENTRE = 23;
