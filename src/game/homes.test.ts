import { describe, expect, it } from "vitest";
import { FINE_NAMES, GROW_MS, WANTS, advance, analyze, contentmentOf, fineFor, fineMood, fineOf, hasWant, lacks, newGame, pave, waitingFor, wantShow, type Building, type BuildingType, type GameState } from "./index";
import { BUILDINGS } from "./config";

const T0 = Date.UTC(2026, 0, 5, 9);
/** A bare town with one connected cottage, and things put round it by hand. */
function town() {
  const s = newGame(7, T0);
  const hall = s.buildings.find((b) => b.type === "townhall")!;
  s.buildings = [hall];
  hall.level = 6;
  for (let k = -12; k < 12; k++) add(s, "road", hall.x + k, hall.y + BUILDINGS.townhall.size);
  const home = add(s, "house", hall.x + 5, hall.y + BUILDINGS.townhall.size + 1);
  return { s, home: home.id, x: home.x, y: home.y };
}
function add(s: GameState, type: BuildingType, x: number, y: number): Building {
  const b = { id: s.nextId++, type, level: 1, x, y };
  s.buildings.push(b);
  return b;
}
const at = (s: GameState, id: number) => s.buildings.find((b) => b.id === id)!;

describe("homes that grow with their street", () => {
  it("takes a step a town day while it has what it wants, and slips back when it has not", () => {
    const t = town();
    let s = t.s;
    s.buildings = s.buildings.filter((b) => b.type !== "well");
    expect(fineFor(s, at(s, t.home))).toBe(0);
    add(s, "well", t.x + 3, t.y);
    add(s, "garden", t.x, t.y + 2);
    expect(fineFor(s, at(s, t.home))).toBe(1);
    s = advance(s, T0 + 1000);
    expect(at(s, t.home).grow).toEqual({ to: 1, at: T0 + GROW_MS });
    s = advance(s, T0 + GROW_MS);
    expect(fineOf(at(s, t.home))).toBe(1);
    expect(s.finest).toBe(1);
    // A shop, clean air and cobbles for the next; something to see and somewhere to go for the last.
    add(s, "tavern", t.x + 5, t.y);
    add(s, "statue", t.x, t.y + 4);
    add(s, "chapel", t.x + 9, t.y);
    expect(lacks(s, at(s, t.home))).toEqual(["door"]);
    s.resources.coins = 5000;
    s.resources.stone = 500;
    const paved = pave(s, s.buildings.find((b) => b.type === "road")!.id, s.time);
    expect(paved.ok).toBe(true);
    if (!paved.ok) return;
    s = advance(paved.state, s.time + 2 * GROW_MS + 1000);
    expect(FINE_NAMES[fineOf(at(s, t.home))]).toBe("Grand");
    // Smoke spoils it: back one step a day, to the one that does not mind.
    add(s, "smithy", t.x + 2, t.y + 1);
    s = advance(s, s.time + GROW_MS + 1000);
    expect(fineOf(at(s, t.home))).toBe(2);
    s = advance(s, s.time + 2 * GROW_MS);
    expect(fineOf(at(s, t.home))).toBe(1);
  });

  it("comes out the same in one long wait and in many short ones", () => {
    const t = town();
    add(t.s, "well", t.x + 3, t.y);
    add(t.s, "garden", t.x, t.y + 2);
    const long = advance(t.s, T0 + 3 * GROW_MS);
    let short = t.s;
    for (let k = 1; k <= 30; k++) short = advance(short, T0 + k * GROW_MS / 10);
    expect(short.buildings).toEqual(long.buildings);
  });

  it("starts the day again when the want went missing meanwhile", () => {
    const t = town();
    add(t.s, "well", t.x + 3, t.y);
    const g = add(t.s, "garden", t.x, t.y + 2);
    let s = advance(t.s, T0 + GROW_MS / 2);
    s = { ...s, buildings: s.buildings.filter((b) => b.id !== g.id) };
    s = advance(s, s.time + 1000);
    expect(at(s, t.home).grow).toBeUndefined();
    s = advance(s, T0 + 2 * GROW_MS);
    expect(fineOf(at(s, t.home))).toBe(0);
  });

  it("raises taxes and mood, and says who is waiting for what", () => {
    const { s, home } = town();
    const plain = analyze(s).reports.get(home)!.produces.coins!;
    at(s, home).fine = 3;
    expect(analyze(s).reports.get(home)!.produces.coins! / plain).toBeCloseTo(1.2, 5);
    expect(fineMood(s)).toBe(6);
    expect(contentmentOf(s)).toBeGreaterThan(0);
    delete at(s, home).fine;
    expect(waitingFor(s, "garden")).toBe(1);
    expect(waitingFor(s, "statue")).toBe(0);
    expect(wantShow(s, at(s, home), "green")).toEqual({ build: "garden", near: home });
    expect(wantShow(s, at(s, home), "door")).toHaveProperty("id");
    expect(hasWant(s, at(s, home), "air")).toBe(true);
  });

  it("asks only for things that can be built, each open by the time its step matters", () => {
    for (const w of Object.values(WANTS)) for (const t of [...(w.types ?? []), ...(w.build ? [w.build] : [])]) expect(BUILDINGS[t]).toBeDefined();
    expect(BUILDINGS[WANTS.evening.build!].unlockAt).toBeLessThanOrEqual(3);
  });
});
