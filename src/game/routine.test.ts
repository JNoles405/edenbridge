import { describe, expect, it } from "vitest";
import { TOWN_DAY_MS, analyze, clockOf, crewOf, dayIndex, dayPhase, dayPlan, newGame, personOf, stopAt, type BuildingType, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 5, 12);
function town(): GameState {
  const s = newGame(11, T0);
  let x = 0;
  for (const type of ["house", "house", "house", "townhouse", "tavern", "chapel", "bakery", "garden", "smithy", "farm"] as BuildingType[]) s.buildings.push({ id: s.nextId++, type, level: 2, x: (x += 3) % 40, y: 5 });
  return s;
}

describe("a townsperson's day", () => {
  it("runs from dawn to bed, with work in it for those who have some", () => {
    const s = town(), [h, h2] = s.buildings.filter((b) => b.type === "house"), smithy = s.buildings.find((b) => b.type === "smithy")!, seen = new Set<string>();
    for (let key = 1; key < 60; key++) for (const work of [smithy, null]) {
      const plan = dayPlan(s, { key, home: key % 2 ? h : h2, work }, 9);
      expect(plan[0]).toMatchObject({ at: 0, kind: "home" });
      expect(plan.at(-1)!.kind).toBe("home");
      for (let i = 1; i < plan.length; i++) { expect(plan[i].at).toBeGreaterThan(plan[i - 1].at); expect(plan[i].to.id).not.toBe(plan[i - 1].to.id); }
      expect(plan.some((p) => p.kind === "work")).toBe(!!work);
      expect(stopAt(plan, 0.2)!.kind).toBe(work ? "work" : "green");
      expect(stopAt(plan, 0.85)!.kind).toBe("home");
      plan.forEach((p) => seen.add(p.kind));
    }
    expect([...seen].sort()).toEqual(["chapel", "green", "home", "market", "tavern", "visit", "work"]);
  });
  it("is the same all day, and not the same every day", () => {
    const s = town(), w = { key: 5, home: s.buildings.find((b) => b.type === "house")!, work: null }, says = (d: number) => dayPlan(s, w, d).map((p) => p.to.id).join();
    expect(says(3)).toBe(says(3));
    expect(new Set([1, 2, 3, 4, 5, 6, 7, 8].map(says)).size).toBeGreaterThan(1);
    expect(dayIndex(T0 + TOWN_DAY_MS)).toBe(dayIndex(T0) + 1);
    expect(dayPhase(T0 + TOWN_DAY_MS)).toBeCloseTo(dayPhase(T0));
  });
  it("knows the hour", () => {
    expect([0, 0.05, 0.34, 0.5, 0.7, 0.735].map(clockOf)).toEqual(["6:00", "6:45", "10:45", "13:00", "19:00", "20:00"]);
  });
  it("gives everyone at work the home their card shows", () => {
    const s = newGame(11, T0), b = s.buildings.find((x) => (x.workers ?? 0) > 0);
    const a = analyze(s), crew = crewOf(s, a, T0);
    for (const [key, w] of crew) { const [at, i] = key.split(":").map(Number); expect(personOf(s, a, { at, i }, T0)!.home?.id).toBe(w.home?.id); }
    expect(crew.size > 0).toBe(!!b);
  });
});
