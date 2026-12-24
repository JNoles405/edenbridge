// The theatre. Pick a play, pay for its costumes and scenery, and for SHOW_MS
// the town is the happier for it; when the curtain falls the takings are
// counted. A play seen within the last year is worth half, and each has a
// season that likes it best. Some seasons a company of travelling players
// stops in town for an hour or so with a play of its own, better than any the town can put
// on. Pure: time comes in as `now`, and the visits from the seed.

import { SEASON_MS, levelScale, type Resource, type ResourceBag, type Season } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { roll } from "./fire";
import { seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export type TownPlay = "miller" | "king" | "fox" | "keep" | "candle" | "merchant";
export type TroupePlay = "bear" | "isles" | "masks" | "stars";
export type PlayId = TownPlay | TroupePlay;
export interface Play {
  name: string;
  icon: string;
  blurb: string;
  mood: number;
  /** For a theatre of level 1; bigger houses want bigger scenery. */
  cost: ResourceBag;
  /** Coins each seat pays. */
  pay: number;
  reputation: number;
  /** The season that likes it best (travelling players: the season they come in). */
  season: Season;
  /** Who is on the stage (render/people.ts characters). */
  cast: string[];
}

export const PLAYS: Record<PlayId, Play> = {
  miller: { name: "The Miller's Three Hats", icon: "🎩", blurb: "A comedy of mistaken hats.", mood: 5, cost: { coins: 80, cloth: 8 }, pay: 4, reputation: 0, season: "spring", cast: ["farmer", "villager_a", "villager_c"] },
  merchant: { name: "The Merchant's Bargain", icon: "💰", blurb: "He sells his shadow. The benches are always full.", mood: 4, cost: { coins: 120, cloth: 12 }, pay: 7, reputation: 0, season: "summer", cast: ["villager_d", "hero_rogue", "villager_b"] },
  fox: { name: "The Fox and the Bishop", icon: "🦊", blurb: "A farce. The bishop complained, so everyone came.", mood: 7, cost: { coins: 200, cloth: 16, planks: 10 }, pay: 5, reputation: 0, season: "summer", cast: ["hero_rogue", "villager_b", "villager_c"] },
  king: { name: "The Drowned King", icon: "👑", blurb: "A tragedy. People travel far to weep at it.", mood: 4, cost: { coins: 180, cloth: 10, books: 4 }, pay: 5, reputation: 2, season: "autumn", cast: ["hero_knight", "villager_a", "hero_mage"] },
  keep: { name: "The Fall of the Old Keep", icon: "🏰", blurb: "Real swords, loud drums.", mood: 6, cost: { coins: 220, planks: 25, iron: 12 }, pay: 5, reputation: 1, season: "autumn", cast: ["hero_knight", "foe_spear", "hero_barbarian"] },
  candle: { name: "A Candle for Winter", icon: "🕯️", blurb: "The one the children know by heart.", mood: 7, cost: { coins: 160, cloth: 12, books: 3 }, pay: 4, reputation: 1, season: "winter", cast: ["villager_c", "hero_mage", "villager_d"] },
  bear: { name: "The Dancing Bear of Tarn", icon: "🐻", blurb: "The bear is a very large actor.", mood: 9, cost: { coins: 250 }, pay: 6, reputation: 2, season: "spring", cast: ["hero_barbarian", "hero_ranger", "villager_a"] },
  isles: { name: "Songs of the Far Isles", icon: "🐚", blurb: "Songs nobody here has heard before.", mood: 9, cost: { coins: 250 }, pay: 6, reputation: 2, season: "summer", cast: ["hero_ranger", "hero_mage", "villager_d"] },
  masks: { name: "The Night of Masks", icon: "🎭", blurb: "Nobody knows who was under the last one.", mood: 9, cost: { coins: 250 }, pay: 6, reputation: 2, season: "autumn", cast: ["hero_rogue", "hero_mage", "hero_knight"] },
  stars: { name: "The Star Shepherd", icon: "🌟", blurb: "A quiet play for the longest nights.", mood: 9, cost: { coins: 250 }, pay: 6, reputation: 3, season: "winter", cast: ["farmer", "hero_mage", "hero_ranger"] },
};
export const TOWN_PLAYS: TownPlay[] = ["miller", "merchant", "fox", "king", "keep", "candle"];
const TROUPE: Record<Season, TroupePlay> = { spring: "bear", summer: "isles", autumn: "masks", winter: "stars" };

/** A play runs this long. */
export const SHOW_MS = 2 * 3_600_000;
export const SHOW_SEASON = 2;
/** Seen again within this long, a play is worth half. */
export const STALE_MS = 4 * SEASON_MS;
/** Seats at level 1. */
export const THEATRE_SEATS = 40;
/** The players come in most seasons, and stay this long. */
export const TROUPE_CHANCE = 0.6;
export const TROUPE_FROM_MS = 20 * 60_000;
export const TROUPE_STAY_MS = 80 * 60_000;

export interface Show { play: PlayId; at: number; until: number; mood: number; guests: number }
export interface ShowResult { play: PlayId; at: number; coins: number; reputation: number }
export interface Theatre {
  show?: Show;
  last?: ShowResult;
  /** When each play was last put on. */
  seen?: Partial<Record<PlayId, number>>;
  shows?: number;
}

export const theatreOf = (s: GameState) => s.buildings.find((b) => b.type === "theatre" && b.level >= 1);
export const seatsOf = (level: number) => Math.round(THEATRE_SEATS * levelScale(Math.max(1, level)));
/** Half the town at most comes to one play. */
export const guestsOf = (s: GameState, a: Pick<Analysis, "residents">) => Math.min(seatsOf(theatreOf(s)?.level ?? 1), Math.floor(a.residents / 2));
export const isTroupe = (id: PlayId) => !(TOWN_PLAYS as PlayId[]).includes(id);

/** The travelling players in town at `t`, and until when. */
export function troupeAt(s: GameState, t: number): { play: TroupePlay; until: number } | null {
  const z = seasonAt(s, t), from = z.startsAt + TROUPE_FROM_MS, play = TROUPE[z.season];
  if (t < from || t >= from + TROUPE_STAY_MS || roll(s.seed, z.year * 4 + z.index, 71) >= TROUPE_CHANCE) return null;
  if ((s.theatre?.seen?.[play] ?? 0) >= z.startsAt) return null;
  return { play, until: from + TROUPE_STAY_MS };
}

export const staleAt = (s: GameState, id: PlayId, t: number) => { const at = s.theatre?.seen?.[id]; return at !== undefined && t < at + STALE_MS; };
/** An old play fills half the benches. */
const fresh = (s: GameState, id: PlayId, t: number) => (!isTroupe(id) && staleAt(s, id, t) ? 0.5 : 1);
/** The mood a play is worth if it opens at `t`. Travelling players never grow stale. */
export function showMood(s: GameState, id: PlayId, t: number) {
  const p = PLAYS[id];
  if (isTroupe(id)) return p.mood;
  return (p.mood + (seasonAt(s, t).season === p.season ? SHOW_SEASON : 0)) * fresh(s, id, t);
}
export function showCost(s: GameState, id: PlayId): ResourceBag {
  const k = levelScale(theatreOf(s)?.level ?? 1);
  return Object.fromEntries(Object.entries(PLAYS[id].cost).map(([r, v]) => [r, Math.round((v as number) * k)]));
}
/** What it takes at the door. */
export const takingsOf = (s: GameState, a: Pick<Analysis, "residents">, id: PlayId, t: number) => Math.round(guestsOf(s, a) * fresh(s, id, t)) * PLAYS[id].pay;

export function showBlocker(s: GameState, a: Analysis, id: PlayId, t: number): string | null {
  const b = theatreOf(s);
  if (!b) return "Build a theatre first";
  if (!Object.hasOwn(PLAYS, id)) return "Nobody knows that play";
  if (s.theatre?.show) return "A play is on already";
  const rep = a.reports.get(b.id);
  if (!rep?.active || !rep.staffed) return "The theatre is not open: it needs a road and players";
  if (isTroupe(id) && troupeAt(s, t)?.play !== id) return "Those players are not in town";
  if (!canAfford(s.resources, showCost(s, id))) return "Not enough resources";
  return null;
}

export function putOn(state: GameState, id: PlayId, now: number): Result {
  const s = structuredClone(advance(state, now)), a = analyze(s), why = showBlocker(s, a, id, now);
  if (why) return { ok: false, error: why };
  const mood = showMood(s, id, now), guests = Math.round(guestsOf(s, a) * fresh(s, id, now));
  for (const [r, v] of Object.entries(showCost(s, id)) as [Resource, number][]) s.resources[r] -= v;
  s.theatre = { ...s.theatre, show: { play: id, at: now, until: now + SHOW_MS, mood, guests }, seen: { ...s.theatre?.seen, [id]: now }, shows: (s.theatre?.shows ?? 0) + 1 };
  chronicle(s, now, `${isTroupe(id) ? "Travelling players gave" : "The theatre put on"} “${PLAYS[id].name}”.`);
  return { ok: true, state: s };
}

export const nextCurtain = (s: GameState, t: number) => (s.theatre?.show && s.theatre.show.until > t ? s.theatre.show.until : Infinity);
/** The curtain falls: count the takings. Mutates `s`. */
export function resolveShow(s: GameState, t: number): ShowResult | null {
  const show = s.theatre?.show;
  if (!show || show.until > t) return null;
  const p = PLAYS[show.play], last = { play: show.play, at: t, coins: show.guests * p.pay, reputation: p.reputation };
  s.resources.coins += last.coins;
  s.reputation = (s.reputation ?? 0) + last.reputation;
  delete s.theatre!.show;
  s.theatre!.last = last;
  return last;
}
/** The mood of the play that is on. */
export const showOn = (s: GameState, t: number) => (s.theatre?.show && s.theatre.show.until > t ? s.theatre.show : null);
