// Town paths. At Town Hall PATH_TOWNHALL the town picks one path for good:
// Trade (caravans and orders pay more), Craft (upgrades cost less) or Faith
// (a happier town). It cannot be changed afterwards, so two towns of the same
// size can play differently.

import type { ResourceBag } from "./config";
import type { GameState } from "./sim";

export type TownPath = "trade" | "craft" | "faith";
export const PATH_TOWNHALL = 5;
export const TRADE_PATH_PAY = 1.15;
export const CRAFT_PATH_COST = 0.85;
export const FAITH_PATH_MOOD = 6;

export const PATHS: Record<TownPath, { icon: string; name: string; text: string }> = {
  trade: { icon: "⚖️", name: "Path of Trade", text: "Caravans and orders pay 15% more." },
  craft: { icon: "🔨", name: "Path of Craft", text: "Upgrades cost 15% less." },
  faith: { icon: "🕯️", name: "Path of Faith", text: "+6 mood, always." },
};

export const pathPayMult = (s: GameState) => (s.path === "trade" ? TRADE_PATH_PAY : 1);
export const pathMood = (s: GameState) => (s.path === "faith" ? FAITH_PATH_MOOD : 0);

/** An upgrade's cost on this town's path (Craft: 15% off, rounded to 5). */
export function pathCost(s: GameState, cost: ResourceBag): ResourceBag {
  if (s.path !== "craft") return cost;
  const out: ResourceBag = {};
  for (const [r, v] of Object.entries(cost)) out[r as keyof ResourceBag] = Math.max(5, Math.round((v! * CRAFT_PATH_COST) / 5) * 5);
  return out;
}
