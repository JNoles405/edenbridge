// Marsh: some plots past the town's first land are boggy. Marsh can be bought
// like any land, but nothing can be built on it until it is drained (coins,
// stone and planks, at once). Drained marsh is rich ground: farms, hop
// gardens and sheep on it yield MARSH_MULT more. A plot an old save already
// has a building on counts as drained. Seeded per plot like the explore sites.
// Pure.

import { BUILDINGS, type BuildingType, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { roll } from "./fire";
import { PLOT, PLOTS, START_HI, START_LO, landOf, plotOf, plotXY } from "./land";
import { advance, type Building, type GameState } from "./sim";

export const MARSH_CHANCE = 0.18;
export const MARSH_MULT = 1.25;
export const MARSH_TYPES: BuildingType[] = ["farm", "hopfarm", "sheepfarm"];

/** Whether a plot is marsh (from the seed alone; never the town's first land). */
export function marshAt(seed: number, plot: number): boolean {
  const { px, py } = plotXY(plot);
  if (px >= START_LO && px <= START_HI && py >= START_LO && py <= START_HI) return false;
  return roll(seed, plot, 97) < MARSH_CHANCE;
}

/** Plots with a building on them (any footprint tile). */
function builtPlots(s: Pick<GameState, "buildings">): Set<number> {
  const out = new Set<number>();
  for (const b of s.buildings as Building[]) {
    const n = BUILDINGS[b.type].size;
    for (let dy = 0; dy < n; dy++) for (let dx = 0; dx < n; dx++) out.add(plotOf(b.x + dx, b.y + dy));
  }
  return out;
}

/** Whether a plot is marsh that has not been drained (nor built on by an old save). */
export function wetPlot(s: Pick<GameState, "seed" | "drained" | "buildings">, plot: number): boolean {
  return marshAt(s.seed, plot) && !(s.drained ?? []).includes(plot) && !builtPlots(s).has(plot);
}

/** Every wet plot on the map, for drawing. */
export function wetPlots(s: Pick<GameState, "seed" | "drained" | "buildings">): number[] {
  const built = builtPlots(s), drained = new Set(s.drained ?? []), out: number[] = [];
  for (let p = 0; p < PLOTS * PLOTS; p++) if (marshAt(s.seed, p) && !drained.has(p) && !built.has(p)) out.push(p);
  return out;
}

export function drainCost(s: Pick<GameState, "drained">): ResourceBag {
  const n = s.drained?.length ?? 0;
  return { coins: 400 + 200 * n, stone: 120, planks: 80 };
}

export function drainBlocker(s: GameState, plot: number): string | null {
  if (!marshAt(s.seed, plot)) return "That land is not marsh";
  if (!landOf(s).includes(plot)) return "Buy the land before draining it";
  if (!wetPlot(s, plot)) return "That marsh is already drained";
  const c = drainCost(s);
  for (const [r, v] of Object.entries(c)) if (s.resources[r as keyof typeof s.resources] < (v as number)) return "Not enough to drain it";
  return null;
}

export function drainMarsh(state: GameState, plot: number, now: number): Result {
  const s = advance(state, now);
  const why = drainBlocker(s, plot);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(drainCost(s))) next.resources[r as keyof typeof next.resources] -= v as number;
  next.drained = [...(next.drained ?? []), plot].sort((a, b) => a - b);
  chronicle(next, now, "Ditches were dug and a marsh drained: rich black ground for the farms.");
  return { ok: true, state: next };
}

/** Output multiplier for a farm-type building standing on drained marsh. */
export function marshMult(s: GameState, b: Building): number {
  if (!MARSH_TYPES.includes(b.type)) return 1;
  const p = plotOf(b.x, b.y);
  return marshAt(s.seed, p) && !wetPlot(s, p) ? MARSH_MULT : 1;
}

/** Why a footprint cannot go here because of marsh, or null. */
export function marshBlocker(s: GameState, tiles: [number, number][]): string | null {
  for (const [x, y] of tiles) if (wetPlot(s, plotOf(x, y))) return "Marsh: drain this land first (Buy land, then tap the marsh)";
  return null;
}

export const plotCenter = (p: number) => { const { px, py } = plotXY(p); return { x: px * PLOT + PLOT / 2, y: py * PLOT + PLOT / 2 }; };
