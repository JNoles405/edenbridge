import { describe, expect, it } from "vitest";
import { HEIRLOOMS, HEIRLOOM_IDS, defenceOf, foundDaughterTown, heirloomChoices, heirloomDefence, heirloomMood, heirloomOutputMult, heirloomsOf, newGame, type GameState } from "./index";

const T0 = Date.UTC(2026, 6, 1);

function topTown(): GameState {
  const s = newGame(11, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = 10;
  s.name = "Oldbridge";
  return s;
}

describe("heirlooms", () => {
  it("a daughter town carries the chosen heirloom, and heirlooms add up over generations", () => {
    const r = foundDaughterTown(topTown(), 22, "Newbridge", T0, "seedchest");
    if (!r.ok) throw new Error(r.error);
    expect(heirloomsOf(r.state)).toEqual(["seedchest"]);
    expect(heirloomOutputMult(r.state, "farm")).toBeCloseTo(1.15);
    expect(heirloomOutputMult(r.state, "quarry")).toBe(1);
    expect(r.state.chronicle?.at(-1)?.text).toMatch(/seed chest/);
    expect(heirloomChoices(r.state)).not.toContain("seedchest");

    const grown: GameState = { ...r.state, buildings: r.state.buildings.map((b) => (b.type === "townhall" ? { ...b, level: 10 } : b)) };
    expect(foundDaughterTown(grown, 33, "Thirdbridge", T0, "seedchest")).toEqual({ ok: false, error: "The family already has that heirloom" });
    const r2 = foundDaughterTown(grown, 33, "Thirdbridge", T0, "sword");
    if (!r2.ok) throw new Error(r2.error);
    expect(heirloomsOf(r2.state)).toEqual(["seedchest", "sword"]);
    expect(heirloomDefence(r2.state)).toBe(15 * 1);
    expect(defenceOf(r2.state) - defenceOf({ ...r2.state, legacy: { ...r2.state.legacy!, heirlooms: [] } })).toBe(15);
  });

  it("founding without an heirloom still works, and the bell adds mood", () => {
    const r = foundDaughterTown(topTown(), 22, "Newbridge", T0);
    if (!r.ok) throw new Error(r.error);
    expect(heirloomsOf(r.state)).toEqual([]);
    expect(heirloomMood({ ...r.state, legacy: { ...r.state.legacy!, heirlooms: ["bell"] } })).toBe(3);
    expect(HEIRLOOM_IDS.every((h) => HEIRLOOMS[h].perkText.length > 0)).toBe(true);
  });
});
