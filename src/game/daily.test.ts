import { describe, expect, it } from "vitest";
import { DAY_MS, dayOf, nextDayIn } from "./daily";

describe("the turn of the day", () => {
  it("is told in hours and minutes, never as tomorrow", () => {
    // Nine in the evening in New York is two in the morning here: the next day is 22 hours off.
    expect(nextDayIn(Date.UTC(2026, 11, 28, 2))).toBe("in 22h");
    expect(nextDayIn(Date.UTC(2026, 11, 28, 14, 35))).toBe("in 9h 25m");
    expect(nextDayIn(Date.UTC(2026, 11, 28, 23, 59, 30))).toBe("in 1m");
    expect(nextDayIn(5 * DAY_MS)).toBe("in 24h");
    expect(dayOf(Date.UTC(2026, 11, 28, 14, 35) + (9 * 60 + 25) * 60_000)).toBe(dayOf(Date.UTC(2026, 11, 28)) + 1);
  });
});
