import { describe, expect, it } from "vitest";
import { MYSTERY_AFTER_MS, SEASON_MS, SUSPECTS, THINGS, advance, askPerson, contentmentOf, interiorOf, mysteryStep, nameThief, newScenarioTown, onlyOne, searchRoom, FEATHERS, claim, judge, known, remarkBy, type Mystery, standsFor, type GameState } from "./index";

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
  /** A bigger town that has solved `n` cases. */
  const later = (seed: number, n: number, feathers = 0) => { const s = town(seed); s.solved = n; if (feathers) s.magpie = { feathers }; s.buildings.find((b) => b.type === "townhall")!.level = 6; return advance(s, T + MYSTERY_AFTER_MS); };
  const all = (pick: (m: Mystery) => boolean, n = 5) => Array.from({ length: 40 }, (_, i) => later(i + 1, n)).filter((s) => s.mystery && pick(s.mystery));

  it("a liar fits nothing they say, and one word from somebody else gives them away, and only them", () => {
    const list = all((m) => m.lie !== undefined);
    expect(list.length).toBeGreaterThan(8);
    for (const s of list) {
      const m = follow(s).mystery!, k = known(m);
      // By their own word, nobody did it.
      expect(m.cast.some((_, i) => k.every((v, t) => v === claim(m, i, t)))).toBe(false);
      const caught = m.cast.map((_, j) => remarkBy(m, j)!).filter((r) => m.cast[r.of].traits[r.t] !== claim(m, r.of, r.t));
      expect(caught.map((r) => r.of)).toEqual([m.thief]);
      expect(new Set(m.cast.map((_, j) => remarkBy(m, j)!.of)).size).toBe(SUSPECTS);
      expect(m.cast.every((_, j) => remarkBy(m, j)!.of !== j)).toBe(true);
      expect(onlyOne(m)).toBe(m.thief);
    }
  });
  it("two who did it together are the only two that fit, every clue is needed, and both must be named", () => {
    const list = all((m) => m.partner !== undefined);
    expect(list.length).toBeGreaterThan(8);
    for (const s0 of list) {
      let s = follow(s0);
      const m = s.mystery!, k = known(m), fit = (skip: number) => m.cast.map((_, i) => i).filter((i) => k.every((v, t) => t === skip || v === null || v === m.cast[i].traits[t]));
      expect(fit(-1).sort()).toEqual([m.thief, m.partner!].sort());
      for (const t of [1, 2]) expect(fit(m.order[t]).length).toBeGreaterThan(2);
      expect(m.cast[m.thief].traits[m.order[0]]).not.toBe(m.cast[m.partner!].traits[m.order[0]]);
      const coins = s.resources.coins;
      s = ok(nameThief(s, m.partner!, s.time));
      expect(s.mystery!.over).toBeUndefined();
      expect(s.resources.coins).toBe(coins);
      expect(nameThief(s, m.partner!, s.time).ok).toBe(false);
      expect(onlyOne(s.mystery!)).toBe(m.thief);
      s = ok(nameThief(s, m.thief, s.time));
      expect(s.mystery!.over).toBe("solved");
      expect(s.chronicle!.at(-1)!.text).toContain(` and ${m.cast[m.partner!].name} `);
    }
  });
  it("feathers lead to the Magpie, who is caught once and judged once", () => {
    let s = later(3, 0);
    for (let i = 0; i < 30 && !s.magpie?.caught; i++) {
      const feathers = s.magpie?.feathers ?? 0, m = s.mystery!;
      expect(!!m.big).toBe(feathers === FEATHERS);
      s = follow(s);
      if (m.partner !== undefined) s = ok(nameThief(s, m.partner, s.time));
      s = ok(nameThief(s, m.thief, s.time));
      if (m.big) break;
      expect(s.magpie!.feathers).toBe(feathers + 1);
      Object.assign(s.resources, { bread: 90000, fish: 90000, wood: 90000 });
      const next = m.season + SEASON_MS + MYSTERY_AFTER_MS;
      s = advance(s, next);
    }
    expect(s.magpie!.caught).toBe(s.mystery!.cast[s.mystery!.thief].name);
    const coins = s.resources.coins, fined = ok(judge(s, false, s.time));
    expect(fined.resources.coins).toBeGreaterThan(coins);
    expect(judge(fined, true, s.time).ok).toBe(false);
    expect(contentmentOf(ok(judge(s, true, s.time)))).toBeGreaterThanOrEqual(contentmentOf(s));
  });
});
