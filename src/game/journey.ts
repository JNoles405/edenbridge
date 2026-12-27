// The river journey: the town's old boat goes upriver, past four places to the
// far end of one of three rivers, and brings back something no builder can
// make: a lily as wide as a cartwheel, a tortoise with a garden on its back.
// The boat ties up at each place until the mayor has said what to do, so a
// journey takes a day or a week, as the player likes, and nothing is lost by
// waiting. Every choice says what it costs and what the risk is. What comes
// home can stand anywhere in town as an ornament (looks.ts). Pure, and nothing
// here happens in advance(): each step is settled by the player's own choice.

import type { ResourceBag, Resource } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, pay, type Result } from "./commands";
import { roll } from "./fire";
import { advance, type GameState } from "./sim";
import { seasonAt } from "./seasons";

const HOUR = 3_600_000;
export const JOURNEY_TOWNHALL = 4;
/** How long the boat is under way between two places, and again on the way home (the current helps). */
export const LEG_MS = 4 * HOUR;
/** Places on the way to the far end, and the knocks a hull can take. */
export const STOPS = 4, HULL = 3;
/** The chance of a marvel at the far end, by the signs found on the way. */
export const FIND_CHANCE = [0.25, 0.5, 0.75, 1];

export type MarvelId = "lily" | "heron" | "pipes" | "otters" | "pine" | "ram" | "crystal" | "cascade" | "moonflower" | "tortoise" | "moongate" | "dragon";
export type RiverId = "reeds" | "gorge" | "mists";
export const MARVELS: Record<MarvelId, { name: string; text: string }> = {
  lily: { name: "Blue river lily", text: "As wide as a cartwheel. It closes when it rains." },
  heron: { name: "Tame herons", text: "They stand in the pool and disapprove of everybody equally." },
  pipes: { name: "Singing pipes", text: "They hum when the wind is up. The baker says it is a tune." },
  otters: { name: "Three otters", text: "They took a liking to the boat. Nobody was asked." },
  pine: { name: "Cloud pine", text: "Two hundred years old, and as tall as a child." },
  ram: { name: "Stone ram", text: "It looked down on the gorge for longer than anybody has kept count." },
  crystal: { name: "Falls crystal", text: "From behind the water. It keeps a little of the light." },
  cascade: { name: "Little cascade", text: "It runs by itself, and nobody has found out how." },
  moonflower: { name: "Moonflowers", text: "They open at dusk, all at once, as if somebody had called." },
  tortoise: { name: "Garden tortoise", text: "It has a garden on its back. Nobody took it: it followed." },
  moongate: { name: "Moon gate", text: "Walk through it with a wish, but not too greedy a one." },
  dragon: { name: "Dragon prow", text: "The lake people gave it with both hands, so it was taken with both hands." },
};
export const MARVEL_IDS = Object.keys(MARVELS) as MarvelId[];
export const RIVERS: Record<RiverId, { name: string; text: string; end: string; there: string; unlockAt: number; marvels: MarvelId[] }> = {
  reeds: { name: "The Reedwater", text: "Slow and green, with something singing in the reeds.", end: "The heron island", there: "The reeds open, and there is an island nobody drew on the map.", unlockAt: 4, marvels: ["lily", "heron", "pipes", "otters"] },
  gorge: { name: "The Ram Gorge", text: "Fast water between high walls, up to the falls.", end: "The falls", there: "The gorge ends in a wall of water, with something shining behind it.", unlockAt: 5, marvels: ["pine", "ram", "crystal", "cascade"] },
  mists: { name: "The Mistwater", text: "Nobody has come back from it with the same story.", end: "The lake temple", there: "The mist lifts off a lake, and every window on the island is lit.", unlockAt: 6, marvels: ["moonflower", "tortoise", "moongate", "dragon"] },
};
export const RIVER_IDS = Object.keys(RIVERS) as RiverId[];
/** The picture of a river's far end. */
export const RIVER_END: Record<RiverId, string> = { reeds: "heronry", gorge: "falls", mists: "temple" };

/** What a choice does. Goods and coins are for each level of the Town Hall. */
interface Effect { signs?: number; hull?: number; hours?: number; bag?: ResourceBag; says: string }
interface Option { label: string; /** Paid on the spot, for each Town Hall level. */ cost?: ResourceBag; /** The chance that it goes wrong. */ risk?: number; good: Effect; bad?: Effect }
export type StopId = "rapids" | "village" | "toll" | "fog" | "shrine" | "wreck" | "garden";
export const STOP: Record<StopId, { name: string; text: string; options: Option[] }> = {
  rapids: {
    name: "White water", text: "The river drops between black rocks. There are fresh tracks along the bank.",
    options: [
      { label: "Pole straight up it", risk: 0.35, good: { signs: 1, says: "Up and through, wet to the hats. From the top they could see where the tracks led." }, bad: { hull: -1, says: "A rock the size of a cow had the last word. The boat took a knock." } },
      { label: "Carry the boat round", good: { hours: 3, says: "It took half the day and all the bad language they had, but the boat has not a scratch." } },
    ],
  },
  village: {
    name: "Houses on stilts", text: "People wave from the platforms. Somebody is already selling breakfast.",
    options: [
      { label: "Buy a round and ask the way", cost: { coins: 90 }, good: { signs: 1, says: "Everybody knew the way, and no two agreed. Between them, though, it was plain enough." } },
      { label: "Stay and mend the boat", good: { hull: 1, hours: 2, says: "The boat is caulked and sound, and the crew has been fed four times." } },
      { label: "Wave, and go on", good: { hours: -1, says: "They waved until the bend. The crew is hungry, but the boat has made good time." } },
    ],
  },
  toll: {
    name: "The toll chain", text: "A chain hangs across the river, and the keeper holds out a hand.",
    options: [
      { label: "Pay, and ask what is upriver", cost: { coins: 110 }, good: { signs: 1, says: "For that money the keeper talked for an hour, and some of it was useful." } },
      { label: "Slip under it at night", risk: 0.4, good: { bag: { coins: 60 }, says: "Under the chain with a finger to spare, and somebody's dropped purse on the rock beside it." }, bad: { hull: -1, says: "The chain caught the mast, the keeper woke, and the rock did the rest. The boat took a knock." } },
      { label: "Wait for market day", good: { hours: 4, says: "On market day everybody goes through for nothing. The keeper sulked." } },
    ],
  },
  fog: {
    name: "Fog", text: "The banks have gone. Somewhere ahead there is one small light.",
    options: [
      { label: "Follow the light", risk: 0.4, good: { signs: 1, says: "An old woman with a lantern, fishing. She pointed with her chin, and she was right." }, bad: { hull: -1, says: "The light was on a post, and the post was on a rock. The boat took a knock." } },
      { label: "Drop anchor and wait", good: { hours: 3, says: "By noon there were banks again, and a river between them." } },
    ],
  },
  shrine: {
    name: "Three stone faces", text: "They look at the water. The step below them is worn by a great many knees.",
    options: [
      { label: "Leave bread on the step", cost: { bread: 15 }, good: { signs: 1, says: "In the morning the bread was gone, and three pebbles on the step pointed upriver." } },
      { label: "Look behind the faces", risk: 0.35, good: { bag: { coins: 170 }, says: "A pot of old coins, and a note saying ‘not yours either’." }, bad: { signs: -1, says: "Only bats. It felt like a poor thing to have done, and the river has been sullen since." } },
      { label: "Bow, and go on", good: { hours: -1, says: "They bowed. The wind came round behind them." } },
    ],
  },
  wreck: {
    name: "A wreck on the rocks", text: "Another boat, which did not turn back in time. Her sail still moves.",
    options: [
      { label: "Climb aboard", risk: 0.3, good: { bag: { planks: 14, coins: 80 }, says: "Good planks, a chest that opened, and a cat that would not come." }, bad: { hull: -1, says: "She slid off the rocks while they were looking, and leaned on their own boat as she went." } },
      { label: "Look for her crew", good: { signs: 1, hours: 3, says: "Two of them, on the far bank, quite well, and very ready to talk about what they had seen." } },
      { label: "Take timber and mend", good: { hull: 1, says: "She will not miss a few boards. The boat is the better for them." } },
    ],
  },
  garden: {
    name: "The flowering bank", text: "Everything here has gone to flower at once. Even the oars smell of it.",
    options: [
      { label: "See where the seeds came from", good: { signs: 1, hours: 2, says: "Downstream, on the water, from one place. It is not far now." } },
      { label: "Pick what will sell", good: { bag: { coins: 100, honey: 4 }, says: "The boat looks like a wedding, and there was honey in the hollow tree." } },
      { label: "Lie in the grass", good: { hull: 1, hours: 2, says: "They lay in the grass, and one of them did the seams while the rest slept." } },
    ],
  },
};
export const STOP_IDS = Object.keys(STOP) as StopId[];

export interface JourneyRun {
  n: number; river: RiverId; stops: StopId[];
  /** Places settled so far; at STOPS the next one is the far end. */
  step: number;
  /** When the boat left the last place, and when it is at the next. */
  left: number; at: number;
  hull: number; signs: number; bag: ResourceBag;
  /** What the last choice led to, and whether it went well. */
  told?: string; well?: boolean;
  /** At the far end: what there is to choose between (an empty list is nothing at all). */
  offer?: MarvelId[];
  /** Homeward bound, with what was found, or sent back by a broken hull. */
  home?: "found" | "bare" | "broken"; got?: MarvelId;
}
export interface Upriver {
  /** Journeys made. */
  n: number;
  /** Marvels brought home, in that order. */
  found: MarvelId[];
  /** The one the next ornament built will be. */
  fresh?: MarvelId;
  /** Signs carried over from a journey that found nothing: they know the river now. */
  knows?: Partial<Record<RiverId, number>>;
  run?: JourneyRun;
}

const townhall = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
export const marvelsFound = (s: GameState): MarvelId[] => s.upriver?.found ?? [];
export const stillThere = (s: GameState, river: RiverId) => RIVERS[river].marvels.filter((c) => !marvelsFound(s).includes(c));
const times = (bag: ResourceBag, k: number): ResourceBag => Object.fromEntries(Object.entries(bag).map(([r, v]) => [r, v * k]));
export const journeyCost = (s: GameState): ResourceBag => times({ coins: 150, bread: 15, planks: 6 }, townhall(s));
/** What the journey itself is worth: the crew sells what it picked up on the way. */
export const JOURNEY_PAY = 220;
export const findChance = (signs: number) => FIND_CHANCE[Math.max(0, Math.min(FIND_CHANCE.length - 1, signs))];
/** The chance as the boat stands now. Until the first marvel is home, something is always found. */
export const endChance = (s: GameState) => (marvelsFound(s).length ? findChance(s.upriver?.run?.signs ?? 0) : 1);

export function journeyBlocker(s: GameState, river: RiverId, now: number): string | null {
  const r = Object.hasOwn(RIVERS, river) ? RIVERS[river] : undefined, th = townhall(s);
  if (!r) return "No such river";
  if (th < JOURNEY_TOWNHALL) return `Needs Town Hall level ${JOURNEY_TOWNHALL}`;
  if (th < r.unlockAt) return `Opens at Town Hall level ${r.unlockAt}`;
  if (s.upriver?.run) return "The boat is upriver";
  if (seasonAt(s, now).season === "winter") return "The river is frozen until spring";
  if (!canAfford(s.resources, journeyCost(s))) return "Not enough supplies";
  return null;
}

export function startJourney(state: GameState, river: RiverId, now: number): Result {
  const s = advance(state, now), why = journeyBlocker(s, river, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), up = (next.upriver ??= { n: 0, found: [] }), n = ++up.n;
  pay(next, journeyCost(s));
  // Four different places, in an order of the river's own.
  const stops = [...STOP_IDS].sort((a, b) => roll(s.seed, n * 8 + STOP_IDS.indexOf(a), 1201) - roll(s.seed, n * 8 + STOP_IDS.indexOf(b), 1201)).slice(0, STOPS);
  up.run = { n, river, stops, step: 0, left: now, at: now + LEG_MS, hull: HULL, signs: up.knows?.[river] ?? 0, bag: {} };
  if (n === 1) chronicle(next, now, `The old boat was painted red, given a new sail, and sent up ${RIVERS[river].name.replace(/^The /, "the ")} to see what is there.`);
  return { ok: true, state: next };
}

export interface JourneyChoice { label: string; cost: ResourceBag; /** A word on what it does, and the chance that it goes wrong. */ gains: string; risk: number; harm: string; why: string | null }
const hours = (h: number) => `${Math.abs(h)} ${Math.abs(h) === 1 ? "hour" : "hours"}`;
const plain = (e: Effect, th: number) => [
  ...(e.signs ? [e.signs > 0 ? "a sign of the way" : "one sign lost"] : []),
  ...(e.hull ? [e.hull > 0 ? "one knock mended" : "the boat takes a knock"] : []),
  ...Object.entries(e.bag ?? {}).map(([r, v]) => `${v * th} ${r}`),
  ...(e.hours ? [e.hours > 0 ? `${hours(e.hours)} longer` : `${hours(e.hours)} quicker`] : []),
].join(", ") || "nothing lost";
/** What can be done where the boat is tied up. Empty while it is under way, and at the far end. */
export function journeyChoices(s: GameState, now: number): JourneyChoice[] {
  const r = s.upriver?.run, th = townhall(s);
  if (!r || r.home || r.offer || r.step >= STOPS || now < r.at) return [];
  return STOP[r.stops[r.step]].options.map((o) => {
    const cost = times(o.cost ?? {}, th);
    return { label: o.label, cost, gains: plain(o.good, th), risk: o.risk ?? 0, harm: o.bad ? plain(o.bad, th) : "", why: canAfford(s.resources, cost) ? null : "Not enough in the stores" };
  });
}

/** Say what to do at the place the boat is tied up. */
export function chooseJourney(state: GameState, pick: number, now: number): Result {
  const s = advance(state, now), r0 = s.upriver?.run;
  if (!r0 || r0.home) return { ok: false, error: "The boat is not waiting for you" };
  if (now < r0.at) return { ok: false, error: "The boat is still under way" };
  const c = journeyChoices(s, now)[pick];
  if (!c) return { ok: false, error: "No such choice" };
  if (c.why) return { ok: false, error: c.why };
  const o = STOP[r0.stops[r0.step]].options[pick], next = structuredClone(s), r = next.upriver!.run!, th = townhall(s);
  pay(next, c.cost);
  const bad = !!o.bad && roll(s.seed, r.n * 8 + r.step, 1202) < (o.risk ?? 0), e = bad ? o.bad! : o.good;
  r.signs = Math.max(0, r.signs + (e.signs ?? 0));
  r.hull = Math.min(HULL, r.hull + (e.hull ?? 0));
  for (const [g, v] of Object.entries(e.bag ?? {}) as [Resource, number][]) r.bag[g] = (r.bag[g] ?? 0) + v * th;
  r.told = e.says;
  r.well = !bad;
  r.step++;
  r.left = now;
  r.at = now + LEG_MS + (e.hours ?? 0) * HOUR;
  if (r.hull <= 0) { r.home = "broken"; r.at = now + LEG_MS; r.told = `${e.says} It was one too many: they patched it with a tablecloth and turned for home.`; }
  return { ok: true, state: next };
}

/** Go ashore at the far end, and see whether there is anything there. */
export function searchEnd(state: GameState, now: number): Result {
  const s = advance(state, now), r0 = s.upriver?.run;
  if (!r0 || r0.home || r0.offer || r0.step < STOPS || now < r0.at) return { ok: false, error: "The boat is not there yet" };
  const next = structuredClone(s), up = next.upriver!, r = up.run!, there = stillThere(s, r.river);
  // The very first journey always finds something. Two to choose between, while there are two.
  const luck = roll(s.seed, r.n, 1203) < endChance(s);
  if (luck && there.length) {
    const first = Math.floor(roll(s.seed, r.n, 1204) * there.length);
    r.offer = there.length > 1 ? [there[first], there[(first + 1) % there.length]] : there;
    delete up.knows?.[r.river];
  } else {
    r.offer = [];
    if (there.length) (up.knows ??= {})[r.river] = Math.min(FIND_CHANCE.length - 1, (up.knows?.[r.river] ?? 0) + 1);
  }
  return { ok: true, state: next };
}

/** Load what was chosen, and turn for home. */
export function headHome(state: GameState, pick: MarvelId | null, now: number): Result {
  const s = advance(state, now), r0 = s.upriver?.run;
  if (!r0?.offer || r0.home) return { ok: false, error: "The boat is not at the end of the river" };
  if (r0.offer.length ? !pick || !r0.offer.includes(pick) : pick) return { ok: false, error: "Choose one of the two to bring home" };
  const next = structuredClone(s), r = next.upriver!.run!;
  r.home = pick ? "found" : "bare";
  if (pick) r.got = pick;
  r.left = now;
  r.at = now + LEG_MS;
  return { ok: true, state: next };
}

/** What will be carried up from the quay when the boat is home. */
export function journeyLoad(s: GameState): ResourceBag {
  const r = s.upriver?.run;
  if (!r) return {};
  const bag = { ...r.bag };
  // A broken boat loses half of what was in it, and never got to the end.
  if (r.home === "broken") for (const g of Object.keys(bag) as Resource[]) bag[g] = Math.floor(bag[g]! / 2);
  else bag.coins = (bag.coins ?? 0) + JOURNEY_PAY * townhall(s) * (r.home === "bare" ? 2 : 1);
  return bag;
}
export const WHOLE_RIVER = { coins: 400, reputation: 5 };

/** Meet the boat at the quay. */
export function welcomeBoat(state: GameState, now: number): Result {
  const s = advance(state, now), r = s.upriver?.run;
  if (!r?.home) return { ok: false, error: "The boat is upriver" };
  if (now < r.at) return { ok: false, error: "The boat is not home yet" };
  const next = structuredClone(s), up = next.upriver!, name = RIVERS[r.river].name.replace(/^The /, "the ");
  for (const [g, v] of Object.entries(journeyLoad(s)) as [Resource, number][]) next.resources[g] += v;
  delete up.run;
  next.reputation = (next.reputation ?? 0) + (r.home === "broken" ? 0 : 1);
  if (r.got && !up.found.includes(r.got)) {
    up.found.push(r.got);
    up.fresh = r.got;
    if (next.sale) delete next.sale.fresh;
    chronicle(next, now, `The boat came home down ${name} with something nobody here had seen before: ${MARVELS[r.got].name.toLowerCase()}.`);
    if (!stillThere(next, r.river).length) {
      next.resources.coins += WHOLE_RIVER.coins * townhall(s);
      next.reputation += WHOLE_RIVER.reputation;
      chronicle(next, now, `There is nothing left to find on ${name}: all four of its marvels have come to town.`);
    }
  }
  return { ok: true, state: next };
}

/** What the boat is waiting for, if anything. */
export function journeyAsks(s: GameState, now: number): "choice" | "end" | "load" | "home" | null {
  const r = s.upriver?.run;
  if (!r || now < r.at) return null;
  return r.home ? "home" : r.offer ? "load" : r.step >= STOPS ? "end" : "choice";
}
