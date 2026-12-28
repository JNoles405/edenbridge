// The day here, for one player: when it turns, and what is still left to do in
// it. The clock's days end at midnight UTC, which is the middle of somebody's
// evening, so a town keeps how far west its player is (`zone`), and the daily
// things of that town turn at their midnight. What every player shares (the town
// of the day, the weekend contest) stays on the common day. Pure.

import { LEAST_PLAYERS, bandBlocker, bandOf, concertLeft, partsIn } from "./band";
import { BOUNTY_GRADES, bountiesOpen, bountyTaken } from "./bounties";
import { CASES_A_DAY, casesLeft, courtOpen } from "./court";
import { FEASTS_OF_YEAR, feastBlocker, feastOn } from "./calendar";
import type { Result } from "./commands";
import { DAY_MS, dayOf, nextClaim } from "./daily";
import { clockGoing, clockLeft } from "./clock";
import { mazeBlocker, mazeLeft } from "./maze";
import { TRIPS_A_DAY, delveBlocker, tripsLeft } from "./delve";
import { DICE_A_DAY, diceBlocker, diceLeft } from "./dice";
import type { GoalShow } from "./goals";
import { LANTERNS_A_DAY, lanternBlocker, lanternTime, lanternsLeft } from "./lantern";
import { feastOrder, isMidwinter, midwinterGift } from "./midwinter";
import { NIGHTS_A_DAY, chartsLeft, skyBlocker, skyClear } from "./night";
import { opened } from "./opening";
import { PASTIMES, PASTIME_IDS, PLAYS_A_DAY, pastimeBlocker, playsLeft } from "./pastimes";
import { advance, type Analysis, type GameState } from "./sim";
import { knows, thingOf } from "./things";
import { CONTESTS, TOUR_TRIES, contestOf, roundAt, tourBlocker } from "./tour";
import { WALK_ASKS_A_DAY, walkAsksLeft } from "./walk";
import { weekOf } from "./weekly";

/** The clock on the wall may move only so often, or a day could be had twice. */
const ZONE_EVERY = DAY_MS;

/** Somebody plays from `west` minutes west of Greenwich. Whatever was used up today stays used up. */
export function setZone(state: GameState, west: number, now: number): Result {
  if (!Number.isInteger(west) || west < -14 * 60 || west > 12 * 60) return { ok: false, error: "There is no such place" };
  if ((state.zone?.west ?? 0) === west && state.zone) return { ok: false, error: "The clock is right already" };
  if (state.zone && now - state.zone.at < ZONE_EVERY) return { ok: false, error: "The clock was set less than a day ago" };
  const s = structuredClone(advance(state, now)), was = dayOf(now, s);
  s.zone = { west, at: now };
  const by = dayOf(now, s) - was;
  if (by) {
    for (const x of [s.delve, s.pastimes, s.lanterns, s.walks, s.bounties, s.court, s.dice, s.stars, s.band, s.maze, s.clock]) if (x) x.day += by;
    if (s.daily) s.daily.last += by;
    if (s.feast) s.feast.last += by;
    if (s.midwinter?.lastGift !== undefined) s.midwinter.lastGift += by;
    if (s.midwinter?.lastFeast !== undefined) s.midwinter.lastFeast += by;
  }
  return { ok: true, state: s };
}

export type DayShow = GoalShow | { open: "gift" | "midwinter" | "feast" | "lantern" | "walk" | "contest" | "ofday" | "court" | "dice" | "stars" | "band" | "maze" | "clock" };
export interface DayItem {
  id: string;
  icon: string;
  title: string;
  /** What it gives, or what it asks. */
  note: string;
  /** Goes still to be had today, out of how many. */
  left: number;
  of: number;
  show: DayShow;
  /** What its button says. */
  go: string;
}

/** Everything that starts afresh each day, and how much of it is left. `ofDay`: the town of the day has been played. */
export function dayList(s: GameState, a: Analysis, now: number, ofDay = true): DayItem[] {
  if (s.challenge) return [];
  const th = a.townhallLevel, out: DayItem[] = [];
  const add = (id: string, icon: string, title: string, note: string, left: number, of: number, show: DayShow, go = "Go there") => out.push({ id, icon, title, note, left: Math.max(0, left), of, show, go });
  if (opened(s, th, "daily")) { const c = nextClaim(s, now); add("gift", "🎁", "Daily gift", c.streak > 1 ? `Day ${c.streak} in a row` : "Come back each day for a better one", c.available ? 1 : 0, 1, { open: "gift" }, "Open"); }
  if (opened(s, th, "season") && isMidwinter(now)) add("midwinter", "🎄", "Midwinter", "A gift to open, and a feast to send", (midwinterGift(s, now) ? 1 : 0) + (feastOrder(s, now) ? 1 : 0), 2, { open: "midwinter" });
  const f = feastOn(now), why = f && feastBlocker(s, now);
  if (f && (!why || s.feast?.last === dayOf(now, s))) add("feast", FEASTS_OF_YEAR[f.id].icon, FEASTS_OF_YEAR[f.id].name, "The next part of the story", why ? 0 : 1, 1, { open: "feast" });
  if (roundAt(now) >= 0) {
    const t = s.tour?.week === weekOf(now) ? s.tour : null, no = tourBlocker(s, now), left = no ? 0 : TOUR_TRIES - (t?.tries[roundAt(now)] ?? 0);
    if (!no || (t?.tries[roundAt(now)] ?? 0) >= TOUR_TRIES) add("contest", "🏆", CONTESTS[contestOf(weekOf(now))].name, "Your best try counts for the team", left, TOUR_TRIES, { open: "contest" });
  }
  if (bountiesOpen(s, th)) add("bounty", "🎒", "Bounty board", s.bounties?.out ? "A party is out: wait for them first" : "Three jobs, from simple to dire", BOUNTY_GRADES.filter((_, i) => !bountyTaken(s, now, i)).length, BOUNTY_GRADES.length, { panel: "bounties" });
  if (courtOpen(s, th)) add("court", "⚖️", "The mayor's court", "Two neighbours, one quarrel: who do you believe?", casesLeft(s, now), CASES_A_DAY, { open: "court" }, "Hear them");
  if (!delveBlocker(s, a)) add("mine", "⛏️", "The old mine", "The first trips bring the most home", tripsLeft(s, now), TRIPS_A_DAY, { game: "mine" });
  if (!diceBlocker(s, now)) add("dice", "🎲", "Dice at the tavern", "The regulars play for money", diceLeft(s, now), DICE_A_DAY, { open: "dice" }, "Sit down");
  if (!bandBlocker(s)) add("band", "🎻", "The town band", partsIn(bandOf(s)).length < LEAST_PLAYERS ? "Three villagers would like to play" : "A concert, and three people with ideas about it", concertLeft(s, now), 1, { open: "band" }, "Go and hear");
  if (!mazeBlocker(s)) add("maze", "🌿", "The hedge maze", "The gardener has grown a new one", mazeLeft(s, now), 1, { open: "maze" }, "Go in");
  if (clockGoing(s)) add("clock", "🕰️", "The town clock", "A wheel or two has slipped off", clockLeft(s, now), 1, { open: "clock" }, "Mend it");
  if (!skyBlocker(s)) add("stars", "🌟", "The night sky", skyClear(s, now) ? "The stars are out now" : "Look in to see when it clears", chartsLeft(s, now), NIGHTS_A_DAY, { open: "stars" }, "Look up");
  for (const id of PASTIME_IDS) if (playsLeft(s, id, now) <= 0 || !pastimeBlocker(s, id, now)) add(`play-${id}`, PASTIMES[id].icon, PASTIMES[id].name, "A prize each time", playsLeft(s, id, now), PLAYS_A_DAY, { game: id }, "Play");
  if (opened(s, th, "town")) add("walk", "🚶", "Walk your streets", "Somebody may stop you for a favour", walkAsksLeft(s, now), WALK_ASKS_A_DAY, { open: "walk" }, "Set out");
  const eve = lanternTime(s, now);
  if (eve?.open && (lanternsLeft(s, now) <= 0 || !lanternBlocker(s, eve.night, now))) add("lantern", "🏮", "Lantern market", "Your stall, your prices", lanternsLeft(s, now), LANTERNS_A_DAY, { open: "lantern" });
  if (opened(s, th, "more")) add("ofday", "⭐", "Town of the day", "15 minutes, the same town for everybody", ofDay ? 0 : 1, 1, { open: "ofday" }, "Look");
  // What is left comes first, in the order above. What a new town has not been told of waits, unless it was found and played.
  return out.filter((x) => x.left < x.of || knows(s, thingOf(x.id))).sort((x, y) => (y.left > 0 ? 1 : 0) - (x.left > 0 ? 1 : 0));
}
export const dayLeft = (list: DayItem[]) => list.filter((x) => x.left > 0).length;
