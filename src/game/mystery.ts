// A mystery each season: something is missing from one of the town's rooms. Three
// rooms each hide one clue about whoever took it, five people of the town can be
// asked, and what is learned is written down. Only one of the five fits all three
// clues, and for each clue there is somebody only that clue rules out, so nothing
// has to be guessed. Who is who is fixed when the thing goes missing, because
// people change their jobs. Pure but for resolveMystery, which changes the state.

import { type Result } from "./commands";
import { chronicle } from "./chronicle";
import { BUILDINGS } from "./config";
import { hash } from "./families";
import { interiorOf, type RoomId } from "./inside";
import { contentmentOf } from "./mood";
import { personOf } from "./people";
import { seasonAt } from "./seasons";
import { advance, analyze, type Building, type GameState } from "./sim";

export const MYSTERY_TOWNHALL = 3;
/** How far into the season the thing is missed. */
export const MYSTERY_AFTER_MS = 10 * 60_000;
export const SUSPECTS = 5;
export const MYSTERY_TRIES = 2;
export const MYSTERY_WRONG_MOOD = 4;
export const MYSTERY_MOOD = 4;
/** Coins for solving it, for every Town Hall level; twice that with no innocent named. */
export const MYSTERY_COINS = 120;

interface Thing { room: RoomId; name: string; missed: string; ending: string }
/** What can go missing, from which room, and why it was taken. `{who}` is the one who took it. */
export const THINGS: Thing[] = [
  { room: "townhall", name: "the town seal", missed: "The hall was locked, the drawer was not. The town seal is gone, and nothing can be signed.", ending: "{who} had sealed one letter with it, to a sister who never believed they had made good here. It was back in its drawer by supper." },
  { room: "townhall", name: "the founder's map", missed: "There is a pale square on the wall of the hall where the founder's map used to hang.", ending: "{who} was only looking for the old well their grandfather used to talk about. It is under the bakery steps, as it turns out." },
  { room: "chapel", name: "the silver candlestick", missed: "One silver candlestick stands on the altar. Yesterday there were two.", ending: "{who} had taken it to be mended, as a surprise, and then lost the nerve to say so." },
  { room: "tavern", name: "the old fiddle", missed: "The fiddle that hangs over the tavern fire is gone. Nobody has played it for years, but everybody has noticed.", ending: "{who} has been learning to play it in the woods, at night. They are asked to go on learning there for a while yet." },
  { room: "bakery", name: "the sourdough crock", missed: "The sourdough is older than the baker. This morning its shelf is empty.", ending: "{who} wanted one loaf like their mother's, and it would not rise. The baker has shown them how." },
  { room: "smithy", name: "the great hammer", missed: "It takes two people to lift the great hammer, and somebody has walked off with it.", ending: "{who} had a wager on it, and won it, and then could not carry it back." },
  { room: "school", name: "the school bell", missed: "Nobody was late to school today, because nobody rang the bell. It is not there to ring.", ending: "{who} lives next door and works nights. The bell is back, and is now rung a little more gently." },
  { room: "home", name: "grandmother's clock", missed: "It has struck every hour in this house for fifty years. Last night it did not, and this morning it was gone.", ending: "{who} had made it, long ago, and could not bear how slow it ran. It keeps perfect time now." },
  { room: "home", name: "the christening spoon", missed: "The box is there and the ribbon is there. The christening spoon is not.", ending: "{who} found it in the garden, dug up by a dog, and did not know how to say where they had got it." },
];

/** What a clue can tell: which of two each of the five is. */
export const TRAITS = [
  { name: "Boots", of: ["Big", "Small"], says: ["wears great big boots", "has small feet"],
    clue: ["There is a muddy footprint by the door, as long as your forearm.", "There is a muddy footprint by the door, hardly longer than your hand."], tells: ["Whoever took it wears big boots.", "Whoever took it has small feet."] },
  { name: "Hand", of: ["Left", "Right"], says: ["pours your tea with the left hand", "shakes your hand with the right"],
    clue: ["The latch was forced from the left side, as only a left-handed person would do it.", "The scratches on the latch slant to the right: a right hand made them."], tells: ["Whoever took it is left-handed.", "Whoever took it is right-handed."] },
  { name: "Habit", of: ["Pipe", "Peppermints"], says: ["smells of pipe smoke", "offers you a peppermint"],
    clue: ["There is a pinch of pipe ash on the window sill, still soft.", "There is a peppermint under the bench, half sucked and still sticky."], tells: ["Whoever took it smokes a pipe.", "Whoever took it likes peppermints."] },
] as const;
const WAS = ["I was asleep. Ask anybody. Well, no, do not: they were asleep too.", "I was at the river until it got dark, and then I was home.", "Me? I have enough things of my own to lose.", "I heard a door, late. I thought it was the wind, and turned over.", "I would have noticed, if I had been there. I was not there.", "Ask me about yesterday and I could tell you anything. The night before, no.", "I hope you find it. I really do.", "I was minding my own business, which is more than some can say."];

export type Trait = 0 | 1;
export interface Suspect { name: string; job: string; /** The building to find them at. */ at: number; traits: [Trait, Trait, Trait] }
export interface Mystery {
  /** When its season began. */
  season: number;
  thing: number;
  /** The rooms to search, in order; the first is where it went missing. */
  rooms: number[];
  /** Which trait the clue in each room is about. */
  order: number[];
  cast: Suspect[];
  thief: number;
  /** Rooms searched so far. */
  found: number;
  heard: number[];
  wrong: number[];
  over?: "solved" | "cold";
}

const rooms = (s: GameState) => s.buildings.filter((b) => interiorOf(b) && !b.fire);
/** The building itself, or the hall if it has been taken down since. */
export function standsFor(s: GameState, id: number): Building {
  return s.buildings.find((b) => b.id === id && b.level >= 1) ?? s.buildings.find((b) => b.type === "townhall")!;
}
/** The room to search next, or null when all three are done. Each is another room even if some have been pulled down. */
export const nextRoom = (s: GameState, m: Mystery): Building | null => {
  if (m.found >= m.rooms.length) return null;
  const b = standsFor(s, m.rooms[m.found]);
  return interiorOf(b) ? b : s.buildings.find((x) => x.type === "townhall")!;
};
/** The clue lying in this building now, if any. */
export const clueIn = (s: GameState, building: number): boolean => !!s.mystery && !s.mystery.over && nextRoom(s, s.mystery)?.id === building;

/** What the clues say of the one who took it: a value for each trait, or null while it is not known. */
export const known = (m: Mystery): (Trait | null)[] => TRAITS.map((_, t) => { const i = m.order.indexOf(t); return i < m.found ? m.cast[m.thief].traits[t] : null; });
/** Whether this person is ruled out by what has been written down so far. */
export const ruledOut = (m: Mystery, i: number) => m.wrong.includes(i) || (m.heard.includes(i) && known(m).some((k, t) => k !== null && k !== m.cast[i].traits[t]));
/** Those still in question who have not been asked. */
export const toAsk = (m: Mystery) => m.cast.map((_, i) => i).filter((i) => !m.heard.includes(i) && !m.wrong.includes(i));
/** The only one left, when everything points at them. */
export function onlyOne(m: Mystery): number | null {
  const left = m.cast.map((_, i) => i).filter((i) => !ruledOut(m, i));
  return left.length === 1 && m.found === m.rooms.length ? left[0] : null;
}
export const alibi = (s: GameState, m: Mystery, i: number) => WAS[(Math.floor(hash(s.seed, m.season / 60_000, 71) * WAS.length) + i) % WAS.length];
export const mysteryCoins = (s: GameState, m: Mystery) => MYSTERY_COINS * (s.buildings.find((b) => b.type === "townhall")?.level ?? 1) * (m.wrong.length ? 1 : 2);

/** When something may next go missing. */
export function nextMystery(s: GameState, t: number): number {
  if (s.challenge) return Infinity;
  const { startsAt, endsAt } = seasonAt(s, t), at = startsAt + MYSTERY_AFTER_MS;
  return at > t ? at : endsAt + MYSTERY_AFTER_MS;
}

export function resolveMystery(s: GameState, t: number) {
  if (s.challenge) return;
  const { startsAt } = seasonAt(s, t);
  if (s.mystery && s.mystery.season !== startsAt) {
    // Never solved: it is let go with the season.
    if (!s.mystery.over && s.mystery.found) chronicle(s, t, `Nobody ever found out what became of ${THINGS[s.mystery.thing].name}.`);
    delete s.mystery;
  }
  if (t !== startsAt + MYSTERY_AFTER_MS || s.mystery) return;
  const m = makeMystery(s, startsAt, t);
  if (m) { s.mystery = m; chronicle(s, t, `Something is missing: ${THINGS[m.thing].name}.`); }
}

function makeMystery(s: GameState, season: number, t: number): Mystery | null {
  const a = analyze(s);
  if (a.townhallLevel < MYSTERY_TOWNHALL) return null;
  const roll = (...k: number[]) => hash(s.seed, Math.floor(season / 60_000), 67, ...k), by = <T,>(list: T[], key: (x: T) => number) => [...list].sort((p, q) => key(p) - key(q));
  const open = by(rooms(s), (b) => roll(b.id));
  // A different thing from last time, from a room the town has.
  const can = THINGS.map((x, i) => [x, i] as const).filter(([x, i]) => i !== s.lastMissing && open.some((b) => interiorOf(b) === x.room));
  if (!can.length || open.length < 3) return null;
  const [what, thing] = can[Math.floor(roll(1) * can.length)], first = open.find((b) => interiorOf(b) === what.room)!;
  // The other two rooms: of kinds not seen yet, if there are any.
  const others = open.filter((b) => b !== first), kinds = new Set([interiorOf(first)]), picked: Building[] = [];
  for (const fresh of [true, false]) for (const b of others) if (picked.length < 2 && !picked.includes(b) && (!fresh || !kinds.has(interiorOf(b)))) { picked.push(b); kinds.add(interiorOf(b)); }
  // Five people at work, from as many places as there are.
  const works = by(s.buildings.filter((b) => a.reports.get(b.id)?.active && BUILDINGS[b.type].workers), (b) => roll(b.id, 2)), cast: Suspect[] = [];
  for (let i = 0; i < 4 && cast.length < SUSPECTS; i++) for (const b of works) {
    if (cast.length >= SUSPECTS) break;
    const p = i < a.reports.get(b.id)!.staffed ? personOf(s, a, { at: b.id, i }, t) : null, name = p && `${p.name}${p.surname ? ` ${p.surname}` : ""}`;
    if (p && name && !cast.some((c) => c.name === name)) cast.push({ name, job: p.job, at: b.id, traits: [0, 0, 0] });
  }
  if (cast.length < SUSPECTS) return null;
  const truth = [0, 1, 2].map((k) => (roll(3, k) < 0.5 ? 0 : 1)) as Suspect["traits"], thief = Math.floor(roll(4) * SUSPECTS), odd = Math.floor(roll(5) * 3);
  // Three each differ from the thief in one thing, and the fifth in two.
  let n = 0;
  cast.forEach((c, i) => {
    if (i !== thief) { const k = n++; c.traits = truth.map((v, j) => ((k < 3 ? j === k : j !== odd) ? 1 - v : v)) as Suspect["traits"]; } else c.traits = truth;
  });
  // Shuffled, so that which clue clears whom is not the same every time.
  const order = by([0, 1, 2], (k) => roll(6, k)), names = by(cast.map((c) => ({ name: c.name, job: c.job, at: c.at })), (c) => roll(c.at, c.name.length, c.name.charCodeAt(0)));
  s.lastMissing = thing;
  return { season, thing, rooms: [first, ...picked].map((b) => b.id), order, cast: cast.map((c, i) => ({ ...names[i], traits: c.traits })), thief, found: 0, heard: [], wrong: [] };
}

const at = (state: GameState, now: number): { s: GameState; m: Mystery } | { error: string } => {
  const s = structuredClone(advance(state, now));
  return s.mystery && !s.mystery.over ? { s, m: s.mystery } : { error: "Nothing is missing just now" };
};

export function searchRoom(state: GameState, building: number, now: number): Result {
  const g = at(state, now);
  if ("error" in g) return { ok: false, error: g.error };
  if (nextRoom(g.s, g.m)?.id !== building) return { ok: false, error: "There is nothing to find here" };
  g.m.found++;
  return { ok: true, state: g.s };
}

export function askPerson(state: GameState, i: number, now: number): Result {
  const g = at(state, now);
  if ("error" in g) return { ok: false, error: g.error };
  if (!g.m.cast[i]) return { ok: false, error: "Nobody by that name" };
  if (!g.m.found) return { ok: false, error: "Look at where it went missing first" };
  if (!g.m.heard.includes(i)) g.m.heard.push(i);
  return { ok: true, state: g.s };
}

/** Say who did it. */
export function nameThief(state: GameState, i: number, now: number): Result {
  const g = at(state, now);
  if ("error" in g) return { ok: false, error: g.error };
  const { s, m } = g, who = m.cast[i];
  if (!who) return { ok: false, error: "Nobody by that name" };
  if (!m.heard.includes(i)) return { ok: false, error: `Talk to ${who.name} first` };
  if (m.wrong.includes(i)) return { ok: false, error: `${who.name} did not do it` };
  if (i === m.thief) {
    m.over = "solved";
    s.resources.coins += mysteryCoins(s, m);
    s.contentment = Math.min(100, contentmentOf(s) + MYSTERY_MOOD);
    s.solved = (s.solved ?? 0) + 1;
    chronicle(s, now, `The case of ${THINGS[m.thing].name}: ${THINGS[m.thing].ending.replace("{who}", who.name)}`);
  } else {
    m.wrong.push(i);
    s.contentment = Math.max(0, contentmentOf(s) - MYSTERY_WRONG_MOOD);
    if (m.wrong.length >= MYSTERY_TRIES) {
      m.over = "cold";
      chronicle(s, now, `Two honest people were blamed for taking ${THINGS[m.thing].name}. It was left on a doorstep that night, with no note.`);
    }
  }
  return { ok: true, state: s };
}

/** What to do now, in one line, and what it opens. */
export type MysteryStep = { do: "search"; building: Building; text: string } | { do: "ask"; who: number; text: string } | { do: "name"; who: number | null; text: string };
export function mysteryStep(s: GameState, m: Mystery): MysteryStep {
  const room = nextRoom(s, m), name = (b: Building) => BUILDINGS[b.type].name.toLowerCase(), ask = toAsk(m).filter((i) => !ruledOut(m, i));
  if (room && !m.found) return { do: "search", building: room, text: `Look round the ${name(room)}, where it went missing` };
  if (room) return { do: "search", building: room, text: `Somebody saw a light in the ${name(room)} that night. Look there next` };
  if (ask.length) return { do: "ask", who: ask[0], text: `Talk to ${m.cast[ask[0]].name}, ${m.cast[ask[0]].job.toLowerCase()}, at the ${name(standsFor(s, m.cast[ask[0]].at))}` };
  return { do: "name", who: onlyOne(m), text: "You have heard them all. Compare them with the clues, and say who it was" };
}
