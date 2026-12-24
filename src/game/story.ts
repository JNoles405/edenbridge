// Story chapters: town-wide stories that open once the guided goals are done.
// Each chapter has three stages (hand over goods, or reach something in the
// town), then a choice between two endings, each with a lasting perk. One
// chapter runs at a time, in order; the next opens when its Town Hall level
// is reached. Pure.

import { BUILDINGS, RESOURCE_META, type BuildingType, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { neighbourTowns } from "./bridges";
import { GOALS, goalIndex, type GoalShow } from "./goals";
import { defenceOf } from "./raids";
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
  /** What must be true in the town, one plain step at a time. All must be done. */
  steps?: (s: GameState, a: Analysis) => StoryStep[];
}

/** One line of a stage's checklist, with the button that takes the player there. */
export interface StoryStep { text: string; done: boolean; show?: GoalShow; label?: string; cost?: ResourceBag }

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
const nameOf = (t: BuildingType) => (t === "tradepost" ? BUILDINGS[t].name : BUILDINGS[t].name.toLowerCase());
/** "Build a herbalist", or how far the building of it has come. */
function buildStep(s: GameState, a: Analysis, t: BuildingType, n = 1): StoryStep {
  const have = count(s, t), nm = nameOf(t), up = s.buildings.find((b) => b.type === t && b.level < 1);
  const text = n > 1 ? `Build ${n} ${nm}s (you have ${Math.min(n, have)})` : `Build a ${nm}`;
  if (have >= n) return { text, done: true };
  if (up) return { text: `${text}: going up now`, done: false, show: { id: up.id }, label: "Look" };
  if (a.townhallLevel < BUILDINGS[t].unlockAt) return { text: `${text} (opens at Town Hall ${BUILDINGS[t].unlockAt})`, done: false, show: { select: "townhall" }, label: "Town Hall" };
  return { text, done: false, show: { build: t }, label: "Build it", cost: BUILDINGS[t].cost };
}

export const CHAPTERS: Chapter[] = [
  {
    id: "bridge", title: "The Old Bridge", icon: "🌉", townhall: 3,
    intro: "The ferryman remembers a stone bridge downriver, washed away in his grandfather's day. Raise it again, he says, and the whole valley will come to market.",
    stages: [
      { text: "The old piers still stand in the shallows. The masons need stone for the arches and planks for the centring.", task: "Send stone and planks to the masons", wants: { stone: 300, planks: 150 } },
      { text: "The work is long and the river is cold. The masons will not lift another block on an empty stomach.", task: "Feed the masons", wants: { bread: 200 } },
      { text: "The arches are closed. Now the road beyond must reach a neighbour, or the bridge goes nowhere.", task: "Open trade with a neighbouring town", steps: (s, a) => {
        const open = (s.bridges?.open.length ?? 0) >= 1, nb = neighbourTowns(s.seed)[0], post = buildStep(s, a, "tradepost");
        return [{ ...post, done: post.done || open }, { text: `In the Trade panel, press “Build the bridge” under ${nb.name}, or under another town`, done: open, show: { panel: "bridges" }, label: "Open Trade", cost: nb.cost }];
      } },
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
      { text: "Old remedies first: someone must know the herbs, and have a place to nurse the sick.", task: "Have a herbalist in the town", steps: (s, a) => [buildStep(s, a, "herbalist")] },
      { text: "The herbalist says the fever follows foul water. Clean wells and covered drains will keep it out.", task: "Have two wells and a drain", steps: (s, a) => [buildStep(s, a, "well", 2), buildStep(s, a, "drain")] },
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
      { text: "First the town must show it can stand against the bandits who hold the hill roads.", task: "Drive off a band of bandits", steps: (s, a) => {
        const held = (s.raidsHeld ?? 0) >= 1, tower = buildStep(s, a, "watchtower"), d = Math.round(defenceOf(s));
        return [{ ...tower, done: tower.done || held }, {
          text: s.raid ? `${s.raid.strength} bandits are on their way, and your defence is ${d}. Call the militia if that is too little` : `Hold off the next raid. Bandits come by themselves, most days. Your defence is ${d}: staffed watchtowers and soldiers raise it`,
          done: held, ...(count(s, "watchtower") ? { show: { select: "watchtower" as const }, label: "Watchtower" } : {}),
        }];
      } },
      { text: "The crown is found, cracked and black. The smiths will need good iron and the finest tools to mend it.", task: "Send iron and tools to the smiths", wants: { iron: 100, tools: 50 } },
      { text: "A crown must be returned by a town worthy of it.", task: "Raise the Town Hall to level 6", steps: (_s, a) => [{ text: `Raise the Town Hall to level 6 (it is ${a.townhallLevel})`, done: a.townhallLevel >= 6, show: { select: "townhall" }, label: "Town Hall" }] },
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
  if (stage.wants && !canAfford(s.resources, stage.wants)) return `You need ${shortOf(s, stage.wants).map(([r, n]) => `${n.toLocaleString("en")} more ${RESOURCE_META[r].label.toLowerCase()}`).join(" and ")}`;
  const left = stage.steps?.(s, a).filter((x) => !x.done).length ?? 0;
  return left ? `${left} ${left === 1 ? "step" : "steps"} left` : null;
}

/** The goods still missing from a list, and how many of each. */
export const shortOf = (s: GameState, wants: ResourceBag) =>
  (Object.entries(wants) as [Resource, number][]).filter(([r, n]) => s.resources[r] < n).map(([r, n]): [Resource, number] => [r, Math.ceil(n - s.resources[r])]);

/** Where a good comes from: the town's own maker of it, or one to build. */
export function makerOf(s: GameState, a: Analysis, good: Resource): { show: GoalShow; label: string } | null {
  const makes = (Object.keys(BUILDINGS) as BuildingType[]).filter((t) => t !== "townhall" && (BUILDINGS[t].produces?.[good] ?? 0) > 0);
  const own = makes.find((t) => count(s, t)), next = makes.find((t) => BUILDINGS[t].unlockAt <= a.townhallLevel);
  return own ? { show: { select: own }, label: `See the ${nameOf(own)}` } : next ? { show: { build: next }, label: `Build a ${nameOf(next)}` } : null;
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
