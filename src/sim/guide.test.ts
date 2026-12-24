import { describe, expect, it } from "vitest";
import { BUILDINGS, GOALS, analyze, checkPlacement, newGame, place, suggestSpot } from "@/game";
import { HOUR, botHour } from "./bot";

const T0 = Date.UTC(2026, 0, 5, 8);

describe("the guided first session", () => {
  it("asks for food before anything that only makes raw goods", () => {
    const titles = GOALS.map((g) => g.title);
    const food = titles.indexOf("Feed the cottages");
    expect(food).toBe(1);
    expect(food).toBeLessThan(titles.indexOf("Plant a farm"));
    expect(food).toBeLessThan(titles.indexOf("Staff a woodcutter"));
  });

  it("suggests a spot that passes the real placement check, for every starter building", () => {
    for (const seed of [7, 42, 99]) {
      const s = newGame(seed, T0);
      for (const type of ["house", "fishery", "woodcutter", "quarry", "farm", "well"] as const) {
        const spot = suggestSpot(s, type);
        expect(spot, `${type} on seed ${seed}`).not.toBeNull();
        expect(checkPlacement(s, type, spot!.x, spot!.y), `${type} on seed ${seed}`).toBeNull();
      }
    }
  });

  it("puts a road-needing building beside a road when it can", () => {
    const s = newGame(7, T0);
    const spot = suggestSpot(s, "house")!;
    expect(spot.road).toBe(true);
    const r = place(s, "house", spot.x, spot.y, T0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const built = r.state.buildings.find((b) => b.type === "house")!;
    expect(analyze(r.state, undefined).reports.get(built.id)?.connected).toBe(true);
  });

  it("gives nothing for a building that is still locked", () => {
    expect(BUILDINGS.bakery.unlockAt).toBeGreaterThan(1);
    expect(suggestSpot(newGame(7, T0), "bakery")).toBeNull();
  });

  it("a town that follows the steward is not hungry for long in its first day", () => {
    for (const seed of [7, 42]) {
      let s = newGame(seed, T0), hungry = 0;
      for (let h = 1; h <= 24; h++) {
        s = botHour(s, T0 + h * HOUR);
        if (s.resources.bread + s.resources.fish < 1) hungry++;
      }
      expect(hungry, `seed ${seed}`).toBeLessThanOrEqual(2);
    }
  }, 20_000); // about 2 s alone, but over the usual 5 s limit when every check runs at once
});
