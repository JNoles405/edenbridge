import {
  BUILDINGS, FIREWOOD_PER_HOUSE, isHome, SEASONS, SEASON_MS, SEASON_OUTPUT, WINTER_BREAD, levelScale,
  type BuildingType, type Season,
} from "./config";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";
import { landFirewood } from "./lands";
import { firewoodMult } from "./research";

/** Start of the city's first spring. Old saves without one count from their own clock. */
export const seasonEpoch = (s: GameState) => s.seasonEpoch ?? s.time;

export interface SeasonInfo {
  season: Season;
  index: number;
  /** 1 for the first year. */
  year: number;
  startsAt: number;
  endsAt: number;
}

export function seasonAt(s: GameState, t: number): SeasonInfo {
  const k = Math.floor((t - seasonEpoch(s)) / SEASON_MS);
  const index = ((k % 4) + 4) % 4;
  const startsAt = seasonEpoch(s) + k * SEASON_MS;
  return { season: SEASONS[index], index, year: Math.floor(k / 4) + 1, startsAt, endsAt: startsAt + SEASON_MS };
}

/** The first season change strictly after `t`. */
export const nextSeasonChange = (s: GameState, t: number) => seasonAt(s, t).endsAt;

/** What a season does to a building type's output (1 for most). */
export const seasonOutput = (type: BuildingType, index: number) => SEASON_OUTPUT[type]?.[index] ?? 1;

/** Bread multiplier on cottages in a season. */
export const breadMult = (index: number) => (SEASONS[index] === "winter" ? WINTER_BREAD : 1);

/** Wood per hour the town's cottages burn in a season (0 outside winter). */
export function firewoodNeed(s: GameState, a: Analysis, index: number) {
  if (SEASONS[index] !== "winter") return 0;
  let need = 0;
  for (const b of s.buildings) {
    if (!isHome(b.type) || !a.reports.get(b.id)?.active) continue;
    need += FIREWOOD_PER_HOUSE * levelScale(b.level);
  }
  return need * firewoodMult(s) * landFirewood(s);
}

/** True if seasons change this building's output at all (for the inspector). */
export const seasonal = (type: BuildingType) => !!SEASON_OUTPUT[type] && !!BUILDINGS[type].produces;
