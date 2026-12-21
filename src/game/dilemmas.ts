// Events with choices ("dilemmas"). Every DILEMMA_TICK_MS (from the season
// epoch) a dilemma may come, decided by a hashed roll; it waits DILEMMA_MS for
// an answer, and if none comes the town does the last option (the do-nothing
// one, which often has its own price). Each option may cost goods, give goods,
// change reputation or mood, cure the sick, or set a timed modifier on some
// buildings' output. Some carry a risk, rolled from the seed when answered.

import { BUILDINGS, type BuildingType, type Resource, type ResourceBag } from "./config";
import { roll } from "./fire";
import { contentmentOf } from "./mood";
import { seasonAt, seasonEpoch } from "./seasons";
import type { Analysis, GameState } from "./sim";

export const DILEMMA_TICK_MS = 3 * 3_600_000;
export const DILEMMA_CHANCE = 0.45;
export const DILEMMA_MS = 4 * 3_600_000;

export type DilemmaKind = "healer" | "drought" | "stall" | "feast" | "gale" | "smugglers" | "scholar" | "rush_orders";

export interface Modifier {
  label: string;
  types: BuildingType[];
  mult: number;
  until: number;
}

export interface Effect {
  cost?: ResourceBag;
  gives?: ResourceBag;
  reputation?: number;
  mood?: number;
  cureSick?: boolean;
  modifier?: Omit<Modifier, "until"> & { hours: number };
  /** A chance (0..1) that it goes wrong, costing this reputation. */
  risk?: { chance: number; reputation: number; note: string };
}

export interface Option {
  label: string;
  /** Said in the chronicle when chosen. */
  outcome: string;
  effect: Effect;
}

export interface Dilemma {
  kind: DilemmaKind;
  slot: number;
  arrivedAt: number;
  until: number;
  options: Option[];
}

export const DILEMMA_META: Record<DilemmaKind, { icon: string; title: string; text: string }> = {
  healer: { icon: "🧪", title: "A travelling healer", text: "offers to tend the sick, for a fee." },
  drought: { icon: "☀️", title: "Drought", text: "The wells run low and the fields are parched." },
  stall: { icon: "🛒", title: "A stall in the square", text: "A city merchant wants a stall on market days. The townsfolk grumble about outsiders." },
  feast: { icon: "🍖", title: "The guilds ask for a feast", text: "The craftsmen say they have earned one." },
  gale: { icon: "🌬️", title: "A gale in the night", text: "Roof tiles are down all over town." },
  smugglers: { icon: "🗝️", title: "Smugglers at the gate", text: "They offer iron at half price. No questions asked." },
  scholar: { icon: "📜", title: "A wandering scholar", text: "asks for food and a bed, and offers to teach in return." },
  rush_orders: { icon: "📦", title: "Rush orders from the city", text: "Merchants want goods quickly and will pay the workshops well. The crews will have to work hard." },
};

const WORKSHOPS: BuildingType[] = ["sawmill", "bakery", "weaver", "brewery", "smithy"];

export function nextDilemmaTick(s: GameState, t: number) {
  const e = seasonEpoch(s);
  return e + (Math.floor((t - e) / DILEMMA_TICK_MS) + 1) * DILEMMA_TICK_MS;
}

const r10 = (n: number) => Math.max(10, Math.round(n / 10) * 10);

/** Which dilemma comes on this tick, if any. Pure. */
export function dilemmaFor(s: GameState, a: Analysis, t: number): Dilemma | null {
  const slot = Math.round((t - seasonEpoch(s)) / DILEMMA_TICK_MS);
  if (a.residents < 4 || roll(s.seed, slot, 107) >= DILEMMA_CHANCE) return null;
  const th = Math.max(1, a.townhallLevel), res = a.residents;
  const season = seasonAt(s, t).season;
  const has = (type: BuildingType) => s.buildings.some((b) => b.type === type && b.level >= 1);
  const kinds: DilemmaKind[] = ["stall", "feast", "gale", "scholar"];
  if ((s.sick ?? 0) > 0) kinds.push("healer", "healer");
  if (season === "summer" && (has("farm") || has("hopfarm"))) kinds.push("drought");
  if (th >= 3) kinds.push("smugglers");
  if (WORKSHOPS.some(has)) kinds.push("rush_orders");
  const kind = kinds[Math.floor(roll(s.seed, slot, 109) * kinds.length)];
  const options: Option[] = [];
  switch (kind) {
    case "healer":
      options.push(
        { label: "Pay the healer", outcome: "The healer tended the sick, and they were back at work within the day.", effect: { cost: { coins: r10(40 * th + 15 * (s.sick ?? 0)) }, cureSick: true, reputation: 1 } },
        { label: "Send them on", outcome: "The healer was sent on their way.", effect: {} });
      break;
    case "drought":
      options.push(
        { label: "Buy water from the neighbours", outcome: "Water carts came from the neighbours, and the fields held on.", effect: { cost: { coins: r10(120 * th) } } },
        { label: "Ration the fields", outcome: "The fields were rationed through the drought.", effect: { modifier: { label: "Drought", types: ["farm", "hopfarm", "sheepfarm"], mult: 0.6, hours: 8 } } });
      break;
    case "stall":
      options.push(
        { label: "Allow the stall", outcome: "The merchant set up a stall; the rent was welcome, the grumbling less so.", effect: { gives: { coins: r10(res * 10) }, mood: -4 } },
        { label: "Keep the square for locals", outcome: "The square stayed for local traders, and the townsfolk were pleased.", effect: { reputation: 1, mood: 2 } });
      break;
    case "feast":
      options.push(
        { label: "Hold the feast", outcome: "The feast went on late into the night.", effect: { cost: { bread: r10(res * 1.2) }, mood: 8, reputation: 1 } },
        { label: "Not this year", outcome: "There was no feast this year, and the guilds were sour about it.", effect: { mood: -5 } });
      break;
    case "gale":
      options.push(
        { label: "Repair the roofs at once", outcome: "Carpenters were on the roofs by morning.", effect: { cost: { planks: r10(15 * th + res * 0.5) } } },
        { label: "Patch them later", outcome: "The roofs were left to leak for a while.", effect: { mood: -6 } });
      break;
    case "smugglers": {
      const iron = r10(20 * th);
      options.push(
        { label: "Buy the iron", outcome: "The iron changed hands in the dark.", effect: { cost: { coins: r10(iron * 3) }, gives: { iron }, risk: { chance: 0.35, reputation: -3, note: "Word got out, and the town's good name suffered." } } },
        { label: "Turn them in", outcome: "The smugglers were handed to the watch.", effect: { reputation: 2 } });
      break;
    }
    case "scholar":
      options.push(
        { label: "Host the scholar", outcome: "The scholar stayed a week and taught in the square.", effect: { cost: { bread: r10(res * 0.4) }, reputation: 1, mood: 3 } },
        { label: "No room at the inn", outcome: "The scholar walked on.", effect: {} });
      break;
    case "rush_orders":
      options.push(
        { label: "Take the orders", outcome: "The workshops worked flat out on the city's orders.", effect: { modifier: { label: "Rush orders", types: WORKSHOPS, mult: 1.4, hours: 6 }, mood: -3 } },
        { label: "Decline politely", outcome: "The city merchants took their orders elsewhere.", effect: {} });
      break;
  }
  return { kind, slot, arrivedAt: t, until: t + DILEMMA_MS, options };
}

/** Whether the town can pay for an option. */
export const canChoose = (s: GameState, o: Option) =>
  (Object.entries(o.effect.cost ?? {}) as [Resource, number][]).every(([r, v]) => s.resources[r] >= v);

/** Apply an option to the town at time t. Mutates `s`. Returns the chronicle line. */
export function applyOption(s: GameState, d: Dilemma, index: number, t: number, cap: number): string {
  const o = d.options[index];
  const e = o.effect;
  for (const [r, v] of Object.entries(e.cost ?? {}) as [Resource, number][]) s.resources[r] -= v;
  for (const [r, v] of Object.entries(e.gives ?? {}) as [Resource, number][])
    s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(cap, s.resources[r] + v));
  let rep = e.reputation ?? 0, line = o.outcome;
  if (e.risk && roll(s.seed, d.slot, 113) < e.risk.chance) {
    rep += e.risk.reputation;
    line += ` ${e.risk.note}`;
  }
  if (rep) s.reputation = Math.max(0, (s.reputation ?? 0) + rep);
  if (e.mood) s.contentment = Math.max(0, Math.min(100, contentmentOf(s) + e.mood));
  if (e.cureSick) s.sick = 0;
  if (e.modifier) {
    const { hours, ...m } = e.modifier;
    (s.modifiers ??= []).push({ ...m, until: t + hours * 3_600_000 });
  }
  delete s.dilemma;
  return line;
}

/** Output multiplier from active modifiers for a building type at t. */
export function modifierMult(s: GameState, type: BuildingType, t: number) {
  let m = 1;
  for (const x of s.modifiers ?? []) if (t < x.until && x.types.includes(type)) m *= x.mult;
  return m;
}

/** On a dilemma tick or when one runs out: unanswered → last option; maybe a new one comes. Mutates `s`. */
export function resolveDilemmas(s: GameState, a: Analysis, t: number): string | null {
  let line: string | null = null;
  if (s.dilemma && t >= s.dilemma.until) line = applyOption(s, s.dilemma, s.dilemma.options.length - 1, t, a.storage);
  if (s.modifiers) {
    s.modifiers = s.modifiers.filter((m) => m.until > t);
    if (!s.modifiers.length) delete s.modifiers;
  }
  const e = seasonEpoch(s);
  if ((t - e) % DILEMMA_TICK_MS === 0 && !s.dilemma) {
    const d = dilemmaFor(s, a, t);
    if (d) s.dilemma = d;
  }
  return line;
}

export const isWorkshop = (type: BuildingType) => WORKSHOPS.includes(type) && !!BUILDINGS[type];
