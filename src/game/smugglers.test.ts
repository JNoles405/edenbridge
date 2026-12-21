import { describe, expect, it } from "vitest";
import { advance, newGame, type GameState } from "./index";
import { CATCH_BASE, CATCH_STEP, CAUGHT_REPUTATION, NIGHT_DAY_MS, NIGHT_FROM, buySmuggled, catchChance, isNight, nightEdge, nightIndex, nightLots, smuggleBlocker } from "./smugglers";

/** A time on day `d` at day-phase `p` (the same offset the sky uses). */
const at = (d: number, p: number) => (d + p - 0.18) * NIGHT_DAY_MS;
const NIGHT = at(20000, 0.8), NOON = at(20000, 0.5);

function town(th = 2): GameState {
  const s = newGame(7, NOON - 60_000);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.resources.coins = 10_000;
  s.reputation = 10;
  return s;
}

describe("the smuggler's night market", () => {
  it("is open at night only, and knows when it opens and closes", () => {
    expect(isNight(NIGHT)).toBe(true);
    expect(isNight(NOON)).toBe(false);
    const e = nightEdge(NOON);
    expect(e.open).toBe(false);
    expect(e.at).toBeCloseTo(at(20000, NIGHT_FROM), -2);
    const n = nightEdge(NIGHT);
    expect(n.open).toBe(true);
    expect(isNight(n.at - 1000)).toBe(true);
    expect(isNight(n.at + 1000)).toBe(false);
    expect(nightIndex(NIGHT)).toBe(nightIndex(at(20000, 0.95)));
    expect(nightIndex(at(20001, 0.8))).toBe(nightIndex(NIGHT) + 1);
  });

  it("offers three different lots a night, cheap, the same for everyone with that seed", () => {
    const s = town();
    const lots = nightLots(s, NIGHT);
    expect(lots).toHaveLength(3);
    expect(new Set(lots.map((l) => l.res)).size).toBe(3);
    expect(nightLots(structuredClone(s), NIGHT)).toEqual(lots);
    for (const l of lots) expect(l.price).toBeGreaterThan(0);
  });

  it("is closed by day and below Town Hall 2", () => {
    expect(smuggleBlocker(town(), 0, NOON)).toMatch(/after dark/);
    expect(smuggleBlocker(town(1), 0, NIGHT)).toMatch(/Town Hall 2/);
  });

  it("sells each lot once a night; a caught deal loses the goods and reputation, a clean one delivers", () => {
    let s = town();
    let caught = 0, clean = 0;
    // Over many nights, buy all three lots and count the outcomes.
    for (let d = 0; d < 60; d++) {
      const t = at(20000 + d, 0.8);
      for (let i = 0; i < 3; i++) {
        const before = s;
        const lot = nightLots(before, t)[i];
        const r = buySmuggled(before, i, t);
        if (!r.ok) throw new Error(r.error);
        s = r.state;
        expect(s.resources.coins).toBeCloseTo(advance(before, t).resources.coins - lot.price, 0);
        if (s.lastSmuggle!.caught) {
          caught++;
          expect(s.reputation).toBe(Math.max(0, (before.reputation ?? 0) - CAUGHT_REPUTATION));
        } else {
          clean++;
          expect(s.resources[lot.res]).toBeGreaterThan(before.resources[lot.res]);
        }
        s.reputation = 10;
        s.resources.coins = 10_000;
        for (const r of ["planks", "stone", "tools", "cloth", "ale", "iron", "glass", "books", "wool", "bread"] as const) s.resources[r] = 0;
      }
      expect(smuggleBlocker(s, 0, t)).toBe("Already bought tonight");
    }
    // Odds rise 12%, 20%, 28%: about 20% caught over 180 deals.
    expect(caught / (caught + clean)).toBeGreaterThan(0.1);
    expect(caught / (caught + clean)).toBeLessThan(0.32);
  });

  it("raises the odds with each deal struck the same night", () => {
    const s = town();
    expect(catchChance(s, NIGHT)).toBeCloseTo(CATCH_BASE);
    const r = buySmuggled(s, 0, NIGHT);
    if (!r.ok) throw new Error(r.error);
    expect(catchChance(r.state, NIGHT)).toBeCloseTo(CATCH_BASE + CATCH_STEP);
    expect(catchChance(r.state, at(20001, 0.8))).toBeCloseTo(CATCH_BASE);
  });
});
