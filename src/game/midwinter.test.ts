import { describe, expect, it } from "vitest";
import { DAY_MS, FEAST_REPUTATION, analyze, checkPlacement, feastOrder, isMidwinter, midwinterDaysLeft, midwinterGift, midwinterYear, newGame, openMidwinterGift, seasonAt, sendFeast, suggestSpot, type GameState } from "./index";

const DEC21 = Date.UTC(2026, 11, 21, 12);

describe("the Midwinter festival", () => {
  it("runs from 18 December to 2 January, across New Year", () => {
    expect(isMidwinter(Date.UTC(2026, 11, 17, 23, 59))).toBe(false);
    expect(midwinterYear(Date.UTC(2026, 11, 18))).toBe(2026);
    expect(midwinterYear(Date.UTC(2027, 0, 2, 23))).toBe(2026);
    expect(isMidwinter(Date.UTC(2027, 0, 3))).toBe(false);
    expect(isMidwinter(Date.UTC(2026, 6, 1))).toBe(false);
    expect(midwinterDaysLeft(DEC21)).toBe(13);
    expect(midwinterDaysLeft(Date.UTC(2026, 6, 1))).toBe(0);
  });

  it("opens one gift a day, each bigger than the last, and none outside the festival", () => {
    let s: GameState = newGame(3, DEC21);
    const first = midwinterGift(s, DEC21)!;
    const r = openMidwinterGift(s, DEC21);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    s = r.state;
    expect(s.resources.coins).toBeGreaterThan(newGame(3, DEC21).resources.coins + first.bag.coins! - 1);
    expect(openMidwinterGift(s, DEC21 + 1000).ok).toBe(false);
    const second = midwinterGift(s, DEC21 + DAY_MS)!;
    expect(second.n).toBe(1);
    expect(second.bag.coins!).toBeGreaterThan(first.bag.coins!);
    expect(midwinterGift(newGame(3, Date.UTC(2026, 6, 1)), Date.UTC(2026, 6, 1))).toBeNull();
    // A new festival starts the calendar over.
    expect(midwinterGift(s, Date.UTC(2027, 11, 20))!.n).toBe(0);
  });

  it("sends one feast a day when the town has the goods, for coins, reputation and festival time", () => {
    const s: GameState = newGame(3, DEC21);
    const f = feastOrder(s, DEC21)!;
    expect(f.wants.bread).toBeGreaterThan(0);
    const poor = structuredClone(s);
    poor.resources.bread = 0;
    expect(sendFeast(poor, DEC21).ok).toBe(false);
    const rich = structuredClone(s);
    const cap = analyze(rich).storage;
    rich.resources.bread = cap; rich.resources.wood = cap;
    const r = sendFeast(rich, DEC21);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.reputation! - (rich.reputation ?? 0)).toBe(FEAST_REPUTATION);
    expect(r.state.festivalUntil!).toBeGreaterThan(DEC21);
    expect(r.state.midwinter?.feasts).toBe(1);
    expect(sendFeast(r.state, DEC21 + 1000).ok).toBe(false);
  });

  it("lets the Midwinter Tree go up in any season during the festival only", () => {
    const s: GameState = newGame(3, DEC21);
    // A new town starts in spring; the tree unlocks at Town Hall 1.
    expect(seasonAt(s, DEC21).season).not.toBe("winter");
    const spot = suggestSpot(s, "midwinter");
    const why = (t: number) => { const x = structuredClone(s); x.time = t; return spot ? checkPlacement(x, "midwinter", spot.x, spot.y) : "no spot"; };
    const summer = Date.UTC(2026, 6, 1);
    const out = why(summer), inFest = why(DEC21);
    expect(out ?? "").toMatch(/winter/);
    expect(inFest).toBeNull();
  });
});
