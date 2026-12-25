// Land: the map is split into PLOT×PLOT tile plots. A new town owns the middle
// ones; the rest are bought one at a time, each next to land already owned,
// at a price that rises with every purchase. How many may be bought is capped
// by the Town Hall's level. Saves from before land existed own the middle plots
// plus every plot a building stands on. Pure.

import { BUILDINGS, MAP_SIZE, type ResourceBag } from "./config";
import type { Building, GameState } from "./sim";

export const PLOT = 6;
export const PLOTS = MAP_SIZE / PLOT;
/** The first and last plot row/column a new town owns. */
export const START_LO = 2, START_HI = 5;
/** Plots that may be bought per Town Hall level. */
export const PLOTS_PER_LEVEL = 3;

export const plotOf = (x: number, y: number) => Math.floor(y / PLOT) * PLOTS + Math.floor(x / PLOT);
export const plotXY = (p: number) => ({ px: p % PLOTS, py: Math.floor(p / PLOTS) });

export function startPlots(): number[] {
  const out: number[] = [];
  for (let py = START_LO; py <= START_HI; py++) for (let px = START_LO; px <= START_HI; px++) out.push(py * PLOTS + px);
  return out;
}
const START_COUNT = (START_HI - START_LO + 1) ** 2;

/** The plots the town owns (sorted). */
export function landOf(s: Pick<GameState, "land" | "buildings">): number[] {
  if (s.land) return s.land;
  const own = new Set(startPlots());
  for (const b of s.buildings as Building[]) {
    const n = BUILDINGS[b.type].size;
    for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) own.add(plotOf(b.x + dx, b.y + dy));
  }
  return [...own].sort((a, b) => a - b);
}

/** Plots bought so far (old saves' extra plots count too). */
export const plotsBought = (s: Pick<GameState, "land" | "buildings">) => Math.max(0, landOf(s).length - START_COUNT);

/** The price climbs steeply for this many plots, then gently: at 1.45 all the way the thirtieth plot, which a level 10 hall allows, asked for 28 million coins. */
const LAND_KNEE = 6;
const landClimb = (n: number, steep: number, gentle: number) => steep ** Math.min(n, LAND_KNEE) * gentle ** Math.max(0, n - LAND_KNEE);
/** The price of the next plot. */
export function landCost(s: Pick<GameState, "land" | "buildings">): ResourceBag {
  const n = plotsBought(s);
  const r10 = (v: number) => Math.round(v / 10) * 10;
  return { coins: r10(600 * landClimb(n, 1.45, 1.13)), stone: r10(150 * landClimb(n, 1.3, 1.09)), planks: r10(80 * landClimb(n, 1.3, 1.09)) };
}

/** Plots that can be bought now: not owned, sharing an edge with owned land. */
export function buyablePlots(s: Pick<GameState, "land" | "buildings">): number[] {
  const own = new Set(landOf(s));
  const out: number[] = [];
  for (let p = 0; p < PLOTS * PLOTS; p++) {
    if (own.has(p)) continue;
    const { px, py } = plotXY(p);
    const near = [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]].some(([x, y]) => x >= 0 && y >= 0 && x < PLOTS && y < PLOTS && own.has(y * PLOTS + x));
    if (near) out.push(p);
  }
  return out;
}

/** Why a plot cannot be bought (cost aside), or null. */
export function landBlocker(s: Pick<GameState, "land" | "buildings">, thLevel: number, plot: number): string | null {
  if (!Number.isInteger(plot) || plot < 0 || plot >= PLOTS * PLOTS) return "No such plot";
  if (landOf(s).includes(plot)) return "You already own that land";
  if (!buyablePlots(s).includes(plot)) return "Buy land next to land you own";
  if (plotsBought(s) >= thLevel * PLOTS_PER_LEVEL) return `Raise the Town Hall to buy more land (${PLOTS_PER_LEVEL} plots per level)`;
  return null;
}
