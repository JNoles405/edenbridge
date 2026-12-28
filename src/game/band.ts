// The town band: a shell on the green, six instruments to buy, and villagers who
// turn up each day to try for a place. A tune is eight bars long and the mayor
// says who plays in which bar; every new player is another line of the music.
// Once a day there is a concert, and three listeners say beforehand what they
// would like. The tunes are written here as numbers, so the page can play them
// and draw them, and a test can check them. Pure.

import { canAfford, type Result } from "./commands";
import { isHome, type Resource } from "./config";
import { dayOf } from "./daily";
import { draw, householdOf } from "./families";
import { advance, analyze, type GameState } from "./sim";

export const BAND_PARTS = ["flute", "fiddle", "lute", "drum", "bass", "bells"] as const;
export type BandPart = (typeof BAND_PARTS)[number];
export const INSTRUMENTS: Record<BandPart, { name: string; player: string; does: string; cost: Partial<Record<Resource, number>> }> = {
  flute: { name: "Flute", player: "flute player", does: "carries the tune", cost: { coins: 250 } },
  fiddle: { name: "Fiddle", player: "fiddler", does: "sings along below the tune", cost: { coins: 500, planks: 30 } },
  lute: { name: "Lute", player: "lute player", does: "fills in the chords", cost: { coins: 450, planks: 30 } },
  drum: { name: "Drum", player: "drummer", does: "keeps everybody together", cost: { coins: 200, planks: 20 } },
  bass: { name: "Bass viol", player: "bass player", does: "holds it all up", cost: { coins: 900, planks: 80 } },
  bells: { name: "Hand bells", player: "bell ringer", does: "puts the shine on top", cost: { coins: 700, tools: 10 } },
};
export const BARS = 8;

// ---------------------------------------------------------------- the tunes

export interface Tune {
  id: string; name: string; text: string;
  /** Slots (half beats) in a bar, and how long one lasts. */
  slots: 6 | 8; ms: number;
  /** The note the scale stands on, and the scale. */
  root: number; minor?: true;
  /** The step of the scale each bar's chord is built on. */
  chords: number[];
  /** The tune by steps of the scale: "-" holds the last note, "." is a rest. 8 is the octave, 0 the step below 1. */
  bars: string[];
  /** Concerts given before the band knows it. */
  after: number;
}
export const TUNES: Tune[] = [
  { id: "reel", name: "The Eden Bridge Reel", text: "For crossing the river two at a time.", slots: 8, ms: 190, root: 62, chords: [1, 1, 4, 5, 1, 1, 5, 1], after: 0,
    bars: ["5 3 1 3 5 3 8 5", "6 5 3 5 6 8 5 3", "4 6 8 6 4 6 8 10", "9 7 5 7 9 8 7 6", "5 3 1 3 5 3 8 5", "6 5 3 5 6 8 10 8", "9 8 7 6 5 4 3 2", "1 3 2 0 1 - - ."] },
  { id: "waltz", name: "Cabbages and Lace", text: "A waltz. Mind the baker's feet.", slots: 6, ms: 230, root: 67, chords: [1, 4, 5, 1, 6, 4, 5, 1], after: 0,
    bars: ["5 - 3 - 1 -", "6 - 8 - 6 -", "5 - 4 - 2 -", "3 - - 2 3 .", "8 - 6 - 3 -", "4 - 6 - 8 -", "7 - 5 - 2 -", "1 - - - - ."] },
  { id: "cat", name: "The Miller's Cat", text: "It goes about its business at night, on tiptoe.", slots: 8, ms: 205, root: 64, minor: true, chords: [1, 1, 7, 7, 1, 4, 5, 1], after: 2,
    bars: ["1 - 3 5 4 3 2 1", "5 - 4 5 8 5 4 3", "2 - 4 7 6 4 2 0", "4 3 2 4 2 0 2 -", "1 - 3 5 8 7 5 3", "4 6 8 6 4 3 1 3", "2 4 5 4 2 0 2 5", "1 - - 5 1 - - ."] },
  { id: "water", name: "Long Way by Water", text: "For the last boat home, when nobody is rowing very hard.", slots: 6, ms: 300, root: 62, minor: true, chords: [1, 6, 3, 7, 1, 4, 5, 1], after: 5,
    bars: ["1 - - 2 3 -", "6 - - 5 3 -", "5 - 7 - 5 -", "4 - - 3 2 -", "3 - 5 - 8 -", "6 - 4 - 8 -", "7 - 5 - 4 2", "1 - - - - ."] },
  { id: "round", name: "The Bell Round", text: "It could go on for ever. In some towns it has.", slots: 8, ms: 235, root: 65, chords: [1, 5, 6, 3, 4, 1, 5, 1], after: 9,
    bars: ["8 - 5 - 3 - 5 -", "7 - 5 - 9 - 7 -", "8 - 6 - 10 - 8 -", "7 - 5 - 3 - 5 -", "6 - 8 - 6 - 4 -", "5 - 3 - 5 - 8 -", "7 8 9 7 5 6 7 5", "8 - - - - - - ."] },
  { id: "galop", name: "The Mayor's Galop", text: "It gets faster if the drummer has somewhere to be.", slots: 8, ms: 160, root: 69, chords: [1, 5, 5, 1, 4, 1, 5, 1], after: 14,
    bars: ["1 1 3 3 5 5 3 -", "2 2 4 4 5 5 4 -", "7 6 5 4 2 4 5 -", "3 3 5 5 8 8 5 -", "6 6 8 8 6 4 6 -", "5 5 8 8 5 3 5 -", "9 8 7 6 5 4 2 0", "1 5 1 5 1 - 1 ."] },
];
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
/** A step of a tune's scale as a midi note. */
export function pitch(t: Tune, step: number): number {
  const k = step - 1, oct = Math.floor(k / 7);
  return t.root + 12 * oct + (t.minor ? MINOR : MAJOR)[k - oct * 7];
}
export interface Note { /** In half beats from the start of the bar. */ at: number; len: number; /** A midi note; for the drum 1 is a boom and 2 a tap. */ n: number; loud: number }
/** What one part plays in one bar. */
export function notesOf(t: Tune, part: BandPart, bar: number): Note[] {
  const cells = t.bars[bar].split(" "), root = t.chords[bar], half = t.slots / 2, out: Note[] = [];
  const tune: Note[] = [];
  cells.forEach((c, at) => { if (c === "-") { if (tune.length) tune[tune.length - 1].len++; } else if (c !== ".") tune.push({ at, len: 1, n: Number(c), loud: at % half === 0 ? 1 : 0.8 }); });
  const chord = [root, root + 2, root + 4], stepAt = (at: number) => tune.filter((x) => x.at <= at).at(-1)?.n ?? 5;
  switch (part) {
    case "flute": return tune.map((x) => ({ ...x, n: pitch(t, x.n) + 12 }));
    case "fiddle":
      // The nearest note of the chord under the tune, two half beats at a time.
      for (let at = 0; at < t.slots; at += 2) {
        const top = stepAt(at), under = [...chord, ...chord.map((c) => c - 7), ...chord.map((c) => c + 7)].filter((c) => c < top).sort((a, b) => b - a)[0] ?? root;
        out.push({ at, len: 2, n: pitch(t, under), loud: 0.75 });
      }
      return out;
    case "lute": return cells.map((_, at) => ({ at, len: 2, n: pitch(t, [chord[0], chord[1], chord[2], chord[1]][at % (t.slots === 6 ? 3 : 4)] - 7 + (at === half ? 7 : 0)), loud: at % 2 ? 0.55 : 0.75 }));
    case "bass": return t.slots === 6 ? [{ at: 0, len: 4, n: pitch(t, root) - 24, loud: 1 }, { at: 4, len: 2, n: pitch(t, root + 4) - 24, loud: 0.7 }] : [{ at: 0, len: 3, n: pitch(t, root) - 24, loud: 1 }, { at: 4, len: 3, n: pitch(t, root + 4) - 24, loud: 0.8 }];
    case "drum": return (t.slots === 6 ? [[0, 1], [2, 2], [4, 2]] : [[0, 1], [2, 2], [3, 2], [4, 1], [6, 2], ...(bar % 4 === 3 ? [[7, 2]] : [])]).map(([at, n]) => ({ at, len: 1, n, loud: n === 1 ? 1 : 0.6 }));
    case "bells": return [0, half].map((at, i) => ({ at, len: half, n: pitch(t, chord[(bar + i) % 3]) + 24, loud: 0.7 }));
  }
}

// ---------------------------------------------------------------- the band

export interface Player { key: number; name: string; surname: string; /** 1 to 3. */ skill: number; /** Concerts since they last got better. */ played: number }
export interface Band {
  owned: BandPart[];
  players: Partial<Record<BandPart, Player>>;
  /** Who plays when: a number for each part in the order of BAND_PARTS, a bit for each bar. */
  plan: number[];
  tune: number;
  concerts: number;
  /** The day of the last concert, and the last whose three wishes all came true. */
  day: number;
  pleased: number;
  /** The green still hums with it until then. */
  on?: { until: number; met: number };
}
export const BAND_TOWNHALL = 4;
const NEW: Band = { owned: [], players: {}, plan: [255, 255, 255, 255, 255, 255], tune: 0, concerts: 0, day: 0, pleased: 0 };
export const bandOf = (s: Pick<GameState, "band">): Band => s.band ?? NEW;
export const standOf = (s: GameState) => s.buildings.find((b) => b.type === "bandstand" && b.level >= 1);
export const bandBlocker = (s: GameState): string | null => (s.challenge ? "Not in this town" : !standOf(s) ? "Needs a Bandstand" : null);
export const partsIn = (b: Band): BandPart[] => BAND_PARTS.filter((p) => b.players[p]);
/** Two make a band. */
export const LEAST_PLAYERS = 2;
export const knowsTune = (b: Band, i: number) => !!TUNES[i] && b.concerts >= TUNES[i].after;
export const concertLeft = (s: GameState, now: number) => (bandOf(s).day === dayOf(now, s) ? 0 : 1);

const SAYS = ["learnt it from an aunt who learnt it from a goat", "plays for the hens every morning, and they lay better", "has never played in front of people, only cows", "was told to practise further away, and did", "knows every tune there is, and some there are not", "says the hard part is stopping", "borrowed one years ago and kept meaning to bring it back", "hums while playing and does not know it"];
export interface TryOut extends Player { part: BandPart; says: string }
/** Three villagers who would like to play, new ones every day. At least two play something nobody plays yet. */
export function tryOuts(s: GameState, now: number): TryOut[] {
  const day = dayOf(now, s), b = bandOf(s), taken = new Set(BAND_PARTS.map((p) => b.players[p]?.key)), all: { key: number; name: string; surname: string; d: number }[] = [];
  for (const h of s.buildings) if (isHome(h.type) && h.level >= 1) {
    const fam = householdOf(s, h, now);
    fam.members.forEach((m, j) => { const key = h.id * 16 + j; if (m.stage !== "child" && !taken.has(key)) all.push({ key, name: m.name, surname: fam.surname, d: draw(s.seed, day, key, 8311) }); });
  }
  const who = all.sort((x, y) => x.d - y.d).slice(0, 3), mix = (ps: BandPart[], k: number) => ps.map((p) => ({ p, d: draw(s.seed, day, BAND_PARTS.indexOf(p), k) })).sort((x, y) => x.d - y.d).map((o) => o.p);
  const free = mix(BAND_PARTS.filter((p) => !b.players[p]), 8317), rest = mix(BAND_PARTS.filter((p) => b.players[p]), 8329), parts = [...free.slice(0, 2), ...rest, ...free.slice(2)];
  return who.map((w, i) => ({ key: w.key, name: w.name, surname: w.surname, part: parts[i], skill: 1 + Math.floor(draw(s.seed, w.key, 8333) * 2.4), played: 0, says: SAYS[(Math.floor(draw(s.seed, day, 8353) * SAYS.length) + i * 3) % SAYS.length] }));
}

// ---------------------------------------------------------------- what they would like

export type Fancy =
  | { kind: "steady"; a: BandPart } | { kind: "alone"; a: BandPart } | { kind: "late"; a: BandPart } | { kind: "apart"; a: BandPart; b: BandPart }
  | { kind: "soft" } | { kind: "all" } | { kind: "breath" } | { kind: "swell" } | { kind: "stop" } | { kind: "few"; n: number };
const KINDS: Fancy["kind"][] = ["steady", "alone", "late", "apart", "soft", "all", "breath", "swell", "stop", "few"];
const low = (p: BandPart) => INSTRUMENTS[p].name.toLowerCase();
export const fancyText = (w: Fancy): string => {
  switch (w.kind) {
    case "steady": return `I want the ${low(w.a)} in every bar.`;
    case "alone": return `Let the ${low(w.a)} have one bar all alone.`;
    case "late": return `Keep the ${low(w.a)} back for the second half.`;
    case "apart": return `The ${low(w.a)} and the ${low(w.b)} should take turns, never at once. Two bars each, at least.`;
    case "soft": return "Begin with just one of you.";
    case "all": return "Everybody together in the last bar!";
    case "breath": return "Give every player two bars' rest, or they turn purple.";
    case "swell": return "It should be fuller in the second half than in the first.";
    case "stop": return "Stop dead for one bar, only one. I love that.";
    case "few": return `Never more than ${w.n === 2 ? "two" : "three"} at once, or I cannot hear the words.`;
  }
};
const has = (mask: number, bar: number) => !!(mask & (1 << bar));
const count = (mask: number) => { let n = 0; for (let i = 0; i < BARS; i++) if (has(mask, i)) n++; return n; };
/** Whether a plan is what somebody wanted. Only parts that have a player count. */
export function grants(w: Fancy, plan: number[], parts: BandPart[]): boolean {
  const of = (p: BandPart) => (parts.includes(p) ? plan[BAND_PARTS.indexOf(p)] : 0), at = Array.from({ length: BARS }, (_, i) => parts.filter((p) => has(of(p), i)).length), sum = (a: number, b: number) => at.slice(a, b).reduce((x, y) => x + y, 0);
  switch (w.kind) {
    case "steady": return of(w.a) === 255;
    case "alone": return at.some((n, i) => n === 1 && has(of(w.a), i));
    case "late": return !(of(w.a) & 15) && count(of(w.a)) > 0;
    case "apart": return !(of(w.a) & of(w.b)) && count(of(w.a)) >= 2 && count(of(w.b)) >= 2;
    case "soft": return at[0] === 1;
    case "all": return at[BARS - 1] === parts.length;
    case "breath": return parts.every((p) => count(of(p)) > 0 && BARS - count(of(p)) >= 2);
    case "swell": return sum(4, 8) > sum(0, 4) && sum(0, 4) > 0;
    case "stop": return at.filter((n) => n === 0).length === 1;
    case "few": return at.every((n) => n <= w.n) && sum(0, 8) > 0;
  }
}
/** Every wish that can be made of these players. */
export function fanciesFor(parts: BandPart[]): Fancy[] {
  const out: Fancy[] = [];
  for (const kind of KINDS) switch (kind) {
    case "steady": case "alone": case "late": for (const a of parts) out.push({ kind, a }); break;
    case "apart": for (const a of parts) for (const b of parts) if (BAND_PARTS.indexOf(a) < BAND_PARTS.indexOf(b)) out.push({ kind, a, b }); break;
    case "few": for (const n of [2, 3]) if (parts.length > n) out.push({ kind, n }); break;
    default: out.push({ kind });
  }
  return out;
}
const SHAPES = [255, 240, 204, 51, 170, 85, 126, 254, 127, 195, 238, 60, 136, 192];
export interface Asked { name: string; wish: Fancy }
/** Today's three listeners. A plan was drawn first and the wishes read off it, so all three can always be met at once. */
export function listeners(s: GameState, now: number): Asked[] {
  const b = bandOf(s), parts = partsIn(b), day = dayOf(now, s), r = (...p: number[]) => draw(s.seed, day, 8363, parts.length, ...p);
  if (parts.length < LEAST_PLAYERS) return [];
  const full = BAND_PARTS.map(() => 255), all = fanciesFor(parts);
  let best: Fancy[] = [];
  for (let k = 0; k < 40 && best.length < 3; k++) {
    const plan = BAND_PARTS.map((_, i) => SHAPES[Math.floor(r(k, i) * SHAPES.length)]);
    if (r(k, 21) < 0.5) plan.forEach((_, i) => { plan[i] |= 128; });
    if (r(k, 22) < 0.5) { const one = BAND_PARTS.indexOf(parts[Math.floor(r(k, 23) * parts.length)]); plan.forEach((_, i) => { plan[i] = i === one ? plan[i] | 1 : plan[i] & ~1; }); }
    if (r(k, 24) < 0.35) { const bar = 1 + Math.floor(r(k, 25) * 6); plan.forEach((_, i) => { plan[i] &= ~(1 << bar); }); }
    // Not what everybody playing all the time would give them anyway, and one of a kind.
    const got = all.map((w, i) => ({ w, d: r(k, 40 + i) })).filter(({ w }) => grants(w, plan, parts) && !(grants(w, full, parts) && r(k, 31) < 0.8)).sort((x, y) => x.d - y.d), some: Fancy[] = [];
    for (const { w } of got) if (some.length < 3 && !some.some((o) => o.kind === w.kind)) some.push(w);
    if (some.length > best.length) best = some;
  }
  const names: string[] = [];
  for (const h of s.buildings.filter((o) => isHome(o.type) && o.level >= 1).map((h) => ({ h, d: draw(s.seed, day, h.id, 8369) })).sort((x, y) => x.d - y.d)) { const m = householdOf(s, h.h, now).members[0]; if (m && !names.includes(m.name)) names.push(m.name); if (names.length === 3) break; }
  return best.map((wish, i) => ({ name: names[i] ?? ["The baker", "A traveller", "Somebody at the back"][i], wish }));
}

// ---------------------------------------------------------------- doing things

/** How long a concert is talked about. */
export const BAND_GLOW_MS = 2 * 3_600_000;
/** Concerts to a player's next star. */
export const BETTER_AFTER = 5;
export const bandMood = (s: Pick<GameState, "band">, now: number) => (s.band?.on && s.band.on.until > now ? 1 + s.band.on.met : 0);
export const bandSkill = (b: Band) => partsIn(b).reduce((n, p) => n + b.players[p]!.skill, 0);
export const concertPay = (th: number, met: number, skill: number) => Math.round((th * (20 + 30 * met) * (1 + 0.04 * skill)) / 10) * 10;

const begin = (state: GameState, now: number) => { const s = structuredClone(advance(state, now)); return { s, b: (s.band ??= structuredClone(NEW)) }; };

export function buyInstrument(state: GameState, part: BandPart, now: number): Result {
  const why = bandBlocker(state), { s, b } = begin(state, now), { cost } = INSTRUMENTS[part];
  if (why) return { ok: false, error: why };
  if (b.owned.includes(part)) return { ok: false, error: "The band has one already" };
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough goods for that" };
  for (const [r, n] of Object.entries(cost) as [Resource, number][]) s.resources[r] -= n;
  b.owned.push(part);
  return { ok: true, state: s };
}
/** Give one of today's three a place, instead of whoever has it. */
export function takeOn(state: GameState, key: number, now: number): Result {
  const why = bandBlocker(state), { s, b } = begin(state, now), t = tryOuts(s, now).find((x) => x.key === key);
  if (why) return { ok: false, error: why };
  if (!t) return { ok: false, error: "They are not here today" };
  if (!b.owned.includes(t.part)) return { ok: false, error: `Buy a ${low(t.part)} first` };
  b.players[t.part] = { key: t.key, name: t.name, surname: t.surname, skill: t.skill, played: 0 };
  return { ok: true, state: s };
}
const goodPlan = (plan: number[]) => plan.length === BAND_PARTS.length && plan.every((m) => Number.isInteger(m) && m >= 0 && m <= 255);
export interface Concert { met: boolean[]; asked: Asked[]; coins: number; better: string[]; learnt: string | null }
export function giveConcert(state: GameState, tune: number, plan: number[], now: number): Result & { concert?: Concert } {
  const why = bandBlocker(state), { s, b } = begin(state, now), parts = partsIn(b), day = dayOf(now, s);
  if (why) return { ok: false, error: why };
  if (parts.length < LEAST_PLAYERS) return { ok: false, error: "Two make a band: find another player first" };
  if (b.day === day) return { ok: false, error: "One concert a day is plenty" };
  if (!knowsTune(b, tune)) return { ok: false, error: "The band does not know that one yet" };
  if (!goodPlan(plan)) return { ok: false, error: "Eight bars, six players at most" };
  if (!parts.some((p) => plan[BAND_PARTS.indexOf(p)])) return { ok: false, error: "Somebody ought to play something" };
  const asked = listeners(s, now), met = asked.map((a) => grants(a.wish, plan, parts)), n = met.filter(Boolean).length, coins = concertPay(analyze(s).townhallLevel, n, bandSkill(b)), knew = TUNES.filter((_, i) => knowsTune(b, i)).length, better: string[] = [];
  b.plan = [...plan];
  b.tune = tune;
  b.day = day;
  b.concerts++;
  if (n === 3) b.pleased++;
  b.on = { until: now + BAND_GLOW_MS, met: n };
  for (const p of parts) { const w = b.players[p]!; if (++w.played >= BETTER_AFTER && w.skill < 3) { w.skill++; w.played = 0; better.push(w.name); } }
  s.resources.coins += coins;
  return { ok: true, state: s, concert: { met, asked, coins, better, learnt: TUNES.filter((_, i) => knowsTune(b, i)).length > knew ? TUNES[knew].name : null } };
}
