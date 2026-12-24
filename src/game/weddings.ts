// Weddings and named households. With a chapel in town, a few families can be
// followed: two young people marry, children are born, and the eldest takes up
// a trade and may one day marry too. Each turn of the story sends the player an
// invitation with a small choice; no answer in time means the last option,
// which never costs anything. Families remember kindness (`bond`) and repay it
// when the eldest takes up a trade. A child who keeps the family trade makes
// that trade a little better for good. Pure: time comes in as `now`, and
// everything random is a hash of the seed and a running number.

import { type Resource, type ResourceBag, isHome } from "./config";
import { chronicle } from "./chronicle";
import { advance, type Building, type GameState } from "./sim";
import { canAfford, type Result } from "./commands";
import { NAMES, YEAR_MS, hash, homeSize, householdOf } from "./families";
import { TRADES, TRADE_ORDER, tradeJobs, tradeOf, type Trade } from "./school";
import type { BuildingType } from "./config";

const HOUR = 3_600_000;
/** The first invitation comes this long after the chapel opens; later turns every 3 to 6 hours. */
export const WED_FIRST_MS = 5 * 60_000, WED_GAP_MS: [number, number] = [3 * HOUR, 6 * HOUR];
/** How long an invitation waits, and how long a wedding day lasts. */
export const ASK_MS = 8 * HOUR, WED_DAY_MS = 1.5 * HOUR;
/** Children come this many years after the wedding; the eldest takes up a trade at this age. */
export const BIRTH_YEARS = [1, 2.5, 4], TRADE_AGE = 10, MARRY_AGE = 18;
export const FAMILY_CRAFT = 0.03, FAMILY_CRAFT_MAX = 4, BOND_MAX = 5;

export interface Kid { name: string; born: number; trade?: Trade }
export interface Couple {
  id: number;
  a: string;
  b: string;
  surname: string;
  /** Their home's building id. */
  home: number;
  trade: Trade;
  /** When they married. */
  at: number;
  kids: Kid[];
  /** 0 to BOND_MAX: how kindly they think of the town. */
  bond: number;
  generation: number;
}
export type AskKind = "wedding" | "baby" | "trade" | "favour";
export interface Ask {
  kind: AskKind;
  at: number;
  until: number;
  /** The couple it is about; for a wedding, the pair themselves, not yet in the list. */
  couple: Couple;
  /** For a baby: the names in the running. For a trade: the one the child could learn instead. For a favour: which one. */
  names?: string[];
  other?: Trade;
  favour?: number;
  /** Town Hall level when it came: what gifts cost. */
  th: number;
}
export interface Weds {
  n: number;
  next: number;
  couples: Couple[];
  ask?: Ask;
  /** The wedding being held. */
  day?: { a: string; b: string; surname: string; grand: boolean; until: number };
  /** Children who kept a family trade, for good. */
  heirs?: Partial<Record<Trade, number>>;
}

export const chapelOf = (s: GameState): Building | undefined => s.buildings.find((b) => b.type === "chapel" && b.level >= 1);
/** Families a chapel can follow: 2, and one more every third level, up to 5. */
export const familyRoom = (level: number) => Math.min(5, 2 + Math.floor(level / 3));
export const ageOfCouple = (c: Couple, t: number) => Math.max(0, Math.floor((t - c.at) / YEAR_MS));
export const kidAge = (k: Kid, t: number) => Math.max(0, Math.floor((t - k.born) / YEAR_MS));

const FAVOURS: { says: string; cost: (th: number) => ResourceBag; yes: string; done: string; no: string }[] = [
  { says: "The roof came in with the last rain. We could mend it ourselves, if we had the boards.", cost: (th) => ({ planks: 10 * th }), yes: "Send planks", done: "mended their roof with the town's planks", no: "Wish them luck" },
  { says: "We have our eye on a milking goat at the market. We are a little short.", cost: (th) => ({ coins: 40 * th }), yes: "Make up the difference", done: "brought home a goat, and named it after the mayor", no: "Not this time" },
  { says: "The little ones have had a cough all week. Some good bread would do them more good than physic.", cost: (th) => ({ bread: 12 * th }), yes: "Send bread", done: "were soon well again, on the town's bread", no: "Hope it passes" },
  { says: "My brother and I have not spoken since the matter of the fence. Would the town build us a wall instead?", cost: (th) => ({ stone: 12 * th }), yes: "Build the wall", done: "shook hands with the neighbours over a new wall", no: "Stay out of it" },
  { says: "We would like to open our door to the street on feast days. It only wants a few lanterns and benches.", cost: (th) => ({ planks: 5 * th, coins: 20 * th }), yes: "Help them", done: "held open house for the whole street", no: "Perhaps next year" },
];

const gapOf = (s: GameState, n: number) => WED_GAP_MS[0] + hash(s.seed, n, 401) * (WED_GAP_MS[1] - WED_GAP_MS[0]);
const pick = <T,>(list: T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/** When the story next moves by itself. */
export function nextWeds(s: GameState, t: number): number {
  const w = s.weds;
  if (!w) return Infinity;
  let at = Infinity;
  if (w.day && w.day.until > t) at = Math.min(at, w.day.until);
  if (w.ask && w.ask.until > t) at = Math.min(at, w.ask.until);
  if (chapelOf(s) && w.next > t) at = Math.min(at, w.next);
  return at;
}

/** Young people of marrying age: heirs of families followed before, then grown children, then lodgers. */
function suitors(s: GameState, t: number) {
  const taken = new Set(s.weds?.couples.flatMap((c) => [`${c.a} ${c.surname}`, `${c.b} ${c.surname}`]));
  const out: { name: string; surname: string; home: number; trade?: Trade; generation: number; rank: number }[] = [];
  for (const c of s.weds?.couples ?? []) for (const k of c.kids) if (kidAge(k, t) >= MARRY_AGE) out.push({ name: k.name, surname: c.surname, home: c.home, trade: k.trade, generation: c.generation + 1, rank: 0 });
  for (const b of s.buildings) {
    if (!isHome(b.type) || b.level < 1) continue;
    const fam = householdOf(s, b, t);
    fam.members.forEach((m, j) => { if (j >= 2 && m.stage === "worker" && m.age >= MARRY_AGE && m.age < 40) out.push({ name: m.name, surname: fam.surname, home: b.id, generation: 1, rank: 1 }); });
    if (homeSize(b) >= 3) out.push({ name: pick(NAMES, hash(s.seed, b.id, s.weds?.n ?? 0, 403)), surname: fam.surname, home: b.id, generation: 1, rank: 2 });
  }
  return out.filter((p) => !taken.has(`${p.name} ${p.surname}`));
}

function match(s: GameState, t: number): Couple | null {
  const n = s.weds!.n, all = suitors(s, t).map((p, i) => ({ ...p, r: p.rank + hash(s.seed, n, i, 405) * 0.99 })).sort((p, q) => p.r - q.r);
  const a = all[0], b = all.find((p) => p.surname !== a.surname && p.name !== a.name);
  if (!a || !b) return null;
  const trades = TRADE_ORDER.filter((k) => tradeJobs(s, k) > 0);
  return { id: n, a: a.name, b: b.name, surname: a.surname, home: a.home, trade: a.trade ?? b.trade ?? pick(trades.length ? trades : TRADE_ORDER, hash(s.seed, n, 407)), at: 0, kids: [], bond: 0, generation: a.generation };
}

/** The town's trade most short of skilled hands, other than this one. */
function otherTrade(s: GameState, not: Trade): Trade | undefined {
  return TRADE_ORDER.filter((k) => k !== not && tradeJobs(s, k) > 0).sort((p, q) => (tradeJobs(s, q) - (s.school?.skilled[q] ?? 0)) - (tradeJobs(s, p) - (s.school?.skilled[p] ?? 0)))[0];
}

/** The eldest child still to choose a trade, if old enough. */
const atCrossroads = (c: Couple, t: number) => (c.kids[0] && !c.kids[0].trade && kidAge(c.kids[0], t) >= TRADE_AGE ? c.kids[0] : undefined);
const kidsPlanned = (s: GameState, c: Couple) => 1 + Math.floor(hash(s.seed, c.id, 409) * BIRTH_YEARS.length);
const birthDue = (s: GameState, c: Couple, t: number) => c.kids.length < kidsPlanned(s, c) && t >= c.at + BIRTH_YEARS[c.kids.length] * YEAR_MS;

function newAsk(s: GameState, t: number): Omit<Ask, "at" | "until" | "th"> | null {
  const w = s.weds!, n = w.n, chapel = chapelOf(s)!;
  const grown = w.couples.find((c) => atCrossroads(c, t));
  if (grown) return { kind: "trade", couple: grown, other: otherTrade(s, grown.trade) };
  const due = w.couples.find((c) => birthDue(s, c, t));
  if (due) {
    const used = new Set([due.a, due.b, ...due.kids.map((k) => k.name)]), names: string[] = [];
    for (let i = 0; names.length < 3; i++) { const nm = NAMES[(Math.floor(hash(s.seed, n, 411) * NAMES.length) + i * 7) % NAMES.length]; if (!used.has(nm)) { names.push(nm); used.add(nm); } }
    return { kind: "baby", couple: due, names };
  }
  // A family whose eldest has a trade makes room for another.
  const open = w.couples.filter((c) => !c.kids[0]?.trade).length < familyRoom(chapel.level);
  if (open && !w.day) { const couple = match(s, t); if (couple) return { kind: "wedding", couple }; }
  if (w.couples.length && hash(s.seed, n, 413) < 0.35) return { kind: "favour", couple: pick(w.couples, hash(s.seed, n, 415)), favour: Math.floor(hash(s.seed, n, 417) * FAVOURS.length) };
  return null;
}

export interface AskOption { label: string; hint: string; cost?: ResourceBag }

/** The choices an invitation offers; the last is what happens without an answer. */
export function askOptions(ask: Ask): AskOption[] {
  const th = Math.max(1, ask.th);
  switch (ask.kind) {
    case "wedding": return [
      { label: "Give the wedding feast", hint: "+6 mood on the day, +1 reputation, and they will remember it", cost: { bread: 20 * th, coins: 50 * th } },
      { label: "Send a gift", hint: "+3 mood on the day, and they will remember it", cost: { coins: 30 * th } },
      { label: "Send good wishes", hint: "+3 mood on the day" },
    ];
    case "baby": return [{ label: ask.names![0], hint: "" }, { label: ask.names![1], hint: "" }, { label: "Let them choose", hint: "" }];
    case "trade": return [
      { label: `Keep the family trade: ${TRADES[ask.couple.trade].name.toLowerCase()}`, hint: `One more skilled hand, and that trade makes ${Math.round(FAMILY_CRAFT * 100)}% more for good` },
      ...(ask.other ? [{ label: `Pay for lessons in ${TRADES[ask.other].name.toLowerCase()}`, hint: "Two more skilled hands", cost: { coins: 60 * th } }] : []),
      { label: "Let them find their own way", hint: "One more skilled hand somewhere" },
    ];
    case "favour": { const f = FAVOURS[ask.favour!]; return [{ label: f.yes, hint: "They will remember it", cost: f.cost(th) }, { label: f.no, hint: "" }]; }
  }
}

/** The card's heading and words. */
export function askText(ask: Ask): { icon: string; title: string; text: string; says?: string } {
  const c = ask.couple, kid = c.kids[0]?.name;
  switch (ask.kind) {
    case "wedding": return { icon: "💒", title: "You are invited", text: `${c.a} and ${c.b} are to be married at the chapel, and will make their home with the ${c.surname}s.${c.generation > 1 ? ` The ${c.surname}s have been here ${c.generation} generations.` : ""}` };
    case "baby": return { icon: "👶", title: `A child for the ${c.surname}s`, text: `${c.a} and ${c.b} have ${c.kids.length ? "another" : "their first"} child, and ask you to choose the name.` };
    case "trade": return { icon: "🧰", title: `${kid} ${c.surname} is growing up`, text: `${kid} is old enough to learn a trade. The family has always worked in ${TRADES[c.trade].name.toLowerCase()}. What do you say?` };
    case "favour": return { icon: "🏠", title: `A favour for the ${c.surname}s`, text: `${c.a} ${c.surname} is at the door.`, says: FAVOURS[ask.favour!].says };
  }
}

const teach = (s: GameState, k: Trade, n: number) => { s.school = { ...(s.school ?? { skilled: {} }), skilled: { ...(s.school?.skilled ?? {}), [k]: Math.min(Math.max(tradeJobs(s, k), s.school?.skilled[k] ?? 0), (s.school?.skilled[k] ?? 0) + n) } }; };

/** Carry out option `i` of the open invitation. Mutates `s`; the cost is already paid. */
function settle(s: GameState, i: number, t: number) {
  const w = s.weds!, ask = w.ask!, options = askOptions(ask), last = i === options.length - 1;
  delete w.ask;
  if (ask.kind === "wedding") {
    const c: Couple = { ...ask.couple, at: t, bond: i === 0 ? 2 : i === 1 ? 1 : 0 };
    // Room is made by the family settled the longest.
    while (w.couples.length >= 6) { const k = w.couples.findIndex((x) => x.kids[0]?.trade); w.couples.splice(Math.max(0, k), 1); }
    w.couples.push(c);
    w.day = { a: c.a, b: c.b, surname: c.surname, grand: i === 0, until: t + WED_DAY_MS };
    if (i === 0) s.reputation = (s.reputation ?? 0) + 1;
    chronicle(s, t, `${c.a} and ${c.b} ${c.surname} were married at the chapel.${i === 0 ? " The town gave the feast, and there was dancing until dark." : ""}`);
    return;
  }
  const c = w.couples.find((x) => x.id === ask.couple.id);
  if (!c) return;
  if (ask.kind === "baby") {
    const name = ask.names![last ? 2 : i];
    c.kids.push({ name, born: t });
    if (!last) c.bond = Math.min(BOND_MAX, c.bond + 1);
    chronicle(s, t, `${name} ${c.surname} was born to ${c.a} and ${c.b}.`);
  } else if (ask.kind === "trade") {
    const kid = c.kids[0], lessons = !last && i === 1, k = i === 0 ? c.trade : lessons ? ask.other! : pick(TRADE_ORDER, hash(s.seed, c.id, 419));
    kid.trade = k;
    teach(s, k, lessons ? 2 : 1);
    if (i === 0) w.heirs = { ...w.heirs, [k]: (w.heirs?.[k] ?? 0) + 1 };
    const thanks = c.bond * 25 * Math.max(1, ask.th);
    s.resources.coins += thanks;
    chronicle(s, t, `${kid.name} ${c.surname} took up ${i === 0 ? "the family trade" : "a trade"}: ${TRADES[k].name.toLowerCase()}.${thanks ? ` The family remembered the town's kindness with a purse of ${thanks} coins.` : ""}`);
  } else if (!last) {
    c.bond = Math.min(BOND_MAX, c.bond + 1);
    chronicle(s, t, `The ${c.surname}s ${FAVOURS[ask.favour!].done}.`);
  }
}

/** Move the families' story to `t`. Mutates `s`. */
export function resolveWeds(s: GameState, townhall: number, t: number) {
  const chapel = chapelOf(s);
  if (!s.weds) { if (chapel) s.weds = { n: 0, next: t + WED_FIRST_MS, couples: [] }; return; }
  const w = s.weds;
  if (w.day && w.day.until <= t) delete w.day;
  if (w.ask && w.ask.until <= t) settle(s, askOptions(w.ask).length - 1, t);
  if (!chapel || w.next > t) return;
  // A home pulled down: they move in with somebody else.
  const homes = s.buildings.filter((b) => isHome(b.type) && b.level >= 1);
  for (const c of w.couples) if (homes.length && !homes.some((b) => b.id === c.home)) c.home = pick(homes, hash(s.seed, c.id, 421)).id;
  if (!w.ask && homes.length) { const a = newAsk(s, t); if (a) w.ask = { ...a, at: t, until: t + ASK_MS, th: townhall }; }
  w.n++;
  w.next = t + gapOf(s, w.n);
}

/** Answer the open invitation. */
export function answerAsk(state: GameState, i: number, now: number): Result {
  const s = advance(state, now), ask = s.weds?.ask;
  if (!ask) return { ok: false, error: "Nobody is waiting for an answer" };
  const o = askOptions(ask)[i];
  if (!o) return { ok: false, error: "No such choice" };
  if (o.cost && !canAfford(s.resources, o.cost)) return { ok: false, error: "Not enough goods for that" };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(o.cost ?? {}) as [Resource, number][]) next.resources[r] -= v;
  settle(next, i, now);
  return { ok: true, state: next };
}

/** Mood on a wedding day. */
export const weddingMood = (s: GameState, t: number) => (s.weds?.day && s.weds.day.until > t ? (s.weds.day.grand ? 6 : 3) : 0);

/** Output from families who kept their trade. */
export function familyMult(s: GameState, type: BuildingType) {
  if (!s.weds?.heirs) return 1;
  const k = tradeOf(type);
  return k ? 1 + FAMILY_CRAFT * Math.min(FAMILY_CRAFT_MAX, s.weds.heirs[k] ?? 0) : 1;
}
