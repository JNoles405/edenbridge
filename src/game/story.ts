// Story chapters: town-wide stories that open once the guided goals are done.
// Each chapter has three stages (hand over goods, or reach something in the
// town), then a choice between two endings, each with a lasting perk. One
// chapter runs at a time, in order; the next opens when its Town Hall level
// is reached. Pure.

import { BUILDINGS, type BuildingType, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { GOALS, goalIndex } from "./goals";
import { lordPerks } from "./warlord";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export type Perk =
  | { kind: "output"; types: BuildingType[] | "all"; mult: number }
  | { kind: "mood"; value: number }
  | { kind: "defence"; perLevel: number };

export interface StoryStage {
  /** The story so far, in the narrator's voice. */
  text: string;
  /** What to do, short. */
  task: string;
  wants?: ResourceBag;
  needs?: (s: GameState, a: Analysis) => boolean;
  /** For a `needs` stage: [have, want] for a progress bar. */
  progress?: (s: GameState, a: Analysis) => [number, number];
}

export interface Ending { label: string; text: string; perk: Perk; perkText: string }

export interface Chapter {
  id: string;
  title: string;
  icon: string;
  townhall: number;
  intro: string;
  stages: StoryStage[];
  endings: [Ending, Ending];
}

const count = (s: GameState, t: BuildingType) => s.buildings.filter((b) => b.type === t && b.level >= 1).length;
const built = (t: BuildingType, n = 1) => ({
  needs: (s: GameState) => count(s, t) >= n,
  progress: (s: GameState): [number, number] => [Math.min(n, count(s, t)), n],
});

export const CHAPTERS: Chapter[] = [
  {
    id: "bridge", title: "The Old Bridge", icon: "🌉", townhall: 3,
    intro: "The ferryman remembers a stone bridge downriver, washed away in his grandfather's day. Raise it again, he says, and the whole valley will come to market.",
    stages: [
      { text: "The old piers still stand in the shallows. The masons need stone for the arches and planks for the centring.", task: "Send stone and planks to the masons", wants: { stone: 300, planks: 150 } },
      { text: "The work is long and the river is cold. The masons will not lift another block on an empty stomach.", task: "Feed the masons", wants: { bread: 200 } },
      { text: "The arches are closed. Now the road beyond must reach a neighbour, or the bridge goes nowhere.", task: "Build a bridge to a neighbouring town", needs: (s) => (s.bridges?.open.length ?? 0) >= 1, progress: (s) => [Math.min(1, s.bridges?.open.length ?? 0), 1] },
    ],
    endings: [
      { label: "Hold a market on the bridge", text: "Stalls line the parapets, and bakers and sawyers sell their wares to every traveller.", perk: { kind: "output", types: ["bakery", "sawmill"], mult: 1.1 }, perkText: "Bakeries and sawmills make 10% more" },
      { label: "Raise a shrine to the river", text: "A little shrine stands at the bridge's crown, and the town feels the river is on its side.", perk: { kind: "mood", value: 3 }, perkText: "+3 mood" },
    ],
  },
  {
    id: "fever", title: "The Fever Year", icon: "🤒", townhall: 4,
    intro: "A sweating sickness has come up the river from the south. Towns downstream have closed their gates. Edenbridge must be ready before it arrives.",
    stages: [
      { text: "Old remedies first: someone must know the herbs, and have a place to nurse the sick.", task: "Have a working herbalist", ...built("herbalist") },
      { text: "The herbalist says the fever follows foul water. Clean wells and covered drains will keep it out.", task: "Have two wells and a drain", needs: (s) => count(s, "well") >= 2 && count(s, "drain") >= 1, progress: (s) => [Math.min(2, count(s, "well")) + Math.min(1, count(s, "drain")), 3] },
      { text: "The fever reached the valley, but found the town ready. Now the sick need feeding while they mend.", task: "Send food to the sick", wants: { bread: 300, fish: 100 } },
    ],
    endings: [
      { label: "Found a hospital ward", text: "The nursing house stays open, and people sleep easier knowing it is there.", perk: { kind: "mood", value: 4 }, perkText: "+4 mood" },
      { label: "Keep the town strong", text: "The fever taught the town to keep its larders full: farmers and fishers work with a will.", perk: { kind: "output", types: ["farm", "fishery"], mult: 1.1 }, perkText: "Farms and fisheries make 10% more" },
    ],
  },
  {
    id: "crown", title: "The Iron Crown", icon: "👑", townhall: 5,
    intro: "A rider brings word: the old king's iron crown was lost to bandits in the hills. Whoever returns it will have the crown's favour.",
    stages: [
      { text: "First the town must show it can stand against the bandits who hold the hill roads.", task: "Drive off a band of bandits", needs: (s) => (s.raidsHeld ?? 0) >= 1, progress: (s) => [Math.min(1, s.raidsHeld ?? 0), 1] },
      { text: "The crown is found, cracked and black. The smiths will need good iron and the finest tools to mend it.", task: "Send iron and tools to the smiths", wants: { iron: 100, tools: 50 } },
      { text: "A crown must be returned by a town worthy of it.", task: "Raise the Town Hall to level 6", needs: (_s, a) => a.townhallLevel >= 6, progress: (_s, a) => [Math.min(6, a.townhallLevel), 6] },
    ],
    endings: [
      { label: "Ask for a standing guard", text: "The crown sends a company of guards to keep the town.", perk: { kind: "defence", perLevel: 20 }, perkText: "+20 defence per Town Hall level" },
      { label: "Ask for the crown's favour", text: "Royal favour opens doors: every workshop in the town has more orders than it can fill.", perk: { kind: "output", types: "all", mult: 1.05 }, perkText: "Every workplace makes 5% more" },
    ],
  },
];

export interface Story {
  /** Index of the current chapter (CHAPTERS.length when all are done). */
  chapter: number;
  /** Stage within it; stages.length means the ending is to be chosen. */
  stage: number;
  /** The ending picked for each finished chapter (0 or 1). */
  endings: number[];
}

export const storyOf = (s: GameState): Story => s.story ?? { chapter: 0, stage: 0, endings: [] };

/** The chapter open now, or null (none yet, or all done). */
export function openChapter(s: GameState, a: Analysis = analyze(s)): Chapter | null {
  const st = storyOf(s), c = CHAPTERS[st.chapter];
  if (!c) return null;
  if (goalIndex(s) < GOALS.length && a.townhallLevel < c.townhall + 1) return null;
  return a.townhallLevel >= c.townhall ? c : null;
}

/** Why the current stage cannot be completed now, or null. */
export function stageBlocker(s: GameState, a: Analysis = analyze(s)): string | null {
  const c = openChapter(s, a);
  if (!c) return "No chapter is open";
  const st = storyOf(s), stage = c.stages[st.stage];
  if (!stage) return "Choose how the chapter ends";
  if (stage.wants && !canAfford(s.resources, stage.wants)) return "Not enough goods yet";
  if (stage.needs && !stage.needs(s, a)) return "Not done yet";
  return null;
}

export function completeStage(state: GameState, now: number): Result {
  const s = advance(state, now);
  const a = analyze(s);
  const why = stageBlocker(s, a);
  if (why) return { ok: false, error: why };
  const c = openChapter(s, a)!, st = storyOf(s);
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(c.stages[st.stage].wants ?? {})) next.resources[r as keyof typeof next.resources] -= v as number;
  next.story = { ...st, stage: st.stage + 1 };
  return { ok: true, state: next };
}

export function chooseEnding(state: GameState, pick: number, now: number): Result {
  const s = advance(state, now);
  const c = openChapter(s);
  const st = storyOf(s);
  if (!c || st.stage < c.stages.length) return { ok: false, error: "The chapter is not finished" };
  if (pick !== 0 && pick !== 1) return { ok: false, error: "Choose one of the two endings" };
  const next = structuredClone(s);
  next.story = { chapter: st.chapter + 1, stage: 0, endings: [...st.endings, pick] };
  chronicle(next, now, `${c.title}: ${c.endings[pick].text}`);
  return { ok: true, state: next };
}

/** The perks of every ending chosen so far, the rival lord's (warlord.ts) included. */
export const storyPerks = (s: GameState): Perk[] => storyOf(s).endings.map((e, i) => CHAPTERS[i]?.endings[e]?.perk).filter((p): p is Perk => !!p).concat(lordPerks(s));

/** Output multiplier from a list of perks, for one building type (workplaces only). Also used by heirlooms. */
export function perksOutputMult(perks: Perk[], type: BuildingType): number {
  if (!BUILDINGS[type].workers) return 1;
  let m = 1;
  for (const p of perks) if (p.kind === "output" && (p.types === "all" || p.types.includes(type))) m *= p.mult;
  return m;
}
export const perksMood = (perks: Perk[]) => perks.reduce((n, p) => n + (p.kind === "mood" ? p.value : 0), 0);
export function perksDefence(s: GameState, perks: Perk[]): number {
  const th = s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
  return perks.reduce((n, p) => n + (p.kind === "defence" ? p.perLevel * th : 0), 0);
}
export const storyOutputMult = (s: GameState, type: BuildingType) => perksOutputMult(storyPerks(s), type);
export const storyMood = (s: GameState) => perksMood(storyPerks(s));
export const storyDefence = (s: GameState) => perksDefence(s, storyPerks(s));
