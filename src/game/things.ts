// Things to do: every hands-on thing the town offers, with what it is, where in
// the town it is found and what brings it. The menu shows this as one page
// instead of a button for each, and a new town hears of them one at a time.

import { BUILDINGS, type BuildingType } from "./config";
import { bandBlocker } from "./band";
import { clockBlocker } from "./clock";
import { mazeBlocker } from "./maze";
import { courtOpen, COURT_TOWNHALL } from "./court";
import { delveBlocker, DELVE_TOWNHALL } from "./delve";
import { DICE_TOWNHALL } from "./dice";
import { GAMES_TOWNHALL } from "./gamesday";
import { JOURNEY_TOWNHALL } from "./journey";
import { LANTERN_TOWNHALL } from "./lantern";
import { skyBlocker } from "./night";
import { opened } from "./opening";
import { PASTIMES, PASTIME_IDS } from "./pastimes";
import { SALE_TOWNHALL } from "./saleroom";
import { TOUR_TOWNHALL } from "./tour";
import { TREASURE_TOWNHALL } from "./treasure";
import { UNDER_TOWNHALL } from "./under";
import type { Result } from "./commands";
import type { Analysis, GameState } from "./sim";

export interface Doing {
  icon: string;
  title: string;
  /** For the phone's small tiles. */
  short: string;
  /** What you do there, in one line. */
  what: string;
  /** The building it is found at, if it has one. */
  at?: BuildingType[];
  /** Where to find it, when that is not a building. */
  where?: string;
  /** What brings it. */
  needs: string;
}

const hall = (n: number) => `Town Hall ${n}`;
const DEFS = {
  walk: { icon: "🚶", title: "Walk your streets", short: "Walk", what: "Go along with somebody, listen, and lend a hand", where: "Anywhere in the streets", needs: hall(2) },
  play: { icon: "🎯", title: "Small games", short: "Games", what: "Fish, shoot, steer and cook for small prizes", at: ["fishery", "range", "landing", "tavern"], needs: "A fishery, a landing or a range" },
  treasure: { icon: "🧩", title: "Treasure maps", short: "Treasure", what: "Join up torn pieces, then dig where the map says", where: "Buried in your own town", needs: hall(TREASURE_TOWNHALL) },
  contest: { icon: "🏆", title: "Weekend contest", short: "Contest", what: "Eight teams, three rounds and a cup, Friday to Sunday", where: "On the green", needs: hall(TOUR_TOWNHALL) },
  ofday: { icon: "⭐", title: "Town of the day", short: "Day town", what: "15 minutes in a fresh town, the same one for everybody. Towns in trouble are here too", where: "Away from your town, which waits for you", needs: hall(2) },
  challenge: { icon: "🏁", title: "Weekly challenge", short: "Challenge", what: "A fresh town and a race against the clock", where: "Away from your town, which waits for you", needs: hall(2) },
  court: { icon: "⚖️", title: "The mayor's court", short: "Court", what: "Two neighbours, one quarrel: find out who is telling the truth", at: ["townhall"], needs: hall(COURT_TOWNHALL) },
  mine: { icon: "⛏️", title: "The old mine", short: "Old mine", what: "A party, twelve lamps, and what is down there", at: ["quarry", "mine"], needs: `${hall(DELVE_TOWNHALL)} and a quarry` },
  lantern: { icon: "🏮", title: "Lantern market", short: "Lanterns", what: "Sell your goods at your own prices, every other evening", at: ["tradepost"], needs: hall(LANTERN_TOWNHALL) },
  games: { icon: "🏆", title: "Games day", short: "Matches", what: "Practise, pick a team, and meet the neighbours in spring", where: "On the green", needs: hall(GAMES_TOWNHALL) },
  dice: { icon: "🎲", title: "Dice", short: "Dice", what: "Three cups, nine dice, and regulars whose habits give them away", at: ["tavern"], needs: `${hall(DICE_TOWNHALL)} and a tavern` },
  boat: { icon: "⛵", title: "River boat", short: "River boat", what: "Send it upriver, choose what it does, and see what it brings home", at: ["landing", "harbour"], needs: hall(JOURNEY_TOWNHALL) },
  band: { icon: "🎻", title: "Town band", short: "Band", what: "Find players, say who plays when, and give the day's concert", at: ["bandstand"], needs: "A bandstand" },
  clock: { icon: "🕰️", title: "The town clock", short: "Clock", what: "Fit its wheels together until the hands go round, and keep it going", at: ["clock"], needs: "A clock tower" },
  maze: { icon: "🌿", title: "Hedge maze", short: "Maze", what: "Find the way out of a new one every day, and draw your own for friends", at: ["maze"], needs: "A hedge maze" },
  under: { icon: "⛏️", title: "Under the town", short: "Cellars", what: "Dig cellars, find old rooms, and lay food by", at: ["townhall"], needs: hall(UNDER_TOWNHALL) },
  sale: { icon: "🏷️", title: "Saleroom", short: "Sale", what: "Bid for rare things against the lords of the valley", at: ["tradepost"], needs: hall(SALE_TOWNHALL) },
  stars: { icon: "🌟", title: "Night sky", short: "Stars", what: "Find each season's figures among the stars, and join them up", at: ["observatory"], needs: "A Star Observatory" },
} satisfies Record<string, Doing>;
export type DoingId = keyof typeof DEFS;
export const DOINGS: Record<DoingId, Doing> = DEFS;
/** In the order a new town hears of them. */
export const DOING_IDS = Object.keys(DEFS) as DoingId[];

const has = (s: GameState, t: BuildingType) => s.buildings.some((b) => b.type === t && b.level >= 1);

export function thingOpen(s: GameState, a: Pick<Analysis, "townhallLevel">, id: DoingId): boolean {
  if (s.challenge) return false;
  const th = a.townhallLevel;
  switch (id) {
    case "walk": return opened(s, th, "town");
    case "play": return PASTIME_IDS.some((g) => PASTIMES[g].building !== "townhall" && has(s, PASTIMES[g].building));
    case "treasure": return th >= TREASURE_TOWNHALL;
    case "contest": return th >= TOUR_TOWNHALL;
    case "ofday": case "challenge": return opened(s, th, "more");
    case "court": return courtOpen(s, th);
    case "mine": return !delveBlocker(s, a);
    case "lantern": return th >= LANTERN_TOWNHALL;
    case "games": return th >= GAMES_TOWNHALL;
    case "dice": return th >= DICE_TOWNHALL && has(s, "tavern");
    case "boat": return th >= JOURNEY_TOWNHALL;
    case "band": return !bandBlocker(s);
    case "clock": return !clockBlocker(s);
    case "maze": return !mazeBlocker(s);
    case "under": return th >= UNDER_TOWNHALL;
    case "sale": return th >= SALE_TOWNHALL;
    case "stars": return !skyBlocker(s);
  }
}

/** The building in this town where it is found. */
export const thingAt = (s: GameState, id: DoingId) => DOINGS[id].at?.map((t) => s.buildings.find((b) => b.type === t && b.level >= 1)).find(Boolean);
export function thingWhere(s: GameState, id: DoingId): string {
  const b = thingAt(s, id);
  return b ? `At the ${BUILDINGS[b.type].name}` : DOINGS[id].where ?? "From this page";
}

/** Which of them a line of the day's list or a notice belongs to. */
export function thingOf(line: string): DoingId | null {
  if (line.startsWith("play-") || line === "snow") return "play";
  if (line === "tour") return "contest";
  if (line === "journey") return "boat";
  return DOING_IDS.includes(line as DoingId) ? (line as DoingId) : null;
}

// ------------------------------------------------------------- one at a time

/** Between one being met and the next being told of. */
export const MEET_EVERY = 5 * 60_000;

/** A town with no list has been running since before there was one, and knows them all. */
export const knows = (s: GameState, id: DoingId | null) => !id || !s.met || s.met.ids.includes(id);

/** The next thing the town has not heard of, once it is time. */
export function newThing(s: GameState, a: Pick<Analysis, "townhallLevel">, now: number): DoingId | null {
  if (!s.met || s.challenge || (s.met.ids.length > 0 && now - s.met.at < MEET_EVERY)) return null;
  return DOING_IDS.find((id) => !s.met!.ids.includes(id) && thingOpen(s, a, id)) ?? null;
}

export function meetThing(s: GameState, id: DoingId, now: number): Result {
  if (!s.met) return { ok: false, error: "The town knows them all" };
  if (!Object.hasOwn(DOINGS, id)) return { ok: false, error: "No such thing" };
  if (s.met.ids.includes(id)) return { ok: false, error: "The town has heard of it" };
  return { ok: true, state: { ...s, met: { ids: [...s.met.ids, id], at: now } } };
}

/** For a player's very first town: things come in one at a time. */
export const firstTown = (s: GameState): GameState => ({ ...s, met: { ids: [], at: s.time } });
