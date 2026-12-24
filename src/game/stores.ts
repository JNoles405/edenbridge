// How the town's goods are presented: groups, who makes and uses each, and
// whether one is about to run out. Read-only helpers for the interface.

import { BUILDINGS, TREATS, type BuildingType, type Resource } from "./config";

/** Every good but coins, in the order the Stores panel lists them. */
export const STORE_GROUPS: { id: string; name: string; goods: Resource[] }[] = [
  { id: "materials", name: "Building materials", goods: ["wood", "stone", "planks", "iron", "tools"] },
  { id: "food", name: "Food", goods: ["grain", "bread", "fish", "fruit", "honey", "cheese"] },
  { id: "crafts", name: "Cloth and ale", goods: ["wool", "cloth", "hops", "ale"] },
  { id: "fine", name: "Fine crafts", goods: ["glass", "books", "fine"] },
];

/** The goods the top bar shows until the player picks others. */
export const DEFAULT_PINS: Resource[] = ["wood", "stone", "planks", "bread"];
export const MAX_PINS = 6;

/** Goods that will be gone this soon count as running low. */
export const LOW_HOURS = 2;

export type GoodStatus =
  | { kind: "full" }
  | { kind: "low" | "empties" | "fills"; hours: number }
  | { kind: "steady" };

/** Where a store is heading at the present rate (per hour). Coins are never full. */
export function goodStatus(r: Resource, amount: number, rate: number, storage: number): GoodStatus {
  if (r !== "coins" && amount >= storage - 0.5) return { kind: "full" };
  if (rate < -0.01) {
    const hours = Math.max(0, amount) / -rate;
    return { kind: hours < LOW_HOURS ? "low" : "empties", hours };
  }
  if (rate > 0.01 && r !== "coins") return { kind: "fills", hours: (storage - amount) / rate };
  return { kind: "steady" };
}

const all = Object.values(BUILDINGS);
export const madeBy = (r: Resource): BuildingType[] => all.filter((d) => d.produces?.[r]).map((d) => d.type);
export const usedBy = (r: Resource): BuildingType[] =>
  all.filter((d) => d.consumes?.[r] || (r === "fish" && d.residents && d.consumes?.bread) || (TREATS[d.type] as Partial<Record<Resource, number>> | undefined)?.[r]).map((d) => d.type);
