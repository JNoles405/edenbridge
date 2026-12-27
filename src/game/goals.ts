// The guided first hours: a chain of goals that teaches one system at a time.
// The town works on one goal at a time; when it is met the player claims a
// small reward and the next goal appears. Pure: goals only read the state.

import { BUILDINGS, type BuildingType, type ResourceBag } from "./config";
import { floodRisk } from "./floods";
import { contentmentOf } from "./mood";
import type { PastimeId } from "./pastimes";
import { seasonAt } from "./seasons";
import { jobsAt, type Analysis, type GameState } from "./sim";

export interface Goal {
  /** How many of the building it shows the town needs for this: with that many standing, no more are offered. */
  of?: number;
  title: string;
  /** One line on why it matters: the lesson. */
  hint: string;
  reward: ResourceBag;
  /** How far along the town is, as [have, want]. */
  progress: (s: GameState, a: Analysis) => [number, number];
  /** What "Show me" does: place a building, select one, or open a panel. */
  show?: GoalShow;
}

/** The version of the list below: a save from before counts the old one (goalsNow). */
export const GOAL_SET = 2;
/** Where each goal of the first list is in this one, by its place; its end is the end. */
const MOVED = [0, 1, 2, 3, 4, 5, 6, 13, 14, 7, 17, 18, 19];
export const goalsNow = (goal: number) => (goal >= MOVED.length ? GOALS.length : MOVED[goal]);

export type GoalShow = { /** A hands-on game (pastimes.ts), or the old mine (delve.ts). */ game: PastimeId | "mine" } | { build: BuildingType; /** A home it should stand close to. */ near?: number; /** Whose wish it is for (wishes.ts). */ wish?: number } | { select: BuildingType } | { id: number } | { panel: "orders" | "research" | "mood" | "bridges" | "laws" | "stores" | "army" | "favours" | "finds" | "expeditions" | "quests" | "bounties" | "steward" | "notices" };

/** The steward who guides a new town through its first goals. */
export const STEWARD = { name: "Steward Hale", icon: "🧑‍🌾" };

/** Finished, working buildings of a type (or any level for roads). */
function working(s: GameState, a: Analysis, type: BuildingType) {
  return s.buildings.filter((b) => b.type === type && a.reports.get(b.id)?.active).length;
}
const staffedOf = (s: GameState, a: Analysis, type: BuildingType) =>
  s.buildings.filter((b) => b.type === type).reduce((n, b) => n + (a.reports.get(b.id)?.staffed ?? 0), 0);
const count = (n: number, want: number): [number, number] => [Math.min(n, want), want];

export const GOALS: Goal[] = [
  { title: "Build 2 cottages", of: 2, show: { build: "house" }, hint: "Cottages house the residents who work and pay taxes. Build them beside a road.",
    reward: { coins: 100, wood: 60 }, progress: (s, a) => count(working(s, a, "house"), 2) },
  { title: "Feed the cottages", of: 1, show: { build: "fishery" }, hint: "Cottages eat fish or bread, and bread needs a bakery (Town Hall 2). A fishery on the riverbank feeds them now.",
    reward: { coins: 120, wood: 60 }, progress: (s, a) => count(working(s, a, "fishery"), 1) },
  { title: "Staff a woodcutter", of: 1, show: { build: "woodcutter" }, hint: "Workplaces need residents. A woodcutter by the forest cuts more.",
    reward: { coins: 80, stone: 30 }, progress: (s, a) => count(staffedOf(s, a, "woodcutter"), 2) },
  { title: "Open a quarry", of: 1, show: { build: "quarry" }, hint: "Stone builds bigger things. Quarries cut more beside rocks.",
    reward: { coins: 100, wood: 40 }, progress: (s, a) => count(working(s, a, "quarry"), 1) },
  { title: "Plant a farm", of: 1, show: { build: "farm" }, hint: "Grain is for later: at Town Hall 2 a bakery turns it into bread. Farms grow more beside water.",
    reward: { coins: 100, bread: 30 }, progress: (s, a) => count(working(s, a, "farm"), 1) },
  { title: "Deliver an order", show: { panel: "orders" }, hint: "The 📜 Orders board pays coins and reputation for goods. Press Deliver on one you have the goods for.",
    reward: { coins: 120 }, progress: (s) => count(s.filled ?? 0, 1) },
  { title: "Grow to 28 residents", show: { build: "house" }, hint: "The quarry and the farm want more hands. Two more cottages will do it. Tap a workplace and press + to send people there.",
    reward: { wood: 80, stone: 70 }, progress: (_s, a) => count(a.residents, 28) },
  { title: "Begin a study", show: { panel: "research" }, hint: "📚 Research changes the rules: faster farms, longer reach, warmer homes. Pick any study and press it: it runs by itself.",
    reward: { coins: 150, wood: 60, stone: 40 }, progress: (s) => count(s.research?.current || s.research?.done.length ? 1 : 0, 1) },
  { title: "Plant 2 gardens by the homes", of: 2, show: { build: "garden" }, hint: "🌷 Pretty things nearby make a cottage pay more. A garden reaches 2 tiles, so put each one between homes.",
    reward: { coins: 100, wood: 80, stone: 50 }, progress: (s) => count(s.buildings.filter((b) => b.type === "garden" && b.level >= 1).length, 2) },
  { title: "Catch your own supper", show: { game: "fish" }, hint: "🎣 Some places can be played by hand. Cast a line at the fishery: three prizes a day.",
    reward: { coins: 80, wood: 80, stone: 50 }, progress: (s) => count(s.pastimes?.best.fish === undefined ? 0 : 1, 1) },
  { title: "Put 8 people in the quarries", of: 2, show: { build: "quarry" }, hint: "The Town Hall needs a lot of stone. Open a second quarry, then tap each one and press + for more workers.",
    reward: { coins: 120, wood: 100, stone: 70 }, progress: (s, a) => count(staffedOf(s, a, "quarry"), 8) },
  { title: "Fill 3 orders", show: { panel: "orders" }, hint: "📜 Each order says what it wants. Short of something? Send more people to the place that makes it, or turn the order down for a new one.",
    reward: { wood: 150, stone: 40 }, progress: (s) => count(s.filled ?? 0, 3) },
  { title: "Raise the Town Hall to level 2", show: { select: "townhall" }, hint: "A bigger Town Hall unlocks the bakery, the sawmill, expeditions and the world map. Tap it and press Upgrade.",
    reward: { coins: 200, wood: 150, stone: 60 }, progress: (_s, a) => count(a.townhallLevel, 2) },
  { title: "Bake bread", of: 1, show: { build: "bakery" }, hint: "A bakery turns grain into bread. Hungry cottages pay half and grow unhappy.",
    reward: { coins: 120, grain: 60 }, progress: (s, a) => count(working(s, a, "bakery"), 1) },
  { title: "Dig a well", of: 1, show: { build: "well" }, hint: "Summer sets wooden buildings on fire. A well puts out fires within 3 tiles.",
    reward: { coins: 80, stone: 30 }, progress: (s, a) => count(working(s, a, "well"), 1) },
  { title: "Raise a cottage to level 2", show: { select: "house" }, hint: "A bigger cottage holds more people on the same ground. Tap one and press Upgrade.",
    reward: { coins: 150, bread: 30 }, progress: (s) => count(s.buildings.filter((b) => b.type === "house" && b.level >= 2).length, 1) },
  { title: "Send out a scouting party", show: { panel: "expeditions" }, hint: "🥾 Scouts come back in two hours with timber, stone and sometimes more, even if you close the game.",
    reward: { coins: 100, wood: 60 }, progress: (s) => count(s.expeditionSeq ?? 0, 1) },
  { title: "Store 200 wood for winter", show: { build: "woodcutter" }, hint: "In winter every cottage burns wood. Cold homes sulk, fall ill and strike. One more woodcutter by the forest will do it.",
    reward: { coins: 150, planks: 20 }, progress: (s) => count(Math.floor(s.resources.wood), 200) },
  { title: "Grow to 40 residents", show: { build: "house" }, hint: "More homes, more hands. Keep jobs and food in step with them.",
    reward: { coins: 300, planks: 40 }, progress: (_s, a) => count(a.residents, 40) },
  { title: "A content town: mood 65", show: { panel: "mood" }, hint: "Gardens and fountains near homes, full bellies, warm hearths, a festival now and then.",
    reward: { coins: 400 }, progress: (s) => count(Math.floor(contentmentOf(s)), 65) },
];

export const goalIndex = (s: GameState) => s.goal ?? 0;
export const currentGoal = (s: GameState): Goal | undefined => GOALS[goalIndex(s)];

export interface Shown { show: GoalShow; /** What to say with it. */ say?: string; /** How many more to build. */ left?: number }
/** What "Show me" should do for a goal now: see to what already stands before offering another. */
export function showFor(s: GameState, a: Analysis, g: Goal): Shown | null {
  if (!g.show) return null;
  if (!("build" in g.show)) return { show: g.show };
  const type = g.show.build, def = BUILDINGS[type], mine = s.buildings.filter((b) => b.type === type), name = def.name.toLowerCase();
  const lost = def.needsRoad ? mine.find((b) => a.reports.get(b.id)?.connected === false) : undefined;
  if (lost) return { show: { id: lost.id }, say: `This ${name} has no road to the town: press “Lay a road to town”` };
  if (g.of === undefined || mine.length < g.of) return { show: g.show, left: g.of === undefined ? undefined : g.of - mine.length };
  const going = mine.find((b) => b.construction);
  if (going) return { show: { id: going.id }, say: `The ${name} is being built: ${Math.max(1, Math.ceil((going.construction!.endsAt - s.time) / 1000))} seconds left` };
  const short = def.workers ? mine.find((b) => (b.workers ?? 0) < jobsAt(type, b.level)) : undefined;
  if (short) return { show: { id: short.id }, say: a.idle > 0 ? `Press + to send people to this ${name}` : `This ${name} wants more people, and nobody is free: build another cottage` };
  return { show: { id: mine[0].id } };
}

export function goalMet(s: GameState, a: Analysis) {
  const g = currentGoal(s);
  if (!g) return false;
  const [have, want] = g.progress(s, a);
  return have >= want;
}

/**
 * A short warning about the season to come, or null. Shown in the last 30
 * minutes of a season, when there is something the town should do first.
 */
export function seasonAdvice(s: GameState, t: number, woodPerHourInWinter: number): string | null {
  const now = seasonAt(s, t);
  const left = now.endsAt - t;
  if (left > 30 * 60_000) return null;
  const mins = Math.ceil(left / 60_000);
  const has = (type: BuildingType) => s.buildings.some((b) => b.type === type && b.level >= 1);
  switch (now.season) {
    case "spring":
      return has("well") ? null : `☀️ Summer in ${mins} min: fires start in wooden buildings. Build a well near them.`;
    case "summer":
      return `🍂 Autumn in ${mins} min: the harvest fair comes, and woodcutters work faster. Stock wood for winter.`;
    case "autumn": {
      if (woodPerHourInWinter <= 0) return null;
      const hours = s.resources.wood / woodPerHourInWinter;
      return hours >= 2
        ? null
        : `❄️ Winter in ${mins} min: your wood lasts ${hours < 0.1 ? "no time" : `${hours.toFixed(1)} h`} of a 2 h winter. Cold homes fall ill and strike.`;
    }
    case "winter":
      return s.buildings.some((b) => b.level >= 1 && floodRisk(s, b))
        ? `🌱 Spring in ${mins} min: the river may flood riverside buildings. Levees beside them hold it back.`
        : null;
  }
}
