import { describe, expect, it } from "vitest";
import { BUILDINGS, FIELD_TYPES, SEASON_MS, TREAT_MOOD, TREAT_TAX, advance, analyze, migrate, moodFactors, netRates, newGame, treatTax, type Building, type BuildingType, type GameState } from "./index";

const T0 = 1_000_000_000_000;
/** A town with these buildings in a row by a road from the Town Hall, all staffed. */
function town(types: [BuildingType, number][], res: Partial<GameState["resources"]> = {}): GameState {
  const s = newGame(7, T0);
  let id = 500, x = 26;
  const y = 27;
  for (let k = 26; k < 46; k++) s.buildings.push({ id: id++, type: "road", level: 1, x: k, y: 26 });
  s.buildings.push({ id: id++, type: "house", level: 10, x: 26, y: 24, workers: 0 });
  for (const [type, level] of types) {
    const b: Building = { id: id++, type, level, x, y };
    if (BUILDINGS[type].workers) b.workers = 99;
    s.buildings.push(b);
    x += BUILDINGS[type].size;
  }
  Object.assign(s.resources, { bread: 2000, fish: 500, wood: 2000 }, res);
  return s;
}
const report = (s: GameState, type: BuildingType) => {
  const a = analyze(s);
  return a.reports.get(s.buildings.find((b) => b.type === type)!.id)!;
};

describe("orchards and bee gardens", () => {
  it("fruit follows the seasons: none in spring and winter, most in autumn", () => {
    let s = town([["orchard", 1]]);
    const got: number[] = [];
    for (let k = 0; k < 4; k++) {
      const before = s.resources.fruit;
      s = { ...s, resources: { ...s.resources, bread: 2000, wood: 2000 } };
      s = advance(s, T0 + (k + 1) * SEASON_MS);
      got.push(s.resources.fruit - before);
    }
    expect(got[0]).toBeLessThanOrEqual(0);
    expect(got[1]).toBeGreaterThan(0);
    expect(got[2]).toBeGreaterThan(got[1] * 2);
    expect(got[3]).toBeLessThanOrEqual(0);
  });

  it("bees and blossom help each other", () => {
    const alone = report(town([["orchard", 1]]), "orchard"), withBees = report(town([["orchard", 1], ["apiary", 1]]), "orchard");
    expect(withBees.bloom).toBeCloseTo(1.2);
    expect(withBees.produces.fruit! / alone.produces.fruit!).toBeCloseTo(1.2);
    expect(report(town([["apiary", 1]]), "apiary").bloom).toBe(1);
    expect(report(town([["apiary", 1], ["orchard", 1]]), "apiary").bloom).toBeCloseTo(1.1);
    expect(report(town([["orchard", 1], ["house", 1], ["house", 1], ["apiary", 1]]), "orchard").bloom).toBe(1);
  });

  it("homes enjoy treats and lose nothing without them", () => {
    const bare = town([]), sweet = town([], { fruit: 200 });
    const a = advance(bare, T0 + 3_600_000), b = advance(sweet, T0 + 3_600_000);
    expect(a.treats).toBeUndefined();
    expect(b.treats?.fruit).toBe(1);
    expect(b.resources.fruit).toBeLessThan(200);
    expect(b.resources.coins).toBeGreaterThan(a.resources.coins);
    const mood = (s: GameState) => moodFactors(s, analyze(s), 1, s.time).reduce((n, f) => n + f.value, 0);
    expect(mood(b) - mood(a)).toBeCloseTo(TREAT_MOOD);
    expect(treatTax({ fruit: 1, honey: 1 }, { fruit: 1, honey: 0.5 })).toBeCloseTo(1 + TREAT_TAX * 1.5);
    expect(treatTax({}, { fruit: 1 })).toBe(1);
  });

  it("the rates shown never promise to eat fruit the town has not got", () => {
    expect(netRates(town([])).fruit).toBe(0);
    expect(netRates(town([], { fruit: 50 })).fruit).toBeLessThan(0);
  });

  it("saves from before fruit and honey still load, and play the same online and off", () => {
    const s = town([["orchard", 2], ["apiary", 2]]);
    delete (s.resources as Partial<typeof s.resources>).fruit;
    delete (s.resources as Partial<typeof s.resources>).honey;
    const m = migrate(s);
    expect([m.resources.fruit, m.resources.honey]).toEqual([0, 0]);
    const end = T0 + 2.5 * SEASON_MS, off = advance(m, end);
    let on = m;
    for (let t = T0; t < end; t += SEASON_MS / 2) on = advance(on, t + SEASON_MS / 2);
    expect(on.resources.fruit).toBeCloseTo(off.resources.fruit, 0);
    expect(on.resources.honey).toBeCloseTo(off.resources.honey, 0);
  });

  it("orchards count as fields everywhere", () => expect(FIELD_TYPES).toContain("orchard"));
});
