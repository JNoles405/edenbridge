import { describe, expect, it } from "vitest";
import { MAP_SIZE } from "@/game";
import { clearLine, walkable, wayTo } from "./routes";

const key = (x: number, y: number) => y * MAP_SIZE + x;

describe("ways round buildings", () => {
  // A hut at (10,10), two tiles square, with a row of houses across its front at x = 13.
  const solid = new Set<number>();
  for (const [x, y] of [[10, 10], [11, 10], [10, 11], [11, 11], [13, 8], [13, 9], [13, 10], [13, 11], [13, 12]]) solid.add(key(x, y));
  const blocked = (x: number, y: number) => x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE || solid.has(key(x, y));

  it("goes round what is in the way, and no leg crosses it", () => {
    const from = walkable(blocked, 10, 10, 2, 5), way = wayTo(blocked, from, 10, 10, 2, key(15, 10), [15.5, 10.5]);
    expect(way.length).toBeGreaterThan(2);
    for (let i = 1; i < way.length; i++) expect(clearLine(blocked, ...way[i - 1], ...way[i])).toBe(true);
    expect(way[way.length - 1]).toEqual([15.5, 10.5]);
  });

  it("walks straight when nothing is", () => {
    const from = walkable(blocked, 10, 10, 2, 5);
    expect(wayTo(blocked, from, 10, 10, 2, key(8, 10), [8.5, 10.5])).toHaveLength(2);
  });

  it("leaves alone what cannot be reached", () => {
    const shut = (x: number, y: number) => blocked(x, y) || x === 9;
    const from = walkable(shut, 10, 10, 2, 5);
    expect(from.has(key(8, 10))).toBe(false);
    expect(from.has(key(12, 10))).toBe(true);
  });
});
