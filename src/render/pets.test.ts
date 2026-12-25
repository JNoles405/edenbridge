import { describe, expect, it } from "vitest";
import { heel } from "./pets";

describe("a pet at somebody's heel", () => {
  it("walks where they walked, a little behind, and sits when they stop", () => {
    const tr = { who: { road: 0 }, steps: [] as [number, number][], dx: 1, dy: 0, still: 0 };
    let t = 0, prev: { x: number; y: number } | null = null;
    for (let i = 0; i <= 600; i++, t += 16) {
      // Along a street, round the corner and down the next.
      const d = i * 0.01, x = Math.min(3, d), y = Math.max(0, d - 3), p = heel(tr, x, y, t);
      if (i > 150) {
        expect(Math.abs(p.y) < 0.01 || Math.abs(p.x - 3) < 0.07, `off the street at ${p.x},${p.y}`).toBe(true);
        expect(Math.hypot(p.x - prev!.x, p.y - prev!.y)).toBeLessThan(0.15);
        expect(Math.hypot(p.x - x, p.y - y)).toBeLessThan(0.95);
        expect(p.sits).toBe(false);
      }
      prev = p;
    }
    const end = heel(tr, 3, 3, t + 2000);
    expect(end.sits).toBe(true);
    expect([end.dx, end.dy]).toEqual([0, 1]);
    expect(tr.steps.length).toBeLessThan(30);
  });
});
