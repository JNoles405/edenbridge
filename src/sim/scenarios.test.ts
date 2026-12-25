import { describe, expect, it } from "vitest";
import { SCENARIOS, SCENARIO_IDS, SIEGE_FALLS, advance, analyze, checkPlacement, newScenarioTown, nextTrouble, scenarioEnds, scenarioOf, seasonAt, wake, type ScenarioId } from "@/game";
import { playScenario } from "./hand";

const T0 = Date.UTC(2026, 0, 5), MIN = 60_000;
const end = (id: ScenarioId, every: number) => { const s = playScenario(newScenarioTown(id, T0), every); return { s, r: scenarioOf(s)!, people: analyze(s).residents }; };

describe("scenarios", () => {
  it("start with their trouble ahead and everything standing on a road", () => {
    for (const id of SCENARIO_IDS) {
      const s = newScenarioTown(id, T0), a = analyze(s);
      for (const b of s.buildings) if (a.reports.has(b.id)) expect(a.reports.get(b.id)!.connected, `${id} ${b.type}`).toBe(true);
      expect(scenarioEnds(s)).toBe(T0 + SCENARIOS[id].minutes * MIN);
      if (SCENARIOS[id].trouble) expect(nextTrouble(s)).toBe(T0 + 15 * MIN);
    }
    expect(newScenarioTown("siege", T0).buildings.filter((b) => b.type !== "road").length).toBe(12);
    expect(seasonAt(newScenarioTown("hunger", T0), T0 + 31 * MIN).season).toBe("winter");
  });
  it("earn nothing for sitting still", () => {
    for (const id of SCENARIO_IDS) expect(scenarioOf(advance(newScenarioTown(id, T0), T0 + 200 * MIN))!.over?.stars, id).toBe(0);
  });
  it("can be won outright, and playing now and then does worse than keeping watch", () => {
    expect(end("siege", 1).r.over?.stars).toBe(3);
    expect(end("siege", 10).r.over!.stars).toBeLessThan(3);
    expect(end("hunger", 1).r.over?.stars).toBe(3);
    expect(end("drowned", 10).r.over?.stars).toBe(3);
  });
  it("end once, and stay ended", () => {
    const s = advance(newScenarioTown("siege", T0), T0 + 3 * 3600_000), r = scenarioOf(s)!;
    expect(r.lost).toBe(SIEGE_FALLS);
    expect(s.raid).toBeUndefined();
    expect(scenarioOf(advance(s, T0 + 9 * 3600_000))).toEqual(r);
  });
  it("let nothing be sown in the hungry winter", () => {
    const s = newScenarioTown("hunger", T0);
    expect(checkPlacement(s, "farm", 20, 20)).toBe(SCENARIOS.hunger.why);
  });
  it("stop their clock while the player is away", () => {
    const s = advance(newScenarioTown("siege", T0), T0 + 10 * MIN), back = wake(s, T0 + 600 * MIN);
    expect(back.time).toBe(T0 + 600 * MIN);
    expect(scenarioEnds(back) - back.time).toBe(65 * MIN);
    expect(back.raid!.at - back.time).toBe(5 * MIN);
    expect(back.resources).toEqual(s.resources);
    expect(back.seed).toBe(s.seed);
  });
});
