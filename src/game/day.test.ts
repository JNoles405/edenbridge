import { describe, expect, it } from "vitest";
import { DAY_MS, dayLeft, dayList, dayOf, analyze, claimDaily, newGame, nextClaim, nextDayIn, openMidwinterGift, playPastime, playsLeft, setZone, type GameState, type Result } from "./index";

const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
const H = 3_600_000, WEST = 300; // New York in winter
/** Nine in the evening there, on 27 December: two in the morning of the 28th on the common clock. */
const EVENING = Date.UTC(2026, 11, 28, 2);
const town = (at = EVENING): GameState => {
  const s = newGame(5, at);
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  s.buildings.push({ id: 900, type: "fishery", x: 2, y: 2, level: 2 } as GameState["buildings"][number]);
  return s;
};

describe("the player's own day", () => {
  it("turns at their midnight, not in the middle of their evening", () => {
    const s = ok(setZone(town(), WEST, EVENING));
    expect(nextDayIn(EVENING, s)).toBe("in 3h");
    expect(dayOf(EVENING + 3 * H, s)).toBe(dayOf(EVENING, s) + 1);
    expect(dayOf(EVENING + 3 * H - 1, s)).toBe(dayOf(EVENING, s));
  });
  it("keeps what was used up today used up, and gives it back at midnight", () => {
    let s = ok(claimDaily(town(), EVENING));
    for (let i = 0; i < 3; i++) s = ok(playPastime(s, "fish", 5, EVENING));
    s = ok(openMidwinterGift(s, EVENING));
    const z = ok(setZone(s, WEST, EVENING)), next = EVENING + 3 * H;
    expect(playsLeft(z, "fish", EVENING)).toBe(0);
    expect(nextClaim(z, EVENING).available).toBe(false);
    expect(openMidwinterGift(z, EVENING).ok).toBe(false);
    expect(playsLeft(z, "fish", next)).toBe(3);
    expect(nextClaim(z, next)).toMatchObject({ available: true, streak: 2 });
    expect(openMidwinterGift(z, next).ok).toBe(true);
  });
  it("cannot be had twice by moving the clock about", () => {
    let s = ok(setZone(town(), WEST, EVENING)), got = 0;
    // Somebody who changes their clock whenever it is allowed, and claims whenever they can, for ten days.
    for (let h = 0; h < 240; h++) {
      const t = EVENING + h * H, z = setZone(s, s.zone!.west === WEST ? -600 : WEST, t);
      if (z.ok) s = z.state;
      const c = claimDaily(s, t);
      if (c.ok) { s = c.state; got++; }
    }
    expect(got).toBeLessThanOrEqual(12);
    expect(setZone(s, 5000, EVENING + 300 * H).ok).toBe(false);
  });
  it("is listed with what is left first, and a way to each", () => {
    let s = ok(setZone(town(), WEST, EVENING));
    const list = dayList(s, analyze(s), EVENING, false), n = dayLeft(list);
    expect(list.map((x) => x.id)).toEqual(expect.arrayContaining(["gift", "midwinter", "bounty", "play-fish", "walk", "ofday"]));
    expect(n).toBe(list.length);
    s = ok(claimDaily(s, EVENING));
    const after = dayList(s, analyze(s), EVENING, false);
    expect(dayLeft(after)).toBe(n - 1);
    expect(after.at(-1)).toMatchObject({ id: "gift", left: 0 });
    expect(dayLeft(dayList(s, analyze(s), EVENING + DAY_MS, false))).toBe(n);
  });
});
