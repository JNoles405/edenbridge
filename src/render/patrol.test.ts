import { describe, expect, it } from "vitest";
import { along, roundsFrom } from "./patrol";

describe("the watch's rounds", () => {
  // A crossroads beside the watch house at 10,10: one road along y = 12, one along x = 14.
  const road = (x: number, y: number) => (y === 12 && x >= 0 && x < 40) || (x === 14 && y >= 0 && y < 40);
  const ways = roundsFrom({ id: 1, type: "watchhouse", level: 1, x: 10, y: 10, workers: 3 }, road);
  it("keeps to the road and starts at the door", () => {
    expect(ways.length).toBeGreaterThan(1);
    for (const w of ways) {
      expect(w[0][1]).toBe(12);
      for (const [x, y] of w) expect(road(x, y)).toBe(true);
    }
  });
  it("walks out and back without a jump, facing the way it goes", () => {
    const w = ways[0];
    let last = along(w, 0);
    for (let d = 0.1; d < 60; d += 0.1) {
      const at = along(w, d);
      expect(Math.hypot(at.x - last.x, at.y - last.y)).toBeLessThan(0.11);
      if (at.dx === last.dx && at.dy === last.dy) expect((at.x - last.x) * at.dx + (at.y - last.y) * at.dy).toBeGreaterThan(0.09);
      last = at;
    }
  });
});
