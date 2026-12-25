// A mystery each season: something is missing from one of the town's rooms. Three
// rooms each hide one clue about whoever took it, five people of the town can be
// asked, and what is learned is written down. Only one of the five fits all three
// clues, and for each clue there is somebody only that clue rules out, so nothing
// has to be guessed. Who is who is fixed when the thing goes missing, because
// people change their jobs. As the town grows there are harder cases: one where
// whoever took it lies about themselves, and is given away by what somebody else
// says of them, and one where two did it together. Beside everything that is found
// lies a feather, and three feathers lead to the one behind it all, the Magpie.
// Pure but for resolveMystery, which changes the state.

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
/** Harder cases: the Town Hall level and the cases solved before each kind may come. */
export const LIE_FROM = { hall: 4, solved: 1 }, PAIR_FROM = { hall: 5, solved: 2 }, MAGPIE_HALL = 5;
/** Feathers that lead to the Magpie, how much more that case pays, and what mercy is worth. */
export const FEATHERS = 3, MAGPIE_PAY = 3, MERCY_MOOD = 10;

interface Thing { room: RoomId; name: string; missed: string; ending: string; /** Only ever taken by the Magpie. */ big?: true }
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
  { room: "townhall", big: true, name: "the town charter", missed: "The charter that made this a town is gone from its glass case. In its place lies a black and white feather, like the three before it.", ending: "{who} had written every one of the letters, and signed each with a feather. They wanted to know whether anybody still looked after this town. Somebody does." },
];
const TOGETHER = ["had planned it for a week over one mug of ale, and were found out in a morning", "each say it was the other's idea, and that it was a very good one", "had a wager with each other that nobody would notice", "meant to put it back the same night, and each thought the other had"];

/** What a clue can tell: which of two each of the five is. */
export const TRAITS = [
  { name: "Boots", of: ["Big", "Small"], says: ["wears great big boots", "has small feet"],
    clue: ["There is a muddy footprint by the door, as long as your forearm.", "There is a muddy footprint by the door, hardly longer than your hand."], tells: ["Whoever took it wears big boots.", "Whoever took it has small feet."],
    own: ["I wear the biggest boots in the street", "I have small feet"], both: "There are two rows of muddy footprints by the door: one as long as your forearm, one hardly longer than your hand.", two: "There were two of them: one in big boots, and one with small feet." },
  { name: "Hand", of: ["Left", "Right"], says: ["pours your tea with the left hand", "shakes your hand with the right"],
    clue: ["The latch was forced from the left side, as only a left-handed person would do it.", "The scratches on the latch slant to the right: a right hand made them."], tells: ["Whoever took it is left-handed.", "Whoever took it is right-handed."],
    own: ["I am left-handed", "I am right-handed"], both: "The latch was forced from both sides at once: one left hand, and one right.", two: "There were two of them: one left-handed, and one right-handed." },
  { name: "Habit", of: ["Pipe", "Peppermints"], says: ["smells of pipe smoke", "offers you a peppermint"],
    clue: ["There is a pinch of pipe ash on the window sill, still soft.", "There is a peppermint under the bench, half sucked and still sticky."], tells: ["Whoever took it smokes a pipe.", "Whoever took it likes peppermints."],
    own: ["I like my pipe", "I always have a peppermint about me"], both: "There is pipe ash on the window sill, still soft, and half a peppermint under the bench, still sticky.", two: "There were two of them: one smokes a pipe, and the other likes peppermints." },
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
  /** The one who took it lies about this trait. */
  lie?: number;
  /** The other of the two who did it together. In the trait of the first clue they are opposites; in the others, alike. */
  partner?: number;
  /** Those of the two who have been named. */
  caught?: number[];
  /** This is the Magpie's own case, and what was done about it. */
  big?: true;
  verdict?: "mercy" | "fine";
}
export interface Magpie { feathers: number; /** The name of the one it was. */ caught?: string }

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

/** What the clues say of the one who took it: a value for each trait, or null while it is not known. "both" when two did it, one of each. */
export const clueOf = (m: Mystery, t: number): Trait | "both" | null => { const i = m.order.indexOf(t); return i >= m.found ? null : i === 0 && m.partner !== undefined ? "both" : m.cast[m.thief].traits[t]; };
export const known = (m: Mystery): (Trait | null)[] => TRAITS.map((_, t) => { const c = clueOf(m, t); return c === "both" ? null : c; });
/** What somebody says of themselves, which may not be so. */
export const claim = (m: Mystery, i: number, t: number): Trait => (i === m.thief && m.lie === t ? ((1 - m.cast[i].traits[t]) as Trait) : m.cast[i].traits[t]);
/** When somebody is lying, each of the five has one true thing to say of the next. */
export function remarkBy(m: Mystery, i: number): { of: number; t: number } | null {
  if (m.lie === undefined) return null;
  const of = (i + 1 + (m.order[0] % 2)) % m.cast.length;
  return { of, t: of === m.thief ? m.lie : (of + m.order[1]) % TRAITS.length };
}
/** What is known of somebody once the others have been heard. */
function gathered(m: Mystery, i: number, t: number): Trait {
  const told = m.heard.some((j) => { const r = remarkBy(m, j); return r?.of === i && r.t === t; });
  return told ? m.cast[i].traits[t] : claim(m, i, t);
}
/** Whether this person is ruled out by what has been written down so far. */
export const ruledOut = (m: Mystery, i: number) => m.wrong.includes(i) || (m.lie === undefined && m.heard.includes(i) && known(m).some((k, t) => k !== null && k !== m.cast[i].traits[t]));
/** Whether they could have done it, with everything put together. */
const fits = (m: Mystery, i: number) => !m.wrong.includes(i) && !m.caught?.includes(i) && (!m.heard.includes(i) || known(m).every((k, t) => k === null || k === gathered(m, i, t)));
/** Those still in question who have not been asked. */
export const toAsk = (m: Mystery) => m.cast.map((_, i) => i).filter((i) => !m.heard.includes(i) && !m.wrong.includes(i));
/** The only one left, when everything points at them. */
export function onlyOne(m: Mystery): number | null {
  const left = m.cast.map((_, i) => i).filter((i) => fits(m, i));
  return left.length === 1 && m.found === m.rooms.length ? left[0] : null;
}
export const alibi = (s: GameState, m: Mystery, i: number) => WAS[(Math.floor(hash(s.seed, m.season / 60_000, 71) * WAS.length) + i) % WAS.length];
export const mysteryCoins = (s: GameState, m: Mystery) => MYSTERY_COINS * (s.buildings.find((b) => b.type === "townhall")?.level ?? 1) * (m.wrong.length ? 1 : 2) * (m.big ? MAGPIE_PAY : 1);
/** How it ended, in words. */
export function endingOf(m: Mystery): string {
  const thing = THINGS[m.thing], who = m.cast[m.thief].name;
  if (m.partner === undefined) return thing.ending.replace("{who}", who);
  return `${who} and ${m.cast[m.partner].name} ${TOGETHER[(m.thing + m.thief) % TOGETHER.length]}. ${thing.name.charAt(0).toUpperCase()}${thing.name.slice(1)} is back where it belongs.`;
}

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
  const big = !s.magpie?.caught && (s.magpie?.feathers ?? 0) >= FEATHERS && a.townhallLevel >= MAGPIE_HALL, solved = s.solved ?? 0;
  // The kinds of case this town is ready for, but never the same twice running once there is a choice.
  const ready = (["plain", "lie", "pair"] as const).filter((k) => k === "plain" || (k === "lie" ? a.townhallLevel >= LIE_FROM.hall && solved >= LIE_FROM.solved : a.townhallLevel >= PAIR_FROM.hall && solved >= PAIR_FROM.solved)).filter((k, _, all) => all.length < 2 || k !== (s.lastCase ?? "plain"));
  const kind = big ? "lie" : ready[Math.floor(roll(8) * ready.length)];
  // A different thing from last time, from a room the town has.
  const can = THINGS.map((x, i) => [x, i] as const).filter(([x, i]) => !!x.big === big && i !== s.lastMissing && open.some((b) => interiorOf(b) === x.room));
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
  // Which clue lies in which room, shuffled, so that which clears whom is not the same every time.
  const order = by([0, 1, 2], (k) => roll(6, k)), partner = kind === "pair" ? (thief + 1 + Math.floor(roll(9) * (SUSPECTS - 1))) % SUSPECTS : undefined;
  // With two of them, each of the last two clues rules out somebody that the other does not.
  const [x, y, z] = order, apart = [[y], [z, x], [y, z]];
  // Three each differ from the thief in one thing, and the fifth in two.
  let n = 0;
  cast.forEach((c, i) => {
    if (i === partner) c.traits = truth.map((v, j) => (j === x ? 1 - v : v)) as Suspect["traits"];
    else if (i !== thief && partner !== undefined) { const off = apart[n++]; c.traits = truth.map((v, j) => (off.includes(j) ? 1 - v : v)) as Suspect["traits"]; }
    else if (i !== thief) { const k = n++; c.traits = truth.map((v, j) => ((k < 3 ? j === k : j !== odd) ? 1 - v : v)) as Suspect["traits"]; } else c.traits = truth;
  });
  const names = by(cast.map((c) => ({ name: c.name, job: c.job, at: c.at })), (c) => roll(c.at, c.name.length, c.name.charCodeAt(0)));
  s.lastMissing = thing;
  s.lastCase = kind;
  return { season, thing, rooms: [first, ...picked].map((b) => b.id), order, cast: cast.map((c, i) => ({ ...names[i], traits: c.traits })), thief, found: 0, heard: [], wrong: [],
    ...(kind === "lie" ? { lie: Math.floor(roll(7) * 3) } : {}), ...(partner !== undefined ? { partner } : {}), ...(big ? { big } : {}) };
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
  if (m.caught?.includes(i)) return { ok: false, error: `${who.name} has already owned up` };
  if (i === m.thief || i === m.partner) {
    m.caught = [...(m.caught ?? []), i];
    // One of the two will not say who the other was.
    if (m.partner !== undefined && m.caught.length < 2) return { ok: true, state: s };
    m.over = "solved";
    s.resources.coins += mysteryCoins(s, m);
    s.contentment = Math.min(100, contentmentOf(s) + MYSTERY_MOOD);
    s.solved = (s.solved ?? 0) + 1;
    chronicle(s, now, `The case of ${THINGS[m.thing].name}: ${endingOf(m)}`);
    if (m.big) { s.magpie = { feathers: s.magpie?.feathers ?? 0, caught: who.name }; chronicle(s, now, `The Magpie is caught: ${who.name}.`); }
    else if (!s.magpie?.caught) s.magpie = { feathers: Math.min(FEATHERS, (s.magpie?.feathers ?? 0) + 1) };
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

/** The Magpie has been caught, and nobody has said what is to happen to them. */
export const awaitsJudging = (m: Mystery) => !!m.big && m.over === "solved" && !m.verdict;
/** What is to be done with the Magpie: let them make it good, which people like, or take a fine from them. */
export function judge(state: GameState, mercy: boolean, now: number): Result {
  const s = structuredClone(advance(state, now)), m = s.mystery;
  if (!m?.big || m.over !== "solved") return { ok: false, error: "There is nobody to judge" };
  if (m.verdict) return { ok: false, error: "That is settled" };
  m.verdict = mercy ? "mercy" : "fine";
  const who = m.cast[m.thief].name;
  if (mercy) { s.contentment = Math.min(100, contentmentOf(s) + MERCY_MOOD); chronicle(s, now, `${who}, who was the Magpie, was let off, and has mended every lock in town.`); }
  else { s.resources.coins += magpieFine(s); chronicle(s, now, `${who}, who was the Magpie, paid a fine and said it had been worth it.`); }
  return { ok: true, state: s };
}
export const magpieFine = (s: GameState) => MYSTERY_COINS * 5 * (s.buildings.find((b) => b.type === "townhall")?.level ?? 1);

/** What to do now, in one line, and what it opens. */
export type MysteryStep = { do: "search"; building: Building; text: string } | { do: "ask"; who: number; text: string } | { do: "name"; who: number | null; text: string };
export function mysteryStep(s: GameState, m: Mystery): MysteryStep {
  const room = nextRoom(s, m), name = (b: Building) => BUILDINGS[b.type].name.toLowerCase(), ask = toAsk(m).filter((i) => !ruledOut(m, i));
  if (room && !m.found) return { do: "search", building: room, text: `Look round the ${name(room)}, where it went missing` };
  if (room) return { do: "search", building: room, text: `Somebody saw a light in the ${name(room)} that night. Look there next` };
  if (ask.length) return { do: "ask", who: ask[0], text: `Talk to ${m.cast[ask[0]].name}, ${m.cast[ask[0]].job.toLowerCase()}, at the ${name(standsFor(s, m.cast[ask[0]].at))}` };
  return { do: "name", who: onlyOne(m), text: m.lie !== undefined ? "Nobody fits all three clues, so one of them has lied to you. Look for a word that does not agree with what they say of themselves"
    : m.partner !== undefined ? (m.caught?.length ? `${m.cast[m.caught[0]].name} has owned up, and will not say who the other was. Who fits the clues beside them?` : "There were two of them. Name one, and then the other")
    : "You have heard them all. Compare them with the clues, and say who it was" };
}
