// Town pets. In some seasons a stray turns up beside one of the buildings. Give
// it something to eat and it trusts you; then choose which family takes it in,
// and what it is called. From then on it goes about with somebody of that
// house, and once a season it digs something up. Pure but for resolvePets,
// which changes the state.

import { chronicle } from "./chronicle";
import { nameProblem, type Result } from "./commands";
import { BUILDINGS, isHome, isWay, type Resource, type ResourceBag } from "./config";
import { hash, householdOf } from "./families";
import { contentmentOf } from "./mood";
import { seasonAt } from "./seasons";
import { advance, analyze, type Building, type GameState } from "./sim";
import { gain } from "./wilds";

export const BREEDS = {
  dog_spot: { cat: false, name: "spotted terrier", names: ["Biscuit", "Domino", "Patch"], at: "is shivering" },
  cat_patch: { cat: true, name: "patchwork cat", names: ["Marmalade", "Quilt", "Button"], at: "is watching everybody" },
  dog_soot: { cat: false, name: "black shepherd dog", names: ["Soot", "Bramble", "Tar"], at: "is waiting for somebody who does not come" },
  cat_cream: { cat: true, name: "cream cat", names: ["Custard", "Barley", "Pearl"], at: "is complaining loudly" },
} as const;
export type Breed = keyof typeof BREEDS;
export const BREED_IDS = Object.keys(BREEDS) as Breed[];

export const PETS_TOWNHALL = 2, PETS_MAX = 6, HOMES_A_PET = 2;
/** How far into its season a stray turns up, and the kept ones dig. */
export const STRAY_AFTER_MS = 25 * 60_000, DIG_AFTER_MS = 70 * 60_000;
export const STRAY_CHANCE = 0.6, PET_MOOD = 3, MEAL = 10;

/** What a pet digs up: goods for every level of the Town Hall. */
export const DUG_UP: { text: string; bag: ResourceBag }[] = [
  { text: "a purse somebody lost years ago", bag: { coins: 60 } },
  { text: "an old horseshoe, and then five more", bag: { iron: 3 } },
  { text: "a jar of coins, buried and forgotten", bag: { coins: 90 } },
  { text: "a good straight beam from an older house", bag: { planks: 5 } },
  { text: "a carved stone with nobody's name on it", bag: { stone: 12 } },
  { text: "its own bone, from last month, and one silver spoon", bag: { coins: 45 } },
  { text: "a whole cheese. It would rather not discuss it", bag: { coins: 30, bread: 6 } },
];

export interface Stray { breed: Breed; /** The building it sits beside. */ at: number; since: number; until: number; fed?: boolean }
export interface KeptPet { breed: Breed; name: string; home: number; since: number; /** What it has dug up and is waiting to show. */ find?: number }
export interface TownPets { stray?: Stray; kept: KeptPet[]; met: number }

export const mealFor = (b: Breed): Resource => (BREEDS[b].cat ? "fish" : "bread");
const homes = (s: GameState) => s.buildings.filter((b) => isHome(b.type) && b.level >= 1);
/** Where a pet lives: its family's house, or another if that has been taken down. */
export const petHome = (s: GameState, p: KeptPet): Building | undefined => s.buildings.find((b) => b.id === p.home) ?? homes(s)[0];
export const petsAt = (s: GameState, home: number) => (s.pets?.kept ?? []).filter((p) => petHome(s, p)?.id === home);
const room = (s: GameState) => Math.min(PETS_MAX, Math.ceil(homes(s).length / HOMES_A_PET));

/** Three families that would have it: those without a pet first, and no two of the same name if that can be helped. */
export function takers(s: GameState): Building[] {
  const n = s.pets?.met ?? 0;
  const list = homes(s).sort((a, b) => petsAt(s, a.id).length - petsAt(s, b.id).length || hash(s.seed, a.id, n, 83) - hash(s.seed, b.id, n, 83));
  const names = list.map((b) => householdOf(s, b, 0).surname);
  return [...list.filter((_, i) => names.indexOf(names[i]) === i), ...list.filter((_, i) => names.indexOf(names[i]) !== i)].slice(0, 3);
}

/** When a stray may next turn up, or something be dug up. */
export function nextPets(s: GameState, t: number): number {
  if (s.challenge) return Infinity;
  const { startsAt, endsAt } = seasonAt(s, t);
  for (const x of [startsAt + STRAY_AFTER_MS, startsAt + DIG_AFTER_MS]) if (x > t) return x;
  return endsAt + STRAY_AFTER_MS;
}

export function resolvePets(s: GameState, t: number) {
  if (s.challenge) return;
  const { startsAt } = seasonAt(s, t), season = Math.floor(startsAt / 60_000);
  if (s.pets?.stray && t >= s.pets.stray.until) {
    chronicle(s, t, `The stray ${BREEDS[s.pets.stray.breed].cat ? "cat" : "dog"} has moved on.`);
    delete s.pets.stray;
  }
  if (t === startsAt + STRAY_AFTER_MS && !s.pets?.stray && (s.pets?.kept.length ?? 0) < room(s) && analyze(s).townhallLevel >= PETS_TOWNHALL) {
    const p = (s.pets ??= { kept: [], met: 0 });
    if (p.met && hash(s.seed, season, 81) >= STRAY_CHANCE) return;
    // Beside a building people pass: one with a road at its wall.
    const a = analyze(s), by = s.buildings.filter((b) => !isWay(b.type) && b.level >= 1 && b.type !== "townhall" && a.reports.get(b.id)?.connected).sort((x, y) => hash(s.seed, season, x.id, 82) - hash(s.seed, season, y.id, 82))[0];
    if (!by) return;
    const fresh = BREED_IDS.filter((b) => !p.kept.some((k) => k.breed === b)), from = fresh.length ? fresh : BREED_IDS;
    p.stray = { breed: from[Math.floor(hash(s.seed, season, 84) * from.length)], at: by.id, since: t, until: seasonAt(s, t).endsAt };
    p.met++;
  }
  if (t === startsAt + DIG_AFTER_MS) (s.pets?.kept ?? []).forEach((p, i) => { if (p.find === undefined && t > p.since) p.find = Math.floor(hash(s.seed, season, i, 85) * DUG_UP.length); });
}

const nobody: Result = { ok: false, error: "There is no stray about" };

export function feedStray(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now)), x = s.pets?.stray;
  if (!x) return nobody;
  if (x.fed) return { ok: false, error: "It has eaten" };
  const meal = mealFor(x.breed);
  if (s.resources[meal] < MEAL) return { ok: false, error: `It wants ${MEAL} ${meal}, and there is not enough` };
  s.resources[meal] -= MEAL;
  x.fed = true;
  return { ok: true, state: s };
}

export function adoptStray(state: GameState, home: number, name: string, now: number): Result {
  const s = structuredClone(advance(state, now)), x = s.pets?.stray;
  if (!s.pets || !x) return nobody;
  if (!x.fed) return { ok: false, error: "Give it something to eat first" };
  const b = homes(s).find((h) => h.id === home), called = name.trim().replace(/\s+/g, " "), why = nameProblem(called);
  if (!b) return { ok: false, error: "Nobody lives there" };
  if (why) return { ok: false, error: why };
  s.pets.kept.push({ breed: x.breed, name: called, home, since: now });
  delete s.pets.stray;
  s.contentment = Math.min(100, contentmentOf(s) + PET_MOOD);
  chronicle(s, now, `The ${householdOf(s, b, now).surname}s took in a stray, a ${BREEDS[x.breed].name}, and called it ${called}.`);
  return { ok: true, state: s };
}

/** What a pet has found is worth here. */
export function findBag(s: GameState, find: number): ResourceBag {
  const th = s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
  return Object.fromEntries(Object.entries(DUG_UP[find].bag).map(([r, n]) => [r, n * th]));
}

/** Go and see what it dug up. */
export function takeFind(state: GameState, i: number, now: number): Result {
  const s = structuredClone(advance(state, now)), p = s.pets?.kept[i];
  if (!p) return { ok: false, error: "No such pet" };
  if (p.find === undefined) return { ok: false, error: `${p.name} has nothing to show you` };
  gain(s, findBag(s, p.find), analyze(s).storage);
  chronicle(s, now, `${p.name}, the ${BREEDS[p.breed].name}, dug up ${DUG_UP[p.find].text}.`);
  delete p.find;
  return { ok: true, state: s };
}

/** What the notice says, or null when no pet wants anything. */
export function petNews(s: GameState): { icon: string; title: string } | null {
  const x = s.pets?.stray, p = s.pets?.kept.find((k) => k.find !== undefined);
  if (x) return { icon: BREEDS[x.breed].cat ? "🐈" : "🐕", title: `A stray ${BREEDS[x.breed].cat ? "cat" : "dog"} at the ${BUILDINGS[s.buildings.find((b) => b.id === x.at)?.type ?? "townhall"].name.toLowerCase()}` };
  return p ? { icon: "🦴", title: `${p.name} has dug something up` } : null;
}
