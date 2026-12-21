import { describe, expect, it } from "vitest";
import { advance, newGame, type Building, type GameState } from "./index";
import { COME_OF_AGE, LIFESPAN, YEAR_MS, comingOfAge, homeWants, householdOf, memberRole, resolveFamilies, yearsAt } from "./families";
import { analyze } from "./sim";
import { CENTER } from "./terrain";

const T0 = Date.UTC(2026, 0, 5, 8);

function town(extra: Building[] = []): GameState {
  const s = newGame(7, T0);
  let id = s.nextId;
  const homes: Building[] = [
    { id: id++, type: "house", level: 1, x: CENTER, y: CENTER - 3 },
    { id: id++, type: "house", level: 3, x: CENTER + 2, y: CENTER - 3 },
  ];
  return { ...s, buildings: [...s.buildings, ...homes, ...extra.map((b) => ({ ...b, id: id++ }))], nextId: id };
}

describe("families", () => {
  it("are the same every time for the same town, and differ between homes", () => {
    const s = town(), [a, b] = s.buildings.filter((x) => x.type === "house");
    expect(householdOf(s, a, T0)).toEqual(householdOf(structuredClone(s), a, T0));
    expect(householdOf(s, a, T0).members.map((m) => m.name)).not.toEqual(householdOf(s, b, T0).members.map((m) => m.name));
    const h = householdOf(s, a, T0);
    expect(h.members).toHaveLength(6);
    expect(h.members[0].stage).toBe("worker");
    expect(h.surname).toMatch(/^[A-Z][a-z]+$/);
  });

  it("show bigger homes' extra people as lodgers", () => {
    const s = town(), big = s.buildings.filter((x) => x.type === "house")[1];
    const h = householdOf(s, big, T0);
    expect(h.members).toHaveLength(6);
    expect(h.lodgers).toBeGreaterThan(0);
  });

  it("age a year every four seasons, and pass a slot to a newborn after a lifetime", () => {
    const s = town(), home = s.buildings.filter((x) => x.type === "house")[0];
    const now = householdOf(s, home, T0).members[0];
    const later = householdOf(s, home, T0 + 3 * YEAR_MS).members[0];
    expect(later.age).toBe((now.age + 3) % LIFESPAN);
    const gone = householdOf(s, home, T0 + (LIFESPAN - now.age) * YEAR_MS).members[0];
    expect(gone.age).toBe(0);
    expect(gone.generation).toBe(now.generation + 1);
    expect(yearsAt(s, T0 + YEAR_MS * 2.5)).toBeCloseTo(2.5);
  });

  it("find the children who come of age in a span of years, each exactly once", () => {
    const s = town();
    const all = comingOfAge(s, 0, LIFESPAN);
    // Each of the 12 named slots turns 16 exactly once in any 72 years.
    expect(all).toHaveLength(12);
    const split = [...comingOfAge(s, 0, 30), ...comingOfAge(s, 30, LIFESPAN)];
    expect(split.map((x) => x.name).sort()).toEqual(all.map((x) => x.name).sort());
    expect(comingOfAge(s, 5, 5)).toEqual([]);
  });

  it("with a school, young people coming of age join the trades skilled; without, they do not", () => {
    const school: Building = { id: 0, type: "school", level: 1, x: CENTER - 6, y: CENTER };
    const farm: Building = { id: 0, type: "farm", level: 1, x: CENTER + 6, y: CENTER };
    const s = town([school, farm]);
    const years = 20, grown = comingOfAge(s, 0, years).length;
    expect(grown).toBeGreaterThan(0);
    const t = structuredClone(s);
    resolveFamilies(t, T0, T0 + years * YEAR_MS);
    const skilled = Object.values(t.school?.skilled ?? {}).reduce((n, v) => n + (v ?? 0), 0);
    expect(skilled).toBe(Math.min(grown, 4)); // a level-1 farm has 4 jobs to fill
    expect(t.chronicle?.at(-1)?.text).toMatch(/came of age this year/);
    const without = town([farm]);
    resolveFamilies(without, T0, T0 + years * YEAR_MS);
    expect(without.school).toBeUndefined();
    expect(without.chronicle?.at(-1)?.text).toMatch(/With a school/);
  });

  it("run inside advance, and only when a year turns", () => {
    const s = town();
    const a = advance(s, T0 + 60_000);
    expect(a.chronicle?.some((e) => /came of age/.test(e.text)) ?? false).toBe(false);
    const turns = comingOfAge(s, 0, 1).length;
    const b = advance(s, T0 + YEAR_MS + 1000);
    expect(b.chronicle?.some((e) => /came of age/.test(e.text)) ?? false).toBe(turns > 0);
  });

  it("say what a home wants, most pressing first, and what each member does", () => {
    const s = town(), home = s.buildings.filter((x) => x.type === "house")[0], a = analyze(s);
    const hungry = { ...s, resources: { ...s.resources, bread: 0, fish: 0 } };
    expect(homeWants(hungry, analyze(hungry), home, T0)).toMatch(/^Food/);
    expect(typeof homeWants(s, a, home, T0)).toBe("string");
    const m = householdOf(s, home, T0).members;
    for (const [j, x] of m.entries()) expect(memberRole(s, home, x, j)).toMatch(x.stage === "elder" ? /retired/ : x.stage === "child" ? /little one|helps at home|at school/ : /works in|looking for work/);
    expect(COME_OF_AGE).toBeLessThan(LIFESPAN);
  });
});
