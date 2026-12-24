// Named townsfolk: a few villagers with a want each and a small story that
// unfolds over hours. Each step asks for goods or for something the town has
// built; finishing the last step brings a lasting perk. Pure: time comes in as
// `now`.

import { type BuildingType, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import type { GoalShow } from "./goals";
import { advance, analyze, type GameState } from "./sim";
import { canAfford, type Result } from "./commands";
import { contentmentOf } from "./mood";

/** Wait between one step of a story and the next. */
export const FOLK_WAIT_MS = 4 * 3600_000;

export type FolkId = "bram" | "ada" | "rook" | "mira" | "tobin";

export interface FolkStep {
  /** What they say. */
  says: string;
  /** Goods handed over, if any. */
  wants?: ResourceBag;
  /** A condition the town must meet, if any: [label, test]. */
  needs?: [string, (s: GameState) => boolean, GoalShow];
  reward: ResourceBag;
}

export interface Folk {
  name: string;
  role: string;
  icon: string;
  /** Town Hall level at which they first speak up. */
  townhall: number;
  steps: FolkStep[];
  perk: { text: string; building?: BuildingType; mult?: number; mood?: number };
}

const have = (type: BuildingType, n = 1, level = 1) => (s: GameState) => s.buildings.filter((b) => b.type === type && b.level >= level).length >= n;

export const FOLK: Record<FolkId, Folk> = {
  bram: {
    name: "Old Bram", role: "the miller", icon: "🧓", townhall: 1,
    steps: [
      { says: "My mill wheel is rotten through. A few planks would see it turning again.", wants: { planks: 30 }, reward: { coins: 200 } },
      { says: "Winter comes for us all. Help me fill the grain loft, and I'll grind for the whole town.", wants: { grain: 200 }, reward: { coins: 300, bread: 40 } },
      { says: "My sons need honest work. A second farm would keep them out of the tavern.", needs: ["Two farms", have("farm", 2), { build: "farm" }], reward: { coins: 400 } },
    ],
    perk: { text: "Bram's know-how: farms grow 10% more", building: "farm", mult: 1.1 },
  },
  ada: {
    name: "Sister Ada", role: "the priest", icon: "⛪", townhall: 2,
    steps: [
      { says: "There are hungry children by the river. Could the town spare some bread?", wants: { bread: 60 }, reward: { coins: 150 } },
      { says: "The chapel roof leaks on the faithful. Stone would mend it.", wants: { stone: 150 }, reward: { coins: 250 } },
      { says: "A town is more than walls. Let me see the people happy.", needs: ["Mood 60", (s) => contentmentOf(s) >= 60, { panel: "mood" }], reward: { coins: 400 } },
    ],
    perk: { text: "Ada's blessing: +5 mood, for good", mood: 5 },
  },
  rook: {
    name: "Captain Rook", role: "the old soldier", icon: "🛡️", townhall: 3,
    steps: [
      { says: "Bandits on the road again. Timber for a palisade, and quick.", wants: { planks: 80 }, reward: { coins: 300 } },
      { says: "A wall needs stone, lad. A lot of it.", wants: { stone: 300 }, reward: { coins: 400 } },
      { says: "Give me a tower with a view, and I'll sleep easy.", needs: ["A watchtower", have("watchtower"), { build: "watchtower" }], reward: { coins: 500 } },
    ],
    perk: { text: "Rook's drills: woodcutters cut 10% more", building: "woodcutter", mult: 1.1 },
  },
  mira: {
    name: "Mira", role: "the weaver", icon: "🧶", townhall: 4,
    steps: [
      { says: "I've a loom and nothing to put on it. Wool, if you have it?", wants: { wool: 50 }, reward: { coins: 300 } },
      { says: "My apprentice needs a proper workshop.", needs: ["A weaver at level 2", have("weaver", 1, 2), { select: "weaver" }], reward: { coins: 400 } },
      { says: "The duke's daughter is to wed. Cloth fit for a bride!", wants: { cloth: 30 }, reward: { coins: 800 } },
    ],
    perk: { text: "Mira's patterns: weavers make 15% more cloth", building: "weaver", mult: 1.15 },
  },
  tobin: {
    name: "Tobin", role: "the smith", icon: "⚒️", townhall: 5,
    steps: [
      { says: "No iron, no smith. Bring me ore and I'll show you good work.", wants: { iron: 40 }, reward: { coins: 400 } },
      { says: "My forge is too small for real work.", needs: ["A smithy at level 2", have("smithy", 1, 2), { select: "smithy" }], reward: { coins: 500 } },
      { says: "Tools for every farmhand in the valley. That's my dream.", wants: { tools: 40 }, reward: { coins: 1200 } },
    ],
    perk: { text: "Tobin's craft: mines dig 15% more iron", building: "mine", mult: 1.15 },
  },
};

export const FOLK_ORDER: FolkId[] = ["bram", "ada", "rook", "mira", "tobin"];

export interface FolkState { step: number; next: number }

export const folkOf = (s: GameState, id: FolkId): FolkState => s.folk?.[id] ?? { step: 0, next: 0 };
export const folkDone = (s: GameState, id: FolkId) => folkOf(s, id).step >= FOLK[id].steps.length;

/** The townsfolk with something to ask right now. */
export function folkWaiting(s: GameState, now: number): FolkId[] {
  const th = analyze(s).townhallLevel;
  return FOLK_ORDER.filter((id) => FOLK[id].townhall <= th && !folkDone(s, id) && now >= folkOf(s, id).next);
}

/** The step a villager is on, or null when done. */
export const folkStep = (s: GameState, id: FolkId) => FOLK[id].steps[folkOf(s, id).step] ?? null;

export function folkBlocker(s: GameState, id: FolkId, now: number): string | null {
  const f = FOLK[id];
  if (!f) return "Nobody by that name";
  if (folkDone(s, id)) return `${f.name} has all they asked for`;
  if (analyze(s).townhallLevel < f.townhall) return `${f.name} has not come to town yet`;
  if (now < folkOf(s, id).next) return `${f.name} is busy for now`;
  const step = folkStep(s, id)!;
  if (step.wants && !canAfford(s.resources, step.wants)) return "Not enough goods";
  if (step.needs && !step.needs[1](s)) return `Needs: ${step.needs[0]}`;
  return null;
}

/** Help a villager with their current step. */
export function helpFolk(state: GameState, id: FolkId, now: number): Result {
  const s = advance(state, now);
  const why = folkBlocker(s, id, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const f = FOLK[id], cur = folkOf(next, id), step = f.steps[cur.step];
  for (const [r, v] of Object.entries(step.wants ?? {}) as [Resource, number][]) next.resources[r] -= v;
  for (const [r, v] of Object.entries(step.reward) as [Resource, number][]) next.resources[r] += v;
  next.folk = { ...next.folk, [id]: { step: cur.step + 1, next: now + FOLK_WAIT_MS } };
  const done = cur.step + 1 >= f.steps.length;
  chronicle(next, now, done ? `${f.name}, ${f.role}, has all they hoped for. ${f.perk.text}.` : `The town helped ${f.name}, ${f.role}.`);
  return { ok: true, state: next };
}

/** Output multiplier from finished stories for a building type. */
export function folkMult(s: GameState, type: BuildingType) {
  let m = 1;
  for (const id of FOLK_ORDER) { const p = FOLK[id].perk; if (p.building === type && p.mult && folkDone(s, id)) m *= p.mult; }
  return m;
}

/** Mood from finished stories. */
export const folkMood = (s: GameState) => FOLK_ORDER.reduce((n, id) => n + (folkDone(s, id) ? FOLK[id].perk.mood ?? 0 : 0), 0);
