// The tavern's kitchen. Two or three of the goods in the larder go in the pot,
// and a dish comes out, or something the cat will not touch. A good dish is
// written in the cookbook for ever; the one on the menu does the town a small
// good turn for a day. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import type { BuildingType, Resource, ResourceBag } from "./config";
import { tavernLevel } from "./heroes";
import { advance, analyze, type Analysis, type GameState } from "./sim";
import type { Perk } from "./story";

export const LARDER = ["grain", "bread", "fish", "fruit", "honey", "cheese", "ale", "hops"] as const satisfies readonly Resource[];
export type Food = (typeof LARDER)[number];

export type DishId =
  | "toast" | "sandwich" | "honeycake" | "tart" | "chowder" | "alebread" | "mead" | "ploughman" | "porridge"
  | "fishpie" | "cider" | "gingerbread" | "cheesecake" | "rarebit" | "kedgeree" | "salad" | "feastpie";

const mood = (value: number): Perk => ({ kind: "mood", value }), out = (mult: number, ...types: BuildingType[]): Perk => ({ kind: "output", types, mult });
export const DISHES: Record<DishId, { name: string; of: Food[]; text: string; perk: Perk; good: string }> = {
  toast: { name: "Toasted cheese", of: ["bread", "cheese"], text: "It was always going to work. Somebody had to be first.", perk: mood(1), good: "+1 mood" },
  sandwich: { name: "Fisher's sandwich", of: ["bread", "fish"], text: "Made to be eaten in a boat with one hand.", perk: out(1.05, "fishery"), good: "Fisheries bring in 5% more" },
  honeycake: { name: "Honey cake", of: ["grain", "honey"], text: "Gone before it was cool.", perk: mood(2), good: "+2 mood" },
  tart: { name: "Fruit tart", of: ["fruit", "grain"], text: "The purple stains are permanent, and worth it.", perk: out(1.06, "orchard"), good: "Orchards bear 6% more" },
  chowder: { name: "River chowder", of: ["cheese", "fish"], text: "It sounds wrong. The bowl came back licked.", perk: out(1.05, "dairy", "sheepfarm"), good: "Dairies and sheep farms make 5% more" },
  alebread: { name: "Beer bread", of: ["ale", "grain"], text: "The baker is furious that he did not think of it.", perk: out(1.05, "brewery", "hopfarm"), good: "Breweries and hop farms make 5% more" },
  mead: { name: "Old mead", of: ["honey", "hops"], text: "Two cups, and everybody can sing.", perk: out(1.08, "apiary"), good: "Bee gardens make 8% more" },
  cider: { name: "Hedge cider", of: ["fruit", "hops"], text: "Sharp enough to shave with.", perk: mood(2), good: "+2 mood" },
  salad: { name: "Orchard salad", of: ["cheese", "fruit"], text: "The blacksmith asked where the rest of it was.", perk: out(1.05, "smithy", "glassworks"), good: "Smithies and glassworks make 5% more" },
  ploughman: { name: "Ploughman's lunch", of: ["bread", "cheese", "fruit"], text: "The same three things, in the right order, under a tree.", perk: out(1.05, "farm"), good: "Farms grow 5% more" },
  porridge: { name: "Harvest porridge", of: ["fruit", "grain", "honey"], text: "It stays with you until supper.", perk: out(1.05, "woodcutter", "sawmill"), good: "Woodcutters and sawmills make 5% more" },
  fishpie: { name: "Fish pie", of: ["cheese", "fish", "grain"], text: "With a fish on the lid, in case of doubt.", perk: out(1.05, "quarry", "mine"), good: "Quarries and mines dig 5% more" },
  gingerbread: { name: "Gingerbread people", of: ["ale", "grain", "honey"], text: "One of them looks like the steward. It was eaten first.", perk: out(1.06, "bakery"), good: "Bakeries make 6% more" },
  cheesecake: { name: "Midsummer cheesecake", of: ["cheese", "fruit", "honey"], text: "Conversation stopped in the whole room.", perk: mood(3), good: "+3 mood" },
  rarebit: { name: "Miller's rarebit", of: ["ale", "bread", "cheese"], text: "Toasted cheese, once it had come of age.", perk: out(1.06, "weaver", "printer"), good: "Weavers and printers make 6% more" },
  kedgeree: { name: "Harbour breakfast", of: ["fish", "grain", "hops"], text: "Sailors ask for it by whistling.", perk: out(1.06, "jeweller", "glassworks"), good: "Jewellers and glassworks make 6% more" },
  feastpie: { name: "The Mayor's pie", of: ["ale", "cheese", "grain"], text: "Three helpings each. Nobody spoke of work, and then everybody went and did it.", perk: { kind: "output", types: "all", mult: 1.03 }, good: "Every workplace makes 3% more" },
};
export const DISH_IDS = Object.keys(DISHES) as DishId[];

/** Of each thing in the pot, for one try. */
export const TRY = 4;
/** Of each thing, for each level of the Town Hall, to feed the room for a day. */
export const SERVE = 10;
export const MENU_MS = 24 * 3_600_000;

export interface Kitchen { book: DishId[]; /** What went wrong, so nobody need try it twice. */ tried: string[]; menu?: { dish: DishId; until: number } }

export const potKey = (pot: readonly string[]) => [...pot].sort().join("+");
const BY_KEY = new Map(DISH_IDS.map((d) => [potKey(DISHES[d].of), d]));
export const dishOf = (pot: readonly string[]): DishId | null => BY_KEY.get(potKey(pot)) ?? null;
export const ALL_POTS = LARDER.flatMap((a, i) => LARDER.slice(i + 1).flatMap((b, j) => [[a, b], ...LARDER.slice(i + j + 2).map((c) => [a, b, c])])) as Food[][];

const BAD = ["The cook has gone for a walk.", "It moved. We are nearly sure it moved.", "The cat looked at it, and then at us.", "It has been used to mend a boot.", "Nobody has finished a spoon of it.", "It is a colour, but not a food."];
/** What the cook says of a bad pot: how near it is to a good dish. */
export function cookSays(pot: readonly string[]): string {
  const has = (l: readonly string[]) => l.every((x) => pot.includes(x)), sets = DISH_IDS.map((d) => DISHES[d].of);
  if (pot.length === 2 && sets.some((of) => of.length === 3 && pot.every((x) => (of as string[]).includes(x)))) return "It wants one thing more. Leave these two in.";
  if (pot.length === 3 && sets.some((of) => of.length === 2 && has(of))) return "There is a good dish in there, and one thing spoiling it.";
  if (pot.length === 3 && sets.some((of) => of.length === 3 && of.filter((x) => pot.includes(x)).length === 2)) return "Nearly. Two of the three get on, and the third does not.";
  return BAD[[...potKey(pot)].reduce((n, c) => n + c.charCodeAt(0), 0) % BAD.length];
}

export const menuNow = (s: GameState, t: number): DishId | null => (s.kitchen?.menu && t < s.kitchen.menu.until ? s.kitchen.menu.dish : null);
export function menuMult(s: GameState, type: BuildingType, t: number): number {
  const d = menuNow(s, t), p = d && DISHES[d].perk;
  return p && p.kind === "output" && (p.types === "all" || p.types.includes(type)) ? p.mult : 1;
}
export const menuMood = (s: GameState, t: number) => { const d = menuNow(s, t), p = d && DISHES[d].perk; return p && p.kind === "mood" ? p.value : 0; };
/** When the day of a dish ends: what is made changes then. */
export const nextMenu = (s: GameState, t: number) => (s.kitchen?.menu && s.kitchen.menu.until > t ? s.kitchen.menu.until : Infinity);

const bagOf = (of: readonly Food[], n: number): ResourceBag => Object.fromEntries(of.map((r) => [r, n]));
export const serveCost = (d: DishId, a: Pick<Analysis, "townhallLevel">) => bagOf(DISHES[d].of, SERVE * Math.max(1, a.townhallLevel));
const SHUT = "The kitchen is shut: the tavern needs workers and a road to the Town Hall";

export function cookBlocker(s: GameState, a: Analysis, pot: readonly string[]): string | null {
  if (tavernLevel(s, a) < 1) return SHUT;
  if (pot.length < 2 || pot.length > 3 || new Set(pot).size !== pot.length || pot.some((x) => !(LARDER as readonly string[]).includes(x))) return "Two or three different things go in the pot";
  const short = (pot as Food[]).find((r) => s.resources[r] < TRY);
  return short ? `Not enough ${short}: it takes ${TRY}` : null;
}

export type Cooked = Result & { dish?: DishId | null; fresh?: boolean; says?: string };
export function cook(state: GameState, pot: string[], now: number): Cooked {
  const s = structuredClone(advance(state, now)), why = cookBlocker(s, analyze(s), pot);
  if (why) return { ok: false, error: why };
  for (const r of pot as Food[]) s.resources[r] -= TRY;
  const k = (s.kitchen ??= { book: [], tried: [] }), dish = dishOf(pot), key = potKey(pot);
  if (!dish) {
    if (!k.tried.includes(key)) k.tried.push(key);
    return { ok: true, state: s, dish, says: cookSays(pot) };
  }
  const fresh = !k.book.includes(dish);
  if (fresh) {
    k.book.push(dish);
    s.reputation = (s.reputation ?? 0) + 2;
    if (k.book.length === 1) chronicle(s, now, `The tavern's cook wrote the first page of a cookbook: ${DISHES[dish].name.toLowerCase()}.`);
    if (k.book.length === DISH_IDS.length) { chronicle(s, now, "The cookbook is full. Copies are asked for in three towns."); s.reputation += 20; }
  }
  return { ok: true, state: s, dish, fresh, says: DISHES[dish].text };
}

export function menuBlocker(s: GameState, a: Analysis, dish: DishId): string | null {
  if (tavernLevel(s, a) < 1) return SHUT;
  if (!s.kitchen?.book.includes(dish)) return "That is not in the cookbook";
  const short = Object.entries(serveCost(dish, a)).find(([r, n]) => s.resources[r as Resource] < n);
  return short ? `Not enough ${short[0]}: it takes ${short[1]}` : null;
}
/** Put a dish on the menu for a day, in place of the one there. */
export function serveDish(state: GameState, dish: DishId, now: number): Result {
  if (!Object.hasOwn(DISHES, dish)) return { ok: false, error: "No such dish" };
  const s = structuredClone(advance(state, now)), a = analyze(s), why = menuBlocker(s, a, dish);
  if (why) return { ok: false, error: why };
  for (const [r, n] of Object.entries(serveCost(dish, a))) s.resources[r as Resource] -= n;
  s.kitchen!.menu = { dish, until: now + MENU_MS };
  return { ok: true, state: s };
}

/** What the notice says, or null while the menu is full or the kitchen shut. */
export function kitchenNews(s: GameState, a: Analysis, now: number): { title: string; first: boolean } | null {
  if (tavernLevel(s, a) < 1 || menuNow(s, now)) return null;
  const first = !s.kitchen?.book.length;
  return { title: first ? "The cook wants to try something" : "Nothing on the tavern's menu", first };
}
