// The hands-on games: a line cast at the fishery, arrows at the archery range,
// a barge steered down the river, sheep brought in with a dog, and one or more
// for each season. Each can be played for a small prize a
// few times a day. The games themselves are in render/pastimes.ts; here is what
// a score is worth. Pure.

import { earnBoost } from "./boosts";
import { findPiece } from "./treasure";
import { chronicle } from "./chronicle";
import { BUILDINGS, SEASON_MS, type BuildingType, type Resource, type ResourceBag, type Season } from "./config";
import { dayOf } from "./daily";
import type { Result } from "./commands";
import { seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export type PastimeId = "fish" | "shoot" | "steer" | "cook" | "snow" | "sled" | "skate" | "kite" | "swim" | "apples" | "trial";
export const PASTIME_IDS: PastimeId[] = ["fish", "shoot", "steer", "cook", "trial", "kite", "swim", "apples", "snow", "sled", "skate"];
/** Played in one season only, and what is missing in the others. */
export const GAME_SEASON: Partial<Record<PastimeId, [Season, string]>> = {
  kite: ["spring", "Needs a spring wind"], swim: ["summer", "The river is too cold"], apples: ["autumn", "The apples are not ripe"],
  snow: ["winter", "Needs snow"], sled: ["winter", "Needs snow"], skate: ["winter", "Needs ice"],
};
export const inSeason = (s: GameState, id: PastimeId, now: number) => !GAME_SEASON[id] || GAME_SEASON[id][0] === seasonAt(s, now).season;

export interface Pastime {
  name: string;
  icon: string;
  /** The button on its building. */
  go: string;
  building: BuildingType;
  how: string[];
  /** The best score there can be, and what a bronze, a silver and a gold take. */
  top: number;
  marks: [number, number, number];
  /** What a gold brings, for each Town Hall level. */
  prize: ResourceBag;
}
export const PASTIMES: Record<PastimeId, Pastime> = {
  fish: {
    name: "Cast a line", icon: "🎣", go: "Cast a line", building: "fishery", top: 105, marks: [10, 30, 55], prize: { fish: 25, coins: 30 },
    how: ["Hold to swing the rod, and let go to drop the float near a shadow. The big ones keep far out.", "When the float goes under, tap.", "Then hold and let go to keep the green band on the fish until it is landed."],
  },
  shoot: {
    name: "Five arrows", icon: "🏹", go: "Take a shot", building: "range", top: 50, marks: [16, 30, 42], prize: { coins: 80 },
    how: ["Hold and drag to aim, then let go to loose.", "The wind carries the arrow: aim a little against it.", "Arms tire. Wait too long and the bow shakes."],
  },
  steer: {
    name: "Down the river", icon: "🛶", go: "Steer the barge", building: "landing", top: 180, marks: [30, 60, 90], prize: { planks: 14, stone: 14 },
    how: ["Slide your thumb across the river, or use the arrow keys, and the barge follows.", "Pick up the goods adrift.", "Rocks and logs hole the hull. Three hits and she is done."],
  },
  cook: {
    name: "The cook's bench", icon: "🍲", go: "Cook against the clock", building: "tavern", top: 450, marks: [50, 100, 150], prize: { coins: 70 },
    how: ["The card shows what goes in the pot. Tap those trays, in that order.", "Then tap while the marker is in the green: the nearer the middle, the better the dish.", "The wrong thing in the pot costs you, and somebody keeps moving the trays."],
  },
  snow: {
    name: "Snowballs", icon: "❄️", go: "Have a snowball fight", building: "townhall", top: 400, marks: [50, 100, 150], prize: { coins: 60 },
    how: ["Hold to stand up, drag to aim, and let go to throw. Then you are back behind the wall.", "When a child holds a ball high, duck: let go before it lands.", "Three hits on you, or 45 seconds, and it is over."],
  },
  sled: {
    name: "The sledge run", icon: "🛷", go: "Take the sledge out", building: "townhall", top: 480, marks: [110, 200, 290], prize: { coins: 60 },
    how: ["Slide your thumb left and right, or use the arrow keys, and the sledge follows.", "Go between the two flags of each gate. The more in a row, the more each is worth.", "A ramp carries you over the rocks. Trees and rocks tip you out: three spills and you walk home."],
  },
  skate: {
    name: "Figures on the ice", icon: "⛸️", go: "Skate on the river", building: "fishery", top: 900, marks: [90, 180, 280], prize: { coins: 60 },
    how: ["Hold where you want to go, and you glide there. Ice does not stop you at once.", "Skate past the lanterns along the dotted line, either way round. The next one has a gold ring.", "Keep off the dark patches by the signs: the ice is thin there."],
  },
  kite: {
    name: "Kite flying", icon: "🪁", go: "Fly a kite", building: "townhall", top: 800, marks: [110, 230, 350], prize: { coins: 60 },
    how: ["Hold to pull the line, and the kite climbs. Let go, and it sinks.", "Fly through the bows. The more in a row, the more each is worth, and a golden star is worth five.", "Keep clear of the rooks and the treetops: three tears and it comes down."],
  },
  swim: {
    name: "The river race", icon: "🏊", go: "Swim the river race", building: "fishery", top: 420, marks: [70, 140, 200], prize: { coins: 60 },
    how: ["Tap when the gold ring meets the white one. That is a clean stroke, and clean strokes are fast.", "When a log comes, hold to dive under it, and let go once you are past. Your breath does not last long.", "Three others swim against you. Come in first."],
  },
  apples: {
    name: "Apple picking", icon: "🍎", go: "Pick the apples", building: "orchard", top: 420, marks: [35, 70, 105], prize: { fruit: 20, coins: 30 },
    how: ["Slide the basket under the apples as they fall.", "Tip it into the cart on the right to score. A full basket is worth much more, but it is heavy.", "Golden apples count triple. Let the wormy ones go by: each spoils three good ones."],
  },
  trial: {
    name: "Sheepdog trial", icon: "🐕", go: "Run a sheepdog trial", building: "sheepfarm", top: 180, marks: [45, 90, 125], prize: { coins: 80 },
    how: ["Hold where the dog should go. Sheep run from it, so get behind them.", "Bring all six through the red gate, then the blue one, and into the pen.", "Close in slowly and they keep together. Rush them and they scatter."],
  },
};
export const PLAYS_A_DAY = 3;

export interface Pastimes { day: number; plays: Partial<Record<PastimeId, number>>; best: Partial<Record<PastimeId, number>> }

export const playsLeft = (s: GameState, id: PastimeId, now: number) => PLAYS_A_DAY - (s.pastimes?.day === dayOf(now, s) ? s.pastimes.plays[id] ?? 0 : 0);
export const bestOf = (s: GameState, id: PastimeId) => s.pastimes?.best[id] ?? 0;
/** 0 none, 1 bronze, 2 silver, 3 gold. */
export const medalOf = (id: PastimeId, score: number) => PASTIMES[id].marks.filter((m) => score >= m).length;

/** Why it cannot be played for a prize now, or null. */
export function pastimeBlocker(s: GameState, id: PastimeId, now: number): string | null {
  const p = PASTIMES[id];
  if (!s.buildings.some((b) => b.type === p.building && b.level >= 1)) return `Needs ${/^[aeiou]/i.test(BUILDINGS[p.building].name) ? "an" : "a"} ${BUILDINGS[p.building].name.toLowerCase()}`;
  if (!inSeason(s, id, now)) return `${GAME_SEASON[id]![1]}: come back in ${GAME_SEASON[id]![0]}`;
  return playsLeft(s, id, now) > 0 ? null : "No more prizes today";
}

/** The children are waiting in the square: it is winter, and there has been no fight in it yet. */
export const snowCalls = (s: GameState, now: number): boolean => {
  const { season, startsAt } = seasonAt(s, now);
  return season === "winter" && !s.challenge && !(s.snowfight && s.snowfight.at >= startsAt) && !pastimeBlocker(s, "snow", now) && s.buildings.some((b) => b.type === "townhall" && b.level >= 2);
};
export const SNOW_MEMORY_MS = 4 * SEASON_MS;
/** The last snowball fight, while anybody still talks about it. */
export const snowTalk = (s: GameState, now: number) => (s.snowfight && now < s.snowfight.at + SNOW_MEMORY_MS ? s.snowfight : null);

/** What a score brings: in step with it up to a gold, and nothing more above. */
export function pastimePrize(id: PastimeId, score: number, a: Pick<Analysis, "townhallLevel">): ResourceBag {
  const p = PASTIMES[id], k = Math.min(1, Math.max(0, score) / p.marks[2]) * Math.max(1, a.townhallLevel), bag: ResourceBag = {};
  for (const [r, v] of Object.entries(p.prize) as [Resource, number][]) if (Math.round(v * k)) bag[r] = Math.round(v * k);
  return bag;
}

/** A game was played to its end. */
export function playPastime(state: GameState, id: PastimeId, score: number, now: number): Result {
  if (!Object.hasOwn(PASTIMES, id) || !(score >= 0)) return { ok: false, error: "There is no such game" };
  const s = structuredClone(advance(state, now)), why = pastimeBlocker(s, id, now);
  if (why) return { ok: false, error: why };
  const a = analyze(s), got = Math.min(PASTIMES[id].top, Math.floor(score)), today = dayOf(now, s), was = s.pastimes, gold = PASTIMES[id].marks[2];
  for (const [r, v] of Object.entries(pastimePrize(id, got, a)) as [Resource, number][])
    s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(a.storage, s.resources[r] + v));
  const plays = was?.day === today ? was.plays : {};
  if (got >= gold) earnBoost(s, "small");
  if (got >= gold && bestOf(s, id) < gold) {
    s.reputation = (s.reputation ?? 0) + 5;
    chronicle(s, now, { fish: "The mayor came home with a basket nobody could lift.", shoot: "The mayor shot five arrows at the range, and the archers stopped laughing.", cook: "The mayor cooked for the whole tavern, and nobody asked for the cat.", steer: "The mayor took the barge down the river and brought it home whole.", snow: "The mayor beat three children at snowballs, and was carried round the square.", sled: "The mayor came down the hill through every flag, and wanted to go again.", skate: "The mayor cut a heart in the ice of the river, and it was there until spring.", kite: "The mayor's kite went up in the morning and was still up at supper.", swim: "The mayor swam the river faster than three people half their age.", apples: "The mayor filled the apple cart alone, and there was pie for the whole street.", trial: "The mayor and one dog put six sheep in a pen, and the shepherds took their hats off." }[id]);
  }
  if (id === "fish" && got >= PASTIMES.fish.marks[1]) findPiece(s, "fish", today * 10 + (plays[id] ?? 0));
  // The children do not forget it until the snow comes again.
  if (id === "snow") s.snowfight = { at: now, won: got >= PASTIMES.snow.marks[1] };
  s.pastimes = { day: today, plays: { ...plays, [id]: (plays[id] ?? 0) + 1 }, best: { ...was?.best, [id]: Math.max(bestOf(s, id), got) } };
  return { ok: true, state: s };
}
