import { describe, expect, it } from "vitest";
import { VALE_CALM_MS, VALE_START, VALE_TRIP_MS, VALE_WARN_MS, advance, answerVale, awayOf, colonyLoad, foundColony, guardVale, newGame, readyForce, recallVale, resolveVale, soldiersOf, taxVale, valeOptions, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 1), HOUR = 3_600_000;
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
function town(): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = 8;
  for (const r of ["coins", "stone", "planks", "tools", "bread", "wood"] as const) s.resources[r] = 9000;
  s.army = { ready: { spear: 30, bow: 20, horse: 10 } };
  const f = ok(foundColony(s, "Ford", "weavers", T0));
  resolveVale(f, { storage: 20000 }, T0);
  Object.assign(f.colony!, { tier: 2, folk: 60, larder: 160 });
  return f;
}
const band = (s: GameState, strength = 40) => { s.vale!.band = { at: T0 + VALE_WARN_MS, strength, id: 1 }; s.vale!.next = T0 + 40 * HOUR; return s; };

describe("trouble at the settlement", () => {
  it("starts content, and sends what it always did", () => {
    const s = town(), load = colonyLoad(s, s.colony!, 0);
    expect(s.vale).toMatchObject({ mood: VALE_START, tax: "fair" });
    expect(load.coins).toBe(180);
    s.vale!.mood = 10;
    expect(colonyLoad(s, s.colony!, 0).cloth!).toBeLessThan(load.cloth!);
  });
  it("wears down under heavy taxes and warms to light ones", () => {
    const heavy = ok(taxVale(town(), "heavy", T0)), light = ok(taxVale(town(), "light", T0));
    expect(colonyLoad(heavy, heavy.colony!, 0).coins!).toBeGreaterThan(colonyLoad(light, light.colony!, 0).coins!);
    for (const s of [heavy, light]) s.vale!.next = T0 + 90 * HOUR;
    expect(advance(heavy, T0 + 12 * HOUR).vale!.mood).toBeLessThan(VALE_START - 10);
    expect(advance(light, T0 + 12 * HOUR).vale!.mood).toBeGreaterThan(VALE_START + 5);
  });
  it("has a day's peace after the founding and between bands", () => {
    let s = town(), last = T0, bands = 0;
    for (let h = 1; h <= 20 * 24; h++) {
      const before = s.vale!.band?.id;
      s = advance(s, T0 + h * HOUR);
      const b = s.vale!.band;
      if (!b || b.id === before) continue;
      expect(b.at - VALE_WARN_MS - last).toBeGreaterThanOrEqual(VALE_CALM_MS);
      last = b.at;
      bands++;
    }
    expect(bands).toBeGreaterThan(2);
  });
  it("is plundered without a guard", () => {
    const s = advance(band(town()), T0 + VALE_WARN_MS + 1);
    expect(s.lastBattle).toMatchObject({ foe: "vale", won: false });
    expect(s.colony!.folk).toBeLessThan(70);
    expect(s.vale!.mood).toBeLessThan(VALE_START);
    expect(s.vale!.band).toBeUndefined();
  });
  it("is saved by soldiers, who are away from the town until they are called home", () => {
    const before = band(town()), keep = structuredClone(before), all = soldiersOf(before);
    const sent = ok(guardVale(before, { spear: 30, bow: 20, horse: 10 }, "hold", T0));
    expect(before).toEqual(keep);
    expect(readyForce(sent)).toEqual({ spear: 0, bow: 0, horse: 0 });
    expect(soldiersOf(sent)).toBe(all);
    expect(awayOf(sent)).toBe(all);
    expect(guardVale(sent, { spear: 1, bow: 0, horse: 0 }, "hold", T0).ok).toBe(false);
    const won = advance(sent, T0 + VALE_WARN_MS + 1);
    expect(won.lastBattle).toMatchObject({ foe: "vale", won: true });
    expect(won.vale!.mood).toBeGreaterThan(VALE_START);
    const b = won.lastBattle!, dead = b.dead.spear + b.dead.bow + b.dead.horse;
    expect(soldiersOf(won)).toBe(all - dead);
    const t = T0 + VALE_WARN_MS + 5, home = advance(ok(recallVale(won, t)), t + VALE_TRIP_MS + 5 * HOUR);
    expect(home.vale!.guard).toBeUndefined();
    expect(home.vale!.coming).toBeUndefined();
    expect(readyForce(home).spear + readyForce(home).bow + readyForce(home).horse).toBe(all - dead);
  });
  it("gets no help from soldiers who come too late, and lets them turn round", () => {
    const s = band(town());
    s.vale!.band!.at = T0 + VALE_TRIP_MS / 2;
    const sent = ok(guardVale(s, { spear: 30, bow: 20, horse: 10 }, "hold", T0));
    expect(advance(sent, T0 + VALE_TRIP_MS).lastBattle!.won).toBe(false);
    expect(ok(recallVale(sent, T0 + 60_000)).vale!.coming![0].home).toBe(T0 + 120_000);
  });
  it("takes an answer, and the free one when none comes", () => {
    const s = town();
    s.vale!.ask = { kind: "taxes", which: 0, at: T0, until: T0 + HOUR };
    s.vale!.tax = "heavy";
    expect(valeOptions(s, s.vale!.ask).at(-1)!.cost).toBeUndefined();
    expect(ok(answerVale(s, 0, T0)).vale).toMatchObject({ tax: "fair", mood: VALE_START + 15 });
    const left = advance(s, T0 + HOUR + 1);
    expect(left.vale!.mood).toBe(VALE_START - 10);
    expect(left.vale!.ask).toBeUndefined();
    s.vale!.ask = { kind: "help", which: 1, at: T0, until: T0 + HOUR };
    const helped = ok(answerVale(s, 0, T0));
    expect(helped.resources.planks).toBe(s.resources.planks - 140);
    s.resources.planks = 0;
    expect(answerVale(s, 0, T0).ok).toBe(false);
    expect(answerVale(s, 7, T0).ok).toBe(false);
  });
  it("brings the same troubles whether you look often or seldom", () => {
    const end = T0 + 6 * 24 * HOUR, a = advance(town(), end);
    let b = town();
    for (let t = T0 + HOUR; t <= end; t += HOUR) b = advance(b, t);
    expect(a.vale).toEqual(b.vale);
    expect(a.vale!.n).toBeGreaterThan(8);
    expect(a.colony!.folk).toBe(b.colony!.folk);
  });
});
