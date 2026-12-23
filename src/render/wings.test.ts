import { describe, expect, it } from "vitest";
import { heading } from "./wings";

describe("which way a gull is drawn", () => {
  it("picks the baked heading nearest its flight, mirrored for leftward", () => {
    expect(heading(1, 0)).toEqual({ i: 2, face: 1 });
    expect(heading(-1, 0)).toEqual({ i: 2, face: -1 });
    expect(heading(0, 1)).toEqual({ i: 0, face: 1 }); // down the screen: towards the viewer
    expect(heading(0, -1)).toEqual({ i: 4, face: 1 });
    expect(heading(2, 1)).toEqual({ i: 1, face: 1 }); // along a tile edge
    expect(heading(-2, -1)).toEqual({ i: 3, face: -1 });
  });
  it("never asks for a heading that was not baked", () => {
    for (let a = 0; a < 720; a++) {
      const { i } = heading(Math.cos(a / 100) * 9, Math.sin(a / 100) * 4.5);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThanOrEqual(4);
    }
  });
});
