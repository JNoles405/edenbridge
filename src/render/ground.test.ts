import { describe, expect, it } from "vitest";
import { ISLANDS, MAP_SIZE, generateTerrain, type HomeIsland } from "@/game";
import { RES, bankOf, fieldsOf, paintGround, wetAt } from "./ground";
import { terrainInfo } from "./terrainArt";

const N = MAP_SIZE;

describe("smooth ground", () => {
  it.each(Object.keys(ISLANDS) as HomeIsland[])("agrees with the tiles about what is wet (%s)", (island) => {
    for (const seed of [7, 42]) {
      const t = generateTerrain(seed, island), f = fieldsOf(t, terrainInfo(seed, t).depth);
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) expect(wetAt(f, x + 0.5, y + 0.5) > 0.5, `${x},${y}`).toBe(t[y * N + x] === "water");
    }
  });
  it("has a bank with no square corners: neighbouring bits never turn sharply", () => {
    const t = generateTerrain(7), bits = bankOf(fieldsOf(t, terrainInfo(7, t).depth));
    expect(bits.length).toBeGreaterThan(200);
    const ends = new Map<string, typeof bits>();
    const key = (x: number, y: number) => `${x.toFixed(3)},${y.toFixed(3)}`;
    for (const b of bits) for (const k of [key(b.x0, b.y0), key(b.x1, b.y1)]) ends.set(k, [...(ends.get(k) ?? []), b]);
    let sharp = 0, joins = 0;
    for (const [a, b] of ends.values()) {
      if (!b) continue;
      const cos = Math.abs((a.x1 - a.x0) * (b.x1 - b.x0) + (a.y1 - a.y0) * (b.y1 - b.y0)) / (Math.hypot(a.x1 - a.x0, a.y1 - a.y0) * Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1);
      joins++;
      if (cos < 0.5) sharp++;
    }
    expect(sharp / joins).toBeLessThan(0.05);
  });
  it("changes colour gradually everywhere", () => {
    const t = generateTerrain(7), px = paintGround(fieldsOf(t, terrainInfo(7, t).depth)), W = N * RES;
    let worst = 0;
    for (let j = 0; j < W; j++)
      for (let i = 0; i + 1 < W; i++) for (let q = 0; q < 3; q++) worst = Math.max(worst, Math.abs(px[(j * W + i) * 4 + q] - px[(j * W + i + 1) * 4 + q]));
    // A hard tile edge between grass and water would be a step of about 110.
    expect(worst).toBeLessThan(85);
  });
});
