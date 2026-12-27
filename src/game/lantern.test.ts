import { describe, expect, it } from "vitest";
import { BELLS, GUESTS_A_BELL, LANTERNS_A_DAY, NIGHT_DAY_MS, analyze, eveningOf, happy, holdLanterns, lanternBlocker, lanternTime, lanternsLeft, moodFactors, newGame, takings, talkOf, type GameState, type Resource } from "@/game";

const T0 = 1_760_000_000_000;
const must = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
const GOODS: Resource[] = ["wood", "stone", "grain"], flat = (n: number) => Array.from({ length: BELLS * 3 }, () => n);
function town(seed = 7) {
  const s = structuredClone(newGame(seed, T0));
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  for (const r of [...GOODS, "planks", "bread"] as Resource[]) s.resources[r] = 400;
  const e = lanternTime(s, T0), t = (e.open ? lanternTime(s, e.at + 1).at : e.at) + 1000;
  s.time = t; // Straight to the evening: the days between are not the matter here.
  return { s, t, night: lanternTime(s, t).night };
}

describe("the lantern market", () => {
  it("opens every other evening, and not in the first Town Halls", () => {
    const { s, t, night } = town();
    expect(lanternTime(s, t).open).toBe(true);
    const shut = lanternTime(s, lanternTime(s, t).at + 1);
    expect(shut.open).toBe(false);
    expect(shut.night).toBe(night + 2);
    expect(shut.at - t).toBeLessThanOrEqual(2 * NIGHT_DAY_MS);
    s.buildings.find((b) => b.type === "townhall")!.level = 2;
    expect(lanternBlocker(s, night, t)).toMatch(/Town Hall 3/);
  });

  it("sells to those who like the price, and no more than the stores hold", () => {
    const { s, night } = town(), at = (n: number) => happy(eveningOf(s, night, GOODS, flat(n)));
    expect(eveningOf(s, night, GOODS, flat(0))).toHaveLength(BELLS * GUESTS_A_BELL);
    expect(at(0)).toBeGreaterThan(17);
    expect(at(5)).toBe(0);
    for (let n = 1; n < 6; n++) expect(at(n)).toBeLessThanOrEqual(at(n - 1));
    const poor = { ...s, resources: { ...s.resources, wood: 3 } }, guests = eveningOf(poor, night, GOODS, flat(0));
    expect(guests.filter((g) => g.good === "wood").reduce((n, g) => n + g.amount, 0)).toBe(3);
    expect(guests.some((g) => g.said === "gone")).toBe(true);
  });

  it("pays more for what people talk of, so the right price is worth finding", () => {
    // Over many towns: a thing on every tongue sells dear, and another does not.
    let hot = 0, cold = 0;
    for (let seed = 1; seed < 40; seed++) {
      const { s, night } = town(seed), talk = talkOf(s, night), rest = (["wood", "stone", "grain", "planks", "bread"] as Resource[]).filter((r) => !talk.includes(r));
      expect(talk).toHaveLength(3);
      for (const g of eveningOf(s, night, [talk[0], rest[0], rest[1]], flat(3))) if (g.coins) { if (g.good === talk[0]) hot++; else cold++; }
    }
    expect(hot).toBeGreaterThan(cold * 2);
  });

  it("takes the goods, pays the coins, and is held once an evening and three times a day", () => {
    const { s, t, night } = town(), guests = eveningOf(s, night, GOODS, flat(1)), after = must(holdLanterns(s, night, GOODS, flat(1), t));
    expect(after.resources.coins - s.resources.coins).toBe(takings(guests));
    expect(s.resources.wood - after.resources.wood).toBe(guests.filter((g) => g.good === "wood").reduce((n, g) => n + g.amount, 0));
    expect(holdLanterns(after, night, GOODS, flat(1), t).ok).toBe(false);
    expect(lanternsLeft(after, t)).toBe(LANTERNS_A_DAY - 1);
    after.lanterns = { ...after.lanterns!, plays: LANTERNS_A_DAY, night: night - 2 };
    expect(lanternBlocker(after, night, t)).toMatch(/enough/);
  });

  it("leaves a cheerful town after a good evening", () => {
    const { s, t, night } = town(), good = must(holdLanterns(s, night, GOODS, flat(0), t)), has = (x: GameState) => moodFactors(x, analyze(x), 1, x.time).some((f) => f.label === "A good lantern market");
    expect(has(good)).toBe(true);
    expect(has(must(holdLanterns(s, night, GOODS, flat(5), t)))).toBe(false);
  });

  it("refuses the wrong wares, the wrong prices and the wrong night", () => {
    const { s, t, night } = town();
    expect(holdLanterns(s, night, ["wood", "wood", "stone"], flat(1), t).ok).toBe(false);
    expect(holdLanterns(s, night, ["coins", "wood", "stone"], flat(1), t).ok).toBe(false);
    expect(holdLanterns(s, night, GOODS, [1, 2, 3], t).ok).toBe(false);
    expect(holdLanterns(s, night - 2, GOODS, flat(1), t).ok).toBe(false);
  });
});
