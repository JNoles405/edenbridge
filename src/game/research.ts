// The tech tree: slow studies at the Town Hall that change the rules.
// One study at a time; each takes coins and goods up front and real time to
// finish. A study's effect starts the moment it finishes (an event in advance()).

import { type BuildingType, type ResourceBag, SEASONS } from "./config";
import { pathPayMult } from "./paths";
import { seasonOutput } from "./seasons";
import type { GameState } from "./sim";

export type TechId =
  | "crop_rotation" | "sharp_axes" | "fishing_nets" | "bucket_chains"
  | "stonecutting" | "millstones" | "ice_fishing" | "herb_lore" | "stone_levees" | "thick_walls"
  | "wheelbarrows" | "trade_charter" | "town_criers" | "granaries";

export interface Tech {
  id: TechId;
  name: string;
  icon: string;
  /** What it does, in the player's words. */
  blurb: string;
  /** 1, 2 or 3: the Town Hall level it needs, and its column in the tree. */
  tier: 1 | 2 | 3;
  cost: ResourceBag;
  minutes: number;
  /** Studies that must be finished first. */
  needs: TechId[];
}

const T = (id: TechId, name: string, icon: string, tier: 1 | 2 | 3, needs: TechId[], cost: ResourceBag, blurb: string): Tech =>
  ({ id, name, icon, tier, needs, cost, blurb, minutes: [0, 10, 30, 60][tier] });

export const TECHS: Record<TechId, Tech> = {
  crop_rotation: T("crop_rotation", "Crop Rotation", "🌾", 1, [], { coins: 150, grain: 50 }, "Farms grow 15% more."),
  sharp_axes: T("sharp_axes", "Sharpened Axes", "🪓", 1, [], { coins: 150, stone: 40 }, "Woodcutters cut 15% more."),
  fishing_nets: T("fishing_nets", "Fishing Nets", "🥅", 1, [], { coins: 120, wood: 60 }, "Fisheries catch 25% more."),
  bucket_chains: T("bucket_chains", "Bucket Chains", "🪣", 1, [], { coins: 120, stone: 40 }, "Wells reach 2 tiles further."),
  stonecutting: T("stonecutting", "Stonecutting", "⛏️", 2, ["sharp_axes"], { coins: 300, wood: 100 }, "Quarries cut 20% more."),
  millstones: T("millstones", "Millstones", "🫓", 2, ["crop_rotation"], { coins: 300, stone: 80 }, "Bakeries work 20% faster."),
  ice_fishing: T("ice_fishing", "Ice Fishing", "🧊", 2, ["fishing_nets"], { coins: 250, planks: 40 }, "Fisheries catch as much in winter as in summer."),
  herb_lore: T("herb_lore", "Herb Lore", "🌿", 2, ["crop_rotation"], { coins: 250, grain: 60 }, "Herbalists tend twice as many of the ill."),
  stone_levees: T("stone_levees", "Stone Levees", "🧱", 2, ["bucket_chains"], { coins: 250, stone: 120 }, "Levees hold the river back 2 tiles further."),
  thick_walls: T("thick_walls", "Thick Walls", "🏠", 2, ["sharp_axes"], { coins: 300, planks: 80 }, "Cottages burn 30% less firewood in winter."),
  wheelbarrows: T("wheelbarrows", "Wheelbarrows", "🛒", 3, ["stonecutting"], { coins: 500, planks: 100 }, "Sawmills work 20% faster."),
  trade_charter: T("trade_charter", "Trade Charter", "📜", 3, ["millstones"], { coins: 500, bread: 100 }, "Orders and the harvest fair pay 20% more."),
  town_criers: T("town_criers", "Town Criers", "📣", 3, ["herb_lore"], { coins: 500, fish: 60 }, "A town that hears the news is happier: +5 mood."),
  granaries: T("granaries", "Granaries", "🏛️", 3, ["thick_walls"], { coins: 600, planks: 150 }, "Every store holds 25% more."),
};

export const TECH_ORDER = Object.keys(TECHS) as TechId[];

export interface Research {
  done: TechId[];
  current?: { id: TechId; startedAt: number; endsAt: number };
}

export const hasTech = (s: GameState, id: TechId) => s.research?.done.includes(id) ?? false;

/** Why this study cannot start now, or null. Does not check the cost. */
export function researchBlocker(s: GameState, id: TechId, townhallLevel: number): string | null {
  const t = TECHS[id];
  if (hasTech(s, id)) return "Already studied";
  if (s.research?.current) return "The scholars are busy with another study";
  if (townhallLevel < t.tier) return `Needs Town Hall level ${t.tier}`;
  const missing = t.needs.filter((n) => !hasTech(s, n));
  if (missing.length) return `Study ${missing.map((n) => TECHS[n].name).join(" and ")} first`;
  return null;
}

const OUTPUT: Partial<Record<BuildingType, [TechId, number]>> = {
  farm: ["crop_rotation", 1.15],
  woodcutter: ["sharp_axes", 1.15],
  fishery: ["fishing_nets", 1.25],
  quarry: ["stonecutting", 1.2],
  bakery: ["millstones", 1.2],
  sawmill: ["wheelbarrows", 1.2],
};

/** What finished studies do to a workplace's output (season included). */
export function techOutput(s: GameState, type: BuildingType, seasonIndex: number) {
  const o = OUTPUT[type];
  return (o && hasTech(s, o[0]) ? o[1] : 1) * seasonFactor(s, type, seasonIndex);
}

/** A study's own boost to this kind of workplace, as [study, multiplier], if any. */
export const techBoost = (type: BuildingType) => OUTPUT[type];

/** The season's multiplier after studies (ice fishing lifts the winter one). */
export const seasonFactor = (s: GameState, type: BuildingType, seasonIndex: number): number =>
  type === "fishery" && SEASONS[seasonIndex] === "winter" && hasTech(s, "ice_fishing") ? 1 : seasonOutput(type, seasonIndex);

export const wellBonus = (s: GameState) => (hasTech(s, "bucket_chains") ? 2 : 0);
export const leveeBonus = (s: GameState) => (hasTech(s, "stone_levees") ? 2 : 0);
export const careMult = (s: GameState) => (hasTech(s, "herb_lore") ? 2 : 1);
export const firewoodMult = (s: GameState) => (hasTech(s, "thick_walls") ? 0.7 : 1);
export const storageMult = (s: GameState) => (hasTech(s, "granaries") ? 1.25 : 1);
export const payMult = (s: GameState) => (hasTech(s, "trade_charter") ? 1.2 : 1) * pathPayMult(s);
export const TOWN_CRIERS_MOOD = 5;

/** Finish the current study if its time has come. Mutates `s`. */
export function resolveResearch(s: GameState, t: number) {
  const c = s.research?.current;
  if (!c || c.endsAt > t) return;
  s.research = { done: [...s.research!.done, c.id] };
}
