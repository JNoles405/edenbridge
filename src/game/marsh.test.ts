import { describe, expect, it } from "vitest";
import { MARSH_MULT, PLOT, PLOTS, checkPlacement, drainCost, drainMarsh, landOf, marshAt, marshMult, newGame, startPlots, wetPlot, wetPlots, type GameState } from "./index";

const T0 = Date.UTC(2026, 6, 1);

/** A rich town that owns a marsh plot with room for a farm once drained (seeds tried in order). */
function marshTown(): { s: GameState; plot: number } {
  for (let seed = 1; seed < 50; seed++)
    for (let plot = 0; plot < PLOTS * PLOTS; plot++) {
      if (!marshAt(seed, plot)) continue;
      const s = newGame(seed, T0);
      s.land = [...landOf(s), plot].sort((a, b) => a - b);
      s.resources = { ...s.resources, coins: 99_999, stone: 9_999, planks: 9_999, wood: 9_999 };
      if (spot(s, plot)) return { s, plot };
    }
  throw new Error("no marsh");
}

/** A grass tile in the plot, if any (water and forest cannot be built on anyway). */
function spot(s: GameState, plot: number) {
  const px = plot % PLOTS, py = Math.floor(plot / PLOTS);
  for (let y = py * PLOT; y < py * PLOT + PLOT - 1; y++)
    for (let x = px * PLOT; x < px * PLOT + PLOT - 1; x++) {
      const why = checkPlacement({ ...s, drained: [plot] }, "farm", x, y);
      if (!why) return { x, y };
    }
  return null;
}

describe("marsh", () => {
  it("is seeded per plot, never in the first land, on about one plot in six", () => {
    let n = 0, all = 0;
    for (let seed = 1; seed <= 20; seed++)
      for (let p = 0; p < PLOTS * PLOTS; p++) {
        if (startPlots().includes(p)) { expect(marshAt(seed, p)).toBe(false); continue; }
        all++;
        if (marshAt(seed, p)) n++;
        expect(marshAt(seed, p)).toBe(marshAt(seed, p));
      }
    expect(n / all).toBeGreaterThan(0.12);
    expect(n / all).toBeLessThan(0.24);
  });

  it("blocks building until drained, then farms there yield more", () => {
    const { s, plot } = marshTown();
    const at = spot(s, plot);
    expect(at).not.toBeNull();
    if (!at) return;
    expect(wetPlot(s, plot)).toBe(true);
    expect(wetPlots(s)).toContain(plot);
    expect(checkPlacement(s, "farm", at.x, at.y)).toMatch(/Marsh/);
    const r = drainMarsh(s, plot, T0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(s.resources.coins - r.state.resources.coins).toBeCloseTo(drainCost(s).coins!, 0);
    expect(wetPlot(r.state, plot)).toBe(false);
    expect(drainMarsh(r.state, plot, T0).ok).toBe(false);
    expect(checkPlacement(r.state, "farm", at.x, at.y)).toBeNull();
    expect(marshMult(r.state, { id: 99, type: "farm", level: 1, x: at.x, y: at.y })).toBe(MARSH_MULT);
    expect(marshMult(r.state, { id: 99, type: "quarry", level: 1, x: at.x, y: at.y })).toBe(1);
    // Draining costs more each time.
    expect(drainCost(r.state).coins!).toBeGreaterThan(drainCost(s).coins!);
  });

  it("must be owned to drain, and an old save's building on marsh counts as drained", () => {
    const { s, plot } = marshTown();
    const notOwned = { ...s, land: landOf(s).filter((p) => p !== plot) };
    expect(drainMarsh(notOwned, plot, T0)).toEqual({ ok: false, error: "Buy the land before draining it" });
    const px = plot % PLOTS, py = Math.floor(plot / PLOTS);
    const old: GameState = { ...s, buildings: [...s.buildings, { id: 999, type: "farm", level: 1, x: px * PLOT, y: py * PLOT }] };
    expect(wetPlot(old, plot)).toBe(false);
    expect(marshMult(old, old.buildings.at(-1)!)).toBe(MARSH_MULT);
  });
});
