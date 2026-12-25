// The working river. A watermill turns shafts for the workshops near it; barges
// run between landings and carry off what the workplaces beside them make; and
// bridges carry roads over the water to the far bank. All three are ordinary
// buildings, so nothing is stored. The river freezes in winter: wheels and
// barges stop, bridges do not. Pure.

import { BUILDINGS, MAP_SIZE, isWay, type BuildingType } from "./config";
import { gap } from "./fire";
import { RIVER_EAST } from "./floods";
import { HAULED } from "./stables";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Building, GameState } from "./sim";
import { naturalOf, terrainAt, terrainOf, type TerrainMap } from "./terrain";

/** Workshops a watermill's shafts can drive, and how near they must stand. */
export const MILLED: BuildingType[] = ["bakery", "sawmill", "weaver", "smithy", "printer"];
export const MILL_RADIUS = 4;
/** Extra output for a driven workshop, at mill level 1 and per level above. */
export const MILL_BASE = 0.15, MILL_PER = 0.015;

/** Raw goods go by barge from workplaces this near a landing, once there are two landings to run between. */
export const LANDING_RADIUS = 5;
export const BARGE_BASE = 0.1, BARGE_PER = 0.02;

/** What a working building gives, for the ones the river drives: its level and the share of its crew at work. */
export interface RiverWorks { b: Building; crew: number }

/** Output multiplier from the best watermill in reach. Mills do not add up. */
export function millMult(works: RiverWorks[], b: Building) {
  if (!MILLED.includes(b.type)) return 1;
  let best = 0;
  for (const w of works) if (w.b.type === "watermill" && gap(w.b, b) < MILL_RADIUS) best = Math.max(best, (MILL_BASE + MILL_PER * (w.b.level - 1)) * w.crew);
  return 1 + best;
}

/** Output multiplier from the best landing in reach, while barges have somewhere to go. */
export function bargeMult(works: RiverWorks[], b: Building) {
  if (!HAULED.includes(b.type)) return 1;
  const landings = works.filter((w) => w.b.type === "landing" && w.crew > 0);
  if (landings.length < 2) return 1;
  let best = 0;
  for (const w of landings) if (gap(w.b, b) < LANDING_RADIUS) best = Math.max(best, (BARGE_BASE + BARGE_PER * (w.b.level - 1)) * w.crew);
  return 1 + best;
}

/**
 * Which side of a watermill its wheel hangs on: -1 west, 1 east, 0 where there
 * is no river. The wheel sits by the front half of the building, where it can
 * be seen, so that is where the water has to be.
 */
export function wheelSide(land: TerrainMap, x: number, y: number): -1 | 0 | 1 {
  const terrain = naturalOf(land); // a dug pond turns no wheel
  const n = BUILDINGS.watermill.size, row = y + n - 1;
  if (x + n < RIVER_EAST && terrainAt(terrain, x + n, row) === "water") return 1;
  return x - 1 < RIVER_EAST && terrainAt(terrain, x - 1, row) === "water" ? -1 : 0;
}

/** Why a bridge can't stand here, as far as water goes: it goes on water, out from the bank or from another span. */
export function bridgeBlocker(s: GameState, x: number, y: number): string | null {
  const terrain = terrainOf(s);
  if (terrainAt(terrain, x, y) !== "water") return "Bridges go over water";
  const spans = new Set(s.buildings.filter((b) => b.type === "bridge").map((b) => b.y * MAP_SIZE + b.x));
  const held = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].some(([nx, ny]) => {
    const t = terrainAt(terrain, nx, ny);
    return t !== undefined && (t !== "water" || spans.has(ny * MAP_SIZE + nx));
  });
  return held ? null : "Start from the bank, then build out over the water";
}

/** Whether a bridge tile carries its road east to west (else north to south): toward whatever it joins. */
export function spanAlongX(way: (x: number, y: number) => boolean, land: (x: number, y: number) => boolean, x: number, y: number) {
  const ways = (a: boolean, b: boolean) => (a ? 1 : 0) + (b ? 1 : 0);
  const ew = ways(way(x - 1, y), way(x + 1, y)), ns = ways(way(x, y - 1), way(x, y + 1));
  if (ew !== ns) return ew > ns;
  return ways(land(x - 1, y), land(x + 1, y)) >= ways(land(x, y - 1), land(x, y + 1));
}

/** Every road and bridge tile, as y * MAP_SIZE + x. */
export const wayTiles = (s: Pick<GameState, "buildings">) => new Set(s.buildings.filter((b) => isWay(b.type) && b.level > 0).map((b) => b.y * MAP_SIZE + b.x));
