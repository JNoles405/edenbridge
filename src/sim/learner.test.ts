import { describe, expect, it } from "vitest";
import { FEATURES, GOALS, GOAL_SET, analyze, cardShown, goalsNow, migrate, newGame, opened } from "@/game";
import { firstHour } from "./learner";

const T0 = Date.UTC(2026, 0, 5);

describe("the first hour", () => {
  for (const seed of [7, 42]) it(`has no long wait for someone who only follows the goals (seed ${seed})`, () => {
    const { steps } = firstHour(newGame(seed, T0), 100), at = (title: string) => steps.find((x) => x.goal.startsWith(title))!.at / 60;
    // It was three hours to the second Town Hall before the goals were rewritten.
    expect(at("Raise the Town Hall")).toBeLessThan(22);
    expect(steps.length).toBe(GOALS.length);
    const slow = steps.slice(0, 10).map((x, i) => x.at - (steps[i - 1]?.at ?? 0));
    expect(Math.max(...slow)).toBeLessThan(120);
  });
  it("shows a new town little, and more with every goal", () => {
    const s = newGame(7, T0);
    expect(FEATURES.filter((f) => opened(s, 1, f))).toEqual([]);
    expect(opened({ ...s, goal: GOALS.findIndex((g) => g.title === "Deliver an order") }, 1, "orders")).toBe(true);
    let last = 0;
    for (let goal = 0; goal <= GOALS.length; goal++) {
      const n = FEATURES.filter((f) => opened({ ...s, goal }, 1, f)).length;
      expect(n).toBeGreaterThanOrEqual(last);
      last = n;
    }
    expect(FEATURES.every((f) => opened(s, 3, f))).toBe(true);
    expect(cardShown(1, "manor")).toBe(false);
    expect(cardShown(1, "bakery")).toBe(true);
    // A button is never missing when a goal sends the player to it.
    const need = { orders: "orders", research: "research" } as const;
    GOALS.forEach((g, goal) => { if (g.show && "panel" in g.show && g.show.panel in need) expect(opened({ ...s, goal }, 1, need[g.show.panel as keyof typeof need]), g.title).toBe(true); });
  });
  it("keeps an older town's place in the goals", () => {
    const old = { ...newGame(7, T0), goalSet: undefined };
    expect(migrate({ ...old, goal: 13 }).goal).toBe(GOALS.length);
    expect(GOALS[migrate({ ...old, goal: 7 }).goal!].title).toBe("Bake bread");
    expect(GOALS[goalsNow(10)].title).toContain("wood for winter");
    expect(GOALS[goalsNow(9)].title).toBe("Begin a study");
    const s = migrate({ ...old, goal: 12 });
    expect(GOALS[s.goal!].title).toContain("mood 65");
    expect(s.goalSet).toBe(GOAL_SET);
    expect(migrate(s).goal).toBe(s.goal);
    expect(analyze(s).townhallLevel).toBe(1);
  });
});
