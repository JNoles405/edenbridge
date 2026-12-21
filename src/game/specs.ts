// Specialised buildings: from level SPEC_LEVEL a farm, woodcutter, bakery,
// brewery, weaver or smithy may take one of two paths, for good. One path
// makes more of the same; the other trades some output for something else
// (beauty, a second good, defence or cheer). The multipliers act on the
// building's report (sim.ts analyze), like pace, so rates and time away follow.

import { BUILDINGS, type BuildingType, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import type { Building, GameState } from "./sim";
import { advance } from "./sim";

export interface Spec {
  name: string;
  icon: string;
  text: string;
  /** Multiplier on what the building makes. */
  out: number;
  /** A second good, per hour at level 1, scaled like the main output. */
  extra?: ResourceBag;
  /** Added to the town's beauty (mood). */
  beauty?: number;
  /** Raid defence at level 1, scaled by level and staffing. */
  defence?: number;
  /** Mood for each one in town (capped at three). */
  mood?: number;
}

export const SPEC_LEVEL = 5;
export const SPEC_COST = { coins: 500 };

export const SPECS: Partial<Record<BuildingType, Record<string, Spec>>> = {
  farm: {
    granary: { name: "Granary farm", icon: "🌾", text: "Bigger fields: 25% more grain.", out: 1.25 },
    orchard: { name: "Orchard", icon: "🍎", text: "Fruit trees among the fields: 15% less grain, but the town is lovelier (+3 beauty).", out: 0.85, beauty: 3 },
  },
  woodcutter: {
    forester: { name: "Forester's lodge", icon: "🌲", text: "Felling and replanting: 20% more wood.", out: 1.2 },
    hunting: { name: "Hunting lodge", icon: "🦌", text: "15% less wood, but game for the table: 10 fish a hour (food).", out: 0.85, extra: { fish: 10 } },
  },
  bakery: {
    bakehouse: { name: "Great bakehouse", icon: "🍞", text: "Bigger ovens: 20% more bread from the same flour per loaf.", out: 1.2 },
    pastry: { name: "Pastry cook", icon: "🥐", text: "15% less bread, but fine pastries: 0.6 fine goods an hour.", out: 0.85, extra: { fine: 0.6 } },
  },
  brewery: {
    alehouse: { name: "Great brewhouse", icon: "🍺", text: "Bigger vats: 20% more ale.", out: 1.2 },
    inn: { name: "Inn", icon: "🏨", text: "Pours some of its ale itself: 20% less ale, +3 mood for the town (up to three inns).", out: 0.8, mood: 3 },
  },
  weaver: {
    clothier: { name: "Clothier", icon: "🧵", text: "More looms: 20% more cloth.", out: 1.2 },
    dyer: { name: "Dye works", icon: "🎨", text: "15% less cloth, but rich dyed silks: 0.6 fine goods an hour.", out: 0.85, extra: { fine: 0.6 } },
  },
  smithy: {
    toolworks: { name: "Toolworks", icon: "🔧", text: "25% more tools.", out: 1.25 },
    armoury: { name: "Armoury", icon: "🛡️", text: "20% fewer tools, but arms for the town: 25 defence against bandits.", out: 0.8, defence: 25 },
  },
};

export const specOf = (b: Pick<Building, "type" | "spec">): Spec | null => (b.spec && SPECS[b.type]?.[b.spec]) || null;
export const specChoices = (type: BuildingType) => Object.entries(SPECS[type] ?? {});

export const specBeauty = (s: GameState) => s.buildings.reduce((n, b) => n + (b.level >= 1 ? specOf(b)?.beauty ?? 0 : 0), 0);
export function specMood(s: GameState) {
  const per = s.buildings.filter((b) => b.level >= 1 && specOf(b)?.mood).map((b) => specOf(b)!.mood!);
  return per.slice(0, 3).reduce((a, v) => a + v, 0);
}

export function specBlocker(s: GameState, id: number, spec: string): string | null {
  const b = s.buildings.find((x) => x.id === id);
  if (!b) return "No such building";
  if (!SPECS[b.type]) return `A ${BUILDINGS[b.type].name.toLowerCase()} cannot specialise`;
  if (!SPECS[b.type]![spec]) return "No such path";
  if (b.spec) return "Already specialised";
  if (b.level < SPEC_LEVEL) return `Needs level ${SPEC_LEVEL}`;
  if (s.resources.coins < SPEC_COST.coins) return `Needs ${SPEC_COST.coins} coins`;
  return null;
}

export function specialise(state: GameState, id: number, spec: string, now: number): Result {
  const s = advance(state, now);
  const why = specBlocker(s, id, spec);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const b = next.buildings.find((x) => x.id === id)!;
  b.spec = spec;
  next.resources.coins -= SPEC_COST.coins;
  chronicle(next, now, `A ${BUILDINGS[b.type].name.toLowerCase()} became a ${SPECS[b.type]![spec].name.toLowerCase()}.`);
  return { ok: true, state: next };
}
