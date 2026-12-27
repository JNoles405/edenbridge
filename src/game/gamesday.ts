// The games day: once a year, any time in spring, the town meets a neighbour at
// tug-of-war, a boat race and archery. The mayor picks who goes in for what, from
// the town's own named people. Everybody has a gift or two they were born with,
// and practice does the rest: twenty minutes at a time, all year round. The games
// are played by hand (render/gamesday.ts) or left to the team; the better the
// team, the easier the playing. Pure.

import { earnBoost } from "./boosts";
import { neighbourTowns } from "./bridges";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { SEASON_MS, isHome } from "./config";
import { hash, householdOf } from "./families";
import { seasonAt } from "./seasons";
import { advance, analyze, type GameState } from "./sim";

export const GAMES_TOWNHALL = 3;
export type EventId = "tug" | "row" | "bow";
export const EVENTS: Record<EventId, { name: string; skill: string; need: number; how: string }> = {
  tug: { name: "Tug-of-war", skill: "Strength", need: 3, how: "Tap when the marker is in the green, and the whole team heaves. A strong team has a wider green." },
  row: { name: "Boat race", skill: "Oars", need: 2, how: "Hold to pull, and let go in the green. Good rowers go further on every stroke." },
  bow: { name: "Archery", skill: "Aim", need: 1, how: "Five arrows. Drag to aim, let go to loose, and mind the wind. A good eye adds points at the end." },
};
export const EVENT_IDS = Object.keys(EVENTS) as EventId[];
export const PRACTICE_MS = 20 * 60_000;
/** What practice can add to a gift, and the most anybody can be. */
export const PRACTICE_TOP = 5, SKILL_TOP = 10;
export const practiceCost = (th: number) => ({ coins: 15 * th, bread: 12 });
export const GAMES_MOOD = 4, GAMES_MOOD_MS = SEASON_MS;

export interface GamesDay {
  /** What practice has added, by person. */
  skill: Record<string, Partial<Record<EventId, number>>>;
  /** Who is out practising, one at each event. */
  train?: Partial<Record<EventId, { who: string; until: number }>>;
  held: number;
  wins: number;
  /** Won in a row: the neighbours send better people. */
  streak: number;
  last?: { year: number; at: number; town: string; marks: [number, number, number]; won: boolean };
}
const NEW: GamesDay = { skill: {}, held: 0, wins: 0, streak: 0 };
export const gamesOf = (s: Pick<GameState, "games">): GamesDay => s.games ?? NEW;

export interface Athlete { key: string; name: string; age: number; home: number }
/** Everybody of an age to go in for it. The key changes when a place in a family passes to a child. */
export function athletes(s: GameState, now: number): Athlete[] {
  const out: Athlete[] = [];
  for (const b of s.buildings) if (isHome(b.type) && b.level >= 1) {
    const fam = householdOf(s, b, now);
    fam.members.forEach((m, j) => { if (m.stage === "worker") out.push({ key: `${b.id}.${j}.${m.generation}`, name: `${m.name} ${fam.surname}`, age: m.age, home: b.id }); });
  }
  return out;
}
/** What they were born with, 1 to 5: most are middling, and a few are not. */
export function giftOf(seed: number, key: string, e: EventId): number {
  const [a, b, c] = key.split(".").map(Number), r = hash(seed, a, b, c, 401 + EVENT_IDS.indexOf(e));
  return r < 0.2 ? 1 : r < 0.5 ? 2 : r < 0.78 ? 3 : r < 0.94 ? 4 : 5;
}
export const practised = (s: GameState, key: string, e: EventId, now: number) => {
  const g = gamesOf(s), t = g.train?.[e];
  return Math.min(PRACTICE_TOP, (g.skill[key]?.[e] ?? 0) + (t?.who === key && t.until <= now ? 1 : 0));
};
export const gameSkill = (s: GameState, key: string, e: EventId, now: number) => Math.min(SKILL_TOP, giftOf(s.seed, key, e) + practised(s, key, e, now));

/** Practice that is over goes into the book. Mutates `g`. */
function settle(g: GamesDay, now: number) {
  for (const e of EVENT_IDS) {
    const t = g.train?.[e];
    if (!t || t.until > now) continue;
    g.skill[t.who] = { ...g.skill[t.who], [e]: Math.min(PRACTICE_TOP, (g.skill[t.who]?.[e] ?? 0) + 1) };
    delete g.train![e];
  }
}
export const outPractising = (s: GameState, e: EventId, now: number) => { const t = gamesOf(s).train?.[e]; return t && t.until > now ? t : null; };

export function practise(state: GameState, who: string, e: EventId, now: number): Result {
  const s = advance(state, now), th = analyze(s).townhallLevel, cost = practiceCost(th);
  if (th < GAMES_TOWNHALL) return { ok: false, error: `Needs Town Hall ${GAMES_TOWNHALL}` };
  if (!athletes(s, now).some((a) => a.key === who)) return { ok: false, error: "Nobody of that name lives here" };
  if (outPractising(s, e, now)) return { ok: false, error: "Somebody is at practice already" };
  if (practised(s, who, e, now) >= PRACTICE_TOP) return { ok: false, error: "They know all that practice can teach" };
  if (s.resources.coins < cost.coins || s.resources.bread < cost.bread) return { ok: false, error: "Not enough goods" };
  const next = structuredClone(s), g = structuredClone(gamesOf(s));
  settle(g, now);
  next.resources.coins -= cost.coins;
  next.resources.bread -= cost.bread;
  g.train = { ...g.train, [e]: { who, until: now + PRACTICE_MS } };
  next.games = g;
  return { ok: true, state: next };
}

/** This year's games: who against, and whether they can be held now. */
export function gamesNow(s: GameState, now: number) {
  const z = seasonAt(s, now), g = gamesOf(s), towns = neighbourTowns(s.seed);
  const open = z.season === "spring", held = g.last?.year === z.year;
  // Out of spring, or once they are over, the talk is of next year's.
  const year = open && !held ? z.year : z.year + 1;
  return { open: open && !held, year, town: towns[year % towns.length].name, at: z.startsAt + (4 - z.index) * SEASON_MS, endsAt: z.endsAt };
}
/** How good the neighbours are, 0 to 1. */
export const rivalSkill = (s: GameState, year: number, e: EventId) => Math.min(0.9, 0.4 + 0.12 * hash(s.seed, year, 431 + EVENT_IDS.indexOf(e)) + 0.06 * Math.min(6, gamesOf(s).streak));
export type Team = Record<EventId, string[]>;
/** How good the team is at an event, 0 to 1. */
export const teamSkill = (s: GameState, who: string[], e: EventId, now: number) => (who.length ? who.reduce((n, k) => n + gameSkill(s, k, e, now), 0) / who.length / SKILL_TOP : 0);

/** Of two as good as each other, no family comes first. */
const toss = (key: string) => { const [a, b, c] = key.split(".").map(Number); return hash(a, b, c, 463); };
/** The best the town can send: the event where the gap is widest picks first. */
export function bestTeam(s: GameState, now: number): Team {
  const all = athletes(s, now), used = new Set<string>(), team: Team = { tug: [], row: [], bow: [] };
  for (const e of ["bow", "row", "tug"] as const)
    for (const a of [...all].filter((x) => !used.has(x.key)).sort((p, q) => gameSkill(s, q.key, e, now) - gameSkill(s, p.key, e, now) || toss(p.key) - toss(q.key)).slice(0, EVENTS[e].need)) { team[e].push(a.key); used.add(a.key); }
  return team;
}
export function teamProblem(s: GameState, team: Team, now: number): string | null {
  const here = new Set(athletes(s, now).map((a) => a.key)), all = EVENT_IDS.flatMap((e) => team[e]);
  if (EVENT_IDS.some((e) => team[e].length !== EVENTS[e].need)) return "The team is short of people";
  if (all.some((k) => !here.has(k))) return "Somebody in the team has moved away";
  return new Set(all).size < all.length ? "Nobody can be in two events" : null;
}

/** How the team does without the mayor's hand in it: 0 to 100, and over 50 is a win. */
export function leftToThem(s: GameState, team: Team, e: EventId, year: number, now: number) {
  const m = Math.round(50 + 70 * (teamSkill(s, team[e], e, now) - rivalSkill(s, year, e)) + 24 * (hash(s.seed, year, 449 + EVENT_IDS.indexOf(e)) - 0.5));
  return Math.min(100, Math.max(0, m));
}
/** What the archer's own eye adds to five arrows, and what the neighbour shoots. */
export const eyePoints = (skill: number) => Math.round(skill * 14);
export const rivalArrows = (skill: number) => Math.round(8 + skill * 42);
export const bowMark = (ours: number, theirs: number) => (ours > theirs ? Math.min(100, 50 + 2 * (ours - theirs)) : Math.max(0, 50 - 2 * (theirs - ours)));

export const gamesPrize = (th: number, won: number) => ({ coins: 40 * th * won + (won >= 2 ? 160 * th : 0), reputation: won >= 2 ? 4 : 1 });

/** Hold the games. `marks`: 0 to 100 for each event played by hand, over 50 won; null for what was left to the team. */
export function holdGames(state: GameState, team: Team, marks: (number | null)[], now: number): Result & { marks?: [number, number, number]; won?: boolean; coins?: number } {
  const s = advance(state, now), th = analyze(s).townhallLevel, g = gamesNow(s, now);
  if (th < GAMES_TOWNHALL) return { ok: false, error: `Needs Town Hall ${GAMES_TOWNHALL}` };
  if (!g.open) return { ok: false, error: "The games are held in spring" };
  const why = teamProblem(s, team, now);
  if (why) return { ok: false, error: why };
  const got = EVENT_IDS.map((e, i) => { const m = marks[i]; return typeof m === "number" ? Math.min(100, Math.max(0, Math.round(m))) : leftToThem(s, team, e, g.year, now); }) as [number, number, number];
  const wins = got.filter((m) => m > 50).length, won = wins >= 2, pay = gamesPrize(th, wins);
  const next = structuredClone(s), book = structuredClone(gamesOf(s));
  settle(book, now);
  // A day against somebody is worth a practice to everybody who was there.
  for (const e of EVENT_IDS) for (const k of team[e]) book.skill[k] = { ...book.skill[k], [e]: Math.min(PRACTICE_TOP, (book.skill[k]?.[e] ?? 0) + 1) };
  // The book forgets those who have left.
  const here = new Set(athletes(s, now).map((a) => a.key));
  for (const k of Object.keys(book.skill)) if (!here.has(k)) delete book.skill[k];
  next.games = { ...book, held: book.held + 1, wins: book.wins + (won ? 1 : 0), streak: won ? book.streak + 1 : 0, last: { year: g.year, at: now, town: g.town, marks: got, won } };
  next.resources.coins += pay.coins;
  next.reputation = (next.reputation ?? 0) + pay.reputation;
  if (won) earnBoost(next, "small");
  const names = new Map(athletes(s, now).map((a) => [a.key, a.name]));
  chronicle(next, now, won ? `The town beat ${g.town} at the games, ${wins} events to ${3 - wins}. ${names.get(team.bow[0])} was carried home from the butts.` : `${g.town} won the games, ${3 - wins} events to ${wins}. ${names.get(team.tug[0])} says the rope was wet.`);
  return { ok: true, state: next, marks: got, won, coins: pay.coins };
}

export const gamesMood = (s: GameState, t: number) => (s.games?.last?.won && t < s.games.last.at + GAMES_MOOD_MS ? GAMES_MOOD : 0);
