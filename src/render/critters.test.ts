import { describe, expect, it } from "vitest";
import { outing, petSpot } from "./critters";

const PATH: [number, number][] = [[4, 4], [5, 4], [5, 5], [5, 6], [4, 6], [3, 6], [3, 7]];

describe("pets", () => {
  it("never jump, at a corner or when they turn back", () => {
    const len = PATH.length - 1, step = 0.1;
    let [x, y] = petSpot(PATH, 0);
    for (let t = 0; t < 120; t += step) {
      const [a, b] = petSpot(PATH, outing(len, 0.75, 7, t).at);
      // 0.75 tiles a second, a little more round the outside of two bends in a row.
      expect(Math.hypot(a - x, b - y), `at ${t.toFixed(1)} s`).toBeLessThan(0.75 * step * 1.7);
      [x, y] = [a, b];
    }
  });
  it("stay on the road, clear of the buildings beside it", () => {
    for (let at = 0; at <= PATH.length - 1; at += 0.02) {
      const [x, y] = petSpot(PATH, at), fx = x - Math.floor(x), fy = y - Math.floor(y);
      const tile = PATH.some(([a, b]) => a === Math.floor(x) && b === Math.floor(y));
      expect(tile, `${x},${y}`).toBe(true);
      expect(Math.hypot(fx - 0.5, fy - 0.5)).toBeLessThan(0.72);
    }
  });
});
