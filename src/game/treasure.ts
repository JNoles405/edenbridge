// Treasure maps. Expeditions, the old mine and a good cast at the river turn up
// torn pieces; three make a map of a real spot on the town's own land, and the
// mayor has to find it and dig. There are four kinds of map, each with another
// thing to go by, and a dig in the wrong place says how far off it was. Pure.

import { earnBoost, type BoostId } from "./boosts";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { BUILDINGS, MAP_SIZE, OLD_MAP, isWay, type BuildingType } from "./config";
import { findSpots } from "./finds";
import { roll } from "./fire";
import { landOf, plotOf } from "./land";
import { advance, analyze, type Building, type GameState } from "./sim";
import { terrainOf } from "./terrain";

export const PIECES = 3;
/** Pieces kept while a map is still being followed. */
export const PIECES_MOST = 6;
export const TREASURE_TOWNHALL = 2;
/** Coins for each Town Hall level: a find, a find once all are in the case, and the diggers' pay for a wrong hole. */
export const TREASURE_COINS = { first: 200, again: 120, hole: 5 };
export const TREASURE_MOOD = 3;
/** A dig this near the spot finds it: the tile itself and those round it. */
export const DIG_REACH = 1.5;

export type TreasureId = "crown" | "goblet" | "sword" | "locket" | "globe" | "lute" | "lion" | "chest";
export const TREASURES: Record<TreasureId, { name: string; one: string; text: string }> = {
  crown: { name: "The lost crown", one: "a crown", text: "A little small. Kings were, in those days." },
  goblet: { name: "The bishop's goblet", one: "a silver goblet", text: "There is still a ring of wine in it." },
  sword: { name: "The oath sword", one: "an old sword", text: "Never used, by the look of it. That was the oath." },
  locket: { name: "The two-faced locket", one: "a gold locket", text: "Two portraits, and they are not looking at each other." },
  globe: { name: "The wrong globe", one: "a brass globe", text: "Somebody has drawn in an island, and named it after a cook." },
  lute: { name: "The pedlar's lute", one: "a lute in a case", text: "Three strings left. It still knows one song." },
  lion: { name: "The jade lion", one: "a jade lion", text: "It has been waiting to roar for four hundred years." },
  chest: { name: "The miller's savings", one: "a chest of coins", text: "He told everyone the mill made nothing." },
};
export const TREASURE_IDS = Object.keys(TREASURES) as TreasureId[];
const GIFTS: BoostId[] = ["silver", "small", "horn", "silver", "bell", "gold"];

/** What a map gives you to go by. */
export type MapKind = "picture" | "steps" | "torn" | "words";
export const MAP_KINDS: Record<MapKind, { name: string; how: string }> = {
  picture: { name: "The painted map", how: "A picture of the place, with a cross on it. Find the same corner of your town." },
  steps: { name: "The pacing map", how: "It says where to start and how far to walk." },
  torn: { name: "The burnt map", how: "The cross has burnt away. The spot is somewhere in this picture." },
  words: { name: "The rhymer's map", how: "No picture, only what stands near the spot." },
};
const ORDER: MapKind[] = ["picture", "steps", "torn", "words"];

export interface TreasureMap {
  n: number; kind: MapKind; x: number; y: number;
  /** The middle of the picture. */
  px: number; py: number;
  /** Where the walk starts: a building, and where it stood when the map was read. */
  from?: { id: number; x: number; y: number };
  /** Wrong holes. */
  holes: [number, number][];
}
export interface Treasure { pieces: number; /** Pieces ever found, and maps ever joined. */ got: number; maps: number; map?: TreasureMap; found: TreasureId[] }

export const treasureOpen = (s: GameState, th: number) => !s.challenge && th >= TREASURE_TOWNHALL;
export const treasureOf = (s: GameState): Treasure => s.treasure ?? { pieces: 0, got: 0, maps: 0, found: [] };
export const treasureMood = (s: GameState) => (treasureOf(s).found.length >= TREASURE_IDS.length ? TREASURE_MOOD : 0);
export const canJoin = (s: GameState) => !treasureOf(s).map && treasureOf(s).pieces >= PIECES;
const hall = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;

/** Where pieces turn up, and how often. */
export const PIECE_ODDS = { scouts: 0.5, trek: 1, mine: 0.6, fish: 0.4 };
/** Perhaps a piece of a map. Changes `s`; true when there was one. */
export function findPiece(s: GameState, where: keyof typeof PIECE_ODDS, n: number): boolean {
  if (!treasureOpen(s, hall(s))) return false;
  const t = treasureOf(s);
  if (t.pieces >= PIECES_MOST || roll(s.seed, n * 7 + t.got, 830 + Object.keys(PIECE_ODDS).indexOf(where)) >= PIECE_ODDS[where]) return false;
  s.treasure = { ...t, pieces: t.pieces + 1, got: t.got + 1 };
  return true;
}

/** The tile in front of a building: the one nearest to whoever looks at the map. */
export const frontOf = (b: { type: BuildingType; x: number; y: number }): [number, number] => [b.x + BUILDINGS[b.type].size - 1, b.y + BUILDINGS[b.type].size - 1];
const stands = (s: GameState) => s.buildings.filter((b) => b.level > 0 && !isWay(b.type) && b.type !== "wall");
const away = (b: Building, x: number, y: number) => { const [fx, fy] = frontOf(b); return Math.abs(fx - x) + Math.abs(fy - y); };

function draw(s: GameState, n: number, kind: MapKind): TreasureMap | null {
  const spots = findSpots(s, false).filter(([x, y]) => stands(s).some((b) => away(b, x, y) <= 10)), r = (k: number) => roll(s.seed, n, 840 + k);
  if (!spots.length) return null;
  const [x, y] = spots[Math.floor(r(0) * spots.length)];
  const off = (k: number) => Math.round((r(k) * 2 - 1) * (kind === "torn" ? 3 : 1));
  const m: TreasureMap = { n, kind, x, y, px: x + off(1), py: y + off(2), holes: [] };
  if (kind === "steps") {
    // One of a kind if there is one near, so that there is no asking which.
    const many = (t: BuildingType) => s.buildings.filter((b) => b.type === t).length;
    const from = stands(s).filter((b) => away(b, x, y) >= 3 && away(b, x, y) <= 14).sort((p, q) => many(p.type) - many(q.type) || away(p, x, y) - away(q, x, y) || p.id - q.id)[0];
    if (!from) return { ...m, kind: "picture" };
    m.from = { id: from.id, x: from.x, y: from.y };
  }
  return m;
}

/** Three pieces make a map. */
export function joinMap(state: GameState, now: number): Result {
  const s = advance(state, now), t = treasureOf(s);
  if (t.map) return { ok: false, error: "Follow the map you have first" };
  if (t.pieces < PIECES) return { ok: false, error: `A map takes ${PIECES} pieces` };
  const next = structuredClone(s), map = draw(next, t.maps, ORDER[t.maps % ORDER.length]);
  if (!map) return { ok: false, error: "There is no open ground in the town to match it to" };
  next.treasure = { ...t, pieces: t.pieces - PIECES, maps: t.maps + 1, map };
  return { ok: true, state: next };
}

export interface Dug { found?: TreasureId; fresh?: boolean; coins: number; boost?: BoostId; /** Tiles off, for a wrong hole. */ off?: number }
export function digBlocker(s: GameState, x: number, y: number): string | null {
  const m = treasureOf(s).map;
  if (!m) return "There is no map to follow";
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return "Not on the map";
  if (Math.hypot(m.x - x, m.y - y) < DIG_REACH) return null;
  if (!landOf(s).includes(plotOf(x, y))) return "The map is of the town's own land";
  if (analyze(s).occupancy[y * MAP_SIZE + x]) return "Dig on open ground, not under a building or a road";
  if (terrainOf(s)[y * MAP_SIZE + x] !== "grass") return "Dig on open grass";
  if (m.holes.some(([a, b]) => a === x && b === y)) return "There is a hole here already";
  if (s.resources.coins < TREASURE_COINS.hole * hall(s)) return "The diggers want paying first";
  return null;
}

export function dig(state: GameState, x: number, y: number, now: number): Result & { dug?: Dug } {
  const s = advance(state, now), why = digBlocker(s, x, y);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), t = next.treasure!, m = t.map!, th = hall(s), off = Math.hypot(m.x - x, m.y - y);
  if (off >= DIG_REACH) {
    const coins = -TREASURE_COINS.hole * th;
    next.resources.coins += coins;
    m.holes.push([x, y]);
    return { ok: true, state: next, dug: { coins, off: Math.round(off) } };
  }
  const missing = TREASURE_IDS.filter((id) => !t.found.includes(id)), fresh = missing.length > 0, r = roll(s.seed, m.n, 850);
  const found = fresh ? missing[Math.floor(r * missing.length)] : TREASURE_IDS[Math.floor(r * TREASURE_IDS.length)];
  const coins = (fresh ? TREASURE_COINS.first : TREASURE_COINS.again) * th, boost = GIFTS[m.n % GIFTS.length];
  next.resources.coins += coins;
  earnBoost(next, boost);
  delete t.map;
  if (fresh) {
    t.found.push(found);
    chronicle(next, now, `An old map was right: ${TREASURES[found].one} came up out of the ground.`);
    if (t.found.length === TREASURE_IDS.length) chronicle(next, now, "The last of the eight lost treasures was found, and there was dancing.");
  }
  return { ok: true, state: next, dug: { found, fresh, coins, boost } };
}

/** What the map says, in words. */
export function mapClue(s: GameState, m: TreasureMap): { lines: string[]; start?: number } {
  const name = (t: BuildingType) => BUILDINGS[t].name.toLowerCase(), steps = (n: number) => `${n} ${n === 1 ? "tile" : "tiles"}`;
  if (m.kind === "steps") {
    const b = s.buildings.find((o) => o.id === m.from?.id);
    if (!b) return { lines: [] };
    const [fx, fy] = frontOf(b), dx = m.x - fx, dy = m.y - fy, walk: string[] = [];
    if (dx) walk.push(`${steps(Math.abs(dx))} ${dx > 0 ? "down and to the right ↘" : "up and to the left ↖"}`);
    if (dy) walk.push(`${steps(Math.abs(dy))} ${dy > 0 ? "down and to the left ↙" : "up and to the right ↗"}`);
    return { lines: [`Start at the front corner of the ${name(b.type)}.`, ...walk.map((w, i) => `${i ? "Then go" : "Go"} ${w}.`), "Dig there."], start: b.id };
  }
  if (m.kind === "words") {
    const near: { t: BuildingType; d: number }[] = [];
    for (const b of stands(s).sort((p, q) => away(p, m.x, m.y) - away(q, m.x, m.y) || p.id - q.id)) if (near.length < 3 && !near.some((o) => o.t === b.type)) near.push({ t: b.type, d: away(b, m.x, m.y) });
    const terrain = terrainOf(s), by = (k: string) => { for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (m.x + x >= 0 && m.y + y >= 0 && m.x + x < MAP_SIZE && m.y + y < MAP_SIZE && terrain[(m.y + y) * MAP_SIZE + m.x + x] === k) return true; return false; };
    const land = [by("water") && "water", by("forest") && "trees", by("rock") && "rocks"].filter(Boolean);
    return { lines: [...near.map((o, i) => `${["Nearest", "Then", "And"][i]} stands a ${name(o.t)}, ${steps(o.d)} from the spot.`), land.length ? `There ${land.length === 1 && land[0] === "water" ? "is" : "are"} ${land.join(" and ")} close by.` : "No water, trees or rocks close by."] };
  }
  return { lines: [] };
}

/** Something was built on the spot, or the place to start from has gone: the map is read again, and shows another spot. Mutates `s`. */
export function resolveTreasure(s: GameState) {
  const m = s.treasure?.map;
  if (!m) return;
  const on = s.buildings.some((b) => m.x >= b.x && m.y >= b.y && m.x < b.x + BUILDINGS[b.type].size && m.y < b.y + BUILDINGS[b.type].size), a = m.from, b = a && s.buildings.find((o) => o.id === a.id);
  if (!on && (!a || (b && b.x === a.x && b.y === a.y))) return;
  const again = draw(s, m.n + 1000 + m.x * OLD_MAP + m.y, m.kind);
  if (again) s.treasure!.map = { ...again, n: m.n };
}
