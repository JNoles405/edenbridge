import { describe, expect, it } from "vitest";
import {
  BUILDINGS, MARKETS, PREP_ORDER, RACE_AFTER, SEASON_MS, advance, analyze, haulMult, horseForm, neighbourTowns, nextRace, prepareRace,
  raceField, raceOdds, raceProgress, sendCaravan, tripMult, tripTime, type Building, type BuildingType, type GameState, newGame,
} from "./index";

const T0 = 1_000_000_000_000;
const RACE = T0 + SEASON_MS + RACE_AFTER;
function town(types: [BuildingType, number][], res: Partial<GameState["resources"]> = {}, seed = 7): GameState {
  const s = newGame(seed, T0);
  let id = 500, x = 26;
  for (let k = 26; k < 46; k++) s.buildings.push({ id: id++, type: "road", level: 1, x: k, y: 26 });
  s.buildings.push({ id: id++, type: "house", level: 10, x: 26, y: 24 });
  s.buildings[0].level = 5;
  for (const [type, level] of types) {
    const b: Building = { id: id++, type, level, x, y: 27 };
    if (BUILDINGS[type].workers) b.workers = Math.round(BUILDINGS[type].workers * (1 + (level - 1) * 0.6));
    s.buildings.push(b);
    x += BUILDINGS[type].size;
  }
  Object.assign(s.resources, { coins: 50_000, bread: 900, fish: 900, wood: 900, grain: 900, iron: 100, fruit: 100 }, res);
  return s;
}
const ok = (r: ReturnType<typeof prepareRace>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("stables", () => {
  it("haul raw goods and shorten caravans, only with grain and grooms", () => {
    const s = town([["stables", 1], ["tradepost", 1], ["farm", 1]]), a = analyze(s);
    expect(a.horses).toBe(1);
    const farm = (g: GameState) => { const an = analyze(g); return an.reports.get(g.buildings.find((b) => b.type === "farm")!.id)!; };
    expect(farm(s).haul).toBeCloseTo(haulMult(1));
    expect(farm(s).produces.grain! / farm(town([["tradepost", 1], ["house", 1], ["farm", 1]])).produces.grain!).toBeGreaterThan(1);
    expect(analyze({ ...s, resources: { ...s.resources, grain: 0 } }).horses).toBe(0);
    expect(analyze({ ...s, buildings: s.buildings.map((b) => (b.type === "stables" ? { ...b, workers: 0 } : b)) }).horses).toBe(0);
    const sent = sendCaravan(s, 1, "wood", 50, false, T0);
    if (!sent.ok) throw new Error(sent.error);
    expect(sent.state.caravans![0].returns - T0).toBe(tripTime(MARKETS[0], 1));
    expect(tripTime(MARKETS[0], 1)).toBeLessThan(MARKETS[0].tripMs);
    expect(tripMult(10)).toBeCloseTo(0.625);
    expect(tripMult(0)).toBe(1);
  });

  it("the race is run once a year at midsummer, away or not", () => {
    const s = town([["stables", 3]]);
    expect(nextRace(s, T0)).toEqual({ at: RACE, year: 1 });
    expect(nextRace(s, RACE).year).toBe(2);
    const away = advance(s, RACE + 60_000);
    let here = s;
    for (let t = T0; t < RACE + 60_000; t += 10 * 60_000) here = advance(here, Math.min(RACE + 60_000, t + 10 * 60_000));
    expect(away.lastRace).toMatchObject({ year: 1, at: RACE });
    expect(here.lastRace).toEqual(away.lastRace);
    expect(away.lastRace!.runners).toHaveLength(4);
    expect(away.racing!.runs).toBe(1);
    // A town without stables is not told about it.
    expect(advance(town([]), RACE + 60_000).lastRace).toBeUndefined();
  });

  it("preparations cost goods, count once, and are used up by the race", () => {
    let s = town([["stables", 1]]);
    const before = horseForm(s, 1, 1);
    for (const p of PREP_ORDER) s = ok(prepareRace(s, p, T0));
    expect(horseForm(s, 1, 1)).toBeGreaterThan(before + 15);
    expect(raceOdds(s, 1, 1)).toBeGreaterThan(raceOdds(town([["stables", 1]]), 1, 1));
    expect(prepareRace(s, "oats", T0).ok).toBe(false);
    expect(prepareRace(town([]), "oats", T0).ok).toBe(false);
    const after = advance(s, RACE + 1000);
    expect(prepareRace({ ...after, resources: { ...s.resources, grain: 900, fruit: 100 } }, "oats", RACE + 1000).ok).toBe(true);
  });

  it("is a fair race: prepared horses usually win, bare ones sometimes", () => {
    let bare = 0, ready = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const s = { ...town([], {}, 7), seed };
      const wins = (g: GameState) => { const f = raceField(g, 1, 1); return f.every((r) => r.ours || r.score < f[0].score); };
      if (wins(s)) bare++;
      if (wins({ ...s, racing: { year: 1, preps: PREP_ORDER, runs: 0, wins: 0 } })) ready++;
    }
    expect(bare).toBeGreaterThan(4);
    expect(bare).toBeLessThan(80);
    expect(ready).toBeGreaterThan(110);
  });

  it("the running of it ends in the right order", () => {
    const r = advance(town([["stables", 1]]), RACE + 1000).lastRace!;
    expect(new Set(r.runners.map((x) => x.name)).size).toBe(4);
    expect(r.runners.filter((x) => !x.ours).map((x) => x.name).sort()).toEqual(neighbourTowns(7).map((n) => n.name).sort());
    for (const u of [0.9, 1]) {
      const at = raceProgress(r, u);
      for (let i = 1; i < 4; i++) expect(at[i]).toBeLessThan(at[i - 1]);
    }
    expect(raceProgress(r, 0).every((x) => Math.abs(x) < 0.01)).toBe(true);
  });
});
