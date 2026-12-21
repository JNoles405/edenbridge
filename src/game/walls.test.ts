import { describe, expect, it } from "vitest";
import { MAP_SIZE, defenceOf, newGame, place, resolveRaids, analyze, type Building, type GameState } from "./index";
import { WALL_GUARD, gateBlocker, reachable, toggleGate, wallDefence, wallReport, wallTakeMult } from "./walls";
import { CENTER } from "./terrain";
import { suggestSpot } from "./guide";

const T0 = Date.UTC(2026, 0, 5, 8);

/** A town at Town Hall 3 with one cottage, and a square ring of wall (optionally with a gap) around (lo..hi). */
function town(ring: { lo: number; hi: number; gap?: [number, number]; road?: [number, number] } | null): GameState {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = 3;
  s.resources = { ...s.resources, coins: 5000, stone: 5000, planks: 500, wood: 500 };
  let id = s.nextId;
  const add = (b: Omit<Building, "id">) => s.buildings.push({ ...b, id: id++ } as Building);
  add({ type: "house", level: 1, x: CENTER, y: CENTER - 3 });
  if (ring) {
    for (let v = ring.lo; v <= ring.hi; v++) {
      for (const [x, y] of [[v, ring.lo], [v, ring.hi], [ring.lo, v], [ring.hi, v]] as [number, number][]) {
        if (ring.gap && ring.gap[0] === x && ring.gap[1] === y) continue;
        if (s.buildings.some((b) => b.x === x && b.y === y)) continue;
        if (ring.road && ring.road[0] === x && ring.road[1] === y) add({ type: "road", level: 1, x, y, gate: true });
        else add({ type: "wall", level: 1, x, y });
      }
    }
  }
  s.nextId = id;
  return s;
}
const LO = CENTER - 8, HI = CENTER + 8;

describe("walls and gates", () => {
  it("count nobody inside without walls", () => {
    const s = town(null);
    expect(wallReport(s)).toMatchObject({ walls: 0, inside: 0, share: 0 });
    expect(wallDefence(s)).toBe(0);
    expect(wallTakeMult(s)).toBe(1);
  });

  it("a closed ring keeps the homes inside, and adds defence by Town Hall level", () => {
    const s = town({ lo: LO, hi: HI });
    const w = wallReport(s);
    expect(w.share).toBe(1);
    expect(w.outside).toEqual([]);
    expect(wallDefence(s)).toBe(WALL_GUARD * 3);
    expect(wallTakeMult(s)).toBeCloseTo(0.5);
    expect(reachable(s)[0]).toBe(1);
    expect(reachable(s)[CENTER * MAP_SIZE + CENTER]).toBe(0);
  });

  it("one gap lets the raiders in; a gate on a road closes it", () => {
    expect(wallReport(town({ lo: LO, hi: HI, gap: [CENTER, LO] })).share).toBe(0);
    expect(wallReport(town({ lo: LO, hi: HI, road: [CENTER, LO] })).share).toBe(1);
  });

  it("walls add to the defence a raid meets, and shelter goods when it breaks in", () => {
    const open = town(null), walled = town({ lo: LO, hi: HI });
    expect(defenceOf(walled) - defenceOf(open)).toBe(WALL_GUARD * 3);
    // A band far too strong for either: the walled town loses half as much.
    for (const s of [open, walled]) { s.raid = { at: T0, strength: 10_000 }; s.resources.wood = 1000; }
    resolveRaids(open, analyze(open), T0);
    resolveRaids(walled, analyze(walled), T0);
    expect(open.lastRaid?.held).toBe(false);
    expect(walled.lastRaid!.lost!.wood!).toBeCloseTo(open.lastRaid!.lost!.wood! / 2, -1);
  });

  it("are placed instantly from Town Hall 3, and a gate goes on a finished road for stone and planks", () => {
    const s = town(null);
    const spot = suggestSpot(s, "wall")!;
    const r = place(s, "wall", spot.x, spot.y, T0);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.buildings.at(-1)).toMatchObject({ type: "wall", level: 1 });
    const road = s.buildings.find((b) => b.type === "road" && b.level >= 1)!;
    const g = toggleGate(s, road.id, T0);
    if (!g.ok) throw new Error(g.error);
    expect(g.state.buildings.find((b) => b.id === road.id)?.gate).toBe(true);
    expect(g.state.resources.stone).toBe(s.resources.stone - 30);
    const back = toggleGate(g.state, road.id, T0);
    if (!back.ok) throw new Error(back.error);
    expect(back.state.buildings.find((b) => b.id === road.id)?.gate).toBeUndefined();
    const house = s.buildings.find((b) => b.type === "house")!;
    expect(gateBlocker(s, house.id)).toBe("Gates go on roads");
    const small = { ...s, buildings: s.buildings.map((b) => (b.type === "townhall" ? { ...b, level: 2 } : b)) };
    expect(gateBlocker(small, road.id)).toMatch(/Town Hall 3/);
  });
});
