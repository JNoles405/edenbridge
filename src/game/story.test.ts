import { describe, expect, it } from "vitest";
import { CHAPTERS, GOALS, analyze, chooseEnding, completeStage, newGame, openChapter, outputMult, stageBlocker, storyDefence, storyMood, storyOf, storyOutputMult, type GameState } from "./index";

const T0 = Date.UTC(2026, 6, 1);

function town(th: number): GameState {
  const s = newGame(3, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.goal = GOALS.length;
  s.resources = { ...s.resources, coins: 1e6, stone: 1e5, planks: 1e5, bread: 1e5, fish: 1e5, iron: 1e5, tools: 1e5, wood: 1e5 };
  return s;
}

describe("story chapters", () => {
  it("open at their Town Hall level, once the guided goals are done", () => {
    expect(openChapter(town(2))).toBeNull();
    expect(openChapter(town(3))?.id).toBe("bridge");
    const early = { ...town(3), goal: 0 };
    expect(openChapter(early)).toBeNull();
    expect(openChapter({ ...early, buildings: town(4).buildings })?.id).toBe("bridge");
  });

  it("goods stages take the goods; a needs stage waits until done", () => {
    let s = town(3);
    const r1 = completeStage(s, T0);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    expect(s.resources.stone - r1.state.resources.stone).toBeCloseTo(300, 0);
    expect(storyOf(r1.state).stage).toBe(1);
    const r2 = completeStage(r1.state, T0);
    if (!r2.ok) throw new Error(r2.error);
    s = r2.state;
    expect(stageBlocker(s)).toBe("2 steps left");
    const steps = CHAPTERS[0].stages[2].steps!;
    // The first step is the Trading Post, the second the Trade panel; a road bridge from the build menu does not count.
    expect(steps(s, analyze(s)).map((x) => x.show)).toEqual([{ build: "tradepost" }, { panel: "bridges" }]);
    const road = { ...s, buildings: [...s.buildings, { id: 900, type: "bridge" as const, level: 1, x: 0, y: 0 }] };
    expect(stageBlocker(road)).toBe("2 steps left");
    expect(stageBlocker({ ...s, buildings: [...s.buildings, { id: 901, type: "tradepost" as const, level: 1, x: 0, y: 0 }] })).toBe("1 step left");
    expect(stageBlocker({ ...s, bridges: { open: [2], volume: {} } })).toBeNull();
    expect(stageBlocker({ ...s, story: { chapter: 0, stage: 1, endings: [] }, resources: { ...s.resources, bread: 80 } })).toBe("You need 120 more bread");
    expect(CHAPTERS.every((c) => c.stages.every((g) => g.wants || g.steps!(s, analyze(s)).every((x) => x.text && (x.done || x.show || s.raid !== undefined || x.text.includes("raid")))))).toBe(true);
    expect(completeStage(s, T0).ok).toBe(false);
    expect(completeStage({ ...s, resources: { ...s.resources, bread: 0 } }, T0).ok).toBe(false);
  });

  it("an ending moves to the next chapter, writes the Chronicle and grants its perk", () => {
    const s = town(4);
    s.story = { chapter: 0, stage: CHAPTERS[0].stages.length, endings: [] };
    expect(completeStage(s, T0)).toEqual({ ok: false, error: "Choose how the chapter ends" });
    const r = chooseEnding(s, 0, T0);
    if (!r.ok) throw new Error(r.error);
    expect(storyOf(r.state)).toEqual({ chapter: 1, stage: 0, endings: [0] });
    expect(r.state.chronicle?.at(-1)?.text).toMatch(/The Old Bridge/);
    expect(storyOutputMult(r.state, "bakery")).toBeCloseTo(1.1);
    expect(storyOutputMult(r.state, "quarry")).toBe(1);
    const bakery = { id: 500, type: "bakery" as const, level: 1, x: 0, y: 0 };
    expect(outputMult(r.state, bakery) / outputMult(s, bakery)).toBeCloseTo(1.1);
    expect(openChapter(r.state, analyze(r.state))?.id).toBe("fever");
    expect(chooseEnding(r.state, 0, T0).ok).toBe(false);
  });

  it("mood and defence perks", () => {
    const s = town(5);
    s.story = { chapter: 3, stage: 0, endings: [1, 0, 0] };
    expect(storyMood(s)).toBe(3 + 4);
    expect(storyDefence(s)).toBe(20 * 5);
    expect(openChapter(s)?.id).toBe("players");
    expect(openChapter({ ...s, story: { chapter: CHAPTERS.length, stage: 0, endings: [] } })).toBeNull();
  });

  it("there is a chapter for every Town Hall level from 3 to 10, in order", () => {
    expect(CHAPTERS.map((c) => c.townhall)).toEqual([3, 4, 5, 5, 6, 7, 8, 9, 10]);
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  });

  it("every step can be asked of the town at that level, says what to do, and has a button", () => {
    for (const c of CHAPTERS) {
      const s = town(c.townhall), a = analyze(s);
      for (const g of c.stages) {
        expect(!!g.wants || !!g.steps).toBe(true);
        for (const x of g.steps?.(s, a) ?? []) {
          expect(x.text).not.toMatch(/opens at Town Hall/);
          if (!x.done && c.id !== "crown") expect(x.show && x.label, x.text).toBeTruthy();
        }
      }
    }
  });
});
