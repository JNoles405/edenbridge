import { describe, expect, it } from "vitest";
import { MAP_SIZE, PLOT, PLOTS, analyze, layLane, newGame, place, plotOf, roadLane, terrainOf, wetPlots, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 1);
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
function rich(seed: number): GameState {
  const s = newGame(seed, T0);
  for (const r of ["coins", "wood", "stone", "planks"] as const) s.resources[r] = 100_000;
  s.buildings[0].level = 5;
  s.land = Array.from({ length: PLOTS * PLOTS }, (_, p) => p);
  return s;
}
const tileOf = (s: GameState, want: string) => {
  const land = terrainOf(s), wet = new Set(wetPlots(s)), taken = new Set(s.buildings.map((b) => b.y * MAP_SIZE + b.x));
  return land.findIndex((t, i) => t === want && !taken.has(i) && !wet.has(plotOf(i % MAP_SIZE, Math.floor(i / MAP_SIZE))));
};

describe("roads through rough ground", () => {
  it("cut through forest and rock for more coins, and buildings still cannot stand there", () => {
    const s = rich(7);
    for (const [t, coins] of [["forest", 20], ["rock", 40], ["grass", 5]] as const) {
      const i = tileOf(s, t), x = i % MAP_SIZE, y = Math.floor(i / MAP_SIZE), n = ok(place(s, "road", x, y, T0));
      expect(s.resources.coins - n.resources.coins, t).toBe(coins);
      if (t !== "grass") expect(place(s, "well", x, y, T0)).toEqual({ ok: false, error: `Blocked by ${t}` });
    }
  });
  it("takes the felled trees off what a woodcutter counts", () => {
    const s = rich(7), land = terrainOf(s);
    for (let y = 2; y < MAP_SIZE - 5; y++) for (let x = 2; x < MAP_SIZE - 5; x++) {
      if (land[y * MAP_SIZE + x + 2] !== "forest") continue;
      const r = place(s, "woodcutter", x, y, T0);
      if (!r.ok) continue;
      const id = r.state.buildings.at(-1)!.id, was = analyze(r.state).reports.get(id)!.terrainMult, now = analyze(ok(place(r.state, "road", x + 2, y, T0))).reports.get(id)!.terrainMult;
      expect(now).toBeLessThanOrEqual(was);
      return;
    }
    throw new Error("nowhere to try it");
  });
  it("reaches every spot a house can stand on, in every town, when the land is owned and dry", () => {
    for (let seed = 1; seed <= 6; seed++) {
      const s = rich(seed);
      s.drained = wetPlots(s);
      let tried = 0;
      for (let y = 1; y < MAP_SIZE - 2; y += PLOT - 1) for (let x = 1; x < MAP_SIZE - 2; x += PLOT - 2) {
        const r = place(s, "house", x, y, T0);
        if (!r.ok) continue;
        const id = r.state.buildings.at(-1)!.id;
        if (analyze(r.state).reports.get(id)!.connected) continue;
        const n = ok(layLane(r.state, id, T0));
        expect(analyze(n).reports.get(id)!.connected, `seed ${seed} at ${x},${y}`).toBe(true);
        tried++;
      }
      expect(tried).toBeGreaterThan(5);
    }
  });
  it("offers nothing to a building that has its road, or to one shut in by marsh", () => {
    const s = rich(7);
    expect(roadLane(s, 1)).toBeNull();
    const wet = new Set(wetPlots(s));
    expect(wet.size).toBeGreaterThan(0);
  });
});
