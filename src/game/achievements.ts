// Honours: town titles that grow with the population, and achievements for
// milestones. Both are checked at the end of every advance(), only ever gained,
// and each is written into the chronicle. A new title pays a purse of coins;
// an achievement adds a point of reputation. Pure: reads the state, and
// resolveHonours mutates only the state it is given.

import { wishesOf } from "./wishes";
import { hallShow } from "./hall";
import { foundRooms } from "./under";
import { loreOf } from "./lands";
import { ANIMAL_IDS, PAIR_MAX } from "./animals";
import { WORK_TOP, isWork } from "./works";
import { BEAUTY_CAP, BUILDINGS } from "./config";
import { chronicle } from "./chronicle";
import { GOALS } from "./goals";
import { TECH_MOST } from "./research";
import { TRADE_ORDER, tradeJobs } from "./school";
import type { Analysis, GameState } from "./sim";
import { fineCounts } from "./homes";

export interface Title {
  name: string;
  /** Residents needed. */
  residents: number;
  /** Coins paid when the town first earns it. */
  purse: number;
  /** The colour of the title's badge in the Honours panel. */
  flag: string;
}

export const TITLES: Title[] = [
  { name: "Hamlet", residents: 0, purse: 0, flag: "#9aa3ad" },
  { name: "Village", residents: 25, purse: 300, flag: "#4f8f4a" },
  { name: "Town", residents: 75, purse: 800, flag: "#3f6fbf" },
  { name: "Market Town", residents: 150, purse: 2000, flag: "#8f4fbf" },
  { name: "City", residents: 300, purse: 5000, flag: "#bf3f4f" },
  { name: "Great City", residents: 500, purse: 12000, flag: "#d9a520" },
];

/** The best title these residents earn (index into TITLES). */
export const titleFor = (residents: number) => TITLES.reduce((best, t, i) => (residents >= t.residents ? i : best), 0);
/** The town's title: earned titles are never lost. */
export const titleOf = (s: GameState) => TITLES[s.title ?? 0];

export interface Achievement {
  id: string;
  name: string;
  icon: string;
  /** What it takes, in the player's words. */
  text: string;
  met: (s: GameState, a: Analysis) => boolean;
}

const has = (s: GameState, a: Analysis, pred: (type: string, level: number) => boolean) =>
  s.buildings.some((b) => pred(b.type, b.level) && a.reports.get(b.id)?.active);

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first_home", name: "A Roof Overhead", icon: "🏠", text: "Finish a cottage.", met: (s, a) => has(s, a, (t) => t === "house") },
  { id: "fine_home", name: "Roses at the Gate", icon: "🌹", text: "See a home grow Handsome by itself. Its panel says what it wants nearby.", met: (s) => (s.finest ?? 0) >= 2 },
  { id: "fine_street", name: "The Best Address", icon: "🏘️", text: "Have 6 Grand homes at once.", met: (s) => fineCounts(s)[3] >= 6 },
  { id: "pop50", name: "Busy Streets", icon: "👥", text: "Home 50 residents.", met: (_s, a) => a.residents >= 50 },
  { id: "pop200", name: "Teeming", icon: "🏘️", text: "Home 200 residents.", met: (_s, a) => a.residents >= 200 },
  { id: "rich", name: "Full Coffers", icon: "💰", text: "Hold 10,000 coins.", met: (s) => s.resources.coins >= 10_000 },
  { id: "th5", name: "Seat of Power", icon: "🏛️", text: "Raise the Town Hall to level 5.", met: (_s, a) => a.townhallLevel >= 5 },
  { id: "th10", name: "Crown of the Valley", icon: "👑", text: "Raise the Town Hall to level 10.", met: (_s, a) => a.townhallLevel >= 10 },
  { id: "master", name: "Master Builder", icon: "🔨", text: "Bring any building to its highest level (10).", met: (s) => s.buildings.some((b) => b.level >= 10 && BUILDINGS[b.type].maxLevel >= 10) },
  { id: "trusted", name: "Trusted Supplier", icon: "📜", text: "Earn 10 reputation.", met: (s) => (s.reputation ?? 0) >= 10 },
  { id: "renowned", name: "Renowned", icon: "⭐", text: "Earn 50 reputation.", met: (s) => (s.reputation ?? 0) >= 50 },
  { id: "scholar", name: "Scholar", icon: "📚", text: "Finish 5 studies.", met: (s) => (s.research?.done.length ?? 0) >= 5 },
  { id: "sage", name: "Sage", icon: "🦉", text: "Finish every study.", met: (s) => (s.research?.done.length ?? 0) >= TECH_MOST },
  { id: "bridge", name: "Across the River", icon: "🌉", text: "Open a trade bridge to a neighbouring town, in the Trade panel.", met: (s) => (s.bridges?.open.length ?? 0) >= 1 },
  { id: "all_bridges", name: "Friends on Every Side", icon: "🤝", text: "Build bridges to all three neighbouring towns.", met: (s) => (s.bridges?.open.length ?? 0) >= 3 },
  { id: "beauty", name: "A Beautiful Town", icon: "🌷", text: "Decorate the town to its full beauty.", met: (s) => s.buildings.reduce((n, b) => n + (b.level >= 1 ? BUILDINGS[b.type].beauty ?? 0 : 0), 0) >= BEAUTY_CAP },
  { id: "midwinter_feast", name: "Midwinter Feast", icon: "🎄", text: "Send 3 feasts in one Midwinter festival.", met: (s) => (s.midwinter?.feasts ?? 0) >= 3 },
  { id: "two_flags", name: "Two Flags", icon: "🏝️", text: "Bring 10 boats home from a shared island.", met: (s) => (s.isleBoats ?? 0) >= 10 },
  { id: "known_about", name: "Known by Name", icon: "🚶", text: "Do 10 favours for people you met while walking your streets.", met: (s) => (s.walks?.done ?? 0) >= 10 },
  { id: "fields", name: "Good Ground", icon: "🌾", text: "Have a field whose soil is rich, after eight harvests.", met: (s) => s.buildings.some((b) => !!b.field && b.field.cuts >= 8 && b.field.soil >= 80) },
  { id: "hall", name: "Come In, Come In", icon: "🕯️", text: "Have 16 different things on show in the Great Hall.", met: (s) => !!s.hall && hallShow(s.hall) >= 16 },
  { id: "court", name: "A Fair Hearing", icon: "⚖️", text: "Give ten true verdicts in the mayor's court.", met: (s) => (s.court?.right ?? 0) >= 10 },
  { id: "clock", name: "Like Clockwork", icon: "🕰️", text: "Put the town clock right on seven days.", met: (s) => (s.clock?.kept ?? 0) >= 7 },
  { id: "maze", name: "Not Lost At All", icon: "🌿", text: "Find your way out of twenty hedge mazes.", met: (s) => (s.maze?.walked ?? 0) >= 20 },
  { id: "band", name: "Encore", icon: "🎻", text: "Please all three listeners at ten concerts of the town band.", met: (s) => (s.band?.pleased ?? 0) >= 10 },
  { id: "stars", name: "By Heart", icon: "🌟", text: "Put all sixteen figures of the night sky in the star book.", met: (s) => Object.keys(s.stars?.found ?? {}).length >= 16 },
  { id: "duel", name: "Best of Friends", icon: "🎲", text: "Win five games of dice against other players.", met: (s) => (s.dice?.friends?.won ?? 0) >= 5 },
  { id: "dice", name: "A Straight Face", icon: "🎲", text: "Win ten games of dice at the tavern.", met: (s) => (s.dice?.won ?? 0) >= 10 },
  { id: "collector", name: "The Collector", icon: "🏷️", text: "Win all twelve rarities in the saleroom.", met: (s) => (s.sale?.own.filter((id) => id !== "stargazer").length ?? 0) >= 12 },
  { id: "under", name: "Old Foundations", icon: "⛏️", text: "Find all five old rooms under the town.", met: (s) => foundRooms(s).length >= 5 },
  { id: "games", name: "Three Cheers", icon: "🏆", text: "Win the games day three times.", met: (s) => (s.games?.wins ?? 0) >= 3 },
  { id: "lanterns", name: "Light in the Square", icon: "🏮", text: "Hold ten evenings at the lantern market.", met: (s) => (s.lanterns?.held ?? 0) >= 10 },
  { id: "wishes", name: "Dreams Come True", icon: "💛", text: "Keep 12 promises to people with a wish.", met: (s) => wishesOf(s).done >= 12 },
  { id: "two_lands", name: "Second Hearth", icon: "🧭", text: "Learn the ways of two lands, by raising a town in each to Town Hall 5.", met: (s) => loreOf(s).length >= 2 },
  { id: "year_round", name: "All the Year Round", icon: "💐", text: "Hear the story of all four feasts of the year to its end.", met: (s) => Object.keys(s.keepsakes ?? {}).length >= 4 },
  { id: "fair", name: "Harvest Home", icon: "🍂", text: "Deliver the autumn harvest fair.", met: (s) => !!s.fair?.delivered },
  { id: "joy", name: "Joyful", icon: "😄", text: "Reach a town mood of 90.", met: (s) => (s.contentment ?? 0) >= 90 },
  { id: "night_owl", name: "Night Owls", icon: "🌙", text: "Run a night shift.", met: (s) => s.buildings.some((b) => b.nightShift) },
  { id: "skilled", name: "Master Craftsmen", icon: "🎓", text: "Train every job in one trade at the school.", met: (s) => TRADE_ORDER.some((t) => tradeJobs(s, t) > 0 && (s.school?.skilled[t] ?? 0) >= tradeJobs(s, t)) },
  { id: "defender", name: "Stout Walls", icon: "🛡️", text: "Drive off a band of bandits.", met: (s) => (s.raidsHeld ?? 0) >= 1 },
  { id: "merchant", name: "Merchant Venturer", icon: "🐪", text: "Bring 10 caravans home from distant markets.", met: (s) => (s.caravansDone ?? 0) >= 10 },
  { id: "far_horizons", name: "Far Horizons", icon: "🌴", text: "Bring a caravan home safe from Sunreach.", met: (s) => !!s.farthest },
  { id: "wonder", name: "Wonder of the Age", icon: "🏛️", text: "Raise a wonder to level 5.", met: (s) => s.buildings.some((b) => (b.type === "gardens" || b.type === "colossus" || b.type === "observatory") && b.level >= 5) },
  { id: "first_basket", name: "Basket Case", icon: "🧺", text: "Fill one of the four seasonal baskets with finds from about the town.", met: (s) => (s.finds?.sets.length ?? 0) >= 1 },
  { id: "four_baskets", name: "All the Year Round", icon: "🌻", text: "Fill all four seasonal baskets.", met: (s) => (s.finds?.sets.length ?? 0) >= 4 },
  { id: "good_neighbour", name: "Good Neighbour", icon: "🤝", text: "Do 10 favours for the neighbours.", met: (s) => (s.favours?.done ?? 0) >= 10 },
  { id: "keeper", name: "Two by Two", icon: "🐻", text: "Rescue a pair of every animal, and give each kind a home.", met: (s) => (s.park?.homes.length ?? 0) >= ANIMAL_IDS.length && ANIMAL_IDS.every((x) => (s.park?.found[x] ?? 0) >= PAIR_MAX) },
  { id: "great_work", name: "For the Ages", icon: "⛪", text: "Finish a great work: the cathedral, the palace or the lighthouse.", met: (s) => s.buildings.some((b) => isWork(b.type) && b.level >= WORK_TOP) },
  { id: "landlord", name: "Broad Acres", icon: "🗺️", text: "Buy 6 plots of land.", met: (s) => (s.land?.length ?? 0) >= 22 },
  { id: "faithful", name: "Faithful", icon: "🎁", text: "Claim the daily gift seven days in a row.", met: (s) => (s.daily?.streak ?? 0) >= 7 },
  { id: "upriver", name: "Round the Bend", icon: "⛵", text: "Bring a marvel home on the river boat (Menu, River boat).", met: (s) => (s.upriver?.found.length ?? 0) >= 1 },
  { id: "marvels12", name: "The End of the River", icon: "🐉", text: "Bring home all twelve marvels of the three rivers.", met: (s) => (s.upriver?.found.length ?? 0) >= 12 },
  { id: "graduate", name: "Well Taught", icon: "🎯", text: "Finish every guided goal.", met: (s) => (s.goal ?? 0) >= GOALS.length },
];

/** Award any new titles and achievements. Mutates `s`; returns what was gained (for the UI). */
export function resolveHonours(s: GameState, a: Analysis, t: number): { title?: number; achievements: string[] } {
  const gained: { title?: number; achievements: string[] } = { achievements: [] };
  const title = titleFor(a.residents);
  if (title > (s.title ?? 0)) {
    for (let i = (s.title ?? 0) + 1; i <= title; i++) {
      s.resources.coins += TITLES[i].purse;
      chronicle(s, t, `${s.name ?? "Edenbridge"} was named a ${TITLES[i].name.toLowerCase()}, and the crown sent a purse of ${TITLES[i].purse.toLocaleString("en")} coins.`);
    }
    s.title = title;
    gained.title = title;
  }
  // A weekly challenge town (challenge.ts) earns no honours: it is a timed puzzle, not the player's town.
  if (s.challenge) return gained;
  const got = new Set(s.achievements ?? []);
  for (const ach of ACHIEVEMENTS) {
    if (got.has(ach.id) || !ach.met(s, a)) continue;
    got.add(ach.id);
    gained.achievements.push(ach.id);
    s.reputation = (s.reputation ?? 0) + 1;
    chronicle(s, t, `Honour earned: ${ach.name}.`);
  }
  if (gained.achievements.length) s.achievements = [...got];
  return gained;
}
