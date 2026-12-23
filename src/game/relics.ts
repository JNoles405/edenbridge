// Relics and the museum. Lost places on the world map, far ports, the scouts
// and the heroes who served the town each bring back pieces for the museum.
// The pieces belong to sets; a whole set on show in a staffed museum gives
// the town a lasting bonus. A piece is found once and never lost. Pure.

import type { BuildingType } from "./config";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import type { HeroId } from "./heroes";
import type { GameState } from "./sim";

export type RelicSet = "kingdom" | "saints" | "deep" | "seas" | "heroes" | "wilds";
export type RelicId =
  | "crown" | "sword" | "tablet" | "chalice"
  | "bell" | "icon" | "candlestick" | "reliquary"
  | "lamp" | "pickaxe" | "geode" | "nugget"
  | "astrolabe" | "glassfish" | "tusk" | "pearl"
  | "gauntlet" | "spellbook" | "longbow" | "horn" | "dice"
  | "antler" | "feather" | "amber" | "fossil";

export const RELICS: Record<RelicId, { name: string; set: RelicSet; text: string }> = {
  crown: { name: "The Drowned King's crown", set: "kingdom", text: "Bent on one side, as if somebody had sat on it." },
  sword: { name: "A captain's sword", set: "kingdom", text: "The name on the blade has been filed away." },
  tablet: { name: "The law tablet", set: "kingdom", text: "Forty laws, thirty of them about geese." },
  chalice: { name: "A feasting chalice", set: "kingdom", text: "It still smells faintly of plums." },
  bell: { name: "The chapel bell", set: "saints", text: "It rings a little before rain." },
  icon: { name: "A painted saint", set: "saints", text: "The eyes follow you, kindly." },
  candlestick: { name: "The pilgrims' candlestick", set: "saints", text: "Seven branches, for seven roads." },
  reliquary: { name: "A silver casket", set: "saints", text: "Nobody has dared to open it." },
  lamp: { name: "A miner's lamp", set: "deep", text: "Found burning, or so they swear." },
  pickaxe: { name: "The first pick", set: "deep", text: "Worn to half its length by one pair of hands." },
  geode: { name: "A violet geode", set: "deep", text: "An ordinary stone with a night sky inside." },
  nugget: { name: "The lucky nugget", set: "deep", text: "Shaped rather like a duck." },
  astrolabe: { name: "A brass astrolabe", set: "seas", text: "Set for stars that are not ours." },
  glassfish: { name: "The glass fish", set: "seas", text: "Blown in one breath on the Isles." },
  tusk: { name: "A carved tusk", set: "seas", text: "A whole whale hunt runs round it." },
  pearl: { name: "The moon pearl", set: "seas", text: "As big as a plum, and never quite dry." },
  gauntlet: { name: "The knight's gauntlet", set: "heroes", text: "Left on the bar, against a debt." },
  spellbook: { name: "The scholar's notebook", set: "heroes", text: "Mostly about soup." },
  longbow: { name: "The ranger's old bow", set: "heroes", text: "Unstrung, and given with some ceremony." },
  horn: { name: "The giant's drinking horn", set: "heroes", text: "It holds a week of ale." },
  dice: { name: "The guide's dice", set: "heroes", text: "They only ever roll sixes." },
  antler: { name: "A royal antler", set: "wilds", text: "Fourteen points, shed in the high woods." },
  feather: { name: "A great blue feather", set: "wilds", text: "From no bird anyone can name." },
  amber: { name: "Amber with a bee in it", set: "wilds", text: "The bee looks surprised." },
  fossil: { name: "A stone sea-snail", set: "wilds", text: "Found on top of a mountain." },
};
export const RELIC_IDS = Object.keys(RELICS) as RelicId[];

export const RELIC_SETS: Record<RelicSet, { name: string; icon: string; from: string; bonus: string }> = {
  kingdom: { name: "The old kingdom", icon: "👑", from: "Lost ruins and towers on the world map", bonus: "Homes pay 4% more taxes" },
  saints: { name: "Saints and pilgrims", icon: "🕯️", from: "Shrines and standing stones on the world map", bonus: "+3 town mood" },
  deep: { name: "The deep places", icon: "⛏️", from: "Old mines and caves on the world map", bonus: "Mines and quarries make 8% more" },
  seas: { name: "The far seas", icon: "🌊", from: "The first safe voyage to each port", bonus: "Your boats bring back 15% more" },
  heroes: { name: "Heroes' keepsakes", icon: "🍺", from: "A hero leaves one when their stay ends", bonus: "+20 defence against bandits" },
  wilds: { name: "The wild country", icon: "🦌", from: "Scouting parties and long treks", bonus: "Woodcutters and fisheries make 6% more" },
};
export const SET_ORDER = Object.keys(RELIC_SETS) as RelicSet[];
export const relicsOf = (set: RelicSet) => RELIC_IDS.filter((r) => RELICS[r].set === set);

/** Coins an hour each piece on show earns from visitors, at museum level 1. */
export const RELIC_COINS = 3;
const TAX = 1.04, MOOD = 3, DEEP = 1.08, WILD = 1.06, SEAS = 1.15, DEFENCE = 20;

export const hasRelic = (s: GameState, r: RelicId) => !!s.relics?.includes(r);
/** A museum that is finished, staffed and neither burning, flooded nor on strike. */
export const museumOpen = (s: GameState) => s.buildings.some((b) => b.type === "museum" && b.level >= 1 && (b.workers ?? 0) > 0 && !b.fire && !b.strike && !b.flood);
export const setWhole = (s: GameState, set: RelicSet) => relicsOf(set).every((r) => hasRelic(s, r));
/** A set's bonus counts: it is whole and on show. */
export const onShow = (s: GameState, set: RelicSet) => !!s.relics?.length && museumOpen(s) && setWhole(s, set);

export const relicTaxMult = (s: GameState) => (onShow(s, "kingdom") ? TAX : 1);
export const relicMood = (s: GameState) => (onShow(s, "saints") ? MOOD : 0);
export const relicDefence = (s: GameState) => (onShow(s, "heroes") ? DEFENCE : 0);
export const relicCargoMult = (s: GameState) => (onShow(s, "seas") ? SEAS : 1);
const HELPS: Partial<Record<BuildingType, [RelicSet, number]>> = { mine: ["deep", DEEP], quarry: ["deep", DEEP], woodcutter: ["wilds", WILD], fishery: ["wilds", WILD] };
export const relicMult = (s: GameState, type: BuildingType) => { const h = HELPS[type]; return h && onShow(s, h[0]) ? h[1] : 1; };

/** Add a piece to the collection. Mutates `s`; true if it is new. */
export function addRelic(s: GameState, r: RelicId, t: number) {
  if (hasRelic(s, r)) return false;
  s.relics = [...(s.relics ?? []), r];
  const set = RELICS[r].set;
  if (setWhole(s, set)) chronicle(s, t, `With ${RELICS[r].name.replace(/^The /, "the ").replace(/^A /, "a ")}, the town's collection "${RELIC_SETS[set].name}" is whole.`);
  return true;
}

const KEEPSAKE: Record<HeroId, RelicId> = { knight: "gauntlet", mage: "spellbook", ranger: "longbow", barbarian: "horn", rogue: "dice" };
export const keepsakeOf = (h: HeroId) => KEEPSAKE[h];

/** The piece an expedition of this number stumbles on, if any: one the town does not have yet. */
export function wildRelic(s: GameState, n: number, trek: boolean): RelicId | null {
  const left = relicsOf("wilds").filter((r) => !hasRelic(s, r));
  if (!left.length || roll(s.seed, n, 4451) >= (trek ? 0.6 : 0.3)) return null;
  return left[Math.floor(roll(s.seed, n, 4452) * left.length)];
}
