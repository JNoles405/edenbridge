// Heirlooms: when settlers leave to found a daughter town (legacy.ts), they
// carry one family heirloom with them. Each gives a lasting perk, and the
// heirlooms add up over the generations; the same one cannot be taken twice.
// Pure.

import type { GameState } from "./sim";
import { perksDefence, perksMood, perksOutputMult, type Perk } from "./story";
import type { BuildingType } from "./config";

export type HeirloomId = "seedchest" | "millstone" | "sword" | "bell" | "ledger" | "loom";

export const HEIRLOOMS: Record<HeirloomId, { name: string; icon: string; blurb: string; perk: Perk; perkText: string }> = {
  seedchest: { name: "Grandmother's seed chest", icon: "🌾", blurb: "Seed saved from the best harvests of the old town.", perk: { kind: "output", types: ["farm", "hopfarm"], mult: 1.15 }, perkText: "Farms and hop gardens make 15% more" },
  millstone: { name: "The old millstone", icon: "🪨", blurb: "Hauled on a cart all the way from the old mill.", perk: { kind: "output", types: ["bakery"], mult: 1.2 }, perkText: "Bakeries make 20% more" },
  sword: { name: "The founder's sword", icon: "🗡️", blurb: "It hung over the old Town Hall's door for a hundred years.", perk: { kind: "defence", perLevel: 15 }, perkText: "+15 defence per Town Hall level" },
  bell: { name: "The town bell", icon: "🔔", blurb: "Its ring sounds like home.", perk: { kind: "mood", value: 3 }, perkText: "+3 mood" },
  ledger: { name: "The merchants' ledger", icon: "📒", blurb: "Every trade the old town made, and every trick.", perk: { kind: "output", types: ["sawmill", "quarry", "mine"], mult: 1.1 }, perkText: "Sawmills, quarries and mines make 10% more" },
  loom: { name: "The weavers' loom", icon: "🧶", blurb: "Small enough to carry, fine enough to envy.", perk: { kind: "output", types: ["sheepfarm", "weaver"], mult: 1.15 }, perkText: "Sheep farms and weavers make 15% more" },
};
export const HEIRLOOM_IDS = Object.keys(HEIRLOOMS) as HeirloomId[];

export const heirloomsOf = (s: Pick<GameState, "legacy">): HeirloomId[] => s.legacy?.heirlooms ?? [];
/** Heirlooms the settlers could still take (not already in the family). */
export const heirloomChoices = (s: Pick<GameState, "legacy">) => HEIRLOOM_IDS.filter((h) => !heirloomsOf(s).includes(h));

const perks = (s: GameState) => heirloomsOf(s).map((h) => HEIRLOOMS[h]?.perk).filter((p): p is Perk => !!p);
export const heirloomOutputMult = (s: GameState, type: BuildingType) => perksOutputMult(perks(s), type);
export const heirloomMood = (s: GameState) => perksMood(perks(s));
export const heirloomDefence = (s: GameState) => perksDefence(s, perks(s));
