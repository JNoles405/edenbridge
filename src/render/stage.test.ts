import { describe, expect, it } from "vitest";
import { playerAt } from "./stage";

describe("players on the stage", () => {
  it("stay on it, clear of the curtains and of each other, without a jump", () => {
    let last = [0, 1, 2].map((i) => playerAt(i, 5, 0));
    for (let t = 50; t < 120_000; t += 50) {
      const at = [0, 1, 2].map((i) => playerAt(i, 5, t));
      at.forEach((p, i) => {
        expect(Math.abs(p.x)).toBeLessThan(0.71);
        expect(Math.abs(p.x - last[i].x)).toBeLessThan(0.03);
        for (const q of at.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(0.15);
      });
      last = at;
    }
  });
});
