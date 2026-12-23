import { describe, expect, it } from "vitest";
import { BUILDINGS, analyze, isHome, newGame, personOf, thoughtOf, type Building, type BuildingType, type GameState, type Who } from "./index";

const T0 = 1_760_000_000_000;
let id = 7000;
function town(homes = 4): GameState {
  const s = newGame(7, T0), hall = s.buildings.find((b) => b.type === "townhall")!;
  const put = (type: BuildingType, x: number, y: number): Building => { const b: Building = { id: ++id, type, level: 1, x, y, ...(BUILDINGS[type].workers ? { workers: 2 } : {}) }; s.buildings.push(b); return b; };
  s.buildings = s.buildings.filter((b) => b.type !== "road");
  for (let x = hall.x - 8; x < hall.x + 14; x++) put("road", x, hall.y + 3);
  for (let k = 0; k < homes; k++) put("house", hall.x - 8 + k * 2, hall.y + 4);
  put("bakery", hall.x - 2, hall.y + 1); put("sawmill", hall.x + 4, hall.y + 1);
  return s;
}
const everyone = (s: GameState, roads = 6) => {
  const a = analyze(s), whos: Who[] = [];
  for (const b of s.buildings) for (let i = 0; i < Math.min(4, a.reports.get(b.id)!.staffed); i++) whos.push({ at: b.id, i });
  for (let i = 0; i < roads; i++) whos.push({ road: i });
  return whos.map((w) => ({ w, p: personOf(s, a, w, s.time)! }));
};

describe("people", () => {
  it("everyone on the map is somebody, with a home, and nobody is two people at once", () => {
    const s = town(), all = everyone(s);
    expect(all.filter(({ w }) => "at" in w).length).toBe(4);
    for (const { w, p } of all) {
      expect(p.name && p.surname && p.job).toBeTruthy();
      expect(p.home && isHome(p.home.type)).toBeTruthy();
      expect(p.work?.id ?? null).toBe("at" in w ? w.at : null);
    }
    const named = all.filter(({ p }) => !p.lodger).map(({ p }) => `${p.name} ${p.home!.id} ${p.age}`);
    expect(named.length).toBeGreaterThan(5);
    expect(new Set(named).size).toBe(named.length);
  });

  it("the same figure is the same person each time, and mostly still is after the town grows", () => {
    const s = town(8), before = everyone(s);
    expect(everyone(structuredClone(s)).map(({ p }) => p.name)).toEqual(before.map(({ p }) => p.name));
    const more = structuredClone(s);
    more.buildings.push({ id: ++id, type: "garden", level: 1, x: 2, y: 2 });
    const after = everyone(more);
    expect(after.map(({ p }) => p.name)).toEqual(before.map(({ p }) => p.name));
  });

  it("a place with nobody at it has no person, and a town with no homes still answers", () => {
    const s = town(), a = analyze(s), shop = s.buildings.find((b) => b.type === "bakery")!;
    expect(personOf(s, a, { at: shop.id, i: 3 }, T0)).toBeNull();
    const none = town(0);
    const p = personOf(none, analyze(none), { road: 0 }, T0)!;
    expect(p.name).toBeTruthy();
    expect(thoughtOf(none, analyze(none), p, T0)).toBeTruthy();
  });

  it("speak of what presses first: fire, a strike, hunger", () => {
    const s = town(), a = analyze(s), shop = s.buildings.find((b) => b.type === "bakery")!;
    const p = personOf(s, a, { at: shop.id, i: 0 }, T0)!;
    expect(thoughtOf(s, a, p, T0).length).toBeGreaterThan(10);
    expect(thoughtOf(s, a, { ...p, work: { ...shop, strike: { since: T0 } } }, T0)).toMatch(/not going back/);
    s.resources.bread = 0; s.resources.fish = 0;
    expect(thoughtOf(s, a, p, T0)).toMatch(/meal/);
  });
});
