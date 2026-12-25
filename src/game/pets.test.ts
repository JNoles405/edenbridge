import { describe, expect, it } from "vitest";
import { BREEDS, DIG_AFTER_MS, MEAL, SEASON_MS, STRAY_AFTER_MS, adoptStray, advance, feedStray, inbox, mealFor, newScenarioTown, petHome, takeFind, takers, type GameState } from "./index";

const T = 1_700_000_000_000;
function town(seed = 12): GameState {
  const s = newScenarioTown("siege", T);
  delete s.challenge; delete s.raid;
  s.seed = seed; s.seasonEpoch = T;
  Object.assign(s.resources, { bread: 9000, fish: 9000, wood: 9000 });
  return s;
}
const ok = <R extends { ok: boolean }>(r: R) => { if (!r.ok) throw new Error((r as unknown as { error: string }).error); return (r as unknown as { state: GameState }).state; };

describe("town pets", () => {
  it("a stray turns up in the first season, eats, and is taken in under the name it is given", () => {
    for (let seed = 1; seed <= 12; seed++) {
      let s = advance(town(seed), T + STRAY_AFTER_MS);
      const x = s.pets!.stray!, meal = mealFor(x.breed), had = s.resources[meal];
      expect(s.buildings.some((b) => b.id === x.at)).toBe(true);
      expect(inbox(s).some((i) => i.id === "pets" && i.ask)).toBe(true);
      expect(adoptStray(s, takers(s)[0].id, "Moss", s.time).ok).toBe(false);
      s = ok(feedStray(s, s.time));
      expect(s.resources[meal]).toBeCloseTo(had - MEAL);
      expect(adoptStray(s, takers(s)[0].id, "<b>", s.time).ok).toBe(false);
      const home = takers(s)[1] ?? takers(s)[0];
      s = ok(adoptStray(s, home.id, "  Moss ", s.time));
      expect(s.pets).toMatchObject({ kept: [{ name: "Moss", home: home.id, breed: x.breed }] });
      expect(s.pets!.stray).toBeUndefined();
      expect(s.chronicle!.at(-1)!.text).toContain(BREEDS[x.breed].name);
      // Taken down, its family's house gives way to another.
      s.buildings = s.buildings.filter((b) => b.id !== home.id);
      expect(petHome(s, s.pets!.kept[0])).toBeTruthy();
    }
  });
  it("digs something up once a season, and holds on to it until somebody looks", () => {
    let s = ok(feedStray(advance(town(), T + STRAY_AFTER_MS), T + STRAY_AFTER_MS));
    s = ok(adoptStray(s, takers(s)[0].id, "Moss", s.time));
    s = advance(s, T + DIG_AFTER_MS);
    expect(s.pets!.kept[0].find).toBeTypeOf("number");
    const before = Object.values(s.resources).reduce((a, b) => a + b, 0), after = ok(takeFind(s, 0, s.time));
    expect(Object.values(after.resources).reduce((a, b) => a + b, 0)).toBeGreaterThan(before);
    expect(takeFind(after, 0, s.time).ok).toBe(false);
    expect(advance(after, T + SEASON_MS + DIG_AFTER_MS).pets!.kept[0].find).toBeTypeOf("number");
  });
  it("one that nobody helped moves on, watched or not", () => {
    let s = town();
    for (let t = T; t <= T + SEASON_MS + 60_000; t += 97_000) s = advance(s, t);
    s = advance(s, T + SEASON_MS + 60_000);
    expect(s.pets!.stray).toBeUndefined();
    expect(advance(town(), T + SEASON_MS + 60_000).pets).toEqual(s.pets);
    expect(advance(newScenarioTown("siege", T), T + STRAY_AFTER_MS).pets).toBeUndefined();
  });
});
