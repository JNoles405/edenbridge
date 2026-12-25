// Trouble at the second settlement (colony.ts). Its people think well or badly
// of the town: light taxes please them, heavy ones wear them down, and a place
// that has had enough keeps back its goods. Every half day or so something
// happens there: they ask for help, argue about the taxes, or bandits are seen
// on their road. A few of its people will fight, but a grown settlement needs
// soldiers: a guard is sent there, stays until it is called home, and cannot
// defend the town meanwhile. Pure: time comes in as `now`.

import { addForce, fight, foeOf, noForce, sizeOf, TACTICS, type Foe, type Force, type Tactic } from "./army";
import { chronicle } from "./chronicle";
import type { Colony } from "./colony";
import { canAfford, pay, type Result } from "./commands";
import type { ResourceBag } from "./config";
import { roll } from "./fire";
import { holdingSum } from "./holding";
import { sendBlocker } from "./muster";
import { advance, type Analysis, type GameState } from "./sim";
import { gain } from "./wilds";

const HOUR = 3_600_000;
export type ValeTax = "light" | "fair" | "heavy";
/** `coins`: against the fair tax. `drift`: what they think of it, every wagon. */
export const VALE_TAXES: Record<ValeTax, { name: string; coins: number; drift: number; text: string }> = {
  light: { name: "Light", coins: 0.75, drift: 3, text: "A quarter less coin, and they grow fond of the town." },
  fair: { name: "Fair", coins: 1, drift: 0, text: "What was agreed when they left." },
  heavy: { name: "Heavy", coins: 1.6, drift: -3, text: "Many more coins now. A contented settlement bears it for a day or two." },
};
export const VALE_TAX_ORDER: ValeTax[] = ["light", "fair", "heavy"];
export const VALE_START = 60;
/** What they send by how they feel: from this much goodwill up. */
export const VALE_MOODS = [
  { from: 80, name: "Devoted", mult: 1.15, text: "They send a little extra." },
  { from: 50, name: "Content", mult: 1, text: "" },
  { from: 30, name: "Grumbling", mult: 0.8, text: "They keep a fifth back." },
  { from: 0, name: "Defiant", mult: 0.4, text: "They keep back most of what they make." },
] as const;
export const valeMoodOf = (mood: number) => VALE_MOODS.find((m) => mood >= m.from) ?? VALE_MOODS[3];

/** How long bandits are on the road, how long an answer can wait, and the soldiers' march. */
export const VALE_WARN_MS = 5 * HOUR, VALE_ASK_MS = 6 * HOUR, VALE_TRIP_MS = 0.75 * HOUR;
/** Bandits against a camp, a village and a town, before a fifth either way. */
export const VALE_BANDS = [0, 30, 70, 130];
/** No bandits for this long after the settlement is founded, or after the last ones came. */
export const VALE_CALM_MS = 24 * HOUR;
/** Of its people, how many will fight. */
export const VALE_MILITIA = 0.2;
const PURSE = 5;

export interface ValeAsk { kind: "help" | "taxes"; which: number; at: number; until: number }
export interface Vale {
  /** Counts what has happened, for the dice. */
  n: number;
  next: number;
  mood: number;
  tax: ValeTax;
  ask?: ValeAsk;
  band?: { at: number; strength: number; id: number };
  /** When bandits last came. */
  fought?: number;
  guard?: { force: Force; tactic: Tactic; arrives: number };
  /** Soldiers on the way back. */
  coming?: { force: Force; home: number }[];
}

export const taxOf = (s: GameState): ValeTax => s.vale?.tax ?? "fair";
export const valeMult = (s: GameState) => valeMoodOf(s.vale?.mood ?? VALE_START).mult;
export const valeMilitia = (s: GameState, c: Pick<Colony, "folk">) => Math.round(c.folk * VALE_MILITIA) + holdingSum(s).arms;
export const valeFoe = (s: GameState): Foe | null => (s.vale?.band ? foeOf(s.seed, 11_000 + s.vale.band.id, s.vale.band.strength) : null);
/** The band to plan a guard against: the one on the road, or the most that would come. */
export const valeThreat = (s: GameState): Foe => valeFoe(s) ?? foeOf(s.seed, 11_000, Math.round(VALE_BANDS[s.colony?.tier ?? 1] * 1.2));
const please = (v: Vale, by: number) => { v.mood = Math.max(0, Math.min(100, v.mood + by)); };

/** After every wagon: what they think of the taxes. A fair tax lets old quarrels, and old favours, fade. Mutates. */
export function valeRound(s: GameState) {
  const v = s.vale;
  if (!v) return;
  // With a village green they settle at something better.
  const rest = Math.min(90, VALE_START + holdingSum(s).mood);
  if (v.tax === "fair") v.mood += Math.sign(rest - v.mood) * Math.min(2, Math.abs(rest - v.mood));
  else please(v, VALE_TAXES[v.tax].drift + (v.tax === "heavy" && rest > VALE_START ? 1 : 0));
}

const HELP: { icon: string; title: string; text: string; cost: ResourceBag; give: string; done: string }[] = [
  { icon: "🪣", title: "The well has run dry", text: "They are carrying water from the stream, and want a deeper well.", cost: { coins: 150, stone: 60 }, give: "Send masons", done: "has a deep new well" },
  { icon: "🔥", title: "A fire in the night", text: "It took a row of houses. Nobody was hurt, but the nights are cold.", cost: { coins: 100, planks: 70 }, give: "Send planks and carpenters", done: "has its burned houses back" },
  { icon: "🤒", title: "A fever is going round", text: "They have no healer of their own.", cost: { coins: 260 }, give: "Send a healer", done: "is over its fever" },
  { icon: "🌉", title: "The bridge is down", text: "High water took it, and the wagons go the long way about.", cost: { planks: 50, stone: 50 }, give: "Build it again", done: "has its bridge again" },
];
export interface ValeOption { label: string; cost?: ResourceBag; hint?: string; mood: number; lower?: boolean }
/** The last option is free, and is what happens when nobody answers. */
export function valeOptions(s: GameState, ask: ValeAsk): ValeOption[] {
  const k = s.colony?.tier ?? 1, times = (c: ResourceBag) => Object.fromEntries(Object.entries(c).map(([r, v]) => [r, (v as number) * k])) as ResourceBag;
  if (ask.kind === "taxes") return [
    { label: "Lower the taxes", hint: `${VALE_TAXES[taxOf(s) === "heavy" ? "fair" : "light"].name.toLowerCase()} from now on`, mood: 15, lower: true },
    { label: "Send ale and a kind letter", cost: { coins: 180 * k }, mood: 8 },
    { label: "Taxes are taxes", hint: "they will not like it", mood: -10 },
  ];
  const h = HELP[ask.which] ?? HELP[0];
  return [{ label: h.give, cost: times(h.cost), hint: "they will remember it", mood: 12 }, { label: "They must manage", hint: "they will remember that too", mood: -7 }];
}
export function valeText(s: GameState, ask: ValeAsk) {
  const name = s.colony?.name ?? "the settlement";
  if (ask.kind === "taxes") return { icon: "🪙", title: `${name} wants a word`, text: `Their elders have come about the taxes. ${taxOf(s) === "heavy" ? "They say they have nothing left to mend their roofs with." : "They say the wagons go out full and come back empty."}` };
  const h = HELP[ask.which] ?? HELP[0];
  return { icon: h.icon, title: `${name}: ${h.title.charAt(0).toLowerCase()}${h.title.slice(1)}`, text: h.text };
}

function settle(s: GameState, i: number, t: number) {
  const v = s.vale!, ask = v.ask!, o = valeOptions(s, ask)[i], name = s.colony!.name;
  if (o.cost) pay(s, o.cost);
  please(v, o.mood);
  if (o.lower) v.tax = v.tax === "heavy" ? "fair" : "light";
  delete v.ask;
  chronicle(s, t, ask.kind === "taxes"
    ? o.lower ? `The taxes of ${name} were lowered.` : o.cost ? `The elders of ${name} went home with ale and a kind letter.` : `The elders of ${name} were told that taxes are taxes.`
    : o.cost ? `With the town's help, ${name} ${(HELP[ask.which] ?? HELP[0]).done}.` : `${name} asked for help, and had to manage alone.`);
}

export function nextVale(s: GameState, t: number) {
  const v = s.vale;
  if (!v || !s.colony) return Infinity;
  return Math.min(...[v.next, v.ask?.until ?? 0, v.band?.at ?? 0, ...(v.coming ?? []).map((c) => c.home)].filter((x) => x > t), Infinity);
}

/** Everything due there by `t`. Mutates `s`. */
export function resolveVale(s: GameState, a: Pick<Analysis, "storage">, t: number) {
  const c = s.colony;
  if (!c) return;
  if (!s.vale) { s.vale = { n: 0, next: c.next + 4 * HOUR, mood: VALE_START, tax: "fair" }; return; }
  const v = s.vale;
  for (const x of v.coming ?? []) if (x.home <= t && s.army) s.army.ready = addForce(s.army.ready, x.force);
  if (v.coming) { v.coming = v.coming.filter((x) => x.home > t); if (!v.coming.length) delete v.coming; }
  if (v.ask && v.ask.until <= t) settle(s, valeOptions(s, v.ask).length - 1, v.ask.until);
  if (v.band && v.band.at <= t) {
    const foe = valeFoe(s)!, at = v.band.at, g = v.guard && v.guard.arrives <= at ? v.guard : null;
    const b = fight(s, at, foe, "vale", { ...(g?.force ?? noForce()) }, valeMilitia(s, c), g?.tactic ?? "hold", g ? { force: g.force, home: at } : undefined);
    b.where = c.tier;
    delete v.band;
    v.fought = at;
    if (g && !sizeOf(g.force)) delete v.guard;
    if (b.won) {
      b.loot = { coins: PURSE * foe.strength };
      gain(s, b.loot, a.storage);
      s.reputation = (s.reputation ?? 0) + 1;
      please(v, 10);
      chronicle(s, at, `${foe.strength} bandits fell on ${c.name} and were driven off.`);
    } else {
      c.larder = Math.floor(c.larder * 0.65);
      c.folk = Math.max(10, Math.floor(c.folk * 0.9));
      please(v, g ? -5 : -15);
      chronicle(s, at, `${foe.strength} bandits plundered ${c.name}${g ? ", for all the soldiers could do" : ". No soldiers stood guard"}.`);
    }
  }
  if (v.next <= t) {
    // One thing at a time.
    if (v.ask || v.band) { v.next += 2 * HOUR; return; }
    const at = v.next, id = ++v.n, die = roll(s.seed, id, 441), cross = v.tax === "heavy" || v.mood < 35;
    if (cross && v.tax !== "light" && die < 0.45) v.ask = { kind: "taxes", which: 0, at, until: at + VALE_ASK_MS };
    else if (die < (cross ? 0.75 : 0.5) && at >= (v.fought ?? c.since) + VALE_CALM_MS) {
      v.band = { at: at + VALE_WARN_MS, strength: Math.round(VALE_BANDS[c.tier] * (0.8 + 0.4 * roll(s.seed, id, 443))), id };
      chronicle(s, at, `Bandits were seen on the road to ${c.name}, ${v.band.strength} strong.`);
    } else v.ask = { kind: "help", which: Math.floor(roll(s.seed, id, 445) * HELP.length), at, until: at + VALE_ASK_MS };
    v.next = at + Math.round((8 + 6 * roll(s.seed, id, 447)) * HOUR);
  }
}

const no = (error: string): Result => ({ ok: false, error });
const open = (state: GameState, now: number) => { const s = structuredClone(advance(state, now)); return s.colony && s.vale ? s : null; };

export function answerVale(state: GameState, i: number, now: number): Result {
  const s = open(state, now), o = s?.vale?.ask && valeOptions(s, s.vale.ask)[i];
  if (!s || !o) return no("Nobody is waiting for an answer");
  if (o.cost && !canAfford(s.resources, o.cost)) return no("Not enough resources");
  settle(s, i, now);
  return { ok: true, state: s };
}
export function taxVale(state: GameState, tax: ValeTax, now: number): Result {
  if (!Object.hasOwn(VALE_TAXES, tax)) return no("There is no such tax");
  const s = open(state, now);
  if (!s) return no("There is no settlement yet");
  s.vale!.tax = tax;
  return { ok: true, state: s };
}
/** Soldiers march to the settlement and stay there. */
export function guardVale(state: GameState, send: Force, tactic: Tactic, now: number): Result {
  if (!TACTICS.includes(tactic)) return no("No such tactic");
  const s = open(state, now);
  if (!s) return no("There is no settlement yet");
  const why = s.vale!.guard ? "A guard is already posted there" : sendBlocker(s, send);
  if (why) return no(why);
  s.army!.ready = addForce(s.army!.ready, send, -1);
  s.vale!.guard = { force: addForce(send, noForce()), tactic, arrives: now + VALE_TRIP_MS };
  chronicle(s, now, `${sizeOf(send)} soldiers marched to guard ${s.colony!.name}.`);
  return { ok: true, state: s };
}
export function recallVale(state: GameState, now: number): Result {
  const s = open(state, now), g = s?.vale?.guard;
  if (!s || !g) return no("No soldiers stand guard there");
  // Those still on the road turn round.
  const back = g.arrives > now ? VALE_TRIP_MS - (g.arrives - now) : VALE_TRIP_MS;
  s.vale!.coming = [...(s.vale!.coming ?? []), { force: g.force, home: now + back }];
  delete s.vale!.guard;
  return { ok: true, state: s };
}
/** Soldiers there, or coming back from there. */
export const valeAway = (s: GameState) => (s.vale?.guard ? sizeOf(s.vale.guard.force) : 0) + (s.vale?.coming ?? []).reduce((n, c) => n + sizeOf(c.force), 0);
