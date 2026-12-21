import { describe, expect, it } from "vitest";
import { RANKS, SKILLS, advance, councilWorkMult, hoursToNextRank, newGame, rankOf, skillOf, type GameState } from "./index";

const T0 = Date.UTC(2026, 6, 1);
const H = 3_600_000;

function seated(): GameState {
  const s = newGame(5, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = 3;
  s.resources.coins = 1e6;
  s.council = { steward: "hale" };
  return s;
}

describe("councillors grow with service", () => {
  it("rank up after the hours in RANKS, each rank +1 skill in every seat, with a chronicle line", () => {
    const s = seated();
    expect(rankOf(s, "hale")).toBe(0);
    expect(hoursToNextRank(s, "hale")).toBe(RANKS[1].hours);
    const later = advance(s, T0 + (RANKS[1].hours + 0.5) * H);
    expect(rankOf(later, "hale")).toBe(1);
    expect(skillOf(later, "hale", "steward")).toBe(SKILLS.hale.steward + 1);
    expect(skillOf(later, "hale", "treasurer")).toBe(SKILLS.hale.treasurer + 1);
    expect(councilWorkMult(later)).toBeCloseTo(1 + (SKILLS.hale.steward + 1) / 100);
    expect(later.chronicle?.some((c) => /Steward Hale .* seasoned/.test(c.text))).toBe(true);
    const legend = advance(later, T0 + (RANKS[3].hours + 1) * H);
    expect(rankOf(legend, "hale")).toBe(3);
    expect(hoursToNextRank(legend, "hale")).toBeNull();
  });

  it("counts hours in a seat only, and keeps them when the seat changes", () => {
    const s = seated();
    expect(rankOf(advance({ ...s, council: {} }, T0 + 10 * H), "hale")).toBe(0);
    const served = advance(s, T0 + 5 * H);
    const moved = advance({ ...served, council: { treasurer: "hale" } }, T0 + 6 * H);
    expect(moved.councilXp?.hale).toBeCloseTo(6, 5);
    expect(rankOf(moved, "hale")).toBe(1);
  });
});
