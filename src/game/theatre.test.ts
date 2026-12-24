import { describe, expect, it } from "vitest";
import { BUILDINGS, PLAYS, SEASON_MS, SHOW_MS, TROUPE_FROM_MS, TROUPE_STAY_MS, advance, analyze, guestsOf, moodFactors, newGame, putOn, showCost, showMood, takingsOf, troupeAt, type BuildingType, type GameState, type PlayId } from "./index";

const T0 = Date.UTC(2026, 0, 1);
function town(level = 1): GameState {
  const s = newGame(7, T0), th = s.buildings[0], put = (type: BuildingType, x: number, y: number, extra = {}) => s.buildings.push({ id: s.nextId++, type, level: 1, x, y, ...extra });
  th.level = 6;
  const z = BUILDINGS.townhall.size;
  // A road along the front of the Town Hall, the theatre and the homes on it.
  for (let k = -12; k < z + 12; k++) put("road", th.x + k, th.y + z);
  put("theatre", th.x - 6, th.y + z + 1, { level, workers: 99 });
  for (let k = 0; k < 5; k++) put("manor", th.x + 2 * k - 1 + k, th.y + z + 1);
  for (const r of ["coins", "cloth", "planks", "books", "iron", "bread", "fish"] as const) s.resources[r] = 3000;
  return s;
}
const ok = (r: ReturnType<typeof putOn>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the theatre", () => {
  it("puts a play on, lifts the mood while it runs, then counts the takings", () => {
    const s = town(), a = analyze(s), cost = showCost(s, "miller"), take = takingsOf(s, a, "miller", T0);
    expect(take).toBe(guestsOf(s, a) * PLAYS.miller.pay);
    expect(take).toBeGreaterThan(0);
    const on = ok(putOn(s, "miller", T0));
    expect(on.resources.cloth).toBe(3000 - cost.cloth!);
    // Spring likes it: 5 + 2.
    expect(moodFactors(on, analyze(on), 1, T0).find((f) => f.label.includes("Miller"))?.value).toBe(7);
    expect(putOn(on, "fox", T0).ok).toBe(false);
    const after = advance(on, T0 + SHOW_MS);
    expect(after.theatre!.show).toBeUndefined();
    expect(after.theatre!.last).toMatchObject({ play: "miller", coins: take });
    expect(s.theatre).toBeUndefined();
  });
  it("halves a play seen within the year", () => {
    const s = ok(putOn(town(), "miller", T0));
    expect(showMood(s, "miller", T0 + SEASON_MS)).toBe(2.5);
    expect(showMood(s, "miller", T0 + 4 * SEASON_MS)).toBe(7);
    expect(takingsOf(s, { residents: 1000 }, "miller", T0 + SEASON_MS)).toBe(80);
  });
  it("needs a theatre with people in it, and the goods", () => {
    const s = town();
    expect(putOn({ ...s, buildings: s.buildings.filter((b) => b.type !== "theatre") }, "miller", T0).ok).toBe(false);
    expect(putOn({ ...s, buildings: s.buildings.map((b) => (b.type === "theatre" ? { ...b, workers: 0 } : b)) }, "miller", T0).ok).toBe(false);
    expect(putOn({ ...s, resources: { ...s.resources, cloth: 0 } }, "miller", T0).ok).toBe(false);
  });
  it("is visited by travelling players some seasons, once each", () => {
    const s = { ...town(), seasonEpoch: T0 };
    const seasons = Array.from({ length: 40 }, (_, k) => troupeAt(s, T0 + k * SEASON_MS + TROUPE_FROM_MS));
    const came = seasons.filter(Boolean).length;
    expect(came).toBeGreaterThan(14);
    expect(came).toBeLessThan(34);
    const k = seasons.findIndex(Boolean), at = T0 + k * SEASON_MS + TROUPE_FROM_MS;
    expect(troupeAt(s, at - 1)).toBeNull();
    expect(troupeAt(s, at + TROUPE_STAY_MS)).toBeNull();
    const play = seasons[k]!.play as PlayId, here = { ...s, time: at }, seen = ok(putOn(here, play, at));
    expect(troupeAt(seen, at + 1)).toBeNull();
    expect(putOn(here, play === "bear" ? "stars" : "bear", at).ok).toBe(false);
  });
});
