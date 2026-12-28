// The mayor's court: two neighbours, one quarrel, and two stories that do not
// match. Every quarrel has three plain facts. Whoever bends the truth gets some
// of them wrong, and the places and people round about know better, though they
// seldom say so in so many words. The mayor may look into three things, then
// says who is believed. People remember. Pure.

import { earnBoost } from "./boosts";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { isHome } from "./config";
import { dayOf } from "./daily";
import { draw, householdOf } from "./families";
import { contentmentOf } from "./mood";
import { advance, analyze, type GameState } from "./sim";

export const COURT_TOWNHALL = 3;
export const CASES_A_DAY = 3, COURT_LOOKS = 3;
/** The court's fee for a true verdict, for each level of the Town Hall. */
export const COURT_FEE = 30;
/** Right so many times running, and the guilds send a silver hourglass. */
export const COURT_RUN = 5;
const REMEMBER = 24, TRUST_OF = 8;

/** What somebody claims, then the ways the world shows it, never quite saying it. */
type Truth = [claim: string, ...signs: string[]];
interface Fact { /** Who or what to ask. */ ask: string; ways: [Truth, Truth, Truth] }
interface Matter { name: string; /** Its picture: a model in scripts/props/edenbridge_court.py. */ thing: string; opens: string; answers: string; facts: [Fact, Fact] }

export const MATTERS: Matter[] = [
  { name: "The goat in the cabbages", thing: "court_cabbage", opens: "That goat of {b}'s has had my whole back row. I want it paid for.", answers: "My goat goes where it is let. Ask {a} how it got in.", facts: [
    { ask: "Look at the garden gate", ways: [["The gate stood open.", "Grass has grown up round the foot of the gate. It has not been shut for a week."], ["The gate was shut. The goat jumped it.", "Shut tight, and stiff to open. There is a tuft of white hair on the top rail."], ["Somebody untied the rope and let it in.", "The rope hangs loose. Goats chew a knot. This one was picked open, neatly."]] },
    { ask: "Look at the cabbage patch", ways: [["It was the one goat, alone.", "Small neat prints. One line of them in, one line out."], ["The whole herd was in there.", "Prints on top of prints on top of prints. The ground is like porridge."], ["It was no goat. It was a pig.", "The earth is turned over as deep as a hand. No goat ever dug like that."]] } ] },
  { name: "The borrowed ladder", thing: "court_ladder", opens: "I lent {b} a good ladder and got back firewood.", answers: "I gave it back as I got it. It was {a}'s firewood before it was mine.", facts: [
    { ask: "Look at the broken rung", ways: [["The rung was rotten all along.", "The break is brown and soft right through, and something small lives in it."], ["It broke under too much weight.", "The break is white and long and clean. Good wood, asked to do too much."], ["Somebody sawed it.", "The break is flat as a table, with fine dust still in the corner."]] },
    { ask: "Look where the ladder was kept", ways: [["It was left out in the rain.", "Two pale stripes in the grass, the length of a ladder. Nothing has grown there for a month."], ["It hung in the dry the whole time.", "Two pegs, polished by years of use, with cobwebs between them and a clean gap in the cobwebs."], ["It was lent on to somebody else.", "The pegs are thick with dust. But down the road there are ladder marks under a stranger's window."]] } ] },
  { name: "The boundary stone", thing: "court_stone", opens: "That stone was two steps further over. {b} has been farming my land since spring.", answers: "It has not moved in my lifetime. {a} has only just learned to count steps.", facts: [
    { ask: "Look under the stone", ways: [["The stone has never moved.", "Tip it and there is bare white earth, worms, and a coin from my grandfather's day."], ["The stone was moved this year.", "Tip it and there is green grass under it, only a little yellow."], ["The frost pushed it over, not a person.", "It leans, and the ground is heaved up on one side like a loaf that rose badly."]] },
    { ask: "Look at the old map", ways: [["The map puts it by the oak.", "The mapmaker drew a very small tree beside it, and was proud of the acorns."], ["The map puts it by the stream.", "The mapmaker's blue ink has run into the mark. One could nearly fish from it."], ["The map does not show it at all.", "There is a hole in the map just there. The mouse, at least, took no side."]] } ] },
  { name: "Whose hen is it?", thing: "court_hen", opens: "I know my own hen. {b} walked off with her under one arm.", answers: "She walks to my door every morning by herself. She has made her choice.", facts: [
    { ask: "Put the hen down between the yards", ways: [["She goes home to {a}'s yard.", "She looked about, shook herself, and went to the left. {a}'s side. She did not hurry."], ["She goes home to {b}'s yard.", "She was off to the right before I had let go. That is {b}'s side."], ["She goes wherever there is food.", "She came straight back to me. I had a crust in my pocket."]] },
    { ask: "Look at the hen's leg", ways: [["She has a red thread on her leg.", "There is a thread. It is the colour of the Town Hall's roof."], ["She has a blue thread on her leg.", "There is a thread. It is the colour of a clear morning."], ["She never had a thread.", "Bare yellow leg, and no mark where a thread might have been."]] } ] },
  { name: "The pie on the sill", thing: "court_pie", opens: "A plum pie, cooling, on my own sill. {b} walked past, and then there was no pie.", answers: "I walked past a window. That is what streets are for.", facts: [
    { ask: "Look at the dish", ways: [["The pie was eaten on the spot.", "The dish is still on the sill, licked, and there are crumbs all down the wall."], ["The pie was carried off, dish and all.", "No dish. There is a round clean mark in the flour where one stood."], ["The pie fell and the birds had it.", "The dish is in the flower bed, upside down. The sparrows are very fat today."]] },
    { ask: "Look at the ground under the window", ways: [["It was a grown person's boots.", "One print in the soft earth. My own foot fits it, near enough."], ["It was a child.", "One print in the soft earth. I could cover it with my hand."], ["It was a dog.", "Four prints in the soft earth, and a wet nose mark on the wall."]] } ] },
  { name: "The purse", thing: "court_purse", opens: "I lent {b} forty coins at harvest, on a handshake. I would like the other half of the handshake.", answers: "I paid it back. {a} counts what goes out and never what comes in.", facts: [
    { ask: "Ask the innkeeper who saw them shake hands", ways: [["It was a loan.", "They shook on it, and one of them said, “Till spring, then.”"], ["It was a gift.", "They shook on it, and one of them said, “And let us never speak of it again.”"], ["It was a bet.", "They shook on it, and then they both went out to look at two snails."]] },
    { ask: "Look in the account book", ways: [["Not a coin has been paid back.", "The page has one line on it. The ink is brown with age."], ["Half has been paid back.", "The page has two lines on it, and the second is a good deal shorter than the first."], ["All of it has been paid back.", "The page has been crossed through, twice, by somebody who enjoyed doing it."]] } ] },
  { name: "The broken window", thing: "court_ball", opens: "{b}'s children put a ball through my window. There is a draught you could fly a kite in.", answers: "They were indoors with me. That window was cracked when {a} moved in.", facts: [
    { ask: "Look at the glass", ways: [["It was broken from outside.", "The pieces are all over the kitchen floor. Mind the butter."], ["It was broken from inside.", "The pieces are all in the flower bed. The kitchen floor is spotless."], ["It was cracked long ago and fell out.", "There is moss along one edge of the largest piece."]] },
    { ask: "Look at the ball", ways: [["The ball is one of {b}'s children's.", "Somebody has sewn a small letter on it. It is the letter {b}'s name begins with."], ["The ball is {a}'s own.", "Somebody has sewn a small letter on it. It is the letter {a}'s name begins with."], ["There was no ball at all.", "They found it for me at last. It is an onion."]] } ] },
  { name: "The two hats", thing: "court_hat", opens: "I went to the tavern in a new hat and came home in an old one. {b} has the new one on now.", answers: "I have had this hat for years. It is only that I have started to brush it.", facts: [
    { ask: "Look inside the hat", ways: [["The hat is new.", "The band is stiff, and it still smells of the shop."], ["The hat is old.", "The band is dark and soft, and has the shape of a head in it."], ["The hat has been mended.", "Two colours of thread in the brim. The second hand sewed better than the first."]] },
    { ask: "Look at the pegs in the tavern", ways: [["Both hats hung side by side.", "Two pegs, one lamp, and it is dark in that corner. I took down the wrong coat myself."], ["Only one hat was ever hung up.", "One peg. The other is broken off, and has been since the wedding."], ["Neither hat was hung up.", "Every peg has a cobweb. People here throw their hats at the bench."]] } ] },
];
/** One more thing they may differ on, whatever the quarrel is about. */
const COMMON: Fact[] = [
  { ask: "Ask the baker, who hears everything", ways: [["It was before breakfast.", "I heard shouting, yes. I had my first loaves in, and nobody had come for bread yet.", "I heard them. I remember, because the lamplighter was just putting out the last lamp."], ["It was the middle of the day.", "I heard it from the step. I was standing on my own shadow at the time.", "I heard them over my soup."], ["It was after dark.", "I heard them, but I could not tell you who was who. I had to go back for a lantern.", "I heard them. An owl complained about it."]] },
  { ask: "Look at the puddles, and think back", ways: [["It rained the whole time.", "The wheel ruts by the door are full to the brim, and there are frogs in them."], ["It was a dry day.", "The dust is as fine as flour, and every footprint in it has sharp edges."], ["It rained, and then it stopped.", "The ground is soft, but the steps are dry, and somebody's washing is out again."]] },
  { ask: "Ask the child who was up the tree", ways: [["Nobody else was there.", "I counted two hats from up there. I am good at counting hats."], ["There was a third person there.", "One was shouting, and one was shouting, and one was eating an apple."], ["Half the street was watching.", "I could not see much. There were too many people under my tree."]] },
];
const FACTS = 3;
const SAYS = { a: ["I have said it once and I will say it again.", "I am not one to complain, as everybody knows."], b: ["That is not how it was.", "Now you shall hear what really happened."] };

export interface Party { key: number; name: string; surname: string }
export type Side = "a" | "b";
export type Verdict = Side | "both";
export interface Case {
  matter: number; common: number; a: Party; b: Party;
  /** What is so, what each of them says, by fact: a number for one of its three ways. */
  so: number[]; saysA: number[]; saysB: number[];
  /** A friend of each, who says what they were told to say. */
  friends: [Party, Party];
  /** What has been looked into: 0 to 2 the facts, 3 and 4 the friends. */
  looked: number[];
}
export interface Ruling { key: number; name: string; matter: number; /** Whether the mayor believed them, and whether they told the truth. */ believed: boolean; honest: boolean; at: number }
export interface Court { day: number; done: number; live?: Case; heard: number; right: number; run: number; /** The last few verdicts: true ones and false ones. */ last: boolean[]; people: Ruling[] }

const NEW: Court = { day: 0, done: 0, heard: 0, right: 0, run: 0, last: [], people: [] };
export const courtOf = (s: Pick<GameState, "court">): Court => s.court ?? NEW;
export const casesLeft = (s: GameState, now: number) => CASES_A_DAY - (s.court?.day === dayOf(now, s) ? s.court.done : 0);
/** A court that is usually right is worth something: up to four. */
export const courtMood = (s: Pick<GameState, "court">) => { const l = s.court?.last ?? []; return Math.floor(l.filter(Boolean).length / 2); };

function grown(s: GameState, now: number): Party[] {
  const out: Party[] = [];
  for (const b of s.buildings) if (isHome(b.type) && b.level >= 1) {
    const fam = householdOf(s, b, now);
    fam.members.forEach((m, j) => { if (m.stage !== "child") out.push({ key: b.id * 16 + j, name: m.name, surname: fam.surname }); });
  }
  return out;
}

/** Whoever told the truth on every point. */
export const truthOf = (c: Pick<Case, "so" | "saysA" | "saysB">): Verdict => {
  const a = c.so.every((x, i) => c.saysA[i] === x), b = c.so.every((x, i) => c.saysB[i] === x);
  return a ? "a" : b ? "b" : "both";
};
export const factsOf = (c: Pick<Case, "matter" | "common">): Fact[] => [...MATTERS[c.matter].facts, COMMON[c.common]];
export const named = (text: string, c: Pick<Case, "a" | "b">) => text.replaceAll("{a}", c.a.name).replaceAll("{b}", c.b.name);

/** The quarrel at the door: the one begun, or the next. Null with too few people to quarrel. */
export function caseNow(s: GameState, now: number): Case | null {
  const have = courtOf(s);
  if (have.live) return have.live;
  if (casesLeft(s, now) <= 0) return null;
  const n = have.heard, r = (k: number) => draw(s.seed, n, k, 7401), all = grown(s, now);
  // Four people with four different first names, so nobody is mixed up.
  const people: Party[] = [];
  for (const p of all.map((p) => ({ p, d: draw(s.seed, n, p.key, 7411) })).sort((x, y) => x.d - y.d)) {
    if (people.length < 4 && !people.some((q) => q.name === p.p.name)) people.push(p.p);
  }
  if (people.length < 4) return null;
  // Every matter once before any comes round again.
  const round = Math.floor(n / MATTERS.length), order = MATTERS.map((_, i) => i).sort((x, y) => draw(s.seed, round, x, 7417) - draw(s.seed, round, y, 7417));
  const so = Array.from({ length: FACTS }, (_, i) => Math.floor(r(10 + i) * 3)), lie = (i: number, k: number) => (so[i] + 1 + Math.floor(r(20 + i * 2 + k) * 2)) % 3;
  const saysA = [...so], saysB = [...so], who = r(1), turn = Math.floor(r(2) * FACTS), at = [0, 1, 2].map((i) => (i + turn) % FACTS);
  // A plain quarrel turns on two points, a tangled one on all three.
  const points = at.slice(0, n >= 3 && r(3) < 0.4 ? 3 : 2);
  if (who < 1 / 3) points.forEach((i) => { saysB[i] = lie(i, 0); });
  else if (who < 2 / 3) points.forEach((i) => { saysA[i] = lie(i, 0); });
  else points.forEach((i, k) => { (k % 2 ? saysB : saysA)[i] = lie(i, 0); });
  return { matter: order[n % MATTERS.length], common: Math.floor(r(4) * COMMON.length), a: people[0], b: people[1], friends: [people[2], people[3]], so, saysA, saysB, looked: [] };
}

/** Their story, in three sentences, with something said first. */
export const tellOf = (c: Case, side: Side): string[] => {
  const says = side === "a" ? c.saysA : c.saysB, l = SAYS[side];
  return [l[(c.matter + c.common) % l.length], ...factsOf(c).map((f, i) => named(f.ways[says[i]][0], c))];
};
/** The points where the two stories part. */
export const partings = (c: Case) => c.so.map((_, i) => i).filter((i) => c.saysA[i] !== c.saysB[i]);

export const LOOKS_OPEN = FACTS + 2;
export const lookName = (c: Case, i: number) => (i < FACTS ? factsOf(c)[i].ask : `Hear ${c.friends[i - FACTS].name}, who came with ${(i === FACTS ? c.a : c.b).name}`);
/** What there is to see or hear. */
export function lookText(c: Case, i: number): string {
  if (i < FACTS) { const signs = factsOf(c)[i].ways[c.so[i]].slice(1); return named(signs[(c.a.key + i) % signs.length], c); }
  const mine = i === FACTS ? c.a : c.b, says = i === FACTS ? c.saysA : c.saysB, p = partings(c)[0] ?? 0;
  return `${named(factsOf(c)[p].ways[says[p]][0], c)} That is what I know. I was not there, but ${mine.name} told me, and ${mine.name} is a friend of mine.`;
}

const shut = (s: GameState, th: number) => (s.challenge ? "Not in this town" : th < COURT_TOWNHALL ? `The court sits from Town Hall ${COURT_TOWNHALL}` : null);
export const courtOpen = (s: GameState, th: number) => !shut(s, th);
/** Somebody waits at the door. */
export const courtCall = (s: GameState, th: number, now: number) => (courtOpen(s, th) ? caseNow(s, now) : null);

export function lookInto(state: GameState, i: number, now: number): Result {
  const next = structuredClone(advance(state, now)), why = shut(next, analyze(next).townhallLevel), c = caseNow(next, now);
  if (why) return { ok: false, error: why };
  if (!c) return { ok: false, error: "Nobody is waiting" };
  if (!Number.isInteger(i) || i < 0 || i >= LOOKS_OPEN) return { ok: false, error: "There is nothing there to look into" };
  if (c.looked.includes(i)) return { ok: false, error: "You have looked into that" };
  if (c.looked.length >= COURT_LOOKS) return { ok: false, error: "They are tired of waiting. Say who you believe" };
  next.court = { ...structuredClone(courtOf(next)), live: { ...c, looked: [...c.looked, i] } };
  return { ok: true, state: next };
}

export interface Ruled { right: boolean; truth: Verdict; coins: number; boost: boolean; c: Case }
export function ruleCase(state: GameState, v: Verdict, now: number): Result & { ruled?: Ruled } {
  const next = structuredClone(advance(state, now)), th = analyze(next).townhallLevel, why = shut(next, th), c = caseNow(next, now);
  if (why) return { ok: false, error: why };
  if (!c) return { ok: false, error: "Nobody is waiting" };
  const day = dayOf(now, next), k = structuredClone(courtOf(next)), truth = truthOf(c), right = v === truth, coins = right ? COURT_FEE * th : 0;
  k.done = (k.day === day ? k.done : 0) + 1;
  k.day = day;
  delete k.live;
  k.heard++;
  if (right) k.right++;
  k.run = right ? k.run + 1 : 0;
  k.last = [...k.last, right].slice(-TRUST_OF);
  const honest = (side: Side) => truth === side;
  for (const side of ["a", "b"] as const) k.people = [...k.people.filter((x) => x.key !== c[side].key), { key: c[side].key, name: `${c[side].name} ${c[side].surname}`, matter: c.matter, believed: v === side, honest: honest(side), at: now }];
  k.people = k.people.slice(-REMEMBER);
  next.court = k;
  next.resources.coins += coins;
  next.contentment = Math.max(0, Math.min(100, contentmentOf(next) + (right ? 1 : -1)));
  const boost = right && k.run % COURT_RUN === 0;
  if (boost) earnBoost(next, "silver", 1);
  if (k.heard === 1) chronicle(next, now, `The mayor's court sat for the first time, over ${MATTERS[c.matter].name.toLowerCase()}.`);
  if (k.run === 10) chronicle(next, now, "Ten true verdicts running. People have begun to say “ask the mayor” when two clocks disagree.");
  return { ok: true, state: next, ruled: { right, truth, coins, boost, c } };
}

/** What somebody who has stood before the mayor says about it. */
export function courtWord(s: GameState, key: number, name: string): { text: string; sour: boolean } | null {
  const r = courtOf(s).people.find((x) => x.key === key && x.name === name);
  if (!r) return null;
  const of = MATTERS[r.matter].name.replace(/^The /, "the ").replace(/^Whose hen is it\?$/, "the hen");
  if (r.honest) return r.believed ? { text: `You believed me about ${of}. I have not forgotten it.`, sour: false } : { text: `I told you the truth about ${of}, and you did not believe me. Good day.`, sour: true };
  return r.believed ? { text: `About ${of}. I may have said a thing or two that was not quite so. I have not slept well.`, sour: false } : { text: `You had me right about ${of}. I have said sorry, and I have been given soup.`, sour: false };
}
