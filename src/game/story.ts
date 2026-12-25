// Story chapters: town-wide stories that open once the guided goals are done.
// Each chapter has three stages (hand over goods, or reach something in the
// town), then a choice between two endings, each with a lasting perk. One
// chapter runs at a time, in order; the next opens when its Town Hall level
// is reached. Pure.

import { BUILDINGS, RESOURCE_META, type BuildingType, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { soldiersOf } from "./army";
import { neighbourTowns } from "./bridges";
import { GOALS, goalIndex, type GoalShow } from "./goals";
import { defenceOf } from "./raids";
import { stewardBoons } from "./steward";
import { lordPerks } from "./warlord";
import { WONDERS } from "./wonders";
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

/** Hands at work in a building of this type. */
function crewStep(s: GameState, a: Analysis, t: BuildingType): StoryStep {
  return { text: `Have somebody working at the ${nameOf(t)}`, done: s.buildings.some((b) => b.type === t && (a.reports.get(b.id)?.staffed ?? 0) > 0), show: { select: t }, label: "Staff it" };
}
/** So much of a good in the stores at once. It is not taken. */
function storeStep(s: GameState, a: Analysis, good: Resource, n: number): StoryStep {
  const have = Math.floor(s.resources[good]), full = a.storage < n, m = makerOf(s, a, good);
  return {
    text: `Have ${n.toLocaleString("en")} ${RESOURCE_META[good].label.toLowerCase()} in store (you have ${have.toLocaleString("en")}${full ? `, and the stores hold only ${a.storage.toLocaleString("en")}` : ""})`, done: have >= n,
    ...(full ? { show: { build: "warehouse" as const }, label: "Build a warehouse" } : m ?? {}),
  };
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
    intro: "A sweating sickness has come up the river from the south. Towns downstream have closed their gates. The town must be ready before it arrives.",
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
  {
    id: "players", title: "The Players' Cart", icon: "🎭", townhall: 5,
    intro: "A painted cart breaks its axle at the town gate. Its owners are travelling players with nowhere to be. They offer a bargain: give us a stage, and we will stay.",
    stages: [
      { text: "The axle is split from end to end, and half the scenery went into the ditch.", task: "Mend the players' cart", wants: { planks: 200, tools: 20 } },
      { text: "Players without a stage are only noisy neighbours. They have already drawn one on the tavern door.", task: "Give them a theatre", steps: (s, a) => [buildStep(s, a, "theatre"), crewStep(s, a, "theatre")] },
      { text: "Opening night is close. The king has no cloak, and the king's army is thirsty.", task: "Send cloth and ale for opening night", wants: { cloth: 60, ale: 40 } },
    ],
    endings: [
      { label: "Take the show to the markets", text: "The players wear town cloth and praise town ale in every village they pass, and buyers follow the cart home.", perk: { kind: "output", types: ["weaver", "brewery"], mult: 1.1 }, perkText: "Weavers and breweries make 10% more" },
      { label: "Teach the town's children to act", text: "Every barn has a stage in it now, and nobody can cross the square without being asked to play a tree.", perk: { kind: "mood", value: 3 }, perkText: "+3 mood" },
    ],
  },
  {
    id: "book", title: "The Nameless Book", icon: "📖", townhall: 6,
    intro: "A little book is going from hand to hand. It names no author, and it says what everybody thinks about the council and nobody says aloud.",
    stages: [
      { text: "The copies are written by hand and full of mistakes. If the town is to read it, says the schoolteacher, let it read it properly.", task: "Print the book in the town", steps: (s, a) => [buildStep(s, a, "glassworks"), buildStep(s, a, "printer"), crewStep(s, a, "printer")] },
      { text: "Everybody wants one. The baker wants two, one to read and one to wave.", task: "Send books to every street", wants: { books: 60 } },
      { text: "The book asks for fair laws and a contented town. The council would rather like to say it had both already.", task: "Answer the book", steps: (s) => {
        const mood = Math.floor(s.contentment ?? 0);
        return [
          { text: "Pass a law in the Laws panel", done: !!s.laws?.length, show: { panel: "laws" }, label: "Open Laws" },
          { text: `Bring the town's mood to 65 (it is ${mood})`, done: mood >= 65, show: { panel: "mood" }, label: "Open Mood" },
        ];
      } },
    ],
    endings: [
      { label: "Find the author and hire them", text: "It was the lamplighter. The lamplighter now runs the best print shop on the river.", perk: { kind: "output", types: ["printer", "glassworks", "jeweller"], mult: 1.1 }, perkText: "Printers, glassworks and jewellers make 10% more" },
      { label: "Let the secret keep", text: "Nobody ever found out, and everybody is quite sure it was somebody else.", perk: { kind: "mood", value: 3 }, perkText: "+3 mood" },
    ],
  },
  {
    id: "drowned", title: "The Drowned King", icon: "🔱", townhall: 7,
    intro: "In a dry summer the river falls, and a gate of black stone stands up out of the mud. The oldest stories say a king went down behind it with his whole court.",
    stages: [
      { text: "Somebody must have written down what is behind that gate. The answer is out in the hills, or in a chest at the bottom of one.", task: "Look for the king's story", steps: (s, a) => {
        const out = s.expeditionSeq ?? 0, got = s.relics?.length ?? 0;
        return [
          { text: `Send three expeditions (${Math.min(3, out)} so far)`, done: out >= 3, show: { panel: "expeditions" }, label: "Expeditions" },
          buildStep(s, a, "museum"),
          { text: `Bring home four relics for the museum (${Math.min(4, got)} so far): expeditions, lost places and far ports have them`, done: got >= 4, show: { panel: "expeditions" }, label: "Expeditions" },
        ];
      } },
      { text: "The carving on the gate matches. It opens outwards, against the whole weight of the river.", task: "Build a dam and a winch", wants: { stone: 800, iron: 150, planks: 300 } },
      { text: "Behind it are steps, and at the bottom of the steps a boat, still tied. The old charts in it show a way to the sea.", task: "Follow the king's charts", steps: (s, a) => [buildStep(s, a, "shipyard"), { text: "Build a boat there, and have it come home from a voyage to a far port", done: (s.voyagesDone ?? 0) >= 1, show: { select: "shipyard" }, label: "Shipyard" }] },
    ],
    endings: [
      { label: "Bring up the king's stone", text: "The court was built of the best stone in the valley, and the masons have learned how it was cut.", perk: { kind: "output", types: ["quarry", "mine"], mult: 1.1 }, perkText: "Quarries and mines make 10% more" },
      { label: "Close the gate and let him sleep", text: "The river came back over the gate in the night. The town feels it did the right thing.", perk: { kind: "mood", value: 4 }, perkText: "+4 mood" },
    ],
  },
  {
    id: "winter", title: "The Long Winter", icon: "❄️", townhall: 8,
    intro: "The geese left a month early. The oldest farmer in the valley has bought a second coat, and will not say why.",
    stages: [
      { text: "If this is to be a long one, the stores must be full before the first snow. Nothing is taken: it only has to be there.", task: "Fill the stores", steps: (s, a) => [storeStep(s, a, "wood", 2000), storeStep(s, a, "grain", 1000), storeStep(s, a, "fish", 1000)] },
      { text: "The snow comes, and with it people from the hill farms, on foot, with what they could carry.", task: "Feed and clothe the hill people", wants: { bread: 800, cloth: 100 } },
      { text: "They do not want to go back. They would like to know if there is room.", task: "Make room for them", steps: (_s, a) => [{ text: `Grow to 90 residents (there are ${a.residents})`, done: a.residents >= 90, show: { build: "townhouse" }, label: "Build a townhouse" }] },
    ],
    endings: [
      { label: "Keep the great store for good", text: "Every autumn the town fills the store together, and nobody has to be asked.", perk: { kind: "output", types: ["farm", "bakery", "fishery"], mult: 1.08 }, perkText: "Farms, bakeries and fisheries make 8% more" },
      { label: "Hold a hearth night every year", text: "On the longest night every door in the town stands open, whatever the weather does.", perk: { kind: "mood", value: 4 }, perkText: "+4 mood" },
    ],
  },
  {
    id: "banners", title: "The Two Banners", icon: "🏴", townhall: 9,
    intro: "Two lords claim the same hill, a day's ride away. There is nothing on the hill. Both have written to ask which side the town is on.",
    stages: [
      { text: "A town with no soldiers will be given its answer. A town with soldiers may choose one.", task: "Have a guard of your own", steps: (s, a) => {
        const n = soldiersOf(s);
        return [buildStep(s, a, "barracks"), { text: `Train 12 soldiers (you have ${n})`, done: n >= 12, show: { panel: "army" }, label: "Open Army" }];
      } },
      { text: "While the lords argue, the roads are nobody's business but the bandits'.", task: "Keep the roads safe", steps: (s) => {
        const held = s.raidsHeld ?? 0;
        return [{ text: `Drive off three raids in all (${Math.min(3, held)} so far). Bandits come by themselves, most days`, done: held >= 3, show: { panel: "army" }, label: "Open Army" }];
      } },
      { text: "Both lords agree to sit at one table, if somebody else pays for what is on it.", task: "Lay the table for peace", wants: { bread: 600, ale: 200, fine: 40 } },
    ],
    endings: [
      { label: "Hold the hill for both of them", text: "Neither lord trusts the other, but both trust the town. The hill flies three banners now.", perk: { kind: "defence", perLevel: 25 }, perkText: "+25 defence per Town Hall level" },
      { label: "Turn the hill into a market", text: "It turns out the hill is exactly half way between everywhere.", perk: { kind: "output", types: "all", mult: 1.05 }, perkText: "Every workplace makes 5% more" },
    ],
  },
  {
    id: "hundred", title: "The Hundredth Year", icon: "🎆", townhall: 10,
    intro: "The steward has been counting on his fingers, and then on other people's. By the oldest stone in the square, the town is a hundred years old.",
    stages: [
      { text: "A hundred years deserves something that will still be there in another hundred.", task: "Raise a wonder", steps: (s) => {
        const mine = WONDERS.find((w) => s.buildings.some((b) => b.type === w)), up = mine && s.buildings.find((b) => b.type === mine)!;
        return [{ text: up && up.level < 1 ? `The ${BUILDINGS[mine!].name} are going up now` : "Build one of the three wonders: gardens, colossus or observatory", done: !!up && up.level >= 1, show: up ? { id: up.id } : { build: "gardens" }, label: up ? "Look" : "Build it", ...(up ? {} : { cost: BUILDINGS.gardens.cost }) }];
      } },
      { text: "Everybody who ever left has been written to. Rather a lot of them have written back.", task: "Lay in the feast", wants: { bread: 1500, ale: 400, fine: 80 } },
      { text: "The tables run from the hall to the river. It only wants somebody to begin.", task: "Hold the hundredth-year festival", steps: (s) => {
        const mood = Math.floor(s.contentment ?? 0);
        return [
          { text: `Bring the town's mood to 75 (it is ${mood})`, done: mood >= 75, show: { panel: "mood" }, label: "Open Mood" },
          { text: "Hold a festival from the Mood panel, and come back while it runs", done: (s.festivalUntil ?? 0) > s.time, show: { panel: "mood" }, label: "Plan a festival" },
        ];
      } },
    ],
    endings: [
      { label: "Carve every name into the square", text: "It took the masons a month. People still stop to find their own, and then their grandmother's.", perk: { kind: "mood", value: 5 }, perkText: "+5 mood" },
      { label: "Open the gates to the realm", text: "They came for the feast and stayed for the work. The town has never been so busy.", perk: { kind: "output", types: "all", mult: 1.06 }, perkText: "Every workplace makes 6% more" },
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
export const storyPerks = (s: GameState): Perk[] => storyOf(s).endings.map((e, i) => CHAPTERS[i]?.endings[e]?.perk).filter((p): p is Perk => !!p).concat(lordPerks(s), stewardBoons(s));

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
