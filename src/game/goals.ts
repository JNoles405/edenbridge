// The guided first hours: a chain of goals that teaches one system at a time.
// The town works on one goal at a time; when it is met the player claims a
// small reward and the next goal appears. Pure: goals only read the state.

import { type BuildingType, type ResourceBag } from "./config";
import { floodRisk } from "./floods";
import { contentmentOf } from "./mood";
import { seasonAt } from "./seasons";
import type { Analysis, GameState } from "./sim";

export interface Goal {
  title: string;
  /** One line on why it matters: the lesson. */
  hint: string;
  reward: ResourceBag;
  /** How far along the town is, as [have, want]. */
  progress: (s: GameState, a: Analysis) => [number, number];
  /** What "Show me" does: place a building, select one, or open a panel. */
  show?: GoalShow;
}

export type GoalShow = { build: BuildingType; /** A home it should stand close to. */ near?: number } | { select: BuildingType } | { id: number } | { panel: "orders" | "research" | "mood" | "bridges" | "laws" | "stores" | "army" | "favours" | "finds" | "expeditions" };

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
  { title: "Build 2 cottages", show: { build: "house" }, hint: "Cottages house the residents who work and pay taxes. Build them beside a road.",
    reward: { coins: 100, wood: 60 }, progress: (s, a) => count(working(s, a, "house"), 2) },
  { title: "Feed the cottages", show: { build: "fishery" }, hint: "Cottages eat fish or bread, and bread needs a bakery (Town Hall 2). A fishery on the riverbank feeds them now.",
    reward: { coins: 120, wood: 60 }, progress: (s, a) => count(working(s, a, "fishery"), 1) },
  { title: "Staff a woodcutter", show: { build: "woodcutter" }, hint: "Workplaces need residents. A woodcutter by the forest cuts more.",
    reward: { coins: 80, stone: 30 }, progress: (s, a) => count(staffedOf(s, a, "woodcutter"), 2) },
  { title: "Open a quarry", show: { build: "quarry" }, hint: "Stone builds bigger things. Quarries cut more beside rocks.",
    reward: { coins: 100, wood: 40 }, progress: (s, a) => count(working(s, a, "quarry"), 1) },
  { title: "Plant a farm", show: { build: "farm" }, hint: "Grain is for later: at Town Hall 2 a bakery turns it into bread. Farms grow more beside water.",
    reward: { coins: 100, bread: 30 }, progress: (s, a) => count(working(s, a, "farm"), 1) },
  { title: "Deliver an order", show: { panel: "orders" }, hint: "The 📜 Orders board pays coins and reputation for goods.",
    reward: { coins: 120 }, progress: (s) => count(s.reputation ?? 0, 1) },
  { title: "Raise the Town Hall to level 2", show: { select: "townhall" }, hint: "A bigger Town Hall unlocks the bakery, sawmill, warehouse and new studies.",
    reward: { coins: 150, stone: 60 }, progress: (_s, a) => count(a.townhallLevel, 2) },
  { title: "Bake bread", show: { build: "bakery" }, hint: "A bakery turns grain into bread. Hungry cottages pay half and grow unhappy.",
    reward: { coins: 120, grain: 60 }, progress: (s, a) => count(working(s, a, "bakery"), 1) },
  { title: "Dig a well", show: { build: "well" }, hint: "Summer sets wooden buildings on fire. A well puts out fires within 3 tiles.",
    reward: { coins: 80, stone: 30 }, progress: (s, a) => count(working(s, a, "well"), 1) },
  { title: "Begin a study", show: { panel: "research" }, hint: "📚 Research changes the rules: faster farms, longer reach, warmer homes.",
    reward: { coins: 150 }, progress: (s) => count(s.research?.current || s.research?.done.length ? 1 : 0, 1) },
  { title: "Store 300 wood for winter", show: { build: "woodcutter" }, hint: "In winter every cottage burns wood. Cold homes sulk, fall ill and strike.",
    reward: { coins: 150, planks: 20 }, progress: (s) => count(Math.floor(s.resources.wood), 300) },
  { title: "Grow to 40 residents", show: { build: "house" }, hint: "More homes, more hands. Keep jobs and food in step with them.",
    reward: { coins: 300, planks: 40 }, progress: (_s, a) => count(a.residents, 40) },
  { title: "A content town: mood 65", show: { panel: "mood" }, hint: "Gardens and fountains near homes, full bellies, warm hearths, a festival now and then.",
    reward: { coins: 400 }, progress: (s) => count(Math.floor(contentmentOf(s)), 65) },
];

export const goalIndex = (s: GameState) => s.goal ?? 0;
export const currentGoal = (s: GameState): Goal | undefined => GOALS[goalIndex(s)];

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
