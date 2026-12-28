// The hunting lodge and the wild animals. Deer and boar live in the valley's
// woods: how many there is room for follows from the forest the town has left
// standing. Every two hours they breed, and the lodges take their share, as
// much as the hunters are told to. Fewer animals make a smaller bag, and a kind
// hunted down to its last few is gone until a pair wanders in from the hills.
// Wolves follow hunger: with the woods cut back, or the game hunted out, a pack
// gathers and comes for the sheep and cows until hunters turn on it. Meat is
// smoked and stored with the fish, hides are sold for coins, so there is no new
// good to keep. Pure: time comes in as `now`.

import { BUILDINGS, MAP_SIZE, OLD_MAP } from "./config";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { STOCK, PAIR, herdOf, type Stock } from "./livestock";
import { seasonAt, seasonEpoch } from "./seasons";
import { advance, type GameState } from "./sim";
import { terrainOf } from "./terrain";
import type { Result } from "./commands";

export const HUNT_MS = 2 * 3_600_000;
export type Game = "deer" | "boar";
export const GAMES: Game[] = ["deer", "boar"];
export const GAME_META: Record<Game, { name: string; icon: string; tiles: number; growth: number }> = {
  // `tiles`: forest tiles one animal needs. `growth`: how fast they fill empty woods, a round.
  deer: { name: "Deer", icon: "🦌", tiles: 5, growth: 0.16 },
  boar: { name: "Boar", icon: "🐗", tiles: 9, growth: 0.22 },
};
export type HuntPlan = "spare" | "steady" | "all" | "wolves";
export const HUNT_PLANS: Record<HuntPlan, { name: string; icon: string; take: number; text: string }> = {
  spare: { name: "Spare them", icon: "🌱", take: 0.5, text: "Half a bag, and the herds grow back." },
  steady: { name: "A fair share", icon: "🏹", take: 1, text: "What one lodge can take for years, if the woods are left standing." },
  all: { name: "All they can", icon: "🥩", take: 1.7, text: "Big bags now. The woods will not bear it for long." },
  wolves: { name: "Hunt the wolves", icon: "🐺", take: 0, text: "No game is taken. The pack loses two wolves every two hours." },
};
export const HUNT_ORDER: HuntPlan[] = ["spare", "steady", "all", "wolves"];
/** Animals one hunter brings home in a round when the woods are full. */
export const PER_HUNTER = 0.6;
/** Below this many a kind cannot keep going. */
export const LAST_FEW = 3;
export const PACK_MAX = 6;
/** Wolves gather when less than this share of the woods is standing, or the woods are this empty of game. */
export const CUT_BACK = 0.75, EMPTY_WOODS = 0.25;
/** The woods matter from this Town Hall level. */
export const WOODS_FROM = 2;

export interface Woods {
  deer: number;
  boar: number;
  /** Wolves about. */
  pack: number;
  next: number;
  plan?: HuntPlan;
  /** The last bag brought home. */
  bag?: { at: number; deer: number; boar: number };
}

const standing = new WeakMap<GameState["buildings"], { free: number; all: number }>();
/** Forest tiles still standing, and how many there were. Only the old squares: when the map grew, trees over the hill must not make every town's woods look half empty of game. */
export function forestLeft(s: GameState) {
  const hit = standing.get(s.buildings);
  if (hit) return hit;
  const map = terrainOf(s), built = new Set<number>();
  for (const b of s.buildings) for (let y = b.y; y < b.y + BUILDINGS[b.type].size; y++) for (let x = b.x; x < b.x + BUILDINGS[b.type].size; x++) built.add(y * MAP_SIZE + x);
  let free = 0, all = 0;
  map.forEach((k, i) => { if (k === "forest" && i % MAP_SIZE < OLD_MAP && i < OLD_MAP * MAP_SIZE) { all++; if (!built.has(i)) free++; } });
  const out = { free, all };
  standing.set(s.buildings, out);
  return out;
}
export const gameRoom = (s: GameState, g: Game) => Math.floor(forestLeft(s).free / GAME_META[g].tiles);
export const planOf = (s: GameState): HuntPlan => s.woods?.plan ?? "steady";
/** How full the woods are of game, 0 to 1. */
export function gameShare(s: GameState) {
  const room = GAMES.reduce((n, g) => n + gameRoom(s, g), 0);
  if (!room) return 0;
  return s.woods ? Math.min(1, GAMES.reduce((n, g) => n + Math.min(s.woods![g], gameRoom(s, g)), 0) / room) : 1;
}
/** What a lodge brings home of its best: full woods and the plan. Good hunters still find game in thin woods (the root), which is how woods come to be emptied. */
export const huntMult = (s: GameState) => HUNT_PLANS[planOf(s)].take * Math.sqrt(gameShare(s));

/** Why wolves would gather, or null. */
export function wolfCause(s: GameState): "cut" | "empty" | null {
  const f = forestLeft(s);
  if (f.all && f.free / f.all < CUT_BACK) return "cut";
  return s.woods && gameShare(s) < EMPTY_WOODS ? "empty" : null;
}

const lodges = (s: GameState) => s.buildings.filter((b) => b.type === "lodge" && b.level >= 1 && !b.strike && !b.fire && !b.flood && (b.workers ?? 0) > 0);
export const hunters = (s: GameState) => lodges(s).reduce((n, b) => n + (b.workers ?? 0), 0);

export const nextWoods = (s: GameState, t: number) => (s.woods && s.woods.next > t ? s.woods.next : Infinity);
const aligned = (s: GameState, t: number) => { const e = seasonEpoch(s); return e + (Math.floor((t - e) / HUNT_MS) + 1) * HUNT_MS; };

/** What the next round will change with the hunters as they are: births less the bag. */
export function forecast(s: GameState, g: Game, t: number) {
  const n = s.woods?.[g] ?? 0, room = gameRoom(s, g), winter = seasonAt(s, t).season === "winter";
  const born = winter || n < LAST_FEW ? 0 : Math.max(0, GAME_META[g].growth * n * (1 - n / Math.max(1, room)));
  const all = GAMES.reduce((k, o) => k + (s.woods?.[o] ?? 0), 0);
  const bag = all ? Math.min(n, hunters(s) * PER_HUNTER * huntMult(s) * (n / all)) : 0;
  return { born, bag };
}

/** A round of the woods. Mutates `s`. `guarded`: a ranger keeps the wolves off. */
export function resolveWoods(s: GameState, townhall: number, t: number, guarded: boolean) {
  if (!s.woods) {
    if (townhall < WOODS_FROM) return;
    s.woods = { deer: Math.round(gameRoom(s, "deer") * 0.8), boar: Math.round(gameRoom(s, "boar") * 0.8), pack: 0, next: aligned(s, t) };
    return;
  }
  const w = s.woods;
  if (w.next > t) return;
  const slot = Math.round((w.next - seasonEpoch(s)) / HUNT_MS), bag = { at: t, deer: 0, boar: 0 }, was = { deer: w.deer, boar: w.boar };
  const due = { deer: forecast(s, "deer", t), boar: forecast(s, "boar", t) };
  for (const g of GAMES) {
    const room = gameRoom(s, g);
    bag[g] = Math.round(due[g].bag * 10) / 10;
    let n = w[g] + due[g].born - due[g].bag;
    // Woods that were felled hold fewer: the rest move on.
    if (n > room) n = Math.max(room, n - Math.max(1, (n - room) / 2));
    if (n < LAST_FEW) {
      if (was[g] >= LAST_FEW) chronicle(s, t, `The last ${g === "deer" ? "deer" : "wild boar"} are gone from the woods.`);
      n = 0;
      if (was[g] < LAST_FEW && room >= 2 * LAST_FEW && planOf(s) !== "all" && roll(s.seed, slot, g === "deer" ? 431 : 433) < 0.12) {
        n = LAST_FEW + 1;
        chronicle(s, t, `A few ${g === "deer" ? "deer" : "boar"} have wandered down from the hills into the woods.`);
      }
    }
    w[g] = n;
  }
  if (hunters(s)) w.bag = bag;
  // The pack.
  const cause = wolfCause(s), before = w.pack;
  if (planOf(s) === "wolves" && hunters(s)) w.pack = Math.max(0, w.pack - 2);
  else if (cause && townhall >= 3) { if (roll(s.seed, slot, 435) < 0.5) w.pack = Math.min(PACK_MAX, w.pack + 1); }
  else w.pack = Math.max(0, w.pack - 1);
  if (w.pack === 2 && before < 2) chronicle(s, t, cause === "cut" ? "Wolves have come down to the farms: so little of the woods is left standing." : "Wolves have come down to the farms: there is no game left for them in the woods.");
  if (before >= 2 && w.pack === 0) chronicle(s, t, "The wolves have gone back to the hills.");
  if (w.pack >= 2 && !guarded && roll(s.seed, slot, 437) < 0.25 + 0.1 * w.pack) {
    const k: Stock = herdOf(s, "sheep") > PAIR ? "sheep" : "cow", n = herdOf(s, k);
    if (n > PAIR) {
      s.herds = { cow: herdOf(s, "cow"), sheep: herdOf(s, "sheep"), ...s.herds, [k]: n - 1 };
      chronicle(s, t, `The wolves took a ${STOCK[k].name} in the night.`);
    }
  }
  w.next += HUNT_MS;
}

/** Tell the hunters what to take. */
export function setHunt(state: GameState, plan: HuntPlan, now: number): Result {
  if (!Object.hasOwn(HUNT_PLANS, plan)) return { ok: false, error: "No such plan" };
  const s = structuredClone(advance(state, now));
  if (!s.buildings.some((b) => b.type === "lodge" && b.level >= 1)) return { ok: false, error: "Build a hunting lodge first" };
  if (!s.woods) return { ok: false, error: "The hunters are still learning the woods" };
  s.woods.plan = plan;
  return { ok: true, state: s };
}
