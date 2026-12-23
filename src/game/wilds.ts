// The country round the town, on the world map: a dozen lost places hidden in
// mist, which the town sends explorers to, and up to three outposts that send
// a wagon of goods home every two hours. Where they stand on the map is up to
// world.ts; the rules here depend only on the state. Pure.

import { RESOURCES, levelScale, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { RELICS, addRelic, type RelicId } from "./relics";
import { exploreMult, haulBonus, wagonMult } from "./research";
import { haulMult, tripMult } from "./stables";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, GameState } from "./sim";

const HOUR = 3_600_000;

// ------------------------------------------------------------- lost places
export type LostKind = "ruin" | "tower" | "shrine" | "stones" | "mine" | "cave";
export type Ring = 1 | 2 | 3;
export interface LostPlace { id: number; kind: LostKind; ring: Ring; name: string; tale: string; relic: RelicId }

/** How far out each ring lies: what a journey there needs, and what it brings besides the relic. */
export const RINGS: Record<Ring, { unlockAt: number; hours: number; cost: ResourceBag; coins: number; reputation: number; goods: number }> = {
  1: { unlockAt: 2, hours: 1, cost: { coins: 120, bread: 20 }, coins: 250, reputation: 1, goods: 1 },
  2: { unlockAt: 4, hours: 3, cost: { coins: 350, bread: 50, planks: 20 }, coins: 700, reputation: 2, goods: 2.5 },
  3: { unlockAt: 6, hours: 6, cost: { coins: 800, bread: 90, planks: 40, tools: 5 }, coins: 1800, reputation: 4, goods: 5 },
};
/** Goods found at each kind of place, before the ring's share. */
const GOODS: Record<LostKind, ResourceBag> = {
  ruin: { stone: 60, fine: 2 }, tower: { stone: 40, iron: 12 }, shrine: { books: 4, cloth: 6 }, stones: { stone: 50, honey: 6 }, mine: { iron: 25, stone: 30 }, cave: { iron: 15, glass: 6 },
};
export const LOST_PLACES: LostPlace[] = [
  { id: 1, kind: "ruin", ring: 1, name: "The Sunken Hall", relic: "chalice", tale: "Under the bracken they found a long hall with its table still laid." },
  { id: 2, kind: "stones", ring: 1, name: "The Nine Sisters", relic: "candlestick", tale: "Nine stones in a ring. They counted ten on the way back." },
  { id: 3, kind: "mine", ring: 1, name: "Old Tom's Diggings", relic: "lamp", tale: "The props still hold. At the end of the last gallery, a light." },
  { id: 4, kind: "shrine", ring: 1, name: "The Wayside Shrine", relic: "icon", tale: "Someone had left fresh flowers. There is no village for miles." },
  { id: 5, kind: "tower", ring: 2, name: "The Watch on the Hill", relic: "sword", tale: "The top room was barred from the inside, and quite empty." },
  { id: 6, kind: "cave", ring: 2, name: "The Singing Cave", relic: "geode", tale: "The wind plays it like a flute. The rock inside glitters." },
  { id: 7, kind: "shrine", ring: 2, name: "The Bell in the Wood", relic: "bell", tale: "They followed the ringing for a whole day before they found it." },
  { id: 8, kind: "mine", ring: 2, name: "The Dwarrow Shaft", relic: "pickaxe", tale: "Every step of the stair was cut for somebody very short." },
  { id: 9, kind: "ruin", ring: 3, name: "The Drowned King's Court", relic: "crown", tale: "The lake went down in the dry years, and the towers came up." },
  { id: 10, kind: "tower", ring: 3, name: "The Lawgiver's Tower", relic: "tablet", tale: "The walls were written on from the floor to the roof." },
  { id: 11, kind: "stones", ring: 3, name: "The Giant's Table", relic: "reliquary", tale: "They dug where the shadow falls at noon, as the old song says." },
  { id: 12, kind: "cave", ring: 3, name: "The Dragon's Larder", relic: "nugget", tale: "No dragon was at home. They did not wait to be sure." },
];
export const lostPlace = (id: number) => LOST_PLACES.find((p) => p.id === id);
export const isFound = (s: GameState, id: number) => !!s.found?.includes(id);

/** What a place holds: the relic comes on top. */
export function lostReward(p: LostPlace): { goods: ResourceBag; reputation: number } {
  const r = RINGS[p.ring];
  const goods: ResourceBag = { coins: r.coins };
  for (const [g, v] of Object.entries(GOODS[p.kind]) as [Resource, number][]) goods[g] = Math.round(v * r.goods);
  return { goods, reputation: r.reputation };
}

/** The explorers out now (one party at a time). */
export interface Survey { place: number; departs: number; returns: number }
export interface SurveyResult { place: number; at: number; relic: RelicId | null }

export const surveyTime = (p: LostPlace, horses: number, s?: GameState) => Math.round(RINGS[p.ring].hours * HOUR * tripMult(horses) * (s ? exploreMult(s) : 1));

/** Why explorers cannot set out for this place, or null (the cost is checked by the command). */
export function surveyBlocker(s: GameState, a: Analysis, p: LostPlace | undefined): string | null {
  if (!p) return "There is no such place";
  if (isFound(s, p.id)) return "Already explored";
  if (a.townhallLevel < RINGS[p.ring].unlockAt) return `Too far until Town Hall level ${RINGS[p.ring].unlockAt}`;
  if (s.survey) return "Your explorers are already out";
  if (s.army?.march?.place === p.id) return "Your soldiers are on their way there";
  return null;
}

// ---------------------------------------------------------------- outposts
export type OutpostKind = "lumber" | "mining" | "fishing";
export const OUTPOST_ORDER: OutpostKind[] = ["lumber", "mining", "fishing"];
/** A wagon comes home this often. */
export const OUTPOST_MS = 2 * HOUR;
export const OUTPOST_MAX = 5;
export const OUTPOSTS: Record<OutpostKind, { name: string; icon: string; unlockAt: number; text: string; load: ResourceBag; cost: ResourceBag }> = {
  lumber: { name: "Lumber camp", icon: "🪵", unlockAt: 3, text: "Woodcutters and a saw pit, out in the deep woods.", load: { wood: 70, planks: 12 }, cost: { coins: 400, wood: 100, bread: 40 } },
  mining: { name: "Mining camp", icon: "⛏️", unlockAt: 4, text: "A shaft and a few huts, up in the mountains.", load: { stone: 55, iron: 12 }, cost: { coins: 700, wood: 150, planks: 60, bread: 60 } },
  fishing: { name: "Fishing camp", icon: "🎣", unlockAt: 5, text: "Boats, nets and drying racks, down by the water.", load: { fish: 60, coins: 90 }, cost: { coins: 900, wood: 120, planks: 80, bread: 60 } },
};
export interface Outpost { kind: OutpostKind; level: number; since: number; next: number }

export const outpostOf = (s: GameState, kind: OutpostKind) => s.outposts?.find((o) => o.kind === kind);
export function outpostCost(kind: OutpostKind, toLevel: number): ResourceBag {
  const k = 1.9 ** (toLevel - 1), out: ResourceBag = {};
  for (const [r, v] of Object.entries(OUTPOSTS[kind].cost) as [Resource, number][]) out[r] = Math.round((v * k) / 10) * 10;
  return out;
}
/** What one wagon carries. Horses let it carry more. */
export function outpostLoad(kind: OutpostKind, level: number, horses: number, s?: GameState): ResourceBag {
  const out: ResourceBag = {};
  for (const [r, v] of Object.entries(OUTPOSTS[kind].load) as [Resource, number][]) out[r] = Math.round(v * levelScale(level) * (s ? haulMult(horses, haulBonus(s)) * wagonMult(s) : haulMult(horses)));
  return out;
}
/** Why the outpost cannot be founded or made bigger, or null (the cost is checked by the command). */
export function outpostBlocker(s: GameState, a: Analysis, kind: OutpostKind): string | null {
  const have = outpostOf(s, kind)?.level ?? 0;
  if (have >= OUTPOST_MAX) return "It is as big as it can be";
  const need = OUTPOSTS[kind].unlockAt + have;
  return a.townhallLevel < need ? `Needs Town Hall level ${need}` : null;
}

// ------------------------------------------------------------------ resolving
/** The next moment something out there happens, after `t`. */
export function nextWilds(s: GameState, t: number) {
  let at = Infinity;
  if (s.survey && s.survey.returns > t) at = s.survey.returns;
  for (const o of s.outposts ?? []) if (o.next > t) at = Math.min(at, o.next);
  return at;
}

export const gain = (s: GameState, bag: ResourceBag, cap: number) => {
  for (const [r, v] of Object.entries(bag) as [Resource, number][])
    s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(cap, s.resources[r] + v));
};
export const goodsText = (bag: ResourceBag) => RESOURCES.filter((r) => bag[r]).map((r) => `${bag[r]!.toLocaleString("en")} ${r === "fine" ? "fine goods" : r}`).join(", ");

/** Explorers and wagons due by `t` come home. Mutates `s`. */
export function resolveWilds(s: GameState, a: Analysis, t: number) {
  const out = s.survey;
  if (out && out.returns <= t) {
    delete s.survey;
    const p = lostPlace(out.place);
    if (p) {
      const { goods, reputation } = lostReward(p);
      gain(s, goods, a.storage);
      s.reputation = (s.reputation ?? 0) + reputation;
      s.found = [...(s.found ?? []), p.id];
      const fresh = addRelic(s, p.relic, t);
      s.lastSurvey = { place: p.id, at: t, relic: fresh ? p.relic : null };
      chronicle(s, t, `The explorers came back from ${p.name.replace(/^The /, "the ")}. ${p.tale} They brought ${goodsText(goods)}, and for the museum: ${RELICS[p.relic].name.replace(/^The /, "the ").replace(/^A /, "a ")}.`);
    }
  }
  for (const o of s.outposts ?? [])
    while (o.next <= t) {
      gain(s, outpostLoad(o.kind, o.level, a.horses, s), a.storage);
      o.next += OUTPOST_MS;
    }
}
