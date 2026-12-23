// The rival lord: a story in three chapters that begins by itself once the town
// is worth having. 1) His envoy names a tribute: pay it or send the envoy home.
// 2) A spy walks the streets, spoiling work, until somebody picks them out of
// the crowd (tap people, people.ts), the watch searches, or they slip away with
// what they learned. 3) His army camps on the hill; the town readies itself and
// fights. A lost siege costs a share of the stored goods, never coins or
// buildings, and he comes back weaker; a won one ends the story with a lasting
// choice. Waiting never locks anything: each chapter has a deadline that moves
// the story on. Pure: draws come from the seed.

import { RESOURCES, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { DIFFICULTY } from "./difficulty";
import { roll } from "./fire";
import { contentmentOf } from "./mood";
import type { Who } from "./people";
import { armyDefence, defend, lordFoe } from "./army";
import { guardOf } from "./raids";
import { advance, analyze, type Analysis, type GameState } from "./sim";
import type { Ending, Perk } from "./story";
import { wallTakeMult } from "./walls";

const H = 3_600_000;
export const LORD = { name: "Lord Varrick", hold: "Ravenhold", icon: "🦅" };
export const LORD_TOWNHALL = 4;
export const LORD_RESIDENTS = 40;
/** How long each part waits for the town before the story moves on by itself. */
export const LORD_WAIT = { envoy: 24 * H, quiet: 2 * H, spy: 24 * H, march: 12 * H, again: 24 * H };
/** What a spy at large costs every workplace. */
export const SPY_WORK = 0.95;
/** The spy is one of this many people out on the roads. */
export const SPY_AMONG = 6;
export const SEARCH_COINS = 400;
/** Mood lost for accusing somebody honest. */
export const ACCUSE_MOOD = 4;
export const SPY_BOUNTY = 300;
/** Each thing made ready is worth this share of his army. */
export const PREP_SHARE = 0.15;
/** The most a lost siege takes of each stored good; each later one takes a fifth less. */
export const SIEGE_TAKE = 0.25;

export type SiegePrep = "stores" | "walls" | "friends";
export const SIEGE_PREPS: Record<SiegePrep, { icon: string; name: string; text: string; cost: (residents: number) => ResourceBag }> = {
  stores: { icon: "🍞", name: "Fill the larders", text: "A fed town holds longer", cost: (n) => ({ bread: 60 + n }) },
  walls: { icon: "🪵", name: "Bar the streets", text: "Barricades at every gate", cost: (n) => ({ planks: 60 + Math.round(n * 0.5), stone: 60 + Math.round(n * 0.5) }) },
  friends: { icon: "🤝", name: "Send for friends", text: "Neighbours lend their spears", cost: (n) => ({ coins: 500 + n * 6 }) },
};

export type LordStage = "envoy" | "quiet" | "spy" | "eve" | "march" | "won" | "done";
export interface RivalLord {
  stage: LordStage;
  /** When this stage moves on by itself (never for "won" and "done"). */
  until: number;
  /** Was the tribute paid? */
  paid?: boolean;
  /** Which walker is the spy, while there is one. */
  spy?: number;
  /** How the spy business ended. */
  spied?: "caught" | "chased" | "escaped";
  /** His army, once he marches. */
  strength?: number;
  preps?: SiegePrep[];
  /** Sieges lost so far. */
  lost?: number;
  /** The ending chosen (0 or 1). */
  ending?: number;
  last?: { at: number; strength: number; defence: number; held: boolean; lost?: ResourceBag };
}

export const LORD_CHAPTERS: Record<LordStage, string> = {
  envoy: "The Envoy", quiet: "Silence from Ravenhold", spy: "Eyes in the Town", eve: "Fires on the Hills", march: "The Raven Banner", won: "The Lord on His Knees", done: "",
};

export const LORD_ENDINGS: [Ending, Ending] = [
  { label: "Keep his banner", text: "Lord Varrick rode home without his banner. It hangs in the Town Hall, and bandits think twice.", perk: { kind: "defence", perLevel: 12 }, perkText: "+12 defence per Town Hall level" },
  { label: "Offer him your hand", text: "Lord Varrick swore peace, and his people came to market instead of to war.", perk: { kind: "output", types: "all", mult: 1.04 }, perkText: "Every workplace makes 4% more" },
];

export const lordTribute = (a: Pick<Analysis, "residents">): ResourceBag => ({ coins: 200 + a.residents * 4, bread: 40 + Math.round(a.residents * 0.6) });

/** The perk of a finished story, for story.ts to count with its own. */
export const lordPerks = (s: GameState): Perk[] => (s.lord?.ending !== undefined ? [LORD_ENDINGS[s.lord.ending].perk] : []);
export const lordWorkMult = (s: GameState) => (s.lord?.stage === "spy" ? SPY_WORK : 1);

/** His army at the gates, from the size of the town and how the first two chapters went. */
export function lordStrength(s: GameState, a: Pick<Analysis, "residents" | "townhallLevel">): number {
  const l = s.lord;
  const base = (15 + a.residents * 0.45 + a.townhallLevel * 9) * DIFFICULTY[s.difficulty ?? "normal"].raids;
  const spied = l?.spied === "caught" ? 0.85 : l?.spied === "escaped" ? 1.15 : 1;
  return Math.max(10, Math.round(base * (l?.paid ? 0.85 : 1) * spied * 0.8 ** (l?.lost ?? 0)));
}
export const prepValue = (l: RivalLord) => Math.round((l.strength ?? 0) * PREP_SHARE);
/** Everything that stands against him but the army, and then with it. */
const siegeGuard = (s: GameState) => guardOf(s) + (s.lord ? prepValue(s.lord) * (s.lord.preps?.length ?? 0) : 0);
export const siegeDefence = (s: GameState) => siegeGuard(s) + armyDefence(s, lordFoe(s));

export const nextLord = (s: GameState, t: number) => (s.lord && s.lord.until > t ? s.lord.until : Infinity);

function siege(s: GameState, t: number) {
  const l = s.lord!, strength = l.strength ?? 0, { power: defence, won: held } = defend(s, t, lordFoe(s) ?? { strength: 0, force: { spear: 0, bow: 0, horse: 0 }, tactic: "hold" }, "siege", siegeGuard(s));
  l.last = { at: t, strength, defence, held };
  delete l.preps;
  delete l.strength;
  if (held) {
    l.stage = "won";
    l.until = 0;
    s.reputation = (s.reputation ?? 0) + 5;
    s.raidsHeld = (s.raidsHeld ?? 0) + 1;
    chronicle(s, t, `${LORD.name} came with ${strength} men and broke on ${defence} defenders. The siege is over.`);
    return;
  }
  const share = SIEGE_TAKE * 0.8 ** (l.lost ?? 0) * wallTakeMult(s), lost: ResourceBag = {};
  for (const r of RESOURCES) {
    if (r === "coins") continue;
    const take = Math.floor(s.resources[r] * share);
    if (take > 0) { s.resources[r] -= take; lost[r] = take; }
  }
  l.last.lost = lost;
  l.lost = (l.lost ?? 0) + 1;
  l.stage = "eve";
  l.until = t + LORD_WAIT.again;
  chronicle(s, t, `${LORD.name}'s ${strength} men overran ${defence} defenders and emptied a share of the stores. He will be back, with fewer men.`);
}

/** Move the story on when its time has come. Mutates `s`; called between spans of `advance`. */
export function resolveLord(s: GameState, a: Analysis, t: number) {
  const l = s.lord;
  if (!l) {
    if (s.challenge || a.townhallLevel < LORD_TOWNHALL || a.residents < LORD_RESIDENTS) return;
    s.lord = { stage: "envoy", until: t + LORD_WAIT.envoy };
    chronicle(s, t, `An envoy rode in under a black raven banner. ${LORD.name} of ${LORD.hold} asks for tribute.`);
    return;
  }
  if (l.stage === "won" || l.stage === "done" || t < l.until) return;
  if (l.stage === "envoy") {
    l.stage = "quiet";
    l.until = t + LORD_WAIT.quiet;
    chronicle(s, t, "The envoy waited a day for an answer, and rode home without one.");
  } else if (l.stage === "quiet") {
    l.stage = "spy";
    l.until = t + LORD_WAIT.spy;
    l.spy = Math.floor(roll(s.seed, Math.floor(t / 60_000), 91) * SPY_AMONG);
    chronicle(s, t, "Tools go missing and gates stand open. Somebody in town is working for Ravenhold.");
  } else if (l.stage === "spy") {
    delete l.spy;
    l.spied = "escaped";
    l.stage = "eve";
    l.until = t + LORD_WAIT.quiet;
    chronicle(s, t, `The spy slipped away in the night, and ${LORD.name} knows every weak door in town.`);
  } else if (l.stage === "eve") {
    l.stage = "march";
    l.until = t + LORD_WAIT.march;
    l.strength = lordStrength(s, a);
    l.preps = [];
    chronicle(s, t, `${LORD.name} pitched camp in sight of the town, ${l.strength} strong.`);
  } else siege(s, t);
}

// --------------------------------------------------------------- the player

const at = (state: GameState, now: number, stage: LordStage, say: string): { error: string } | { s: GameState } => {
  const s = advance(state, now);
  return s.lord?.stage === stage ? { s: structuredClone(s) } : { error: say };
};
const pay = (s: GameState, cost: ResourceBag) => { for (const r of RESOURCES) s.resources[r] -= cost[r] ?? 0; };

export function answerEnvoy(state: GameState, give: boolean, now: number): Result {
  const g = at(state, now, "envoy", "No envoy is waiting");
  if ("error" in g) return { ok: false, error: g.error };
  const { s } = g, cost = lordTribute(analyze(s));
  if (give) {
    if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough to pay the tribute" };
    pay(s, cost);
  } else s.reputation = (s.reputation ?? 0) + 2;
  s.lord = { ...s.lord!, paid: give, stage: "quiet", until: now + LORD_WAIT.quiet };
  chronicle(s, now, give ? `The town paid ${LORD.name} his tribute.` : `The town sent ${LORD.name}'s envoy home with empty hands.`);
  return { ok: true, state: s };
}

const spyGone = (s: GameState, how: "caught" | "chased", now: number) => {
  delete s.lord!.spy;
  s.lord = { ...s.lord!, spied: how, stage: "eve", until: now + LORD_WAIT.quiet };
};

/** Name one of the people on the roads as the spy. Wrong, and the town is ashamed of you. */
export function accuse(state: GameState, road: number, now: number): Result {
  const g = at(state, now, "spy", "Nobody is spying on the town");
  if ("error" in g) return { ok: false, error: g.error };
  const { s } = g;
  if (s.lord!.spy === road) {
    spyGone(s, "caught", now);
    s.resources.coins += SPY_BOUNTY;
    s.reputation = (s.reputation ?? 0) + 2;
    chronicle(s, now, "The spy was picked out of the crowd, and told the town everything about Ravenhold's plans.");
  } else {
    s.contentment = Math.max(0, contentmentOf(s) - ACCUSE_MOOD);
    chronicle(s, now, "An honest neighbour was called a spy in the open street. People are upset.");
  }
  return { ok: true, state: s };
}

/** Pay the watch to turn the town over: the spy runs, but tells nothing. */
export function searchTown(state: GameState, now: number): Result {
  const g = at(state, now, "spy", "Nobody is spying on the town");
  if ("error" in g) return { ok: false, error: g.error };
  const { s } = g;
  if (s.resources.coins < SEARCH_COINS) return { ok: false, error: `The search costs ${SEARCH_COINS} coins` };
  s.resources.coins -= SEARCH_COINS;
  spyGone(s, "chased", now);
  chronicle(s, now, "The watch searched the town house by house. The spy ran for the hills.");
  return { ok: true, state: s };
}

export function prepareSiege(state: GameState, prep: SiegePrep, now: number): Result {
  const g = at(state, now, "march", "No army is at the gates");
  if ("error" in g) return { ok: false, error: g.error };
  const { s } = g, cost = SIEGE_PREPS[prep].cost(analyze(s).residents);
  if (s.lord!.preps?.includes(prep)) return { ok: false, error: "That is done already" };
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough goods" };
  pay(s, cost);
  s.lord!.preps = [...(s.lord!.preps ?? []), prep];
  return { ok: true, state: s };
}

/** Go out and fight now instead of waiting for him. */
export function meetLord(state: GameState, now: number): Result {
  const g = at(state, now, "march", "No army is at the gates");
  if ("error" in g) return { ok: false, error: g.error };
  siege(g.s, now);
  return { ok: true, state: g.s };
}

export function endLord(state: GameState, pick: number, now: number): Result {
  const g = at(state, now, "won", "The story is not over yet");
  if ("error" in g) return { ok: false, error: g.error };
  if (pick !== 0 && pick !== 1) return { ok: false, error: "Choose one of the two endings" };
  g.s.lord = { ...g.s.lord!, stage: "done", ending: pick };
  chronicle(g.s, now, LORD_ENDINGS[pick].text);
  return { ok: true, state: g.s };
}

export const isSpy = (s: GameState, who: Who) => s.lord?.stage === "spy" && "road" in who && who.road === s.lord.spy;

/** What the spy says when spoken to: a little too curious. Changes every half hour, like everyone's. */
export function spyThought(s: GameState, now: number): string {
  const list = [
    "How many did you say keep watch at night? No reason.",
    "Fine stores you have. Is that door always locked?",
    "I am only counting the towers. For a song I am writing.",
    "Which road would a lot of horses use, do you think?",
  ];
  return list[Math.floor(roll(s.seed, Math.floor(now / (H / 2)), 93) * list.length)];
}
