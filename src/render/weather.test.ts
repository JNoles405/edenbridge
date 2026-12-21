import { describe, expect, it } from "vitest";
import { newGame, weatherAt, WEATHER_MS } from "@/game";
import { fogAt, wetness } from "./weather";

describe("weather on screen", () => {
  it("wets the ground during rain and dries it in the hour after", () => {
    const s = newGame(7, 0);
    // Find a wet slot followed by a dry one.
    let t = 0;
    for (let i = 0; i < 400; i++, t += WEATHER_MS) {
      const a = weatherAt(s, t).kind, b = weatherAt(s, t + WEATHER_MS).kind;
      if ((a === "rain" || a === "storm") && b !== "rain" && b !== "storm") break;
    }
    const start = weatherAt(s, t).startsAt, end = start + WEATHER_MS;
    expect(wetness(s, start)).toBe(0);
    expect(wetness(s, start + 10 * 60_000)).toBeCloseTo(0.5, 5);
    expect(wetness(s, start + 30 * 60_000)).toBe(1);
    expect(wetness(s, end + 30 * 60_000)).toBeCloseTo(0.5, 5);
    expect(wetness(s, end + 61 * 60_000)).toBe(0);
  });

  it("brings mist at dawn only, thicker in spring and autumn", () => {
    expect(fogAt(0, "autumn", "clear")).toBe(1);
    expect(fogAt(0.5, "autumn", "clear")).toBe(0);
    expect(fogAt(0.05, "summer", "clear")).toBeLessThan(fogAt(0.05, "spring", "clear"));
  });
});
