import { describe, expect, it } from "vitest";
import { MYSTERY_AFTER_MS, SEASON_MS, SUSPECTS, THINGS, advance, askPerson, contentmentOf, interiorOf, mysteryStep, nameThief, newScenarioTown, onlyOne, searchRoom, standsFor, type GameState } from "./index";

const T = 1_700_000_000_000;
/** A town with people at work, taken out of its scenario. */
function town(seed = 12): GameState {
  const s = newScenarioTown("siege", T);
  delete s.challenge; delete s.raid;
  s.seed = seed; s.seasonEpoch = T;
  Object.assign(s.resources, { bread: 5000, fish: 5000, wood: 3000, coins: 0 });
  return s;
}
const missing = (seed?: number) => advance(town(seed), T + MYSTERY_AFTER_MS);
const ok = <R extends { ok: boolean }>(r: R) => { if (!r.ok) throw new Error((r as unknown as { error: string }).error); return (r as unknown as { state: GameState }).state; };
/** Does whatever the card says next until somebody can be named. */
function follow(s: GameState): GameState {
  for (let i = 0; i < 20; i++) {
    const step = mysteryStep(s, s.mystery!);
    if (step.do === "search") s = ok(searchRoom(s, step.building.id, s.time));
    else if (step.do === "ask") s = ok(askPerson(s, step.who, s.time));
    else return s;
  }
  throw new Error("no end to it");
}

describe("the mystery of the season", () => {
  it("doing only what the card says always leaves one person, and it was them", () => {
    const things = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) {
      const s = missing(seed), m = s.mystery!;
      expect(m, `seed ${seed}`).toBeTruthy();
      things.add(m.thing);
      expect(new Set(m.rooms).size).toBe(3);
      expect(new Set(m.cast.map((c) => c.name)).size).toBe(SUSPECTS);
      expect(m.rooms.every((id) => interiorOf(standsFor(s, id)))).toBe(true);
      expect(interiorOf(standsFor(s, m.rooms[0]))).toBe(THINGS[m.thing].room);
      const end = follow(s);
      expect(onlyOne(end.mystery!)).toBe(m.thief);
      const done = ok(nameThief(end, m.thief, end.time));
      expect(done.mystery!.over).toBe("solved");
      expect(done.resources.coins).toBeGreaterThan(end.resources.coins);
      // Every clue is needed: with one fewer, somebody else would still fit.
      for (let t = 0; t < 3; t++) expect(m.cast.filter((c, i) => i !== m.thief && c.traits.every((v, j) => j === t || v === m.cast[m.thief].traits[j])).length).toBeGreaterThan(0);
    }
    expect(things.size).toBeGreaterThan(2);
  });
  it("two wrong names and it goes cold, and people mind", () => {
    let s = follow(missing());
    for (let i = 0; i < SUSPECTS; i++) s = ok(askPerson(s, i, s.time));
    const mood = contentmentOf(s), innocent = [0, 1, 2, 3, 4].filter((i) => i !== s.mystery!.thief);
    s = ok(nameThief(s, innocent[0], s.time));
    expect(contentmentOf(s)).toBeLessThan(mood);
    expect(nameThief(s, innocent[0], s.time).ok).toBe(false);
    s = ok(nameThief(s, innocent[1], s.time));
    expect(s.mystery!.over).toBe("cold");
    expect(nameThief(s, s.mystery!.thief, s.time).ok).toBe(false);
  });
  it("keeps to its order: the room first, and nobody named unheard", () => {
    const s = missing(), m = s.mystery!;
    expect(askPerson(s, 0, s.time).ok).toBe(false);
    expect(searchRoom(s, m.rooms[1], s.time).ok).toBe(false);
    expect(nameThief(ok(searchRoom(s, m.rooms[0], s.time)), 0, s.time)).toMatchObject({ ok: false, error: expect.stringContaining("first") });
  });
  it("goes on if the building is pulled down, and is let go with the season", () => {
    const s = missing(), m = s.mystery!;
    s.buildings = s.buildings.filter((b) => b.type === "townhall" || !m.rooms.includes(b.id));
    expect(onlyOne(follow(s).mystery!)).toBe(m.thief);
    const later = advance(missing(), T + SEASON_MS + 1000);
    expect(later.mystery).toBeUndefined();
    const next = advance(later, T + SEASON_MS + MYSTERY_AFTER_MS + 1000);
    if (next.mystery) expect(next.mystery.thing).not.toBe(m.thing);
  });
  it("is the same whether the town was watched or not, and never comes to a scenario", () => {
    let s = town();
    for (let t = T; t <= T + 1_200_000; t += 13_000) s = advance(s, t);
    expect(advance(s, T + 1_200_000).mystery?.cast).toEqual(advance(town(), T + 1_200_000).mystery?.cast);
    expect(advance(newScenarioTown("siege", T), T + 1_200_000).mystery).toBeUndefined();
  });
});
