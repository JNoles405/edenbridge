import { describe, expect, it } from "vitest";
import { petSpot } from "./critters";
import { heel, seats } from "./pets";

describe("pets with something to show", () => {
  const street: [number, number][] = [[3, 3], [4, 3], [5, 3], [6, 3], [7, 3]], short: [number, number][] = [[3, 3], [4, 3]];
  const gaps = (m: ReturnType<typeof seats>) => { const at = [...m.values()].map((v) => petSpot(v.street, v.at)); return at.flatMap((p, i) => at.slice(i + 1).map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))); };
  it("never sit on top of each other, even from different homes on one street", () => {
    const beside: [number, number][] = [[4, 3], [5, 3], [6, 3]], m = seats([{ id: "a", street }, { id: "b", street }, { id: "c", street: beside }], new Map());
    expect(Math.min(...gaps(m))).toBeGreaterThan(0.9);
    expect(Math.min(...gaps(seats([{ id: "a", street: short }, { id: "b", street: short }, { id: "c", street: short }], new Map())))).toBeGreaterThan(0.4);
  });
  it("keep their seats when another is taken away", () => {
    const m = seats([{ id: "a", street }, { id: "b", street }], new Map()), left = seats([{ id: "b", street }], m);
    expect(left.get("b")).toEqual(m.get("b"));
    expect(left.get("b")!.at).toBeGreaterThan(1);
  });
  it("would rather sit where they can be seen", () => {
    const at = petSpot(street, seats([{ id: "a", street }], new Map(), undefined, (x) => x < 5).get("a")!.at);
    expect(at[0]).toBeGreaterThanOrEqual(5);
  });
  it("leave room for a stray", () => {
    const [x, y] = petSpot(street, 0), at = petSpot(street, seats([{ id: "a", street }], new Map(), [x, y]).get("a")!.at);
    expect(Math.hypot(at[0] - x, at[1] - y)).toBeGreaterThan(1.5);
  });
});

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
