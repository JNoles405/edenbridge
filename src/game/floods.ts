import { landFlood } from "./lands";
import { BUILDINGS, FIRE_TICK_MS, FLOOD_CHANCE, FLOOD_MS, SEASON_MS, isWay, type BuildingType } from "./config";
import { gap, roll } from "./fire";
import { seasonAt, seasonEpoch } from "./seasons";
import { naturalOf, terrainOf, terrainAt } from "./terrain";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Building, GameState } from "./sim";
import { leveeBonus } from "./research";

export interface Flood {
  since: number;
  endsAt: number;
}

/** Whether flood ticks matter after `t`: in spring, or while anything is under water. */
export const floodSeason = (s: GameState, t: number) => seasonAt(s, t).season === "spring" || s.buildings.some((b) => b.flood);

/** The river keeps to the west of the map; water east of this is a lake (terrain.ts). */
export const RIVER_EAST = 23;

/** Buildings that work with the river itself: a lake will not do. */
export const RIVER_ONLY: BuildingType[] = ["harbour", "shipyard", "landing", "watermill"];

/** River or lake within one tile of the footprint (dug water keeps to its banks). Roads, levees and what is built to stand in the river never flood. */
export function riverside(s: GameState, b: Building) {
  if (isWay(b.type) || b.type === "harbour" || b.type === "shipyard" || b.type === "landing" || b.type === "watermill" || BUILDINGS[b.type].holds) return false;
  return nearWater(s, b);
}

/** May this stand here as far as water goes? Ships reach a harbour only by the river. */
export const onBank = (s: GameState, b: Building) => (RIVER_ONLY.includes(b.type) ? nearWater(s, b, RIVER_EAST) : nearWater(s, b, undefined, true));

function nearWater(s: GameState, b: Building, east = Infinity, dug = false) {
  const land = terrainOf(s), terrain = dug ? land : naturalOf(land);
  const size = BUILDINGS[b.type].size;
  for (let y = b.y - 1; y <= b.y + size; y++)
    for (let x = b.x - 1; x <= Math.min(b.x + size, east - 1); x++) if (terrainAt(terrain, x, y) === "water") return true;
  return false;
}

/** A finished levee within reach of this building. */
export function leveeHolds(s: GameState, b: Building) {
  return s.buildings.some((l) => l.level >= 1 && BUILDINGS[l.type].holds !== undefined && gap(l, b) < BUILDINGS[l.type].holds! + leveeBonus(s));
}

/** Would the next flood reach this building as the town stands now? */
export const floodRisk = (s: GameState, b: Building) => riverside(s, b) && !leveeHolds(s, b);

/** Whether a flood at tick `slot` happens (spring only; the caller checks the season). */
export const riverRises = (s: GameState, slot: number) => roll(s.seed, slot, 17) < FLOOD_CHANCE * landFlood(s);

/**
 * Settle floods at time `t` (an event boundary in advance()): water that is
 * due goes down, silt past its season washes out, and on a spring tick the
 * river may rise over every unprotected riverside building. Mutates `s`.
 * Returns the buildings that flooded at `t`.
 */
export function resolveFloods(s: GameState, t: number): Building[] {
  for (const b of s.buildings) {
    // A levee finished since the water came up drains it too.
    if (b.flood && b.flood.endsAt > t && leveeHolds(s, b)) b.flood = { ...b.flood, endsAt: t };
    if (b.flood && b.flood.endsAt <= t) delete b.flood;
    if (b.silt !== undefined && b.silt <= t) delete b.silt;
  }
  const since = t - seasonEpoch(s);
  if (since % FIRE_TICK_MS !== 0 || s.challenge?.scenario) return []; // a scenario has its own floods
  const season = seasonAt(s, t);
  if (season.season !== "spring" || !riverRises(s, since / FIRE_TICK_MS)) return [];
  const flooded: Building[] = [];
  for (const b of s.buildings) {
    if (b.level < 1 || b.construction || b.flood || !floodRisk(s, b)) continue;
    b.flood = { since: t, endsAt: t + FLOOD_MS };
    // Fertile silt until the end of summer (the season after this spring).
    if (b.type === "farm") b.silt = season.endsAt + SEASON_MS;
    flooded.push(b);
  }
  return flooded;
}
