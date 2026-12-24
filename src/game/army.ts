// The army: spearmen, archers and riders raised at the barracks and the archery
// range, against computer foes only. Soldiers are residents who left their work:
// they hold no job, eat bread of their own, and sleep in the barracks. Each kind
// beats another (spears stop horses, horses run down archers, archers thin out
// spears), and so do the three tactics. A fight is worked out at once from what
// both sides brought, with no luck in it: what the player can see is what they
// get. Of those who fall most are only wounded, and come back. Pure; the
// commands are in muster.ts.

import { valeAway } from "./vale";
import { BUILDINGS, levelScale, type BuildingType, type ResourceBag } from "./config";
import { roll } from "./fire";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Building, GameState } from "./sim";

export const TROOPS = ["spear", "bow", "horse"] as const;
export type Troop = (typeof TROOPS)[number];
export type Force = Record<Troop, number>;
export const TACTICS = ["hold", "charge", "flank"] as const;
export type Tactic = (typeof TACTICS)[number];

export const TROOP_META: Record<Troop, { name: string; one: string; icon: string; text: string; beats: Troop; power: number; cost: ResourceBag; seconds: number; at: BuildingType }> = {
  spear: { name: "Spearmen", one: "Spearman", icon: "🛡️", text: "A wall of spears stops horses", beats: "horse", power: 5, cost: { coins: 40, planks: 5, bread: 10 }, seconds: 240, at: "barracks" },
  bow: { name: "Archers", one: "Archer", icon: "🏹", text: "Arrows thin out slow spearmen", beats: "spear", power: 5, cost: { coins: 50, wood: 15, bread: 10 }, seconds: 300, at: "range" },
  horse: { name: "Riders", one: "Rider", icon: "🐎", text: "Fast enough to run down archers", beats: "bow", power: 8, cost: { coins: 120, tools: 3, grain: 30 }, seconds: 480, at: "barracks" },
};
export const TACTIC_META: Record<Tactic, { name: string; icon: string; text: string; suits: Troop; beats: Tactic }> = {
  hold: { name: "Hold the line", icon: "🧱", text: "Let them come to you", suits: "spear", beats: "charge" },
  charge: { name: "Charge", icon: "⚡", text: "Hit them before they are ready", suits: "horse", beats: "flank" },
  flank: { name: "Flank", icon: "↪️", text: "Shoot from the sides", suits: "bow", beats: "hold" },
};

/** What facing the kind it beats, or the kind that beats it, does to a troop, for a foe made only of that kind. */
export const EDGE = 0.5, WEAK = 0.3;
/** The troop a tactic suits fights this much better; the right answer to the foe's tactic lifts everybody (the wrong one costs as much). */
export const SUITED = 1.2, OUTPLAYED = 1.15;
/** Soldiers with nothing to eat, soldiers armed by a working smithy, and what each won battle teaches (up to VETERAN_CAP). */
export const HUNGRY = 0.7, ARMED = 1.15, VETERAN = 0.02, VETERAN_CAP = 0.2;
/** Bread a soldier eats an hour, on top of what homes eat. */
export const RATION = 0.5;
/** Beds at level 1. */
export const BEDS: Partial<Record<BuildingType, number>> = { barracks: 6, range: 4 };
/** Of the fallen, the share that is lost for good. */
export const KILLED = 0.2;
export const HEAL_MS = 4 * 3_600_000, HEAL_TENDED_MS = 90 * 60_000;

export interface Training { troop: Troop; n: number; endsAt: number; startedAt: number }
export interface Army {
  ready: Force;
  training?: Training[];
  wounded?: { force: Force; back: number }[];
  /** Standing orders for when somebody attacks the town. */
  tactic?: Tactic;
  /** Share of its bread the army got in the last step. */
  fed?: number;
  wins?: number;
  /** On the way to a lost place, or home from it (marches.ts). */
  march?: import("./marches").March;
}
export interface Foe { strength: number; force: Force; tactic: Tactic }
export interface Battle {
  at: number;
  foe: "camp" | "raid" | "siege" | "place" | "road" | "vale";
  /** Which lost place, the market whose road it was, or the size of the settlement. */
  where?: number;
  ours: Force;
  /** Catapults we brought (engines.ts); `strength` and `theirs` are what was left after them. */
  engines?: number;
  /** Everyone else on our side: towers, walls, militia. */
  support: number;
  theirs: Force;
  strength: number;
  power: number;
  tactic: Tactic;
  theirTactic: Tactic;
  won: boolean;
  hurt: Force;
  dead: Force;
  loot?: ResourceBag;
}

export const noForce = (): Force => ({ spear: 0, bow: 0, horse: 0 });
export const sizeOf = (f: Force) => f.spear + f.bow + f.horse;
export const addForce = (a: Force, b: Force, k = 1): Force => ({ spear: a.spear + k * b.spear, bow: a.bow + k * b.bow, horse: a.horse + k * b.horse });
export const readyForce = (s: GameState): Force => s.army?.ready ?? noForce();

/** Everybody under arms: ready, away, wounded or in training. None of them holds a job. */
export const soldiersOf = (s: GameState) =>
  s.army ? sizeOf(s.army.ready) + (s.army.training ?? []).reduce((n, x) => n + x.n, 0) + (s.army.wounded ?? []).reduce((n, x) => n + sizeOf(x.force), 0)
    + (s.army.march ? sizeOf(s.army.march.force) : 0) + (s.caravans ?? []).reduce((n, c) => n + (c.escort ? sizeOf(c.escort.force) : 0), 0) + valeAway(s) : 0;

const works = (b: Building) => b.level >= 1 && !b.fire && !b.flood && !b.strike;
export const bedsOf = (s: GameState) => s.buildings.reduce((n, b) => n + (b.level >= 1 ? Math.round((BEDS[b.type] ?? 0) * levelScale(b.level)) : 0), 0);
/** The best staffed building of a type, for training and for arms (0 = none). */
export const crewedLevel = (s: GameState, type: BuildingType) =>
  s.buildings.reduce((n, b) => (b.type === type && works(b) && (b.workers ?? 0) > 0 ? Math.max(n, b.level) : n), 0);

/** How the whole army fights, whoever it meets. */
export const spirit = (s: GameState) =>
  (1 + Math.min(VETERAN_CAP, VETERAN * (s.army?.wins ?? 0))) * (crewedLevel(s, "smithy") ? ARMED : 1) * ((s.army?.fed ?? 1) < 0.5 ? HUNGRY : 1);

/** What a tactic makes of another: above 1 when it is the right answer. */
export const tacticEdge = (ours: Tactic, theirs: Tactic) => (TACTIC_META[ours].beats === theirs ? OUTPLAYED : TACTIC_META[theirs].beats === ours ? 1 / OUTPLAYED : 1);

/** One kind's strength a head against a foe's line-up, before the army's spirit. */
export function troopPower(t: Troop, foe: Force, tactic: Tactic) {
  const all = Math.max(1, sizeOf(foe)), hunter = TROOPS.find((x) => TROOP_META[x].beats === t)!;
  return TROOP_META[t].power * (1 + EDGE * (foe[TROOP_META[t].beats] / all) - WEAK * (foe[hunter] / all)) * (TACTIC_META[tactic].suits === t ? SUITED : 1);
}

/** What a force is worth against a foe, in the same measure as a foe's strength. */
export function armyPower(s: GameState, force: Force, tactic: Tactic, foe: Foe) {
  const sum = TROOPS.reduce((n, t) => n + force[t] * troopPower(t, foe.force, tactic), 0);
  return Math.round(sum * tacticEdge(tactic, foe.tactic) * spirit(s));
}

/** Who a foe of this strength brought, and what they mean to do: always the same for the same band. */
export function foeOf(seed: number, id: number, strength: number): Foe {
  const w = TROOPS.map((_, i) => 0.15 + roll(seed, id, 301 + i)), all = w[0] + w[1] + w[2];
  const bow = Math.round((strength * w[1]) / all), horse = Math.round((strength * w[2]) / all);
  return { strength, force: { spear: Math.max(0, strength - bow - horse), bow, horse }, tactic: TACTICS[Math.floor(roll(seed, id, 304) * 3)] };
}
/** A band on the road is known by the minute it arrives, the lord's army by how often he has come. */
export const raidFoe = (s: GameState): Foe | null => (s.raid ? foeOf(s.seed, Math.floor(s.raid.at / 60_000) % 1_000_003, s.raid.strength) : null);
export const lordFoe = (s: GameState): Foe | null => (s.lord?.strength ? foeOf(s.seed, 7_001 + (s.lord.lost ?? 0), s.lord.strength) : null);

/** Is anybody watching the roads, to tell what the foe is planning? */
export const scouted = (s: GameState) => crewedLevel(s, "watchtower") > 0;

/** What the army at home adds to the town's defence. */
export function armyDefence(s: GameState, foe: Foe | null) {
  const f = readyForce(s);
  if (!sizeOf(f)) return 0;
  return armyPower(s, f, s.army?.tactic ?? "hold", foe ?? { strength: 0, force: noForce(), tactic: s.army?.tactic ?? "hold" });
}

/** The share of our soldiers who fall: few when we are far stronger, half when we are beaten. */
export const fallenShare = (power: number, strength: number) => (power >= strength ? 0.05 + 0.25 * (strength / Math.max(1, power)) ** 2 : 0.5);

/** Fight: work out who falls, send the wounded to bed and write the report. Mutates `s`; the caller pays loot and losses.
 *  Soldiers fighting far off are not in `ready`: `away` is where they are counted, and when the wounded reach home. */
export function fight(s: GameState, t: number, foe: Foe, kind: Battle["foe"], ours: Force, support: number, tactic: Tactic, away?: { force: Force; home: number }): Battle {
  const power = support + armyPower(s, ours, tactic, foe), won = power >= foe.strength;
  const share = fallenShare(power, foe.strength), hurt = noForce(), dead = noForce(), slot = Math.floor(t / 60_000) % 1_000_003;
  TROOPS.forEach((k, i) => {
    const fell = Math.min(ours[k], Math.floor(ours[k] * share + roll(s.seed, slot, 311 + i)));
    dead[k] = Math.floor(fell * KILLED + roll(s.seed, slot, 321 + i) * 0.5);
    hurt[k] = fell - dead[k];
  });
  if (s.army && sizeOf(ours)) {
    if (away) Object.assign(away.force, addForce(away.force, addForce(hurt, dead), -1));
    else s.army.ready = addForce(s.army.ready, addForce(hurt, dead), -1);
    if (sizeOf(hurt)) s.army.wounded = [...(s.army.wounded ?? []), { force: hurt, back: (away?.home ?? t) + (crewedLevel(s, "herbalist") ? HEAL_TENDED_MS : HEAL_MS) }];
    if (won) s.army.wins = (s.army.wins ?? 0) + 1;
  }
  return (s.lastBattle = { at: t, foe: kind, ours: { ...ours }, support, theirs: foe.force, strength: foe.strength, power, tactic, theirTactic: foe.tactic, won, hurt, dead });
}

/** Somebody attacks the town: the army at home fights beside the towers and walls. */
export const defend = (s: GameState, t: number, foe: Foe, kind: "raid" | "siege", support: number) => fight(s, t, foe, kind, { ...readyForce(s) }, support, s.army?.tactic ?? "hold");

/** The next time a course ends or the wounded get up. */
export function nextArmy(s: GameState, t: number) {
  let next = Infinity;
  for (const x of s.army?.training ?? []) if (x.endsAt > t) next = Math.min(next, x.endsAt);
  for (const x of s.army?.wounded ?? []) if (x.back > t) next = Math.min(next, x.back);
  return next;
}
export function resolveArmy(s: GameState, t: number) {
  const a = s.army;
  if (!a) return;
  for (const x of a.training ?? []) if (x.endsAt <= t) a.ready[x.troop] += x.n;
  for (const x of a.wounded ?? []) if (x.back <= t) a.ready = addForce(a.ready, x.force);
  a.training = a.training?.filter((x) => x.endsAt > t);
  a.wounded = a.wounded?.filter((x) => x.back > t);
  if (!a.training?.length) delete a.training;
  if (!a.wounded?.length) delete a.wounded;
}

/** Bread the army eats an hour. */
export const rationsOf = (s: GameState) => soldiersOf(s) * RATION;
/** The army eats after the homes, for `h` hours. Mutates `s` and `res`. */
export function feedArmy(s: GameState, res: GameState["resources"], h: number) {
  const need = rationsOf(s) * h;
  if (!s.army || need <= 0) return;
  const bread = Math.min(res.bread, need), fish = Math.min(res.fish, need - bread);
  res.bread -= bread;
  res.fish -= fish;
  s.army.fed = (bread + fish) / need;
}

/** Seconds to train `n` of a kind: a bigger school is quicker. */
export const trainSeconds = (s: GameState, t: Troop, n: number) => Math.round((TROOP_META[t].seconds * n) / (1 + 0.1 * (Math.max(1, crewedLevel(s, TROOP_META[t].at)) - 1)));
export const trainName = (t: Troop) => BUILDINGS[TROOP_META[t].at].name.toLowerCase();
