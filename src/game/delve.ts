// The old mine: a party of three goes down floor by floor, by lamplight. Each
// tunnel burns a lamp, each room offers two or three things to do with their
// price and odds written on them, and the way home burns a lamp for every
// floor. What is down there is settled by the seed and the trip's number, so
// opening an old save changes nothing. Pure.

import { findPiece } from "./treasure";
import { chronicle } from "./chronicle";
import type { Resource, ResourceBag } from "./config";
import type { Result } from "./commands";
import { dayOf } from "./daily";
import { roll } from "./fire";
import { addRelic, hasRelic, relicsOf } from "./relics";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export type DelveLead = "digger" | "lamps" | "scout";
export const DELVE_LEADS: Record<DelveLead, { name: string; icon: string; text: string }> = {
  digger: { name: "The digger", icon: "⛏️", text: "Digging brings half as much again" },
  lamps: { name: "The lamplighter", icon: "🏮", text: "Four more lamps to start with" },
  scout: { name: "The listener", icon: "👂", text: "Always knows what waits in a tunnel" },
};
export type DelveRoom = "seam" | "gems" | "hoard" | "fall" | "troll" | "mole" | "bats" | "glow" | "pool" | "crab" | "store" | "hall" | "stair";
/** What is seen or heard at the mouth of the tunnel, and what the room is called inside. */
export const DELVE_ROOMS: Record<DelveRoom, { icon: string; sign: string; name: string; text: string }> = {
  seam: { icon: "✨", sign: "A glitter in the rock", name: "A golden seam", text: "Nobody finished this one. The scaffold still stands." },
  gems: { icon: "💎", sign: "A violet shimmer", name: "The crystal hollow", text: "Every lamp becomes a hundred lamps." },
  hoard: { icon: "🧰", sign: "A creaking hinge", name: "The paymaster's room", text: "A locked chest, and nobody left to be paid." },
  fall: { icon: "🔔", sign: "A faint tapping", name: "A fall of rock", text: "Tap, tap. Somebody is behind it." },
  troll: { icon: "💤", sign: "Something is snoring", name: "The troll's bed", text: "Stone all through, and fast asleep on something shiny." },
  mole: { icon: "🐾", sign: "Scratching, close by", name: "The great mole", text: "The size of a barrel, and cross about the light." },
  bats: { icon: "🦇", sign: "A rustle overhead", name: "The bat roost", text: "Hundreds, and all of them awake now." },
  glow: { icon: "💚", sign: "A soft green light", name: "A glow-worm", text: "It looks at the lamps, and then at you, and glows brighter." },
  pool: { icon: "💧", sign: "Dripping water", name: "The flooded gallery", text: "Something glints at the bottom. The planks look older than the mayor." },
  crab: { icon: "🦀", sign: "A clack-clack, and water", name: "The crab's pool", text: "The pool has an owner, and the owner has claws." },
  store: { icon: "🛢️", sign: "A smell of lamp oil", name: "The old crew's store", text: "Oil, blankets and a table laid for four." },
  hall: { icon: "🏛️", sign: "An echo, far too big", name: "The carved hall", text: "No miner dug this. The king on the plinth has no eyes, and still." },
  stair: { icon: "🪜", sign: "Cold air from below", name: "The way down", text: "The windlass still turns. Deeper is richer, and deeper is worse." },
};

export interface DelveRun {
  lead: DelveLead;
  floor: number;
  /** Rooms entered on this trip, and on this floor. */
  step: number;
  here: number;
  lamps: number;
  /** Knocks the party can still take. */
  hearts: number;
  bag: ResourceBag;
  /** Miners brought along. */
  saved: number;
  /** The three tunnels ahead, or null while in a room. A tunnel nobody can read has `dark`. */
  ways: { room: DelveRoom; dark: boolean }[] | null;
  room: DelveRoom | null;
  /** How the last choice went, in words. */
  said: string;
  /** The luck of the last choice: up, down or neither. For the picture and the sound. */
  luck: -1 | 0 | 1;
  /** Over: home in good order, home in the dark, or carried out. The bag is then what was paid. */
  end?: "home" | "dark" | "hurt";
}
export interface Delve {
  day: number;
  trips: number;
  /** Trips ever made: with the town's seed it settles what is down there. */
  n: number;
  deepest: number;
  saved: number;
  run?: DelveRun;
}

export const DELVE_TOWNHALL = 3, TRIPS_A_DAY = 3, LAMPS = 12, HEARTS = 3;
/** Kept of the bag by a party that comes home in the dark, or is carried. */
const DARK = 0.4, HURT = 0.25;
/** What a trip beyond the day's three brings. */
const POOR = 0.25;
const DIG = 1.5, OIL = 4, GLOW = 3, SAVED_COINS = 30;

export const tripsLeft = (s: GameState, now: number) => TRIPS_A_DAY - (s.delve?.day === dayOf(now, s) ? s.delve.trips : 0);
/** Lamps the climb home takes from here. */
export const climb = (r: DelveRun) => r.floor;
export function delveBlocker(s: GameState, a: Pick<Analysis, "townhallLevel">): string | null {
  if (a.townhallLevel < DELVE_TOWNHALL) return `Needs Town Hall level ${DELVE_TOWNHALL}`;
  return s.buildings.some((b) => (b.type === "quarry" || b.type === "mine") && b.level >= 1) ? null : "Needs a quarry or an iron mine: the way in is at the back of it";
}

const luck = (s: GameState, r: DelveRun, k: number) => roll(s.seed, s.delve!.n, r.step, k, 9137);
/** One room's plain worth in coins here: richer with the town and with depth. */
const worth = (floor: number, th: number) => th * 11 * (1 + 0.35 * (floor - 1));

const WEIGHTS: [DelveRoom, (floor: number) => number][] = [
  ["seam", () => 20], ["gems", (f) => 7 + f * 2], ["hoard", () => 12], ["fall", () => 12], ["troll", (f) => 3 + f * 2], ["mole", () => 8], ["bats", (f) => 5 + f],
  ["glow", () => 6], ["pool", () => 9], ["crab", (f) => 2 + f], ["store", () => 8], ["hall", (f) => (f < 3 ? 0 : 3 + f)],
];
function dig(s: GameState, r: DelveRun) {
  const ways: DelveRun["ways"] = [], had = new Set<DelveRoom>();
  for (let i = 0; i < 3; i++) {
    const pool = WEIGHTS.filter(([k]) => !had.has(k)), sum = pool.reduce((n, [, w]) => n + w(r.floor), 0);
    let at = luck(s, r, 10 + i) * sum, room = pool[0][0];
    for (const [k, w] of pool) { at -= w(r.floor); if (at < 0) { room = k; break; } }
    had.add(room);
    ways.push({ room, dark: r.lead !== "scout" && luck(s, r, 20 + i) < 0.22 });
  }
  // Once a room of the floor is seen, one of the three goes down.
  if (r.here > 0) ways[Math.floor(luck(s, r, 30) * 3)] = { room: "stair", dark: false };
  r.ways = ways;
  r.room = null;
}

export function startDelve(state: GameState, lead: DelveLead, now: number): Result {
  if (!Object.hasOwn(DELVE_LEADS, lead)) return { ok: false, error: "Nobody goes by that name" };
  const s = structuredClone(advance(state, now)), why = delveBlocker(s, analyze(s)), today = dayOf(now, s), was = s.delve;
  if (why) return { ok: false, error: why };
  if (was?.run && !was.run.end) return { ok: false, error: "The party is still down there" };
  const run: DelveRun = { lead, floor: 1, step: 0, here: 0, lamps: LAMPS + (lead === "lamps" ? 4 : 0), hearts: HEARTS, bag: {}, saved: 0, ways: null, room: null, said: "Three lamps lit, and the daylight is already the size of a coin.", luck: 0 };
  s.delve = { day: today, trips: (was?.day === today ? was.trips : 0) + 1, n: (was?.n ?? 0) + 1, deepest: was?.deepest ?? 0, saved: was?.saved ?? 0, run };
  dig(s, run);
  return { ok: true, state: s };
}

/** Out of the mine: pay what is left of the bag. */
function leave(s: GameState, r: DelveRun, end: NonNullable<DelveRun["end"]>, a: Analysis, now: number) {
  const d = s.delve!, k = (end === "home" ? 1 : end === "dark" ? DARK : HURT) * (d.trips > TRIPS_A_DAY ? POOR : 1), paid: ResourceBag = {};
  for (const [g, v] of Object.entries(r.bag) as [Resource, number][]) if (Math.round(v * k)) paid[g] = Math.round(v * k);
  // A miner brought up is thanked for in full, however the party looks.
  if (r.saved) paid.coins = (paid.coins ?? 0) + r.saved * SAVED_COINS * a.townhallLevel;
  for (const [g, v] of Object.entries(paid) as [Resource, number][]) s.resources[g] = g === "coins" ? s.resources[g] + v : Math.max(s.resources[g], Math.min(a.storage, s.resources[g] + v));
  if (r.saved) {
    s.reputation = (s.reputation ?? 0) + r.saved;
    if (!d.saved) chronicle(s, now, "A miner lost in the old workings walked home on the mayor's arm.");
    d.saved += r.saved;
  }
  if (r.floor > d.deepest) {
    if (r.floor >= 5 && d.deepest < 5) chronicle(s, now, "A party reached the fifth floor of the old mine, and came back to say so.");
    d.deepest = r.floor;
  }
  r.bag = paid;
  r.end = end;
  r.ways = null;
}

export interface DelveChoice {
  label: string;
  /** Price and odds, as the player reads them. */
  note: string;
  lamps?: number;
  bread?: number;
  /** Chance of the bad end, 0..1. */
  risk?: number;
}
const pct = (p: number) => (p >= 0.45 ? "an even chance" : p >= 0.3 ? "1 in 3" : p >= 0.22 ? "1 in 4" : "1 in 5");
const caveIn = (f: number) => Math.min(0.5, 0.17 + 0.04 * f);
/** What can be done in this room. The order is the choice's number. */
export function delveChoices(r: DelveRun): DelveChoice[] {
  const on: DelveChoice = { label: "Walk on", note: "Touch nothing" };
  switch (r.room) {
    case "seam": return [{ label: "Chip at the edge", note: "1 lamp · a little, and safe", lamps: 1 }, { label: "Dig it out", note: `2 lamps · a lot, but ${pct(caveIn(r.floor))} the roof comes down`, lamps: 2, risk: caveIn(r.floor) }, on];
    case "gems": return [{ label: "Take the loose ones", note: "1 lamp · safe", lamps: 1 }, { label: "Cut out the great one", note: "2 lamps · worth three times as much, or 1 in 3 it shatters", lamps: 2, risk: 1 / 3 }, on];
    case "hoard": return [{ label: "Force the lid", note: "1 in 4 there is a trap", risk: 0.25 }, { label: "Pick the lock", note: "2 lamps · safe", lamps: 2 }, on];
    case "fall": return [{ label: "Dig them out", note: "2 lamps · they come home with you", lamps: 2 }, { label: "Pull at the big stone", note: "Quick, but 1 in 3 it falls on you", risk: 1 / 3 }, { label: "Call out, and walk on", note: "They will have to wait for the next party" }];
    case "troll": return [{ label: "Reach under it", note: "1 in 3 it wakes", risk: 1 / 3 }, { label: "Leave it bread", note: "10 bread · it rolls over, half asleep", bread: 10 }, on];
    case "mole": return [{ label: "Follow its tunnel", note: "Down a floor at once" }, { label: "Let it dig for you", note: `1 lamp · stone, but ${pct(0.25)} it scratches`, lamps: 1, risk: 0.25 }, on];
    case "bats": return [{ label: "Shield the lamps", note: "1 lamp blows out", lamps: 1 }, { label: "Run for it", note: "1 in 3 somebody falls, but there are coins on the floor", risk: 1 / 3 }];
    case "glow": return [{ label: "Let it ride along", note: `As good as ${GLOW} lamps` }, { label: "Ask it for the way down", note: "It knows a crack that leads there" }];
    case "pool": return [{ label: "Wade in", note: "1 in 4 the bottom drops away", risk: 0.25 }, { label: "Lay new planks", note: "1 lamp · fish from the edge, safe", lamps: 1 }, on];
    case "crab": return [{ label: "Snatch it and run", note: "An even chance of the claws", risk: 0.5 }, { label: "Swap it a shiny stone", note: "1 lamp · it takes all night to choose", lamps: 1 }, on];
    case "store": return [{ label: "Fill the lamps", note: `${OIL} more lamps` }, { label: "Rest and bandage", note: r.hearts < HEARTS ? "The party gets a knock back" : "Nobody is hurt: only a good supper" }];
    case "hall": return [{ label: "Take the king's gold", note: "1 in 3 the ceiling answers", risk: 1 / 3 }, { label: "Copy the runes", note: "2 lamps · the town will talk of it, and there may be a piece for the museum", lamps: 2 }, on];
    case "stair": return [{ label: "Climb down", note: `To floor ${r.floor + 1}` }, { label: "Not today", note: "Back to the tunnels of this floor" }];
    default: return [];
  }
}

const give = (r: DelveRun, g: Resource, n: number) => { r.bag[g] = (r.bag[g] ?? 0) + Math.round(n); };
const bagText = (b: ResourceBag, was: ResourceBag) => (Object.keys(b) as Resource[]).filter((g) => b[g]! > (was[g] ?? 0)).map((g) => `+${b[g]! - (was[g] ?? 0)} ${g}`).join(", ");

/** The run under way, on a copy of the town. */
function under(state: GameState, now: number): { s: GameState; r: DelveRun; a: Analysis } | string {
  const s = structuredClone(advance(state, now)), r = s.delve?.run;
  return r && !r.end ? { s, r, a: analyze(s) } : "Nobody is down there";
}

/** Into one of the tunnels ahead. */
export function delveGo(state: GameState, way: number, now: number): Result {
  const u = under(state, now);
  if (typeof u === "string") return { ok: false, error: u };
  const { s, r, a } = u, to = r.ways?.[way];
  if (!to) return { ok: false, error: "There is no such tunnel" };
  r.luck = 0;
  if (r.lamps < 1) {
    r.said = "The last lamp went out. The party felt its way home along the wall, and dropped what it could not hold.";
    r.luck = -1;
    leave(s, r, "dark", a, now);
    return { ok: true, state: s };
  }
  r.lamps--;
  r.step++;
  r.here++;
  r.room = to.room;
  r.ways = null;
  r.said = DELVE_ROOMS[to.room].text;
  return { ok: true, state: s };
}

/** One of the room's choices. */
export function delveDo(state: GameState, pick: number, now: number): Result {
  const u = under(state, now);
  if (typeof u === "string") return { ok: false, error: u };
  const { s, r, a } = u, c = r.room ? delveChoices(r)[pick] : undefined;
  if (!c) return { ok: false, error: "That cannot be done here" };
  if ((c.lamps ?? 0) > r.lamps) return { ok: false, error: "Not enough lamps for that" };
  if ((c.bread ?? 0) > s.resources.bread) return { ok: false, error: "The town has no bread to spare" };
  r.lamps -= c.lamps ?? 0;
  s.resources.bread -= c.bread ?? 0;
  const bad = luck(s, r, 1) < (c.risk ?? 0), w = worth(r.floor, a.townhallLevel), dug = r.lead === "digger" ? DIG : 1, was = { ...r.bag }, iron = a.townhallLevel >= 5, k = `${r.room}${pick}`;
  let said = "They left it as it was.", down = false;
  r.luck = 0;
  const ore = (n: number) => { give(r, "coins", w * n * 0.6 * dug); give(r, "stone", w * n * 0.35 * dug); if (iron) give(r, "iron", w * n * 0.12 * dug); };
  switch (k) {
    case "seam0": ore(1); said = "Chip, chip, and a pocketful of gold."; break;
    case "seam1": if (bad) { ore(0.8); said = "The roof came down with half the seam. Bruises all round."; } else { ore(2.8); said = "It came away in lumps as big as loaves."; } break;
    case "gems0": give(r, "coins", w * 1.3); said = "A hatful of small ones."; break;
    case "gems1": if (bad) said = "One tap too many. It went to dust, and it was a beautiful dust."; else { give(r, "coins", w * 3.9); said = "It took two of them to lift it."; } break;
    case "hoard0": if (bad) { give(r, "coins", w * 1.2); said = "A spring, a crack, and a sore hand. The coins were there all the same."; } else { give(r, "coins", w * 2.2); said = "Forty years of wages nobody came for."; } break;
    case "hoard1": give(r, "coins", w * 2.2); said = "The lock gave up with a sigh."; break;
    case "fall0": r.saved++; said = "A hand, then a cap, then a very dusty miner who wants to know what year it is."; break;
    case "fall1": r.saved++; said = bad ? "The stone rolled over somebody's foot, but the miner is out." : "One heave, and there they were, blinking."; break;
    case "fall2": said = "“Next party, then,” said the rocks, a little coldly."; break;
    case "troll0": if (bad) said = "One eye opened. They have never run so fast."; else { give(r, "coins", w * 3); said = "Out came the shiny thing, an inch at a time."; } break;
    case "troll1": give(r, "coins", w * 2); said = "It ate the bread without waking, and rolled off its treasure."; break;
    case "mole0": down = true; said = "Head first, and rather dirty, they came out a floor below."; break;
    case "mole1": give(r, "stone", w * 1.6 * dug); said = bad ? "It dug well and it scratched well." : "It dug as if it were being paid."; break;
    case "bats0": said = "Hats over the lamps, and it was over in a minute."; break;
    case "bats1": give(r, "coins", w * 1.1); said = bad ? "Somebody went down in the dark. The coins were real enough." : "Through, with their hair on end and their pockets full."; break;
    case "glow0": r.lamps += GLOW; said = "It rides on the leader's shoulder, and hums."; break;
    case "glow1": down = true; said = "It showed them a crack in the wall, and a floor below that."; break;
    case "pool0": if (bad) said = "The bottom was not where it looked. Everybody is wet and somebody is limping."; else { give(r, "coins", w * 1.8); said = "Cold, but worth it."; } break;
    case "pool1": give(r, "coins", w * 1); said = "A hook on a string, and patience."; break;
    case "crab0": if (bad) said = "It was faster. It was much faster."; else { give(r, "coins", w * 3); said = "They were out of the door before it had turned round."; } break;
    case "crab1": give(r, "coins", w * 1.5); said = "It chose the ugliest stone, and was delighted."; break;
    case "store0": r.lamps += OIL; said = "Good oil, and sixty years old."; break;
    case "store1": if (r.hearts < HEARTS) { r.hearts++; said = "Bandages, blankets and a nap."; } else said = "The pickles were still good."; break;
    case "hall0": give(r, "coins", w * (bad ? 1.5 : 4)); said = bad ? "The ceiling answered. They saved what they could." : "The king did not seem to mind."; break;
    case "hall1": {
      s.reputation = (s.reputation ?? 0) + 3;
      const left = relicsOf("deep").filter((x) => !hasRelic(s, x));
      if (left.length && luck(s, r, 2) < 0.5) { addRelic(s, left[Math.floor(luck(s, r, 3) * left.length)], now); said = "Behind the last rune there was a niche, and in the niche a piece for the museum. +3 reputation."; }
      else said = "Three sheets of runes, for the scholars to quarrel over. +3 reputation.";
      break;
    }
    case "stair0": down = true; said = "Down the ladder, one lamp at a time."; break;
    case "stair1": said = "The hole will still be there."; break;
  }
  if (bad && k !== "gems1") r.hearts--;
  const got = bagText(r.bag, was);
  r.said = got ? `${said} ${got}.` : said;
  r.luck = bad ? -1 : got || down || k === "fall0" || k === "fall1" || k === "glow0" || k === "store0" || k === "hall1" ? 1 : 0;
  if (r.hearts <= 0) {
    r.said += " That was one knock too many: the others carried them out.";
    leave(s, r, "hurt", a, now);
    return { ok: true, state: s };
  }
  if (down) { r.floor++; r.here = 0; }
  dig(s, r);
  return { ok: true, state: s };
}

/** Up and out, from a fork or a room. */
export function delveHome(state: GameState, now: number): Result {
  const u = under(state, now);
  if (typeof u === "string") return { ok: false, error: u };
  const { s, r, a } = u, lit = r.lamps >= climb(r);
  r.said = lit ? "Daylight, and somebody has put the kettle on." : "The lamps gave out on the way up. They came home, but not everything in the bag did.";
  r.luck = lit ? 1 : -1;
  r.lamps = Math.max(0, r.lamps - climb(r));
  leave(s, r, lit ? "home" : "dark", a, now);
  if (lit && r.floor >= 2) findPiece(s, "mine", dayOf(now, s) * 10 + s.delve!.trips);
  return { ok: true, state: s };
}
