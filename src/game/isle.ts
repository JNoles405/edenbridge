// The shared island: a small piece of land in the sea that two towns build on
// together. Either of them may put up a building, and what stands beside a
// building of the other's makes more. Each town has a boat of its own that
// fills with everything the island makes, so both gain from all of it.
// The island itself is kept by the server (server/isle.ts); the rules are
// here, run by the server and, for what is seen at once, by the page. Pure.

import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { BUILDINGS, MAP_SIZE, type BuildingType, type Resource, type ResourceBag } from "./config";
import { PLOTS } from "./land";
import { ROAD_CUT, roadCostOn } from "./roadcost";
import { advance, analyze, type Building, type GameState } from "./sim";
import { CENTER, generateTerrain, rng, terrainAt } from "./terrain";
import { biomeAt } from "./world";

export type IsleType = "kcabin" | "korchard" | "ksmokery" | "khives" | "kloom" | "klight" | "kglade";
export type IsleSeat = 0 | 1;
export interface IsleDef {
  cost: ResourceBag; minutes: number;
  /** Goods an hour for each boat, a level. */
  makes?: ResourceBag;
  /** More on every boat, and more from what is near, a level. */
  haul?: number; cheer?: number; limit?: number;
}
export const ISLE: Record<IsleType, IsleDef> = {
  kcabin: { cost: { coins: 350, planks: 50, stone: 20 }, minutes: 5, makes: { coins: 32 } },
  korchard: { cost: { coins: 250, wood: 90 }, minutes: 6, makes: { fruit: 12 } },
  ksmokery: { cost: { coins: 400, planks: 70 }, minutes: 8, makes: { fish: 16 } },
  khives: { cost: { coins: 450, wood: 60, planks: 20 }, minutes: 10, makes: { honey: 4 } },
  kloom: { cost: { coins: 600, planks: 60, stone: 50 }, minutes: 15, makes: { cloth: 7 } },
  klight: { cost: { coins: 700, stone: 140, planks: 30 }, minutes: 20, haul: 0.1, limit: 1 },
  kglade: { cost: { coins: 300, wood: 60, bread: 20 }, minutes: 8, cheer: 0.08, limit: 2 },
};
export const ISLE_TYPES = Object.keys(ISLE) as IsleType[];
export const isIsle = (t: unknown): t is IsleType => typeof t === "string" && Object.hasOwn(ISLE, t);

/** What the island has room for, and how far buildings can be raised, by the boats that have sailed from it. */
export const ISLE_AGES = [{ name: "A landing", boats: 0, room: 6 }, { name: "A hamlet", boats: 8, room: 10 }, { name: "A haven", boats: 24, room: 14 }];
export const ISLE_TOP = ISLE_AGES.length;
/** A boat holds what is made in this long, and does not sail for less than the other. */
export const ISLE_LOAD_MS = 12 * 3_600_000, ISLE_REST_MS = 3_600_000;
/** For each of the other's buildings within this many tiles. */
export const BESIDE = 0.1, BESIDE_MOST = 3, BESIDE_REACH = 2, CHEER_REACH = 4;
export const ISLE_TOWNHALL = 3, ISLE_BACK = 0.5, ISLE_NAME = 24;

export interface IsleBuilding extends Building { /** Whose it is. */ by: IsleSeat; /** Working at this level since. */ since?: number }
export interface Isle { seed: number; /** Its place on the world map. */ at: [number, number]; buildings: IsleBuilding[]; nextId: number; trips: number }
/** What the town remembers of it: enough for the notices (server/isle.ts keeps the rest). */
export interface IsleNote { name?: string; /** Where it lies on the world map. */ at?: [number, number]; /** When our boat was last sent home. */ last?: number; /** Something there works for us. */ busy?: boolean; /** Someone asks us to theirs. */ asked?: string }

const HALL = 1;
/** Open water near a town for it to lie in: always the same for the same town. */
export function isleWater(seed: number, [x, y]: readonly [number, number]): [number, number] {
  const r = rng(seed), turn = r() * Math.PI * 2, sea = (a: number, b: number) => { const k = biomeAt(a, b, 4); return k === "sea" || k === "deep"; };
  for (let d = 16; d < 700; d += 4) for (let i = 0; i < 28; i++) {
    const a = turn + (i / 28) * Math.PI * 2, p = Math.round(x + Math.cos(a) * d), q = Math.round(y + Math.sin(a) * d);
    if ([[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]].every(([m, n]) => sea(p + m, q + n))) return [p, q];
  }
  return [Math.round(x) + 20, Math.round(y)];
}
export function newIsle(seed: number, home: readonly [number, number]): Isle {
  const buildings: IsleBuilding[] = [{ id: HALL, type: "townhall", level: 1, x: CENTER, y: CENTER, by: 0 }];
  let nextId = 2;
  for (let i = -1; i <= 3; i++) for (const [x, y] of [[CENTER + i, CENTER - 1], [CENTER + i, CENTER + 3], [CENTER - 1, CENTER + i], [CENTER + 3, CENTER + i]])
    if (!buildings.some((b) => b.x === x && b.y === y)) buildings.push({ id: nextId++, type: "road", level: 1, x, y, by: 0 });
  return { seed, at: isleWater(seed, home), buildings, nextId, trips: 0 };
}
export const isleAge = (i: Pick<Isle, "trips">) => ISLE_AGES.findLastIndex((a) => i.trips >= a.boats) + 1;
export const isleTerrain = (i: Pick<Isle, "seed">) => generateTerrain(i.seed, "isle");

const ALL_LAND = Array.from({ length: PLOTS * PLOTS }, (_, i) => i);
/** The island as a town of its own, for the renderer and the path finding. */
export const isleView = (i: Isle, now: number, epoch = 0): GameState => ({
  version: 1, seed: i.seed, time: now, resources: {} as GameState["resources"], nextId: i.nextId, seasonEpoch: epoch, island: "isle", land: ALL_LAND, contentment: 80, name: "",
  buildings: i.buildings.map((b) => (b.id === HALL ? { ...b, look: "khall" } : b)),
});
const seen = new WeakMap<IsleBuilding[], Set<number>>();
/** Buildings a path joins to the landing hall. */
export function isleJoined(i: Isle): Set<number> {
  let out = seen.get(i.buildings);
  if (!out) {
    const reports = analyze({ ...isleView(i, 0), resources: Object.fromEntries(Object.keys(BUILDINGS.road.cost).map((r) => [r, 0])) as GameState["resources"] }).reports;
    seen.set(i.buildings, (out = new Set(i.buildings.filter((b) => reports.get(b.id)?.connected).map((b) => b.id))));
  }
  return out;
}

/** The island at `now`: what is due is finished. The same object when nothing is. */
export function isleNow(i: Isle, now: number): Isle {
  if (!i.buildings.some((b) => b.construction && b.construction.endsAt <= now)) return i;
  return { ...i, buildings: i.buildings.map((b) => { if (!b.construction || b.construction.endsAt > now) return b; const { construction: c, ...rest } = b; return { ...rest, level: c.toLevel, since: c.endsAt }; }) };
}

type Box = { type: BuildingType; x: number; y: number };
const gap = (a: Box, b: Box) => { const m = BUILDINGS[a.type].size, n = BUILDINGS[b.type].size; return Math.max(b.x - (a.x + m), a.x - (b.x + n), b.y - (a.y + m), a.y - (b.y + n)); };
/** What a building makes of where it stands: 1 is plain. */
export function isleFit(i: Isle, type: IsleType, x: number, y: number, by: IsleSeat, id = 0): { fit: number; beside: number; cheer: number } {
  const me = { type, x, y }, near = i.buildings.filter((b) => b.id !== id && isIsle(b.type));
  const beside = Math.min(BESIDE_MOST, near.filter((b) => b.by !== by && gap(me, b) <= BESIDE_REACH).length);
  const cheer = near.reduce((n, b) => n + (b.type === "kglade" && b.level && gap(me, b) <= CHEER_REACH ? ISLE.kglade.cheer! * b.level : 0), 0);
  return { fit: 1 + BESIDE * beside + cheer, beside, cheer };
}

/** What a boat last sent home at `last` holds now. */
export function isleLoad(i: Isle, last: number, now: number): ResourceBag {
  const on = isleJoined(i), out: ResourceBag = {};
  let haul = 1;
  for (const b of i.buildings) {
    if (!isIsle(b.type) || !b.level || !on.has(b.id)) continue;
    const d = ISLE[b.type], hours = Math.max(0, Math.min(ISLE_LOAD_MS, now - Math.max(last, b.since ?? 0))) / 3_600_000;
    haul += (d.haul ?? 0) * b.level;
    const fit = isleFit(i, b.type, b.x, b.y, b.by, b.id).fit;
    for (const [r, v] of Object.entries(d.makes ?? {}) as [Resource, number][]) out[r] = (out[r] ?? 0) + v * b.level * fit * hours;
  }
  return Object.fromEntries(Object.entries(out).map(([r, v]) => [r, Math.floor((v as number) * haul)]).filter(([, v]) => v)) as ResourceBag;
}

export const isleCost = (t: IsleType, level: number) => Object.fromEntries(Object.entries(ISLE[t].cost).map(([r, v]) => [r, Math.round((v as number) * [1, 2, 3.5][level - 1])])) as ResourceBag;
export const isleMs = (t: IsleType, level: number) => ISLE[t].minutes * 60_000 * level;
const covers = (b: Box, x: number, y: number) => { const n = BUILDINGS[b.type].size; return x >= b.x && y >= b.y && x < b.x + n && y < b.y + n; };

/** Why it cannot stand there, or null. */
export function isleBlocker(i: Isle, type: IsleType | "road", x: number, y: number, id = 0): string | null {
  if (!Number.isInteger(x) || !Number.isInteger(y)) return "Out of bounds";
  const land = isleTerrain(i), n = BUILDINGS[type].size;
  if (type !== "road" && !id) {
    const d = ISLE[type], age = isleAge(i), standing = i.buildings.filter((b) => isIsle(b.type));
    if (d.limit && standing.filter((b) => b.type === type).length >= d.limit) return `The island has ${d.limit > 1 ? `the ${d.limit}` : "the one"} it needs`;
    if (standing.length >= ISLE_AGES[age - 1].room) return age < ISLE_TOP ? `No room for more until ${ISLE_AGES[age].boats} boats have sailed` : "There is no room for more";
  }
  let front = false;
  for (let ty = y; ty < y + n; ty++) for (let tx = x; tx < x + n; tx++) {
    const t = terrainAt(land, tx, ty);
    if (!t || t === "water") return "That is the sea";
    if (t !== "grass" && !(type === "road" && ROAD_CUT[t])) return `Blocked by ${t}`;
    if (i.buildings.some((b) => b.id !== id && covers(b, tx, ty))) return "Something stands there";
    if (terrainAt(land, x + n, ty) === "water") front = true;
  }
  return type === "ksmokery" && !front ? "Must stand on the shore, with the sea at its front right" : null;
}
/** A good spot: beside a path that is joined up, near the other's buildings, close in. */
export function isleSpot(i: Isle, type: IsleType, by: IsleSeat): { x: number; y: number } | null {
  const on = isleJoined(i), paths = new Set(i.buildings.filter((b) => b.type === "road" && (on.has(b.id) || b.id < 20)).map((b) => b.y * MAP_SIZE + b.x)), n = BUILDINGS[type].size;
  let best: { x: number; y: number } | null = null, top = -Infinity;
  for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
    if (isleBlocker(i, type, x, y)) continue;
    let road = false;
    for (let k = 0; k < n; k++) if ([[x + k, y - 1], [x + k, y + n], [x - 1, y + k], [x + n, y + k]].some(([a, b]) => paths.has(b * MAP_SIZE + a))) road = true;
    const score = (road ? 3 : 0) + isleFit(i, type, x, y, by).fit * 14 - Math.max(Math.abs(x + n / 2 - CENTER - 1.5), Math.abs(y + n / 2 - CENTER - 1.5)) * 0.6;
    if (score > top) { top = score; best = { x, y }; }
  }
  return best;
}
/** The shortest path that joins a cut-off building up, or null when it is joined or cannot be. */
export function isleLane(i: Isle, id: number): [number, number][] | null {
  const me = i.buildings.find((b) => b.id === id);
  if (!me || !isIsle(me.type) || isleJoined(i).has(id)) return null;
  const at = (x: number, y: number) => y * MAP_SIZE + x, roads = new Set(i.buildings.filter((b) => b.type === "road").map((b) => at(b.x, b.y))), net = new Set<number>(), n = BUILDINGS[me.type].size;
  // The paths already joined: those that lead to the ring round the hall.
  const ring = [...roads].filter((k) => { const x = k % MAP_SIZE, y = Math.floor(k / MAP_SIZE); return x >= CENTER - 1 && x <= CENTER + 3 && y >= CENTER - 1 && y <= CENTER + 3; });
  for (const k of ring) net.add(k);
  for (let q = 0; q < ring.length; q++) for (const d of [1, -1, MAP_SIZE, -MAP_SIZE]) if (roads.has(ring[q] + d) && !net.has(ring[q] + d)) { net.add(ring[q] + d); ring.push(ring[q] + d); }
  const from = new Map<number, number>(), queue: number[] = [];
  const step = (x: number, y: number, prev: number) => { const k = at(x, y); if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE || from.has(k) || (!roads.has(k) && isleBlocker(i, "road", x, y))) return; from.set(k, prev); queue.push(k); };
  for (let k = 0; k < n; k++) for (const [x, y] of [[me.x + k, me.y - 1], [me.x + k, me.y + n], [me.x - 1, me.y + k], [me.x + n, me.y + k]]) step(x, y, -1);
  for (let q = 0; q < queue.length; q++) {
    const k = queue[q], x = k % MAP_SIZE, y = Math.floor(k / MAP_SIZE);
    if (net.has(k)) { const lane: [number, number][] = []; for (let j = k; j >= 0; j = from.get(j)!) if (!roads.has(j)) lane.push([j % MAP_SIZE, Math.floor(j / MAP_SIZE)]); return lane; }
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) step(a, b, k);
  }
  return null;
}

export type IsleAct =
  | { do: "build"; type: IsleType; x: number; y: number }
  | { do: "path"; tiles: [number, number][] }
  | { do: "join"; id: number }
  | { do: "raise"; id: number }
  | { do: "move"; id: number; x: number; y: number }
  | { do: "clear"; id: number };
export type IsleStep = { isle: Isle; cost: ResourceBag; back: ResourceBag } | { error: string };
const crewBusy = (i: Isle, seat: IsleSeat) => i.buildings.some((b) => b.construction && (b.construction as { by?: IsleSeat }).by === seat);
export function isleRaiseBlocker(i: Isle, b: IsleBuilding, seat: IsleSeat): string | null {
  if (b.construction) return "The builders are at work on it";
  if (b.level >= ISLE_TOP) return "It is as good as it can be";
  const age = isleAge(i);
  if (b.level >= age) return `Needs ${ISLE_AGES[b.level].boats} boats sailed from the island`;
  return crewBusy(i, seat) ? "Your builders are busy" : null;
}
/** One thing done on the island by the town in `seat`: the island after it, and what it costs or gives back. `alone`: nobody holds the other seat. */
export function isleAct(was: Isle, seat: IsleSeat, act: unknown, now: number, alone: boolean): IsleStep {
  const i = isleNow(was, now), a = (act && typeof act === "object" ? act : {}) as Partial<Record<string, unknown>>, none: ResourceBag = {};
  const work = (toLevel: number, type: IsleType) => ({ toLevel, startedAt: now, endsAt: now + isleMs(type, toLevel), by: seat }) as Building["construction"];
  const lay = (tiles: [number, number][]): IsleStep => {
    let next = i, coins = 0;
    for (const [x, y] of tiles) {
      if (isleBlocker(next, "road", x, y)) continue;
      coins += roadCostOn(terrainAt(isleTerrain(i), x, y)).coins ?? 0;
      next = { ...next, buildings: [...next.buildings, { id: next.nextId, type: "road", level: 1, x, y, by: seat }], nextId: next.nextId + 1 };
    }
    return next === i ? { error: "No path can go there" } : { isle: next, cost: { coins }, back: none };
  };
  if (a.do === "build") {
    if (!isIsle(a.type)) return { error: "There is no such building" };
    const why = isleBlocker(i, a.type, a.x as number, a.y as number);
    if (why) return { error: why };
    if (crewBusy(i, seat)) return { error: "Your builders are busy" };
    return { isle: { ...i, nextId: i.nextId + 1, buildings: [...i.buildings, { id: i.nextId, type: a.type, level: 0, x: a.x as number, y: a.y as number, by: seat, construction: work(1, a.type) }] }, cost: isleCost(a.type, 1), back: none };
  }
  if (a.do === "path") {
    const tiles = Array.isArray(a.tiles) ? a.tiles.slice(0, 80).filter((t): t is [number, number] => Array.isArray(t) && t.length === 2 && t.every(Number.isInteger)) : [];
    return lay(tiles);
  }
  const b = i.buildings.find((x) => x.id === a.id);
  if (!b || b.id === HALL) return { error: "There is nothing there" };
  const put = (n: IsleBuilding) => i.buildings.map((x) => (x.id === b.id ? n : x)), mine = b.by === seat || alone;
  if (a.do === "join") { const lane = isleLane(i, b.id); return lane ? lay(lane) : { error: "No path can reach it" }; }
  if (a.do === "clear") {
    if (!mine && b.type !== "road") return { error: "Your friend built that: only they can take it down" };
    const back: ResourceBag = {};
    if (isIsle(b.type)) for (let l = 1; l <= (b.construction?.toLevel ?? b.level); l++) for (const [r, v] of Object.entries(isleCost(b.type, l)) as [Resource, number][]) back[r] = (back[r] ?? 0) + Math.floor(v * ISLE_BACK);
    return { isle: { ...i, buildings: i.buildings.filter((x) => x.id !== b.id) }, cost: none, back };
  }
  if (!isIsle(b.type)) return { error: "That stays where it is" };
  if (a.do === "raise") {
    const why = isleRaiseBlocker(i, b, seat);
    return why ? { error: why } : { isle: { ...i, buildings: put({ ...b, construction: work(b.level + 1, b.type) }) }, cost: isleCost(b.type, b.level + 1), back: none };
  }
  if (a.do === "move") {
    if (!mine) return { error: "Your friend built that: only they can move it" };
    const why = isleBlocker(i, b.type, a.x as number, a.y as number, b.id);
    return why ? { error: why } : { isle: { ...i, buildings: put({ ...b, x: a.x as number, y: a.y as number }) }, cost: none, back: none };
  }
  return { error: "Unknown action" };
}

export type IsleAdvice = { do: "wait" | "ask" | "boat" | "done"; text: string } | { do: "join" | "raise"; id: number; type: IsleType; text: string } | { do: "build"; type: IsleType; text: string };
const WHY: Record<IsleType, string> = {
  kcabin: "guests pay in coins", korchard: "fruit for both towns", ksmokery: "smoked fish for both towns", khives: "honey for both towns", kloom: "cloth for both towns", klight: "every boat holds a tenth more", kglade: "everything near it makes more",
};
/** The one thing most worth doing there now, in words that say how. */
export function isleNext(i: Isle, seat: IsleSeat, alone: boolean, asked: boolean, last: number, now: number): IsleAdvice {
  const on = isleJoined(i), mine = i.buildings.filter((b) => isIsle(b.type)), cut = mine.find((b) => !on.has(b.id)), name = (t: BuildingType) => BUILDINGS[t].name.toLowerCase(), many = (t: IsleType) => mine.filter((b) => b.type === t).length;
  if (cut) return { do: "join", id: cut.id, type: cut.type as IsleType, text: `The ${name(cut.type)} has no path to the landing hall, so it makes nothing. Lay one.` };
  if (now - last >= ISLE_LOAD_MS * 0.75 && mine.some((b) => b.level)) return { do: "boat", text: "Your boat is nearly full. Send it home." };
  if (alone && !asked && mine.length >= 2) return { do: "ask", text: "It is a good place for two. Ask a friend to build here with you." };
  if (!crewBusy(i, seat)) {
    const order: IsleType[] = ["kcabin", "korchard", "ksmokery", "kglade", "khives", "klight", "kloom"], left = order.filter((t) => many(t) < (ISLE[t].limit ?? 99)).sort((a, b) => many(a) - many(b));
    const want = mine.length < ISLE_AGES[isleAge(i) - 1].room ? left.find((t) => isleSpot(i, t, seat)) : undefined;
    if (want) return { do: "build", type: want, text: `Build ${/^[aeiou]/.test(name(want)) ? "an " : "a "}${name(want)}: ${WHY[want]}.` };
    const low = mine.filter((b) => !isleRaiseBlocker(i, b, seat)).sort((a, b) => a.level - b.level)[0];
    if (low) return { do: "raise", id: low.id, type: low.type as IsleType, text: `Raise the ${name(low.type)} to level ${low.level + 1}.` };
  } else return { do: "wait", text: "Your builders are at work." };
  const next = ISLE_AGES[isleAge(i)];
  return { do: "done", text: next ? `All is built. When ${next.boats} boats have sailed there is room for ${next.room} buildings, and they can be raised: ${i.trips} have.` : "All is built, and both boats come home full." };
}

// ------------------------------------------------------------------ the town's side

/** Pays for something on the island, and takes what came back. */
export function payIsle(state: GameState, cost: ResourceBag, back: ResourceBag, now: number): Result {
  const s = structuredClone(advance(state, now));
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough resources" };
  const room = analyze(s).storage;
  for (const [r, v] of Object.entries(cost) as [Resource, number][]) s.resources[r] -= v;
  for (const [r, v] of Object.entries(back) as [Resource, number][]) s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(room, s.resources[r] + v));
  return { ok: true, state: s };
}
/** Our boat comes home. */
export function landIsle(state: GameState, load: ResourceBag, name: string, now: number): Result {
  const paid = payIsle(state, {}, load, now);
  if (!paid.ok) return paid;
  const s = paid.state;
  s.isleBoats = (s.isleBoats ?? 0) + 1;
  if (s.isleBoats === 1) chronicle(s, now, `The first boat came home from ${name}.`);
  return paid;
}
export const noteIsle = (s: GameState, note: IsleNote | null): GameState => { const n = { ...s }; if (note) n.isle = note; else delete n.isle; return n; };
/** What the island wants of the player: an answer, or a boat that is full. */
export const isleAsks = (s: GameState, now: number): "asked" | "boat" | null =>
  (s.challenge || !s.isle ? null : s.isle.asked && !s.isle.name ? "asked" : s.isle.busy && now - (s.isle.last ?? now) >= ISLE_LOAD_MS ? "boat" : null);
