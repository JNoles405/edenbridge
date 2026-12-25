// Apprentices. One child of the town at a time learns a trade from a master at
// work in it. Four lessons, half an hour apart, each a small choice; then a
// masterpiece that stands by the workshop for good, and a gift of their own
// that helps the town. One finished apprentice to each trade. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { BUILDINGS, isHome, type BuildingType } from "./config";
import { hash, householdOf } from "./families";
import { contentmentOf } from "./mood";
import { TRADES, TRADE_ORDER, tradeOf, type Trade } from "./school";
import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";

export const APPRENTICE_TOWNHALL = 3, LESSONS = 4, LESSON_MS = 30 * 60_000, LEAST_AGE = 8;
export type Bent = "care" | "bold" | "kind";
export const BENTS: Bent[] = ["care", "bold", "kind"];
export const GIFTS: Record<Bent, { icon: string; way: string; name: string; text: (t: Trade) => string }> = {
  care: { icon: "🔍", way: "careful", name: "Careful hands", text: (t) => `${TRADES[t].name}: 5% more made` },
  bold: { icon: "⚡", way: "daring", name: "Bold ideas", text: () => "Every workplace makes 1% more" },
  kind: { icon: "💛", way: "kind", name: "A good teacher", text: (t) => `+1 mood, and ${TRADES[t].name.toLowerCase()} makes 2% more` },
};

export interface Learner { name: string; surname: string; home: number; age: number; trade: Trade; /** The master's workplace. */ at: number; /** Lessons done, and the way each was taken. */ taken: Bent[]; /** When the next lesson, or the masterpiece, is ready. */ next: number }
export interface Master { name: string; surname: string; trade: Trade; bent: Bent; at: number; when: number }
export interface Apprentices { now?: Learner; done: Master[]; /** Those sent away without finishing. */ left?: number }

/** What happens at a lesson, with a way to take it for each bent. */
export const LESSON_BOOK: { text: string; ways: Record<Bent, string> }[] = [
  { text: "{who} has made the first thing alone. It is crooked, and {who} knows it.", ways: { care: "Take it apart, and do it again", bold: "Call it a new design", kind: "Hang it up where everybody can see it" } },
  { text: "The master is called away, and there is an order to finish by evening.", ways: { care: "Do half of it, perfectly", bold: "Try to do all of it a new way", kind: "Ask the others to help, and share the pay" } },
  { text: "An old tool breaks in {who}'s hands. Nobody saw.", ways: { care: "Mend it so that nobody could tell", bold: "Make a better one out of the pieces", kind: "Own up before supper" } },
  { text: "{who} finds a page of the master's notes, and one line of it is wrong.", ways: { care: "Measure it three times, then say so", bold: "Try both ways and see which one falls down", kind: "Ask the master to explain that line" } },
  { text: "A smaller child stands in the door every day, and watches.", ways: { care: "Show them how to sweep properly", bold: "Let them have a go at the big one", kind: "Find them a stool and a spare apron" } },
  { text: "A stranger offers {who} a silver coin for the master's secret.", ways: { care: "Say nothing, and remember the face", bold: "Sell them a secret that is quite untrue", kind: "Tell them it is only practice, which it is" } },
  { text: "It is the hottest day of the year, and nothing will go right.", ways: { care: "Stop, clean everything, and start again", bold: "Work at night instead, by lantern", kind: "Carry water round to everybody first" } },
  { text: "Two customers want the last good piece, and both are shouting.", ways: { care: "Look up who asked first", bold: "Raffle it", kind: "Make each of them a cup of tea" } },
];

export const MASTERPIECES: Record<Trade, { name: string; text: Record<Bent, string> }> = {
  farming: { name: "The corn maiden", text: { care: "Plaited from the last sheaf, with not one straw out of place.", bold: "Plaited from the last sheaf. She seems to be waving at somebody.", kind: "Plaited from the last sheaf. The smaller children did the flowers." } },
  woodcraft: { name: "The oak bear", text: { care: "Every hair of it is cut. It took all winter.", bold: "He was meant to be a stag. He is much better as a bear.", kind: "Its nose is already shiny from being patted." } },
  masonry: { name: "The sundial", text: { care: "It is right to the minute, which is more than the town clock.", bold: "It has thirteen hours. The extra one is for lunch.", kind: "Round the edge are the names of everybody who carried the stone." } },
  milling: { name: "The bread castle", text: { care: "Five towers, and it has not dropped a crumb.", bold: "It is baked round a real flagpole. Nobody asks how.", kind: "It is baked again every week, and the old one is shared out." } },
  fishing: { name: "The leaping salmon", text: { care: "Beaten copper, and every scale is a separate piece.", bold: "It turns with the wind, and now and then it whistles.", kind: "It points to wherever the fishing was good yesterday." } },
  crafts: { name: "The coloured lantern", text: { care: "Twelve panes, twelve colours, and not a bubble in one of them.", bold: "Nobody had put those colours together before. Now everybody does.", kind: "It is lit for anyone who has to come home late." } },
};

const master = (s: GameState, t: Trade) => s.learning?.done.find((d) => d.trade === t);
/** The best place to learn a trade: its highest working workshop. */
export function schoolroom(s: GameState, a: Analysis, t: Trade): Building | null {
  return s.buildings.filter((b) => TRADES[t].types.includes(b.type) && (a.reports.get(b.id)?.staffed ?? 0) > 0 && !b.strike && !b.fire).sort((p, q) => q.level - p.level || p.id - q.id)[0] ?? null;
}
export const openTrades = (s: GameState, a: Analysis) => TRADE_ORDER.filter((t) => !master(s, t) && schoolroom(s, a, t));

export interface Child { home: number; i: number; name: string; surname: string; age: number }
/** Up to three children who would like to learn: a different three once somebody has finished. */
export function hopefuls(s: GameState, now: number): Child[] {
  const n = (s.learning?.done.length ?? 0) + (s.learning?.left ?? 0), out: Child[] = [];
  for (const b of s.buildings) {
    if (!isHome(b.type) || b.level < 1) continue;
    const f = householdOf(s, b, now);
    f.members.forEach((m, i) => { if (m.stage === "child" && m.age >= LEAST_AGE && !s.learning?.done.some((d) => d.name === m.name && d.surname === f.surname)) out.push({ home: b.id, i, name: m.name, surname: f.surname, age: m.age }); });
  }
  const list = out.sort((p, q) => hash(s.seed, p.home, p.i, n, 91) - hash(s.seed, q.home, q.i, n, 91));
  return list.filter((c, i) => list.findIndex((x) => x.name === c.name) === i).slice(0, 3);
}

/** The lesson waiting now: which one, and in what order its ways are shown. */
export function lessonOf(s: GameState, l: Learner): { text: string; ways: { bent: Bent; text: string }[] } {
  const key = l.home * 7 + l.name.length + l.name.charCodeAt(0), deck = LESSON_BOOK.map((_, i) => i).sort((p, q) => hash(s.seed, key, p, 92) - hash(s.seed, key, q, 92));
  const x = LESSON_BOOK[deck[l.taken.length % deck.length]], say = (t: string) => t.replaceAll("{who}", l.name);
  return { text: say(x.text), ways: [...BENTS].sort((p, q) => hash(s.seed, key, l.taken.length, BENTS.indexOf(p), 93) - hash(s.seed, key, l.taken.length, BENTS.indexOf(q), 93)).map((bent) => ({ bent, text: say(x.ways[bent]) })) };
}
/** The way most of the lessons went; the last one settles a tie. */
export function bentOf(taken: Bent[]): Bent {
  const n = (b: Bent) => taken.filter((x) => x === b).length, top = Math.max(...BENTS.map(n));
  return [...taken].reverse().find((b) => n(b) === top) ?? "care";
}

export function giftMult(s: GameState, type: BuildingType): number {
  let m = 1;
  for (const d of s.learning?.done ?? []) {
    const own = tradeOf(type) === d.trade;
    if (d.bent === "bold") m *= 1.01;
    else if (own) m *= d.bent === "care" ? 1.05 : 1.02;
  }
  return m;
}
export const giftMood = (s: GameState) => (s.learning?.done ?? []).filter((d) => d.bent === "kind").length;

export function apprenticeBlocker(s: GameState, a: Analysis): string | null {
  if (a.townhallLevel < APPRENTICE_TOWNHALL) return `Needs Town Hall ${APPRENTICE_TOWNHALL}`;
  return s.learning?.now ? `${s.learning.now.name} is still learning` : null;
}
export function takeApprentice(state: GameState, home: number, i: number, trade: Trade, now: number): Result {
  const s = structuredClone(advance(state, now)), a = analyze(s), why = apprenticeBlocker(s, a), room = schoolroom(s, a, trade);
  if (why) return { ok: false, error: why };
  const c = hopefuls(s, now).find((x) => x.home === home && x.i === i);
  if (!c) return { ok: false, error: "No such child is looking for a trade" };
  if (master(s, trade)) return { ok: false, error: "That trade has a master of our own already" };
  if (!room) return { ok: false, error: "Nobody is at work in that trade to teach it" };
  (s.learning ??= { done: [] }).now = { name: c.name, surname: c.surname, home, age: c.age, trade, at: room.id, taken: [], next: now + 60_000 };
  chronicle(s, now, `${c.name} ${c.surname}, aged ${c.age}, was apprenticed at the ${BUILDINGS[room.type].name.toLowerCase()}.`);
  return { ok: true, state: s };
}
export function takeLesson(state: GameState, bent: Bent, now: number): Result {
  const s = structuredClone(advance(state, now)), l = s.learning?.now;
  if (!l) return { ok: false, error: "Nobody is learning a trade" };
  if (now < l.next) return { ok: false, error: `${l.name} is practising` };
  if (l.taken.length >= LESSONS) return { ok: false, error: "The masterpiece is ready to be seen" };
  l.taken.push(bent);
  l.next = now + LESSON_MS;
  return { ok: true, state: s };
}
/** The masterpiece is shown, and the apprentice is one no longer. */
export function showMasterpiece(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), l = s.learning?.now;
  if (!s.learning || !l) return { ok: false, error: "Nobody is learning a trade" };
  if (l.taken.length < LESSONS || now < l.next) return { ok: false, error: `${l.name} is not ready` };
  s.learning.done.push({ name: l.name, surname: l.surname, trade: l.trade, bent: bentOf(l.taken), at: l.at, when: now });
  delete s.learning.now;
  s.reputation = (s.reputation ?? 0) + 8;
  s.contentment = Math.min(100, contentmentOf(s) + 3);
  chronicle(s, now, `${l.name} ${l.surname} finished an apprenticeship. ${MASTERPIECES[l.trade].name} stands by the workshop.`);
  return { ok: true, state: s };
}

/** What the notice says, or null while there is nothing to do. */
export function apprenticeNews(s: GameState, a: Analysis, now: number): { title: string; stage: "start" | "lesson" | "show" } | null {
  const l = s.learning?.now;
  if (l) return now < l.next ? null : l.taken.length < LESSONS ? { title: `${l.name} has a question`, stage: "lesson" } : { title: `${l.name}'s masterpiece is ready`, stage: "show" };
  if (apprenticeBlocker(s, a) || !openTrades(s, a).length || !hopefuls(s, now).length) return null;
  return { title: "A child wants to learn a trade", stage: "start" };
}
