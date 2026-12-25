// Favours: up to three neighbours at a time ask for something small. A little
// bread for a christening, a flower bed by the door, a bunch of bluebells.
// They are named people from the town's own homes (families.ts), nobody is
// cross if you say no, and each household remembers who helped: three favours
// make them friends of the town for good. Pure.

import { BUILDINGS, ORDER_VALUE, RESOURCE_META, isHome, type BuildingType, type Resource, type ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { householdOf } from "./families";
import { FINDS, findsOf, type FindId } from "./finds";
import { gap, roll } from "./fire";
import type { GoalShow } from "./goals";
import { NEAR, suggestSpot } from "./guide";
import { seasonAt } from "./seasons";
import { advance, analyze, netRates, type Analysis, type Building, type GameState } from "./sim";
import { stewardThanks } from "./steward";
import { makerOf } from "./story";

export const FAVOURS_TOWNHALL = 3;
export const FAVOUR_SLOTS = 3;
/** The next one knocks this long after a favour is done, or refused. */
export const FAVOUR_WAIT_MS = 20 * 60_000;
/** Favours that make a household friends of the town. */
export const FRIEND_AT = 3;
export const HEARTS_MAX = 5;
/** Mood per household of friends, and the most they add together. */
export const FRIEND_MOOD = 1, FRIEND_MOOD_CAP = 5;
export interface Favour {
  n: number;
  /** The home that asks, and who in it. */
  home: number;
  name: string;
  surname: string;
  kind: "goods" | "near" | "find";
  /** Which of the lines for that good, building or find. */
  line: number;
  good?: Resource;
  amount?: number;
  type?: BuildingType;
  find?: FindId;
}
export interface FavourSlot { favour: Favour | null; readyAt: number }
export interface Favours {
  slots: FavourSlot[];
  seq: number;
  done: number;
  /** Favours done for each home, by its id. */
  hearts: Record<number, number>;
}

const GOODS: Partial<Record<Resource, { base: number; says: string[] }>> = {
  bread: { base: 15, says: ["My sister's baby is to be named on Sunday, and I have promised forty people a slice.", "I burned the whole batch. All of it. Please do not tell my mother."] },
  fish: { base: 15, says: ["The cat has had kittens. Seven. She is eating for the street.", "It is my turn to cook for the choir, and they sing better on fish."] },
  wood: { base: 25, says: ["Our stove goes out at midnight and I wake up at one minute past.", "I am building a boat in the shed. Yes, it will fit through the door. Probably."] },
  planks: { base: 12, says: ["The third stair is gone. Everybody in the house knows. Visitors do not.", "The children want a tree house. I want the children up a tree."] },
  stone: { base: 20, says: ["The garden wall fell down in the night, and the neighbour's goat came to look.", "I would like a doorstep. A proper one, to sit on in the evening."] },
  grain: { base: 25, says: ["My hens have stopped laying. I think they are on strike.", "A little seed for the birds. They were here first, my father always said."] },
  wool: { base: 10, says: ["I am knitting for a grandchild I have not met yet, and I have run out at one sleeve."] },
  cloth: { base: 5, says: ["The wedding dress was my mother's, and the moths have been to it first."] },
  ale: { base: 6, says: ["Three friends are coming to help me move a wardrobe. You see the difficulty."] },
  honey: { base: 6, says: ["A sore throat, and the solo on Saturday."] },
  fruit: { base: 10, says: ["I have entered the pie contest again. This year I shall use fruit."] },
  cheese: { base: 6, says: ["There is a mouse. I have decided to make a friend of it."] },
  tools: { base: 3, says: ["My father's hammer has had two new heads and three new handles, and now it needs both."] },
  glass: { base: 4, says: ["A ball came through the window. My own ball, but still."] },
  books: { base: 2, says: ["I have read the almanac four times, and I know how it ends."] },
};
const NEARBY: Partial<Record<BuildingType, string[]>> = {
  flowerbed: ["I can see a wall, a road and another wall. A few flowers by the door would be something to look at."],
  garden: ["The children play in the road. A bit of garden near the house, and I could hear myself think."],
  well: ["I carry water past eleven houses. I have counted. A well nearer home would save my back."],
  fountain: ["When I was small there was a fountain in our street. I should like to hear one again."],
  statue: ["We have nobody to meet by. In other towns people say: meet me by the statue."],
};
const LOOKING: string[] = ["You will think it silly, but I would so like {it}. They were my mother's favourite.", "The little one is ill in bed and has asked for one thing only: {it}."];

export const favoursOpen = (s: GameState, th: number) => !s.challenge && th >= FAVOURS_TOWNHALL;
export const heartsOf = (s: GameState, home: number) => s.favours?.hearts[home] ?? 0;
/** Homes still standing whose people are friends of the town. */
export const friendsOf = (s: GameState): Building[] => (s.favours ? s.buildings.filter((b) => heartsOf(s, b.id) >= FRIEND_AT && isHome(b.type)) : []);
export const friendsMood = (s: GameState) => (s.favours?.done ? Math.min(FRIEND_MOOD_CAP, FRIEND_MOOD * friendsOf(s).length) : 0);

const asks = (s: GameState) => s.buildings.filter((b) => isHome(b.type) && b.type !== "townhall" && b.level >= 1);
const standsNear = (s: GameState, home: Building, t: BuildingType) =>
  s.buildings.some((b) => b.type === t && b.level >= 1 && gap(b, home) < NEAR);

function ask(s: GameState, a: Analysis, now: number): Favour | null {
  const f = s.favours!, n = f.seq++, r = (k: number) => roll(s.seed, n, 740 + k), th = a.townhallLevel;
  const busy = new Set(f.slots.map((x) => x.favour?.home));
  const free = asks(s).filter((b) => !busy.has(b.id));
  if (!free.length) return null;
  // Half the time somebody you have helped before, until they are friends.
  const known = free.filter((b) => heartsOf(s, b.id) > 0 && heartsOf(s, b.id) < FRIEND_AT), from = known.length && r(0) < 0.5 ? known : free;
  const home = from[Math.floor(r(1) * from.length)], fam = householdOf(s, home, now);
  const grown = fam.members.filter((m) => m.stage !== "child"), who = (grown.length ? grown : fam.members)[Math.floor(r(2) * (grown.length || fam.members.length))];
  if (!who) return null;
  const base = { n, home: home.id, name: who.name, surname: fam.surname }, line = (l: unknown[]) => Math.floor(r(3) * l.length);
  const taken = new Set(f.slots.map((x) => x.favour?.kind));
  // Something in the baskets of the season, if nobody else is asking for one.
  const looking = findsOf(seasonAt(s, now).season).filter((x) => (s.finds?.total[x] ?? 0) >= 1);
  if (looking.length && !taken.has("find") && r(4) < 0.35) return { ...base, kind: "find", find: looking[Math.floor(r(5) * looking.length)], line: line(LOOKING) };
  const near = (Object.keys(NEARBY) as BuildingType[]).filter((t) => BUILDINGS[t].unlockAt <= th && !standsNear(s, home, t));
  if (near.length && !taken.has("near") && r(4) > 0.7) {
    // Only what there is still room for beside their home.
    const k = Math.floor(r(5) * near.length), type = [...near.slice(k), ...near.slice(0, k)].find((t) => suggestSpot(s, t, home.id));
    if (type) return { ...base, kind: "near", type, line: line(NEARBY[type]!) };
  }
  // Goods the town makes, or has plenty of.
  const net = netRates(s, a), amountOf = (g: Resource) => Math.round(GOODS[g]!.base * (1 + 0.35 * (th - 1)));
  const goods = (Object.keys(GOODS) as Resource[]).filter((g) => !f.slots.some((x) => x.favour?.good === g) && (net[g] > 1 || s.resources[g] >= 2 * amountOf(g)));
  const good = goods[Math.floor(r(5) * goods.length)] ?? "wood";
  return { ...base, kind: "goods", good, amount: amountOf(good), line: line(GOODS[good]!.says) };
}

/** Keep the three places filled as their time comes. Called at the end of advance(). Mutates `s`. */
export function resolveFavours(s: GameState, now: number) {
  const th = s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
  if (!favoursOpen(s, th)) return;
  s.favours ??= { slots: Array.from({ length: FAVOUR_SLOTS }, () => ({ favour: null, readyAt: now })), seq: 0, done: 0, hearts: {} };
  let a: Analysis | null = null;
  for (const slot of s.favours.slots) {
    // Their home was pulled down: they have other things on their mind.
    if (slot.favour && !s.buildings.some((b) => b.id === slot.favour!.home)) { slot.favour = null; slot.readyAt = now + FAVOUR_WAIT_MS; }
    if (slot.favour || slot.readyAt > now) continue;
    slot.favour = ask(s, (a ??= analyze(s)), now);
    if (!slot.favour) slot.readyAt = now + FAVOUR_WAIT_MS;
  }
}

/** Whether the favour could be done this moment. */
export function favourMet(s: GameState, f: Favour): boolean {
  if (f.kind === "goods") return s.resources[f.good!] >= f.amount!;
  if (f.kind === "find") return (s.finds?.have[f.find!] ?? 0) >= 1;
  const home = s.buildings.find((b) => b.id === f.home);
  return !!home && standsNear(s, home, f.type!);
}
export const favoursReady = (s: GameState) => (s.favours?.slots ?? []).filter((x) => x.favour && favourMet(s, x.favour)).length;

/** Coins they press into your hand: more from friends. */
export function favourCoins(s: GameState, f: Favour, th: number) {
  const worth = f.kind === "goods" ? f.amount! * (ORDER_VALUE[f.good!] ?? 1) * 1.3 : f.kind === "near" ? (BUILDINGS[f.type!].cost.coins ?? 0) * 1.2 + 15 * th : 25 * th;
  return Math.round((worth + 10 * th) * (heartsOf(s, f.home) >= FRIEND_AT ? 1.25 : 1) * stewardThanks(s));
}

export interface FavourText { says: string; task: string; past?: string; show?: GoalShow; label?: string; cost?: ResourceBag }
export function favourText(s: GameState, a: Analysis, f: Favour): FavourText {
  const h = heartsOf(s, f.home), met = favourMet(s, f);
  const past = h >= FRIEND_AT ? "Friends of the town" : h > 0 ? `You have helped the ${f.surname}s ${h === 1 ? "once" : "twice"} before` : undefined;
  if (f.kind === "goods") {
    const m = met ? null : makerOf(s, a, f.good!);
    return { says: GOODS[f.good!]!.says[f.line] ?? "", task: `Give ${f.amount} ${RESOURCE_META[f.good!].label.toLowerCase()}`, past, cost: { [f.good!]: f.amount }, ...(m ?? {}) };
  }
  if (f.kind === "find") return { says: LOOKING[f.line].replace("{it}", FINDS[f.find!].one), task: `Give ${FINDS[f.find!].one}`, past, ...(met ? {} : { show: { panel: "finds" }, label: "Where to look" }) };
  const nm = BUILDINGS[f.type!].name.toLowerCase();
  return { says: NEARBY[f.type!]![f.line] ?? "", task: `Have a ${nm} within ${NEAR} tiles of their home`, past, ...(met ? {} : { show: { build: f.type!, near: f.home }, label: `Place a ${nm}`, cost: BUILDINGS[f.type!].cost }) };
}

export function doFavour(state: GameState, slot: number, now: number): Result & { friends?: boolean } {
  const s = advance(state, now), f = s.favours?.slots[slot]?.favour;
  if (!f) return { ok: false, error: "Nobody is asking" };
  if (!favourMet(s, f)) return { ok: false, error: f.kind === "near" ? "It does not stand near their home yet" : "You do not have it yet" };
  const next = structuredClone(s), v = next.favours!;
  if (f.kind === "goods") next.resources[f.good!] -= f.amount!;
  if (f.kind === "find") next.finds!.have[f.find!] = next.finds!.have[f.find!]! - 1;
  next.resources.coins += favourCoins(s, f, analyze(s).townhallLevel);
  v.done++;
  const h = Math.min(HEARTS_MAX, (v.hearts[f.home] ?? 0) + 1), friends = h === FRIEND_AT && (v.hearts[f.home] ?? 0) < FRIEND_AT;
  v.hearts[f.home] = h;
  if (friends) chronicle(next, now, `The ${f.surname} household counts the town among its friends.`);
  v.slots[slot] = { favour: null, readyAt: now + FAVOUR_WAIT_MS };
  return { ok: true, state: next, friends };
}

/** "Not today." Nobody minds. */
export function refuseFavour(state: GameState, slot: number, now: number): Result {
  const s = advance(state, now);
  if (!s.favours?.slots[slot]?.favour) return { ok: false, error: "Nobody is asking" };
  const next = structuredClone(s);
  next.favours!.slots[slot] = { favour: null, readyAt: now + FAVOUR_WAIT_MS };
  return { ok: true, state: next };
}
