import { describe, expect, it } from "vitest";
import { advance, analyze, newGame, netRates, type Building, type GameState } from "./index";
import { BACKING_FAVOUR, backBlocker, backFaction, backingCost, factionFavour, frontRunner, mayorTaxMult, mayorWorkMult, resolveElection, yearOf } from "./factions";
import { SEASON_MS } from "./config";
import { CENTER } from "./terrain";
import { outputMult } from "./mood";

const T0 = Date.UTC(2026, 0, 5, 8);
const YEAR = 4 * SEASON_MS;

function town(th = 3, extra: Building[] = []): GameState {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.resources.coins = 10_000;
  let id = s.nextId;
  for (const b of extra) s.buildings.push({ ...b, id: id++ });
  s.nextId = id;
  return s;
}
const farms: Building[] = [0, 1, 2].map((i) => ({ id: 0, type: "farm", level: 1, x: CENTER + 6, y: CENTER - 6 + i * 3, workers: 4 }));

describe("factions and elections", () => {
  it("read favour from the town: a farming town favours the farmers", () => {
    const s = town(3, farms);
    const f = factionFavour(s, analyze(s), T0);
    expect(f.farmers.favour).toBeGreaterThan(f.guilds.favour);
    expect(frontRunner(s, analyze(s), T0)).toBe("farmers");
    const hungry = { ...s, resources: { ...s.resources, bread: 0, fish: 0 } };
    expect(factionFavour(hungry, analyze(hungry), T0).farmers.wants).toMatch(/larder/);
  });

  it("let the town back one faction a year, for coins", () => {
    const s = town(3, farms);
    expect(backBlocker(town(2), "merchants", T0)).toMatch(/Town Hall 3/);
    const r = backFaction(s, "merchants", T0);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.resources.coins).toBe(s.resources.coins - backingCost(3));
    const before = factionFavour(s, analyze(s), T0).merchants.favour;
    expect(factionFavour(r.state, analyze(r.state), T0).merchants.favour).toBe(Math.min(100, before + BACKING_FAVOUR));
    expect(backFaction(r.state, "guilds", T0 + 1000)).toEqual({ ok: false, error: "You already backed the merchants this year" });
    expect(backBlocker(r.state, "guilds", T0 + YEAR)).toBeNull();
  });

  it("elect a mayor when the year turns, from Town Hall 3 only", () => {
    const s = town(3, farms);
    const t = structuredClone(s);
    resolveElection(t, T0, T0 + 60_000);
    expect(t.mayor).toBeUndefined();
    resolveElection(t, T0, T0 + YEAR + 1000);
    expect(t.mayor).toEqual({ faction: "farmers", year: yearOf(t, T0 + YEAR + 1000) });
    expect(t.chronicle?.at(-1)?.text).toMatch(/new mayor from the farmers/);
    const small = town(2, farms);
    resolveElection(small, T0, T0 + YEAR + 1000);
    expect(small.mayor).toBeUndefined();
  });

  it("a backing can swing the vote, and is used up by it", () => {
    let s = town(3, farms);
    const f = factionFavour(s, analyze(s), T0);
    // Back whichever is second if the gap is small enough to close.
    if (f.farmers.favour - f.guilds.favour < BACKING_FAVOUR) {
      const r = backFaction(s, "guilds", T0);
      if (!r.ok) throw new Error(r.error);
      s = r.state;
      const a = advance(s, T0 + YEAR + 1000);
      expect(a.mayor?.faction).toBe("guilds");
      expect(a.backing).toBeUndefined();
    } else {
      expect(f.farmers.favour - f.guilds.favour).toBeGreaterThanOrEqual(BACKING_FAVOUR);
    }
  });

  it("the mayor's bonus and quirk reach output and taxes", () => {
    const s = town(3, farms);
    expect(mayorWorkMult(s, "farm")).toBe(1);
    const farmerMayor = { ...s, mayor: { faction: "farmers" as const, year: 2 } };
    expect(mayorWorkMult(farmerMayor, "farm")).toBeCloseTo(1.1);
    expect(mayorWorkMult(farmerMayor, "sawmill")).toBeCloseTo(0.95);
    expect(mayorTaxMult(farmerMayor)).toBe(1);
    const farm = s.buildings.find((b) => b.type === "farm")!;
    expect(outputMult(farmerMayor, farm) / outputMult(s, farm)).toBeCloseTo(1.1);
    const homes = town(3, [...farms, { id: 0, type: "house", level: 1, x: CENTER, y: CENTER - 3 }, { id: 0, type: "house", level: 1, x: CENTER + 2, y: CENTER - 3 }]);
    expect(netRates({ ...homes, mayor: { faction: "merchants", year: 2 } }).coins).toBeGreaterThan(netRates(homes).coins);
    const merchants = { ...s, mayor: { faction: "merchants" as const, year: 2 } };
    expect(mayorTaxMult(merchants)).toBeCloseTo(1.1);
    expect(mayorWorkMult(merchants, "fishery")).toBeCloseTo(0.95);
    expect(mayorTaxMult({ ...s, mayor: { faction: "guilds", year: 2 } })).toBeCloseTo(0.95);
  });
});
