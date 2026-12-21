import { describe, expect, it } from "vitest";
import { TIMELAPSE_FRAMES, newGame, timelapseStep, townAtStep } from "./index";

describe("timelapse", () => {
  it("shows the first buildings in build order, never none, and leaves the town alone", () => {
    const s = newGame(4, Date.UTC(2026, 6, 1));
    s.buildings = [...s.buildings].reverse();
    const ids = s.buildings.map((b) => b.id).sort((a, b) => a - b);
    expect(townAtStep(s, 3).buildings.map((b) => b.id)).toEqual(ids.slice(0, 3));
    expect(townAtStep(s, 0).buildings.map((b) => b.id)).toEqual([ids[0]]);
    expect(townAtStep(s, 999).buildings).toHaveLength(s.buildings.length);
    expect(s.buildings[0].id).toBe(ids.at(-1));
    expect(timelapseStep(s)).toBe(Math.max(1, Math.ceil(s.buildings.length / TIMELAPSE_FRAMES)));
  });
});
