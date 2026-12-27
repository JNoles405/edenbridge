// The Great Hall: the Town Hall's big room, which the mayor furnishes. Pieces
// are bought once and may stand anywhere, be turned, hung, put away and set out
// again for nothing. Trophies the town has won can stand here too. A furnished
// hall lifts the town a little, and once a season somebody comes to see it, with
// hopes of their own. Other players who visit the town can look in. Pure.

import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import type { Resource, ResourceBag } from "./config";
import { seasonAt } from "./seasons";
import { advance, analyze, type GameState } from "./sim";
import { TROPHIES, hasTrophy, type TrophyId } from "./trophies";

export const HALL_TOWNHALL = 3;
/** The floor is this many cells each way, and each wall has this many bays. */
export const HALL_CELLS = 6, HALL_BAYS = 4;
/** Pieces out at one time. */
export const HALL_MOST = 40;

export type Taste = "warm" | "learned" | "grand" | "feast" | "green" | "homely";
export const TASTES: Record<Taste, string> = {
  warm: "somewhere warm to sit", learned: "books and learning", grand: "a hall fit for a prince", feast: "a table laid for a feast", green: "something of the woods and hills", homely: "a room that feels like home",
};
type Def = { name: string; cost: ResourceBag; taste: Taste[]; where: "floor" | "rug" | "wall"; /** Cells across and deep, before it is turned. */ size: [number, number] };
const D = (name: string, where: Def["where"], w: number, d: number, taste: Taste[], cost: ResourceBag): Def => ({ name, where, size: [w, d], taste, cost });
export const FURNITURE = {
  table: D("Long table", "floor", 3, 1, ["feast", "homely"], { coins: 200, planks: 30 }),
  bench: D("Bench", "floor", 2, 1, ["feast", "homely"], { coins: 60, planks: 12 }),
  armchair: D("Armchair", "floor", 1, 1, ["warm", "homely"], { coins: 220, cloth: 15, wood: 10 }),
  throne: D("High chair", "floor", 1, 1, ["grand"], { coins: 900, planks: 20, cloth: 10 }),
  bookcase: D("Bookcase", "floor", 2, 1, ["learned"], { coins: 350, planks: 30, books: 10 }),
  dresser: D("Dresser with plates", "floor", 2, 1, ["feast", "homely"], { coins: 300, planks: 25 }),
  chest: D("Carved chest", "floor", 1, 1, ["grand", "homely"], { coins: 180, planks: 15 }),
  candles: D("Tall candlestick", "floor", 1, 1, ["warm", "grand", "feast"], { coins: 150, tools: 2 }),
  plant: D("Bay tree", "floor", 1, 1, ["green"], { coins: 90, wood: 10 }),
  armour: D("Suit of armour", "floor", 1, 1, ["grand"], { coins: 600, tools: 12 }),
  harp: D("Harp", "floor", 1, 1, ["grand", "warm"], { coins: 700, planks: 15 }),
  globe: D("Globe", "floor", 1, 1, ["learned"], { coins: 450, books: 4 }),
  spinet: D("Spinet", "floor", 2, 1, ["warm", "learned"], { coins: 800, planks: 25 }),
  basket: D("Cat in a basket", "floor", 1, 1, ["homely", "warm"], { coins: 120, fish: 15 }),
  desk: D("Writing desk", "floor", 2, 1, ["learned"], { coins: 260, planks: 20 }),
  rug_round: D("Round rug", "rug", 2, 2, ["warm", "homely"], { coins: 200, cloth: 20 }),
  rug_long: D("Long carpet", "rug", 4, 2, ["grand"], { coins: 500, cloth: 45 }),
  window: D("Window with curtains", "wall", 1, 1, ["green", "homely"], { coins: 140, cloth: 6, planks: 6 }),
  hearth: D("Fireplace", "wall", 1, 1, ["warm", "feast"], { coins: 350, stone: 60 }),
  valley: D("The valley, painted", "wall", 1, 1, ["green"], { coins: 380, cloth: 4 }),
  portrait: D("Portrait of the first mayor", "wall", 1, 1, ["grand", "learned"], { coins: 420, cloth: 4 }),
  banner: D("The town's banner", "wall", 1, 1, ["grand"], { coins: 160, cloth: 12 }),
  tapestry: D("Tapestry", "wall", 1, 1, ["green", "warm"], { coins: 480, cloth: 30 }),
  clock: D("Wall clock", "wall", 1, 1, ["learned", "homely"], { coins: 400, tools: 6 }),
  mirror: D("Gilt mirror", "wall", 1, 1, ["grand"], { coins: 520, tools: 3 }),
} satisfies Record<string, Def>;
export type PieceId = keyof typeof FURNITURE;
export const FURNITURE_IDS = Object.keys(FURNITURE) as PieceId[];
export const pieceDef = (id: PieceId): Def => FURNITURE[id];

/** Trophies that hang: each was mounted for one wall. The bell is too heavy to bring; the rest stand on plinths. */
export const HANGS: Partial<Record<TrophyId, "l" | "r">> = { boar: "r", antlers: "r", pike: "r", shield: "r", club: "l", banner: "l" };
export const HALL_TROPHIES: TrophyId[] = (Object.keys(TROPHIES) as TrophyId[]).filter((t) => t !== "bell");

/** `at` is [i, j] on the floor (i to the lower right, j to the lower left, from the far corner), or [wall, bay] with wall 0 on the left and 1 on the right. */
export interface HallPiece { id: PieceId | `t_${TrophyId}`; at: [number, number]; /** Turned a quarter. */ turn?: boolean }
export interface GreatHall {
  own: Partial<Record<PieceId, number>>;
  out: HallPiece[];
  /** The last season somebody was shown round, and how many have been. */
  seen?: number;
  guests?: number;
}

export const trophyIn = (id: HallPiece["id"]): TrophyId | null => (id.startsWith("t_") ? (id.slice(2) as TrophyId) : null);
export function whereOf(id: HallPiece["id"]): Def["where"] {
  const t = trophyIn(id);
  return t ? (HANGS[t] ? "wall" : "floor") : pieceDef(id as PieceId).where;
}
export function spanOf(p: HallPiece): [number, number] {
  const [w, d] = trophyIn(p.id) ? [1, 1] : pieceDef(p.id as PieceId).size;
  return p.turn ? [d, w] : [w, d];
}
export const nameOfPiece = (id: HallPiece["id"]) => { const t = trophyIn(id); return t ? TROPHIES[t].name : pieceDef(id as PieceId).name; };

/** What every hall starts with: the town would not leave it bare. */
export const FIRST_HALL: GreatHall = {
  own: { window: 2, table: 1, bench: 1 },
  out: [{ id: "window", at: [0, 1] }, { id: "window", at: [1, 1] }, { id: "table", at: [2, 2] }, { id: "bench", at: [2, 3] }],
};
export const hallOf = (s: Pick<GameState, "hall">): GreatHall => s.hall ?? FIRST_HALL;

/** Why this piece cannot be there, among the others; null when it can. */
export function misfit(p: HallPiece, others: HallPiece[]): string | null {
  const where = whereOf(p.id), [a, b] = p.at, t = trophyIn(p.id);
  if (![a, b].every(Number.isInteger)) return "It does not fit there";
  if (where === "wall") {
    if (a < 0 || a > 1 || b < 0 || b >= HALL_BAYS) return "It hangs on a wall";
    if (t && HANGS[t] !== (a ? "r" : "l")) return `It is made for the ${a ? "left" : "right"} wall`;
    return others.some((o) => whereOf(o.id) === "wall" && o.at[0] === a && o.at[1] === b) ? "Something hangs there" : null;
  }
  const [w, d] = spanOf(p);
  if (a < 0 || b < 0 || a + w > HALL_CELLS || b + d > HALL_CELLS) return "It does not fit there";
  return others.some((o) => { const [ow, od] = spanOf(o); return whereOf(o.id) === where && a < o.at[0] + ow && o.at[0] < a + w && b < o.at[1] + od && o.at[1] < b + d; }) ? "Something stands there" : null;
}

const count = (out: HallPiece[], id: HallPiece["id"]) => out.reduce((n, p) => n + (p.id === id ? 1 : 0), 0);
/** How many of a piece are put away. */
export const spare = (h: GreatHall, id: PieceId) => (h.own[id] ?? 0) - count(h.out, id);

/** A free place for something: with room round it if there is any, and from the far corner outwards. */
export function firstPlace(h: GreatHall, id: HallPiece["id"]): HallPiece | null {
  const wall = whereOf(id) === "wall", mid = (p: HallPiece) => { const [w, d] = spanOf(p); return [p.at[0] + w / 2, p.at[1] + d / 2]; };
  const near = h.out.filter((o) => whereOf(o.id) === whereOf(id)).map(mid);
  let best: HallPiece | null = null, most = -1;
  for (const turn of wall ? [false] : [false, true])
    for (let n = 0; n < (wall ? 2 * HALL_BAYS : HALL_CELLS * HALL_CELLS); n++) {
      const p: HallPiece = { id, at: wall ? [n % 2, Math.floor(n / 2)] : [n % HALL_CELLS, Math.floor(n / HALL_CELLS)], ...(turn ? { turn } : {}) };
      if (misfit(p, h.out)) continue;
      if (wall) return p;
      const [x, y] = mid(p), room = Math.min(2, ...near.map(([a, b]) => Math.hypot(a - x, b - y)));
      if (room > most + 0.01) { most = room; best = p; }
    }
  return best;
}

const open = (s: GameState) => analyze(s).townhallLevel >= HALL_TOWNHALL;

export function buyPiece(state: GameState, id: PieceId, now: number): Result {
  const s = advance(state, now), cost = pieceDef(id).cost;
  if (!open(s)) return { ok: false, error: `Needs Town Hall ${HALL_TOWNHALL}` };
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough goods" };
  if ((hallOf(s).own[id] ?? 0) >= 8) return { ok: false, error: "Eight of those are plenty" };
  const next = structuredClone(s), h = structuredClone(hallOf(s));
  for (const [r, n] of Object.entries(cost)) next.resources[r as Resource] -= n;
  h.own[id] = (h.own[id] ?? 0) + 1;
  // It goes straight into the first free place, or waits in the store.
  const at = h.out.length < HALL_MOST ? firstPlace(h, id) : null;
  if (at) h.out.push(at);
  if (!s.hall) chronicle(next, now, "The dust sheets came off in the Great Hall, and the first cart of furniture was carried in.");
  next.hall = h;
  return { ok: true, state: next };
}

/** Set the whole hall out: every piece must be the town's own, and none may stand in another. */
export function arrangeHall(state: GameState, out: HallPiece[], now: number): Result {
  const s = advance(state, now), h = hallOf(s);
  if (!open(s)) return { ok: false, error: `Needs Town Hall ${HALL_TOWNHALL}` };
  if (out.length > HALL_MOST) return { ok: false, error: "The hall is full" };
  for (let i = 0; i < out.length; i++) {
    const p = out[i], t = trophyIn(p.id);
    if (t ? !HALL_TROPHIES.includes(t) || !hasTrophy(s, t) || count(out, p.id) > 1 : count(out, p.id) > (h.own[p.id as PieceId] ?? 0)) return { ok: false, error: `The town has no ${nameOfPiece(p.id).toLowerCase()} left` };
    const why = misfit(p, out.slice(0, i));
    if (why) return { ok: false, error: why };
  }
  const next = structuredClone(s);
  next.hall = { ...structuredClone(h), out: out.map((p) => ({ id: p.id, at: [...p.at], ...(p.turn ? { turn: true } : {}) })) };
  return { ok: true, state: next };
}

export const HALL_MOOD = 4;
/** Different things on show, trophies too: a quarter of a point of mood each. */
export const hallShow = (h: GreatHall) => new Set(h.out.map((p) => p.id)).size;
export const hallMood = (s: GameState) => (s.hall ? Math.min(HALL_MOOD, Math.floor(hallShow(s.hall) / 2) / 2) : 0);

// ---------------------------------------------------------------- the guest
export interface HallGuest { season: number; name: string; taste: Taste; hope: string; glad: string; sorry: string }
const GUESTS: [string, Taste, string, string, string][] = [
  ["Granny Pell", "warm", "My knees are cold from October to June. Is there anywhere warm to sit?", "I am not getting up. Tell them I live here now.", "I kept my coat on. It is a fine cold room."],
  ["Doctor Quill", "learned", "I travel with four books, and I have read them. Has the town a fifth?", "I read standing up for an hour, and nobody minded.", "A room without books is a corridor, my dear mayor."],
  ["The Margrave of Aske", "grand", "One hears you have a hall. One has halls of one's own.", "One is… put out. Mine has no such thing.", "Charming. We have a stable just like it."],
  ["Cook Hessel", "feast", "Show me a town's table and I will tell you its fortune.", "Sixteen elbows would fit there. That is a happy town.", "Where does anybody put a pie down?"],
  ["Rowan of the Hill", "green", "I do not come indoors much. Is there anything alive in there?", "It almost smells of rain in here. Thank you.", "Nice walls. I will be outside."],
  ["Little Tam and his aunt", "homely", "Tam wants to know if mayors have a proper house, with things in it.", "Tam has asked if he may stay until he is nine.", "Tam says it echoes. He did like the echo."],
  ["Sister Ada's choir", "warm", "Fourteen of us, and it is wet out. We can sing for our seat.", "We sang all the carols, and then the rude one.", "We sang quickly, to keep warm."],
  ["The mapmaker of Oxbow", "learned", "I am drawing the inside of the valley as well as the outside.", "I have put your hall on the map with a small star.", "I have put your hall on the map. It is a square."],
  ["An envoy from the coast", "grand", "I am to report on whether your town is a serious one.", "I shall write “serious”, and underline it.", "I shall write “promising”. It is a kind word."],
  ["The harvest hands", "feast", "We heard there might be a table. We brought our own spoons.", "Nobody had to eat standing up. First time ever.", "We ate on the floor. It is a good floor."],
];
/** Pieces of the taste a guest hopes for that will please them. */
export const HOPES = 3;
/** Who is at the door this season, if they have not been shown round yet. */
export function hallGuest(s: GameState, th: number, t: number): HallGuest | null {
  const sz = seasonAt(s, t), season = (sz.year - 1) * 4 + sz.index;
  if (th < HALL_TOWNHALL || hallOf(s).seen === season) return null;
  const [name, taste, hope, glad, sorry] = GUESTS[(season * 7 + s.seed) % GUESTS.length];
  return { season, name, taste, hope, glad, sorry };
}
/** How many pieces on show speak to this taste. Every trophy is grand. */
export const tasteOf = (h: GreatHall, taste: Taste) => h.out.reduce((n, p) => n + (trophyIn(p.id) ? (taste === "grand" ? 1 : 0) : pieceDef(p.id as PieceId).taste.includes(taste) ? 1 : 0), 0);
export const guestPay = (h: GreatHall, g: HallGuest, th: number) => ({ glad: tasteOf(h, g.taste) >= HOPES, coins: tasteOf(h, g.taste) >= HOPES ? 60 * th + 10 * hallShow(h) : 15 * th });

/** Show this season's guest round. */
export function showRound(state: GameState, now: number): Result & { glad?: boolean; coins?: number } {
  const s = advance(state, now), th = analyze(s).townhallLevel, g = hallGuest(s, th, now);
  if (!g) return { ok: false, error: "Nobody is waiting at the door" };
  const next = structuredClone(s), h = structuredClone(hallOf(s)), pay = guestPay(h, g, th);
  next.hall = { ...h, seen: g.season, guests: (h.guests ?? 0) + 1 };
  next.resources.coins += pay.coins;
  if (pay.glad) next.reputation = (next.reputation ?? 0) + 1;
  return { ok: true, state: next, ...pay };
}
