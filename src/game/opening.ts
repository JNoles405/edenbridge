// What a new town shows of the interface. Everything at once buries the one
// thing to do next, so buttons, cards and building groups come in as the goals
// reach them, each with a word on what it is for. A town of Town Hall 3 has the
// lot. Pure: read from the state, nothing is stored.

import { BUILDINGS, type BuildingType } from "./config";
import { COUNCIL_TOWNHALL } from "./council";
import { GOALS, goalIndex } from "./goals";
import type { GameState } from "./sim";

export type Feature = "advice" | "daily" | "orders" | "research" | "season" | "town" | "world" | "more" | "council";
/** From this Town Hall nothing is held back for being new. */
export const FULL_TOWNHALL = 3;

/** The place in the goals, by title, so that the list can be changed without breaking this. */
const from = (title: string) => GOALS.findIndex((g) => g.title === title);
const OPENS: Record<Feature, { goal?: string; hall: number; icon: string; text: string }> = {
  advice: { goal: "Open a quarry", hall: 2, icon: "🧭", text: "The Advisor now points out what the town lacks" },
  daily: { goal: "Plant a farm", hall: 2, icon: "🎁", text: "A gift is waiting every day: see the Notices" },
  orders: { goal: "Deliver an order", hall: 2, icon: "📜", text: "The Orders board is open: goods for coins" },
  research: { goal: "Begin a study", hall: 2, icon: "📚", text: "Research is open: pick a first study" },
  season: { goal: "Plant 2 gardens by the homes", hall: 2, icon: "🎄", text: "A festival is on: see the Notices" },
  town: { hall: 2, icon: "📖", text: "The quest log is open: everything you are asked to do, in one place" },
  world: { hall: 2, icon: "🧭", text: "The world map is open, and scouts can explore the land around" },
  more: { hall: 2, icon: "⭐", text: "Scenarios, the town of the day and the weekly challenge are in the menu" },
  council: { hall: COUNCIL_TOWNHALL, icon: "🏛️", text: "Trade, laws and the council are open" },
};
export const FEATURES = Object.keys(OPENS) as Feature[];
export const featureNews = (f: Feature) => `${OPENS[f].icon} ${OPENS[f].text}`;

/** Whether this part of the interface is shown yet. */
export function opened(s: GameState, townhall: number, f: Feature): boolean {
  if (s.challenge || townhall >= FULL_TOWNHALL || goalIndex(s) >= GOALS.length) return true;
  const o = OPENS[f];
  return townhall >= o.hall || (o.goal !== undefined && goalIndex(s) >= from(o.goal));
}

/** Whether a building's card is worth showing: what can be built, and what the next Town Hall brings. */
export const cardShown = (townhall: number, type: BuildingType) => townhall >= FULL_TOWNHALL || BUILDINGS[type].unlockAt <= townhall + 1;
