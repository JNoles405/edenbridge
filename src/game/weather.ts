// Weather: every WEATHER_MS (from the season epoch) the sky changes, decided
// by the seed, the slot and the season. Rain waters the fields and keeps
// summer fires from starting; a storm slows outdoor work and its lightning may
// strike one building; snow is only for the eye. Pure.

import type { BuildingType } from "./config";
import { roll } from "./fire";
import { seasonAt, seasonEpoch } from "./seasons";
import type { GameState } from "./sim";

export type WeatherKind = "clear" | "cloudy" | "rain" | "storm" | "snow";
export const WEATHER_MS = 2 * 3_600_000;

/** Chances per season, in order clear, cloudy, rain, storm, snow. */
const TABLE: Record<string, [WeatherKind, number][]> = {
  spring: [["clear", 0.35], ["cloudy", 0.25], ["rain", 0.3], ["storm", 0.1]],
  summer: [["clear", 0.5], ["cloudy", 0.2], ["rain", 0.15], ["storm", 0.15]],
  autumn: [["clear", 0.25], ["cloudy", 0.3], ["rain", 0.3], ["storm", 0.15]],
  winter: [["clear", 0.35], ["cloudy", 0.3], ["snow", 0.35]],
};

export const WEATHER_META: Record<WeatherKind, { icon: string; name: string; effect: string }> = {
  clear: { icon: "☀️", name: "Clear", effect: "No effect" },
  cloudy: { icon: "☁️", name: "Cloudy", effect: "No effect" },
  rain: { icon: "🌧️", name: "Rain", effect: "Fields grow 15% more; no fires start" },
  storm: { icon: "⛈️", name: "Storm", effect: "Outdoor work 25% slower; lightning may strike" },
  snow: { icon: "🌨️", name: "Snow", effect: "No effect" },
};

/** Crops that drink the rain. */
export const RAIN_CROPS: BuildingType[] = ["farm", "hopfarm", "sheepfarm"];
export const RAIN_MULT = 1.15;
/** Work out of doors, slowed by a storm. */
export const OUTDOOR: BuildingType[] = ["woodcutter", "quarry", "farm", "hopfarm", "sheepfarm", "fishery", "mine"];
export const STORM_MULT = 0.75;
/** Chance that a storm's lightning strikes a building. */
export const LIGHTNING_CHANCE = 0.4;

export function weatherAt(s: GameState, t: number) {
  const e = seasonEpoch(s);
  const slot = Math.floor((t - e) / WEATHER_MS);
  const startsAt = e + slot * WEATHER_MS;
  const table = TABLE[seasonAt(s, startsAt).season];
  let r = roll(s.seed, slot, 67), kind: WeatherKind = table[0][0];
  for (const [k, p] of table) {
    kind = k;
    if (r < p) break;
    r -= p;
  }
  return { kind, slot, startsAt, endsAt: startsAt + WEATHER_MS };
}

export const nextWeatherChange = (s: GameState, t: number) => weatherAt(s, t).endsAt;

/** The weather's effect on one building's output. */
export function weatherMult(s: GameState, type: BuildingType, t: number) {
  const w = weatherAt(s, t).kind;
  if (w === "rain" && RAIN_CROPS.includes(type)) return RAIN_MULT;
  if (w === "storm" && OUTDOOR.includes(type)) return STORM_MULT;
  return 1;
}

/** Whether new summer fires are kept from starting. */
export const rainy = (s: GameState, t: number) => {
  const w = weatherAt(s, t).kind;
  return w === "rain" || w === "storm" || w === "snow";
};

/** The building a storm's lightning strikes as the storm begins at `t`, or null. */
export function lightningTarget(s: GameState, t: number, candidates: { id: number }[]) {
  const w = weatherAt(s, t);
  if (w.kind !== "storm" || w.startsAt !== t || candidates.length === 0) return null;
  if (roll(s.seed, w.slot, 71) >= LIGHTNING_CHANCE) return null;
  return candidates[Math.floor(roll(s.seed, w.slot, 73) * candidates.length)];
}
