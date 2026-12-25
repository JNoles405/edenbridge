import { describe, expect, it } from "vitest";
import type { Building } from "@/game";
import { P } from "./draw";
import { buildingAt } from "./pick";

const cottage = { id: 1, type: "house", level: 3, x: 10, y: 10 } as Building, banner = { id: 2, type: "banner", level: 1, x: 9, y: 9 } as Building, road = { id: 3, type: "road", level: 1, x: 8, y: 8 } as Building;
/** A picture as wide as its plot and two tiles tall. */
const solid = (_key: string, dx: number, dy: number) => Math.abs(dx) < 40 && dy > -80 && dy < 20;
const [px, py] = P(11, 11);

describe("tapping a building", () => {
  it("picks the roof that is seen, not the tile hidden behind it", () => {
    expect(buildingAt([banner, cottage, road], 2, px, py - 32, solid)).toBe(1);
    expect(buildingAt([cottage, banner, road], 3, px, py - 60, solid)).toBe(1);
  });
  it("leaves what stands in front, and open ground, alone", () => {
    const front = { ...banner, x: 12, y: 12 };
    expect(buildingAt([cottage, front], 2, px, py, solid)).toBe(2);
    expect(buildingAt([cottage, road], 3, px, py - 120, solid)).toBe(3);
    expect(buildingAt([cottage], 0, px + 200, py, solid)).toBe(0);
  });
});
