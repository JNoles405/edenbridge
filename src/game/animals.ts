// The animal park. Parties sent into the hills sometimes come home with an
// animal that needs looking after: a cub without a mother, an owl with a bent
// wing. The park gives each kind a home of its own, once it is built for them,
// and people pay to come and see. Six kinds, and a pair of each. Pure.

import { chronicle } from "./chronicle";
import { canAfford, pay, type Result } from "./commands";
import { type ResourceBag } from "./config";
import { roll } from "./fire";
import { advance, type GameState } from "./sim";

export type AnimalId = "bear" | "lynx" | "beaver" | "owl" | "heron" | "ibex";
export const ANIMALS: Record<AnimalId, { name: string; icon: string; found: string; again: string; home: string; cost: ResourceBag; names: [string, string]; text: string }> = {
  beaver: { name: "Beaver", icon: "🦫", found: "a beaver whose dam had washed away", again: "a second beaver, dragging its own stick", home: "a pool with a lodge of sticks", cost: { coins: 400, wood: 200, stone: 60 }, names: ["Twill", "Bobbin"], text: "Has already improved the pool twice." },
  owl: { name: "Eagle owl", icon: "🦉", found: "an owl with a bent wing", again: "a second owl, which had followed the first", home: "an old tree in a tall cage", cost: { coins: 500, wood: 150, iron: 30 }, names: ["Vesper", "Compline"], text: "Looks at you as if you had said something foolish." },
  heron: { name: "Grey heron", icon: "🪶", found: "a heron tangled in a fishing line", again: "a second heron, standing about", home: "a reed pond", cost: { coins: 450, stone: 150, planks: 60 }, names: ["Stilt", "Tarry"], text: "Has not moved since Tuesday, and is very pleased about it." },
  ibex: { name: "Ibex", icon: "🐐", found: "a young ibex stuck on a ledge", again: "a second ibex, on the same ledge", home: "a crag to climb", cost: { coins: 600, stone: 350 }, names: ["Skerry", "Tor"], text: "Prefers whichever rock is the highest." },
  lynx: { name: "Lynx", icon: "🐈", found: "a lynx kitten asleep in a hollow log", again: "a second lynx, less asleep", home: "a den among the pines", cost: { coins: 800, wood: 250, stone: 200, planks: 80 }, names: ["Tansy", "Bracken"], text: "The dogs of the town have agreed not to mention it." },
  bear: { name: "Brown bear", icon: "🐻", found: "a bear cub that had lost its mother", again: "a second cub, with honey on its nose", home: "a cave and a bathing pool", cost: { coins: 1000, stone: 400, planks: 120, iron: 40 }, names: ["Burr", "Clover"], text: "Will do anything for a pear." },
};
export const ANIMAL_IDS = Object.keys(ANIMALS) as AnimalId[];

export const PARK_TOWNHALL = 4;
/** A pair of each kind, and no more. */
export const PAIR_MAX = 2;
/** The chance that a party meets one. The first is certain. */
export const RESCUE_CHANCE = { scouts: 0.3, trek: 0.6 };
export const PARK_MOOD = 1;

export interface Park {
  /** Rescued so far, of each kind. */
  found: Partial<Record<AnimalId, number>>;
  /** Kinds that have a home, in the order they moved in: the first has the first pen. */
  homes: AnimalId[];
}

export const parkOf = (s: GameState) => s.buildings.find((b) => b.type === "park" && b.level >= 1);
/** Pens open at a park level: 2, and one more every second level, up to 6. */
export const pensAt = (level: number) => (level < 1 ? 0 : Math.min(ANIMAL_IDS.length, 2 + Math.floor((level - 1) / 2)));
export const rescued = (s: GameState) => ANIMAL_IDS.reduce((n, a) => n + (s.park?.found[a] ?? 0), 0);
/** Animals living in the park. */
export const housed = (s: GameState) => (s.park?.homes ?? []).reduce((n, a) => n + (s.park!.found[a] ?? 0), 0);
/** Animals waiting for a home, one entry a kind. */
export const homeless = (s: GameState) => ANIMAL_IDS.filter((a) => (s.park?.found[a] ?? 0) > 0 && !s.park!.homes.includes(a));

/** What the visitors pay and the animals eat, against a park with two in it. */
export const parkMult = (s: GameState) => housed(s) / 2;
export const parkMood = (s: GameState) => {
  const p = parkOf(s);
  return p && (p.workers ?? 0) > 0 && !p.fire && !p.strike && !p.flood ? PARK_MOOD * (s.park?.homes.length ?? 0) : 0;
};

/** The animal a party of this number meets, if any: a kind the town has not met first. Nobody brings one to a town too small for it. */
export function metAnimal(s: GameState, n: number, trek: boolean, th: number): AnimalId | null {
  if (th < PARK_TOWNHALL) return null;
  const f = s.park?.found ?? {}, none = ANIMAL_IDS.filter((a) => !f[a]), one = ANIMAL_IDS.filter((a) => (f[a] ?? 0) < PAIR_MAX), from = none.length ? none : one;
  if (!from.length || (rescued(s) > 0 && roll(s.seed, n, 4461) >= RESCUE_CHANCE[trek ? "trek" : "scouts"])) return null;
  // The gentler ones first, so the first homes are the cheap ones.
  return from[Math.floor(roll(s.seed, n, 4462) * Math.min(3, from.length))];
}
/** Bring one home. Mutates `s`. */
export function takeIn(s: GameState, a: AnimalId) {
  s.park ??= { found: {}, homes: [] };
  s.park.found[a] = Math.min(PAIR_MAX, (s.park.found[a] ?? 0) + 1);
}

export function penBlocker(s: GameState, a: AnimalId): string | null {
  const p = parkOf(s);
  if (!Object.hasOwn(ANIMALS, a)) return "No such animal";
  if (!p) return "Build an animal park first";
  if (!(s.park?.found[a] ?? 0)) return "Not rescued yet";
  if (s.park!.homes.includes(a)) return "It has a home";
  if (s.park!.homes.length >= pensAt(p.level)) return `No pen is free: raise the park to level ${2 * s.park!.homes.length - 1}`;
  return canAfford(s.resources, ANIMALS[a].cost) ? null : "Not enough materials";
}

export function buildPen(state: GameState, a: AnimalId, now: number): Result {
  const s = advance(state, now), why = penBlocker(s, a);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), x = ANIMALS[a];
  pay(next, x.cost);
  next.park!.homes.push(a);
  chronicle(next, now, `${x.names[0]} the ${x.name.toLowerCase()} moved into ${x.home} at the animal park.`);
  return { ok: true, state: next };
}
