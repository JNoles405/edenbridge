import { describe, expect, it } from "vitest";
import { MAP_SIZE, RIDE_MS, SPY_IDS, analyze, newGame, terrainOf } from "@/game";
import { P } from "./draw";
import { hideSpies, rideAt, spyAt } from "./balloon";

const T0 = 1_750_000_000_000;
describe("a balloon ride", () => {
  it("passes near every hidden thing, all on open grass, and comes home", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = newGame(seed, T0), terrain = terrainOf(s);
      s.buildings.push({ id: 900, type: "balloon", level: 1, x: 20, y: 20 });
      const a = analyze(s, terrain), ride = { start: T0, spies: hideSpies(s, a, terrain), found: [] };
      expect(ride.spies.map((v) => v.id), `seed ${seed}`).toEqual(SPY_IDS);
      for (const v of ride.spies) {
        expect(terrain[v.y * MAP_SIZE + v.x]).toBe("grass");
        const near = Math.min(...Array.from({ length: 61 }, (_, i) => rideAt(s, ride, T0 + (i / 60) * RIDE_MS)).map(([x, y]) => Math.hypot(x - v.x, y - v.y)));
        expect(near, `seed ${seed} ${v.id}`).toBeLessThan(8);
      }
      expect(rideAt(s, ride, T0 + RIDE_MS)).toEqual([21, 21]);
      const [px, py] = P(ride.spies[2].x + 0.5, ride.spies[2].y + 0.5);
      expect(spyAt(ride, px, py - 12, 20)).toBe("nest");
      expect(spyAt({ ...ride, found: ["nest"] }, px, py - 12, 20)).toBeNull();
    }
  });
});
