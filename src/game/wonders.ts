// Wonders: three great monuments, one of each per town, built at Town Hall 4
// and 5 and raised to level 5 at great cost. Each finished level gives the
// whole town a lasting bonus. Pure: reads the buildings only.

import type { BuildingType } from "./config";
import type { GameState } from "./sim";

export const WONDERS = ["gardens", "colossus", "observatory"] as const satisfies readonly BuildingType[];
export type Wonder = (typeof WONDERS)[number];

/** Per finished level. */
export const GARDENS_MOOD = 3;
export const COLOSSUS_TAX = 0.08;
export const OBSERVATORY_SPEED = 0.08;

export const isWonder = (t: BuildingType): t is Wonder => (WONDERS as readonly BuildingType[]).includes(t);

/** The finished level of a wonder (0 if not built; an upgrade under way counts the old level). */
export const wonderLevel = (s: GameState, w: Wonder) =>
  s.buildings.reduce((best, b) => (b.type === w && !b.fire ? Math.max(best, b.level) : best), 0);

/** Taxes from homes. */
export const wonderTaxMult = (s: GameState) => 1 + COLOSSUS_TAX * wonderLevel(s, "colossus");
/** Mood points toward the town's target. */
export const wonderMood = (s: GameState) => GARDENS_MOOD * wonderLevel(s, "gardens");
/** Study time multiplier. */
export const wonderStudyMult = (s: GameState) => 1 - OBSERVATORY_SPEED * wonderLevel(s, "observatory");

/** Each finished level of printing house makes studies this much faster, up to PRINT_SPEED_CAP. */
export const PRINT_SPEED = 0.04;
export const PRINT_SPEED_CAP = 0.3;
/** Study time multiplier from the town's printing houses (level 0 while first being built; none while burning). */
export function printStudyMult(s: GameState) {
  const levels = s.buildings.reduce((n, b) => (b.type === "printer" && !b.fire ? n + b.level : n), 0);
  return 1 - Math.min(PRINT_SPEED_CAP, PRINT_SPEED * levels);
}

/** The bonus a wonder gives at a level, in the player's words. */
export function wonderEffect(w: Wonder, level: number) {
  switch (w) {
    case "gardens": return `+${GARDENS_MOOD * level} town mood`;
    case "colossus": return `+${Math.round(COLOSSUS_TAX * level * 100)}% taxes`;
    case "observatory": return `studies ${Math.round(OBSERVATORY_SPEED * level * 100)}% faster`;
  }
}
