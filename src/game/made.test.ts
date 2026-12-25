import { describe, expect, it } from "vitest";
import { MADE_LANDS, MADE_TOWNS, TROUBLES, advance, checkMade, checkPlacement, madeTimes, newMade, newScenarioTown, nextTrouble, rulesOf, scenarioOf, seasonAt, type Made, type MadeTrouble } from "./index";
import { madeCode, readMade } from "../components/codes";

const T = 1_700_000_000_000, MIN = 60_000;
const make = (x: Partial<Made>): Made => ({ ...newMade(77), name: "Test town", ...x });

describe("scenarios made by players", () => {
  it("every land, start and trouble gives a town that runs to its end", () => {
    let i = 0;
    for (const land of MADE_LANDS) for (const trouble of Object.keys(TROUBLES) as MadeTrouble[]) {
      const town = i++ % MADE_TOWNS.length, m = make({ land, trouble, town, hall: Math.max(2, MADE_TOWNS[town].hall), minutes: 15, every: 5, stars: [["people", 1], ["roofs", 1], ["coins", 1]] });
      expect(checkMade(m)).toEqual(m);
      const s = newScenarioTown("made", T, m), end = advance(s, T + 16 * MIN), r = scenarioOf(end)!;
      expect(r.over).toBeTruthy();
      expect(r.over!.at).toBeLessThanOrEqual(T + 15 * MIN);
      if (trouble !== "bands") expect(r.come).toBe(madeTimes(m).length);
      expect(end.resources.coins).toBeGreaterThanOrEqual(0);
    }
  }, 30_000);
  it("starts in its season, with its stores, and keeps its bans", () => {
    const s = newScenarioTown("made", T, make({ season: 3, stores: 0, bans: ["stone"], town: 0, hall: 1 }));
    expect(seasonAt(s, T).season).toBe("winter");
    expect(s.resources.coins).toBe(800);
    expect(checkPlacement(s, "quarry", 20, 20)).toMatch(/does not allow/);
    expect(s.name).toBe("Test town");
  });
  it("trouble comes when it says, and worse when it is meant to be", () => {
    const at = (force: number) => scenarioOf(advance(newScenarioTown("made", T, make({ trouble: "carts", town: 3, hall: 3, every: 10, minutes: 30, force })), T + 10 * MIN))!;
    const s = newScenarioTown("made", T, make({ trouble: "carts", every: 10 }));
    expect(nextTrouble(s)).toBe(T + 10 * MIN);
    expect(at(3).lost).toBeGreaterThan(at(1).lost);
    expect(newScenarioTown("made", T, make({ trouble: "bands", force: 3 })).raid!.strength).toBeGreaterThan(newScenarioTown("made", T, make({ trouble: "bands", force: 1 })).raid!.strength);
  });
  it("travels as a code, and refuses anything out of bounds", () => {
    const m = make({ story: "Ünder the \"hill\"\nlies gold", trouble: "bands", bans: ["fields", "fish"], land: "drowned" });
    expect(readMade(`Try this: https://x.test/?scenario=${madeCode(m)} !`)).toEqual({ ...m, story: "Ünder the \"hill\" lies gold" });
    for (const bad of [null, {}, make({ name: " " }), make({ minutes: 9999 }), make({ land: "coast" }), make({ town: 9 }), make({ town: 2, hall: 1 }), make({ trouble: "constructor" as MadeTrouble }), make({ trouble: "none" }), make({ stars: [["people", 1]] }), make({ stars: [["people", -1], ["people", 2], ["people", 3]] }), make({ seed: 1.5 }), make({ bans: ["x" as "fish"] })]) expect(checkMade(bad)).toBeNull();
    expect(readMade("nothing here")).toBeNull();
    expect(rulesOf(scenarioOf(newScenarioTown("made", T, m))!).stars).toHaveLength(3);
  });
});
