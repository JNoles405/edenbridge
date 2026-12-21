// Fine goods. A workshop that turns inputs into goods (sawmill, bakery,
// weaver, brewery, smithy…) sometimes turns out a piece of fine work instead
// of ordinary stock: FINE_RATE of its output, as fine goods. Careful work
// doubles the chance, rushed work halves it, and trained crews (school.ts)
// raise it with their skill. Fine goods are worth FINE_VALUE coins each to
// the city merchants and fetch a premium at the far caravan markets.

import { BUILDINGS, type BuildingType } from "./config";
import type { Building, GameState } from "./sim";
import { skillMult } from "./school";

export const FINE_RATE = 0.02;
export const FINE_VALUE = 40;
export const FINE_PACE = { rush: 0.5, careful: 2 } as const;

/** Whether a building can make fine goods: it turns inputs into goods (not coins). */
export const makesFine = (type: BuildingType) => {
  const d = BUILDINGS[type];
  // The jeweller's whole output is fine goods already.
  if (type === "jeweller") return false;
  return !!d.consumes && Object.keys(d.produces ?? {}).some((r) => r !== "coins");
};

/** Fine goods per unit of a workshop's output. */
export function fineShare(s: GameState, b: Building) {
  if (!makesFine(b.type)) return 0;
  const pace = b.pace ? FINE_PACE[b.pace] : 1;
  // Skill adds twice its output bonus to the chance of fine work.
  const skill = 1 + 2 * (skillMult(s, b.type) - 1);
  return FINE_RATE * pace * skill;
}
