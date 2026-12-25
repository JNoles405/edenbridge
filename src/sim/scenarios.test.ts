import { describe, expect, it } from "vitest";
import { SCENARIOS, SCENARIO_IDS, SIEGE_FALLS, advance, analyze, checkPlacement, newScenarioTown, nextTrouble, todayRules, todayShare, scenarioEnds, scenarioOf, seasonAt, wake, type ScenarioId } from "@/game";
import { playScenario } from "./hand";

const T0 = Date.UTC(2026, 0, 5), MIN = 60_000;
const end = (id: ScenarioId, every: number) => { const s = playScenario(newScenarioTown(id, T0), every); return { s, r: scenarioOf(s)!, people: analyze(s).residents }; };

describe("scenarios", () => {
  it("start with their trouble ahead and everything standing on a road", () => {
    for (const id of SCENARIO_IDS) {
      const s = newScenarioTown(id, T0), a = analyze(s);
      for (const b of s.buildings) if (a.reports.has(b.id)) expect(a.reports.get(b.id)!.connected, `${id} ${b.type}`).toBe(true);
      expect(scenarioEnds(s)).toBe(T0 + SCENARIOS[id].minutes * MIN);
      if (SCENARIOS[id].trouble) expect(nextTrouble(s)).toBe(T0 + SCENARIOS[id].trouble!.at[0] * MIN);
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
    expect(end("drowned", 12).r.over?.stars).toBe(3);
  });
  it("the fire, the plague and the race can be won outright, and reward a watchful eye", () => {
    for (const id of ["fire", "plague", "rival"] as const) {
      expect(end(id, 1).r.over?.stars, id).toBe(3);
      expect(end(id, 10).r.over!.stars, id).toBeLessThan(3);
    }
  });
  it("lose what burns with no well near: a level, or the building", () => {
    const s = newScenarioTown("fire", T0), left = advance(s, T0 + 54 * MIN);
    expect(left.buildings.length).toBeLessThan(s.buildings.length);
    expect(scenarioOf(left)!.lost).toBeGreaterThan(5);
    expect(left.buildings.some((b) => b.type === "townhall")).toBe(true);
  });
  it("give everybody the same town of the day, another tomorrow, and stars that can be had", () => {
    for (let d = 0; d < 9; d++) {
      const at = T0 + d * 24 * 60 * MIN, s = newScenarioTown("daily", at), day = scenarioOf(s)!.day!;
      expect(newScenarioTown("daily", at + 5 * 60 * MIN).buildings).toEqual(s.buildings);
      expect(todayRules(day + 1).task).not.toBe(todayRules(day).task);
      expect(scenarioOf(advance(s, at + 20 * MIN))!.over?.stars, `idle, day ${d}`).toBe(0);
      const end = playScenario(s), r = scenarioOf(end)!;
      expect(r.over?.stars, `played, day ${d}`).toBe(3);
      expect(r.marks).toHaveLength(5);
      expect(r.marks!.at(-1)).toBe(3);
      const told = todayShare(end, analyze(end), 4, "https://x/?today").split("\n");
      expect(told[0]).toMatch(/^Edenbridge, the town of \d+ \w+$/);
      expect(told[1]).toMatch(/\d+ .* ⭐⭐⭐$/);
      expect(told[2]).toMatch(/🟩 🔥 4 days in a row$/);
      expect(told[3]).toBe("https://x/?today");
    }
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
