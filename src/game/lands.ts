// The lands a town can be founded in. Each has its own ground (terrain.ts), one thing it is good at, one it is bad at,
// and troubles that come only there (dilemmas.ts). A town that grows up in a land learns its ways, and what one of
// your towns knows the others know too (towns.ts): that is what a second town is for.
// The older islands (terrain.ts) stay what they were, for towns that stand on them; they only count as a land for the lore.
// Pure.

import type { BuildingType } from "./config";
import type { GameState } from "./sim";
import type { Island } from "./terrain";

export type LandId = "river" | "shore" | "dale" | "deepwood" | "fen";

export interface LandDef {
  icon: string;
  name: string;
  blurb: string;
  good: string;
  bad: string;
  /** Output of these workplaces, times this. */
  output: Partial<Record<BuildingType, number>>;
  /** How much likelier a fire or a flood is, and how much faster people fall ill. */
  fire: number;
  flood: number;
  sick: number;
  /** Firewood the homes burn in winter. */
  firewood: number;
  /** What every town of yours knows once one has grown up here. */
  lore: { name: string; text: string; output: Partial<Record<BuildingType, number>>; firewood?: number };
}

export const LANDS: Record<LandId, LandDef> = {
  river: {
    icon: "🏞️", name: "River valley", blurb: "A river, some woods, a few hills. The easiest place to begin.",
    good: "A first town, with everything near", bad: "It is not the best at anything",
    output: {}, fire: 1, flood: 1, sick: 1, firewood: 1,
    lore: { name: "Valley farming", text: "Farms and bakeries make 5% more", output: { farm: 1.05, bakery: 1.05 } },
  },
  shore: {
    icon: "🌊", name: "Sea coast", blurb: "The open sea along one whole side, dunes, and pines bent by the wind.",
    good: "Fisheries catch 40% more", bad: "Salt wind: fields grow 15% less, and storms take boats",
    output: { fishery: 1.4, farm: 0.85, hopfarm: 0.85, orchard: 0.85 }, fire: 1, flood: 1, sick: 1, firewood: 1,
    lore: { name: "Seamanship", text: "Fisheries catch 10% more", output: { fishery: 1.1 } },
  },
  dale: {
    icon: "⛰️", name: "Mountain valley", blurb: "Crags on every side of a high meadow, with a cold lake in it.",
    good: "Quarries and mines yield 25% more, flocks 15%", bad: "Hard winters: homes burn 40% more wood",
    output: { quarry: 1.25, mine: 1.25, sheepfarm: 1.15, dairy: 1.15 }, fire: 1, flood: 1, sick: 1, firewood: 1.4,
    lore: { name: "Stonecraft", text: "Quarries and mines yield 6% more", output: { quarry: 1.06, mine: 1.06 } },
  },
  deepwood: {
    icon: "🌲", name: "Deep forest", blurb: "Old oaks as far as anyone has walked. Clearings are few, and small.",
    good: "Woodcutters cut 25% more, hives give 20% more", bad: "Little open ground, and fires start more easily",
    output: { woodcutter: 1.25, apiary: 1.2 }, fire: 1.4, flood: 1, sick: 1, firewood: 1,
    lore: { name: "Woodcraft", text: "Woodcutters and sawmills make 6% more", output: { woodcutter: 1.06, sawmill: 1.06 } },
  },
  fen: {
    icon: "🌾", name: "The marsh", blurb: "Pools, reeds and willows, and the odd light at night that nobody lit.",
    good: "Hop gardens grow 30% more, and peat halves the winter firewood", bad: "Damp: more illness, and spring floods come oftener",
    output: { hopfarm: 1.3, fishery: 1.15 }, fire: 1, flood: 1.5, sick: 1.4, firewood: 0.5,
    lore: { name: "Peat cutting", text: "Homes burn 15% less wood in winter", output: {}, firewood: 0.85 },
  },
};
export const LAND_IDS = Object.keys(LANDS) as LandId[];

/** Town Hall level at which a town has learned its land. */
export const LORE_HALL = 5;

const SAME: Partial<Record<Island, LandId>> = { shore: "shore", dale: "dale", deepwood: "deepwood", fen: "fen", wildwood: "deepwood", highlands: "dale" };
/** The land whose ways this town learns. */
export const homeLand = (s: Pick<GameState, "island">): LandId => (s.island && SAME[s.island]) || "river";
/** The land whose strengths and troubles this town has. The older islands have none. */
const landDef = (s: Pick<GameState, "island">): LandDef => (s.island && Object.hasOwn(LANDS, s.island) ? LANDS[s.island as LandId] : LANDS.river);

/** Everything this player's towns have learned. */
export function loreOf(s: Pick<GameState, "island" | "lore" | "buildings" | "challenge">): LandId[] {
  if (s.challenge) return [];
  const had = s.lore ?? [], hall = s.buildings.find((b) => b.type === "townhall")?.level ?? 0, own = homeLand(s);
  return hall >= LORE_HALL && !had.includes(own) ? [...had, own] : had;
}

export function landMult(s: GameState, type: BuildingType): number {
  let m = landDef(s).output[type] ?? 1;
  for (const l of loreOf(s)) m *= LANDS[l]?.lore.output[type] ?? 1;
  return m;
}
export const landFire = (s: GameState) => landDef(s).fire;
export const landFlood = (s: GameState) => landDef(s).flood;
export const landSick = (s: GameState) => landDef(s).sick;
export const landFirewood = (s: GameState) => loreOf(s).reduce((m, l) => m * (LANDS[l]?.lore.firewood ?? 1), landDef(s).firewood);
