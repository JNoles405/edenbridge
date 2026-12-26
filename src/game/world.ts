// The world map: where the player's town sits among its neighbours, the
// caravan markets and (once there is a server) other players' villages.
// Pure and decided by seeds and ids, so every visit draws the same map.
//
// One shared world, WORLD_SIZE units across, with terrain from a fixed seed
// (so every player sees the same continent). Every town gets a fixed spot on
// land from its account id (or, signed out, its save's seed); the game's own
// places (neighbours, markets) sit around the player's town, also on land.

import { crestCode, crestOf, parseCrest } from "./crest";
import { neighbourTowns } from "./bridges";
import { MARKETS, marketById } from "./caravans";
import { roll } from "./fire";
import { PORTS } from "./fleet";
import { COLONY_TIERS, COLONY_TRADES } from "./colony";
import { LOST_PLACES, OUTPOSTS, OUTPOST_ORDER, RINGS, isFound, outpostOf, type OutpostKind } from "./wilds";
import type { GameState } from "./sim";

export type PlaceKind = "home" | "neighbour" | "market" | "player" | "hall" | "gwonder" | "lost" | "outpost" | "colony" | "port" | "isle";

export interface Place {
  key: string;
  kind: PlaceKind;
  id: number | string;
  name: string;
  icon: string;
  x: number;
  y: number;
  note: string;
  /** For markets: opens at this Town Hall level. */
  locked?: boolean;
  /** A bridge (neighbours) or road (markets) is built to it. */
  linked?: boolean;
  /** Lost places: still hidden in the mist. Outposts and the settlement: not founded yet. */
  hidden?: boolean;
  /** For players: how big their town is (drawn bigger). */
  residents?: number;
  /** The home town's and players' crests (crest.ts code). */
  crest?: string;
}

export interface OtherTown {
  owner: string;
  name: string;
  title: string;
  residents: number;
  /** Their crest's code (crest.ts), if any. */
  crest?: string | null;
}

/** World units per hour of caravan travel. */
export const UNITS_PER_HOUR = 4;
/** Size of the shared world, in world units. One continent with islands, ringed by sea. */
export const WORLD_SIZE = 4000;
/** The one world everybody shares: its terrain never depends on a player. */
const WORLD_SEED = 20261221;

// ---------------------------------------------------------------- terrain

function hash2(x: number, y: number, s: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** Smooth value noise in [0, 1). */
function vnoise(x: number, y: number, s: number) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0, s), b = hash2(x0 + 1, y0, s), c = hash2(x0, y0 + 1, s), d = hash2(x0 + 1, y0 + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** Fractal noise in roughly [-1, 1]. */
function fbm(x: number, y: number, s: number, octaves: number) {
  let sum = 0, amp = 1, norm = 0, f = 1;
  for (let o = 0; o < octaves; o++) {
    sum += (vnoise(x * f, y * f, s + o * 31) * 2 - 1) * amp;
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

/** Height at a world point: below 0 is sea. The edges of the world sink into ocean. */
export function worldHeight(x: number, y: number, octaves = 6) {
  const nx = x / WORLD_SIZE - 0.5, ny = y / WORLD_SIZE - 0.5;
  const edge = Math.max(Math.abs(nx), Math.abs(ny)) * 2; // 0 centre .. 1 edge
  const warp = fbm(x / 900 + 7, y / 900 - 3, WORLD_SEED + 5, 3) * 0.6;
  const h = fbm(x / 700 + warp, y / 700 - warp, WORLD_SEED, octaves);
  return h * 1.25 + 0.22 - Math.pow(edge, 3) * 0.9;
}

/** How wet the lowlands are, roughly [-1, 1]: forest where high, meadow where low. */
export const worldWet = (x: number, y: number) => fbm(x / 260, y / 260, WORLD_SEED + 99, 3);

export type Biome = "deep" | "sea" | "sand" | "grass" | "meadow" | "forest" | "hills" | "mountain" | "snow";

export function biomeAt(x: number, y: number, octaves = 6): Biome {
  const h = worldHeight(x, y, octaves);
  if (h < -0.12) return "deep";
  if (h < 0) return "sea";
  if (h < 0.035) return "sand";
  if (h > 0.8) return "snow";
  if (h > 0.6) return "mountain";
  if (h > 0.42) return "hills";
  const wet = worldWet(x, y);
  return wet > 0.12 ? "forest" : wet < -0.25 ? "meadow" : "grass";
}

/** Somewhere a village can stand: dry, not a mountain. */
export const settleable = (b: Biome) => b === "grass" || b === "meadow" || b === "forest" || b === "hills" || b === "sand";

/** The nearest settleable spot to (x, y), searched outward in rings. */
export function landNear(x: number, y: number): [number, number] {
  const clamp = (v: number) => Math.min(WORLD_SIZE - 40, Math.max(40, v));
  x = clamp(x);
  y = clamp(y);
  // Checked at the rounded point, which is what callers get.
  const ok = (px: number, py: number) => settleable(biomeAt(Math.round(px), Math.round(py), 4));
  if (ok(x, y)) return [Math.round(x), Math.round(y)];
  for (let r = 6; r < 1200; r += 6) {
    const n = Math.max(8, Math.round(r / 2));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const px = clamp(x + Math.cos(a) * r), py = clamp(y + Math.sin(a) * r);
      if (ok(px, py)) return [Math.round(px), Math.round(py)];
    }
  }
  return [Math.round(x), Math.round(y)];
}

const spotCache = new Map<string, [number, number]>();

/** A stable spot on land in the shared world for an account id (or a local key). */
export function worldSpot(owner: string): [number, number] {
  const hit = spotCache.get(owner);
  if (hit) return hit;
  let h = 2166136261;
  for (let i = 0; i < owner.length; i++) h = Math.imul(h ^ owner.charCodeAt(i), 16777619);
  const a = (h >>> 0) / 2 ** 32, b = (Math.imul(h, 2654435761) >>> 0) / 2 ** 32;
  // Spread players over the middle 80% of the world, where the land is.
  const spot = landNear(WORLD_SIZE * (0.1 + a * 0.8), WORLD_SIZE * (0.1 + b * 0.8));
  spotCache.set(owner, spot);
  return spot;
}

/** Where this player's town is: from the account when signed in, else from the save's seed. */
export const homeSpot = (s: GameState, me: string | null) => worldSpot(me ?? `seed:${s.seed}`);

/** Towns nearer than this would be drawn over each other. */
const TOWN_ROOM = 13;

/** A spot on land about `r` from (hx, hy) towards `angle`, swung round and outward until it is clear of the places already there. */
function roomNear(taken: Place[], hx: number, hy: number, angle: number, r: number): [number, number] {
  let best: [number, number] = [hx, hy], most = -1;
  for (let k = 0; k < 140; k++) {
    const a = angle + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, d = r + k * 0.4;
    const spot = landNear(hx + Math.cos(a) * d, hy + Math.sin(a) * d);
    const room = Math.min(...taken.map((p) => Math.hypot(p.x - spot[0], p.y - spot[1])));
    if (room >= TOWN_ROOM) return spot;
    if (room > most) { most = room; best = spot; }
  }
  return best;
}

/** Every place on the map, the player's town first, in world coordinates. `me` is the account id when signed in. */
export function worldPlaces(s: GameState, townhall: number, others: OtherTown[] = [], me: string | null = null): Place[] {
  const [hx, hy] = homeSpot(s, me);
  const out: Place[] = [{ key: "home", kind: "home", id: 0, name: s.name ?? "Your town", icon: "🏰", x: hx, y: hy, note: `${s.buildings.length} buildings`, crest: crestCode(crestOf(s)) }];
  const spin = roll(s.seed, 0, 79) * Math.PI * 2;
  neighbourTowns(s.seed).forEach((nb, i) => {
    const a = spin + (i * Math.PI * 2) / 3 + 0.4;
    const [x, y] = roomNear(out, hx, hy, a, 14 + 4 * roll(s.seed, i, 83));
    out.push({ key: `nb${nb.id}`, kind: "neighbour", id: nb.id, name: nb.name, icon: "🏘️", x, y,
      note: nb.blurb, linked: !!s.bridges?.open.includes(nb.id) });
  });
  MARKETS.forEach((m, i) => {
    const a = spin + Math.PI / 3 + i * 1.7;
    // Markets are ports and cities: they keep their distance, but stand on land.
    const [x, y] = roomNear(out, hx, hy, a, Math.max(20, (m.tripMs / 3_600_000) * UNITS_PER_HOUR));
    out.push({ key: `mk${m.id}`, kind: "market", id: m.id, name: m.name, icon: m.icon, x, y,
      note: m.blurb, locked: townhall < m.unlockAt, linked: townhall >= m.unlockAt });
  });
  for (const o of others) {
    const [x, y] = worldSpot(o.owner);
    out.push({ key: `pl${o.owner}`, kind: "player", id: o.owner, name: o.name, icon: "🏡", x, y, note: `${o.title} · ${o.residents} residents`, residents: o.residents, ...(parseCrest(o.crest) ? { crest: o.crest! } : {}) });
  }
  return out;
}

/** Rounds of the search for a camp's spot: how far from home, and the ground it wants. */
const CAMP_GROUND: Record<OutpostKind, (x: number, y: number) => boolean> = {
  lumber: (x, y) => biomeAt(x, y, 4) === "forest",
  mining: (x, y) => { const b = biomeAt(x, y, 4); return b === "mountain" || b === "hills"; },
  fishing: (x, y) => biomeAt(x, y, 4) === "sand",
};
/** A camp settles for ordinary land when its own kind of ground is farther than this. */
const CAMP_REACH = 180;

const wildCache = new Map<string, [number, number][]>();

/** Spots for the lost places and then the outposts round a town, clear of the places in `taken`. The search is long, so it is remembered. */
function wildSpots(seed: number, taken: Place[]): [number, number][] {
  const [home] = taken, key = `${seed}:${home.x},${home.y}`, had = wildCache.get(key);
  if (had) return had;
  const all = [...taken], out: [number, number][] = [], spin = roll(seed, 1, 89) * Math.PI * 2;
  const put = ([x, y]: [number, number]) => { out.push([x, y]); all.push({ ...home, x, y }); };
  const inRing = { 1: 0, 2: 0, 3: 0 };
  for (const p of LOST_PLACES) {
    const k = inRing[p.ring]++, a = spin + (k + p.ring / 3 + 0.5 * roll(seed, p.id, 97)) * (Math.PI / 2);
    put(roomNear(all, home.x, home.y, a, { 1: 22, 2: 38, 3: 58 }[p.ring] + 8 * roll(seed, p.id, 101)));
  }
  OUTPOST_ORDER.forEach((kind, i) => {
    let spot: [number, number] | null = null;
    for (let r = 24; r < CAMP_REACH && !spot; r += 3)
      for (let k = 0; k < 24 && !spot; k++) {
        const a = spin + i * 2.1 + (k / 24) * Math.PI * 2, x = Math.round(home.x + Math.cos(a) * r), y = Math.round(home.y + Math.sin(a) * r);
        if (CAMP_GROUND[kind](x, y) && all.every((q) => Math.hypot(q.x - x, q.y - y) >= TOWN_ROOM)) spot = [x, y];
      }
    put(spot ?? roomNear(all, home.x, home.y, spin + i * 2.1 + 1, 30));
  });
  // The empty valley for a second settlement comes last, so that it moves nothing else.
  let vale: [number, number] | null = null;
  for (let r = 26; r < 90 && !vale; r += 2)
    for (let k = 0; k < 24 && !vale; k++) {
      const a = spin + 4 + (k / 24) * Math.PI * 2, x = Math.round(home.x + Math.cos(a) * r), y = Math.round(home.y + Math.sin(a) * r), b = biomeAt(x, y, 4);
      if ((b === "grass" || b === "meadow") && all.every((q) => Math.hypot(q.x - x, q.y - y) >= TOWN_ROOM)) vale = [x, y];
    }
  put(vale ?? roomNear(all, home.x, home.y, spin + 4, 34));
  wildCache.set(key, out);
  return out;
}

function colonyPlace(s: GameState, townhall: number, [x, y]: [number, number]): Place {
  const c = s.colony;
  return { key: "colony", kind: "colony", id: c?.tier ?? 0, name: c?.name ?? "An empty valley", icon: c ? COLONY_TRADES[c.trade].icon : "🏞️", x, y,
    note: c ? `${COLONY_TIERS[c.tier].name} · ${COLONY_TRADES[c.trade].name.toLowerCase()}` : "Good soil and clean water, and nobody lives here.", hidden: !c, linked: !!c, locked: !c && townhall < COLONY_TIERS[1].unlockAt };
}

/** The lost places and outposts round the player's town. `places` are the towns, home first (worldPlaces). */
export function wildPlaces(s: GameState, townhall: number, places: Place[]): Place[] {
  const spots = wildSpots(s.seed, places.filter((p) => p.kind === "home" || p.kind === "neighbour" || p.kind === "market"));
  return [
    ...LOST_PLACES.map((p, i): Place => {
      const hidden = !isFound(s, p.id);
      return { key: `lost${p.id}`, kind: "lost", id: p.id, name: hidden ? "Unexplored" : p.name, icon: hidden ? "❔" : "🗺️", x: spots[i][0], y: spots[i][1],
        note: hidden ? "Something stands here, deep in the mist." : p.tale, hidden, locked: hidden && townhall < RINGS[p.ring].unlockAt };
    }),
    ...OUTPOST_ORDER.map((kind, i): Place => {
      const o = outpostOf(s, kind), [x, y] = spots[LOST_PLACES.length + i];
      return { key: `camp_${kind}`, kind: "outpost", id: kind, name: OUTPOSTS[kind].name, icon: OUTPOSTS[kind].icon, x, y, note: OUTPOSTS[kind].text, hidden: !o, linked: !!o, locked: !o && townhall < OUTPOSTS[kind].unlockAt };
    }),
    colonyPlace(s, townhall, spots[LOST_PLACES.length + OUTPOST_ORDER.length]),
  ];
}

/** The island shared with a friend (isle.ts), when there is one. */
export const islePlaces = (s: GameState): Place[] => (s.isle?.name && s.isle.at ? [{ key: "isle", kind: "isle", id: 0, name: s.isle.name, icon: "🏝️", x: s.isle.at[0], y: s.isle.at[1], note: "The island you build on with a friend." }] : []);

// ------------------------------------------------------------------ the sea
/** The sea as a grid, for finding a boat's way round the land. */
const SEA_CELL = 25, SEA_N = WORLD_SIZE / SEA_CELL;
let seaGrid: Uint8Array | null = null;
function seaCells() {
  if (seaGrid) return seaGrid;
  const wet = new Uint8Array(SEA_N * SEA_N);
  for (let j = 0; j < SEA_N; j++) for (let i = 0; i < SEA_N; i++) wet[j * SEA_N + i] = worldHeight((i + 0.5) * SEA_CELL, (j + 0.5) * SEA_CELL, 4) < -0.03 ? 1 : 0;
  // Only the open sea, reached from the corner of the world: a lake is no way to a far port.
  seaGrid = new Uint8Array(SEA_N * SEA_N);
  const queue = [0];
  seaGrid[0] = 1;
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q], i = c % SEA_N, j = Math.floor(c / SEA_N);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + a, nj = j + b, n = nj * SEA_N + ni;
      if (ni < 0 || nj < 0 || ni >= SEA_N || nj >= SEA_N || !wet[n] || seaGrid[n]) continue;
      seaGrid[n] = 1;
      queue.push(n);
    }
  }
  return seaGrid;
}
/** Roughly where each far port lies; it stands on the nearest beach. */
const PORT_AT: [number, number][] = [[900, 1100], [3300, 900], [1100, 3300], [3200, 3300]];
let portSpots: [number, number][] | null = null;

const portOrder = new Map<string, number[]>();

/** The four far ports, each on a beach with open water beside it. With a home given, the ports are dealt out by how far the sea road is, so the longest voyage is the longest line on the map. */
export function portPlaces(townhall: number, home?: { x: number; y: number }): Place[] {
  portSpots ??= PORT_AT.map(([px, py]) => {
    for (let r = 0; r < 900; r += 8)
      for (let k = 0, n = Math.max(1, Math.round(r / 3)); k < n; k++) {
        const x = Math.round(px + Math.cos((k / n) * Math.PI * 2) * r), y = Math.round(py + Math.sin((k / n) * Math.PI * 2) * r);
        const i = Math.floor(x / SEA_CELL), j = Math.floor(y / SEA_CELL);
        if (i < 1 || j < 1 || i >= SEA_N - 1 || j >= SEA_N - 1 || biomeAt(x, y, 6) !== "sand") continue;
        const g = seaCells();
        if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[(j + b) * SEA_N + i + a])) return [x, y];
      }
    return landNear(px, py);
  });
  const spots = portSpots, key = home ? `${home.x},${home.y}` : "";
  let order = portOrder.get(key);
  if (!order) {
    order = spots.map((_, i) => i);
    if (home) {
      const far = spots.map(([x, y]) => { const r = seaRoute(home, { x, y }); return r.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - r[i][0], p[1] - r[i][1]), 0); });
      const trips = PORTS.map((_, i) => i).sort((a, b) => PORTS[a].tripMs - PORTS[b].tripMs), near = [...order].sort((a, b) => far[a] - far[b]);
      trips.forEach((p, k) => { order![p] = near[k]; });
    }
    portOrder.set(key, order);
  }
  return PORTS.map((p, i) => ({ key: `port${p.id}`, kind: "port", id: p.id, name: p.name, icon: p.icon, x: spots[order![i]][0], y: spots[order![i]][1], note: p.blurb, locked: townhall < p.unlockAt }));
}

const routeCache = new Map<string, [number, number][]>();

/** The way by sea from the coast nearest a town to a port, as points in world units, port last. */
export function seaRoute(home: { x: number; y: number }, port: { x: number; y: number }): [number, number][] {
  const key = `${home.x},${home.y}>${port.x},${port.y}`, had = routeCache.get(key);
  if (had) return had;
  const g = seaCells(), cell = (v: number) => Math.max(0, Math.min(SEA_N - 1, Math.floor(v / SEA_CELL)));
  const mid = (c: number): [number, number] => [((c % SEA_N) + 0.5) * SEA_CELL, (Math.floor(c / SEA_N) + 0.5) * SEA_CELL];
  // From the water beside the port outward over all the sea it can reach, in rings (eight ways, no cutting corners of land).
  const from = new Int32Array(SEA_N * SEA_N).fill(-1);
  let start = -1, near = Infinity;
  for (let j = cell(port.y) - 2; j <= cell(port.y) + 2; j++) for (let i = cell(port.x) - 2; i <= cell(port.x) + 2; i++) {
    if (i < 0 || j < 0 || i >= SEA_N || j >= SEA_N || !g[j * SEA_N + i]) continue;
    const [x, y] = mid(j * SEA_N + i), d = Math.hypot(x - port.x, y - port.y);
    if (d < near) { near = d; start = j * SEA_N + i; }
  }
  const out: [number, number][] = [];
  if (start >= 0) {
    from[start] = start;
    const queue = [start];
    let land = start, best = Infinity;
    for (let q = 0; q < queue.length; q++) {
      const c = queue[q], i = c % SEA_N, j = Math.floor(c / SEA_N), [x, y] = mid(c), d = Math.hypot(x - home.x, y - home.y);
      if (d < best) { best = d; land = c; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + a, nj = j + b, n = nj * SEA_N + ni;
        if (ni < 0 || nj < 0 || ni >= SEA_N || nj >= SEA_N || !g[n] || from[n] >= 0 || (a && b && (!g[j * SEA_N + ni] || !g[nj * SEA_N + i]))) continue;
        from[n] = c;
        queue.push(n);
      }
    }
    for (let c = land; ; c = from[c]) { out.push(mid(c)); if (from[c] === c) break; }
    // Even out the steps of the grid.
    for (let k = 0; k < 6; k++) for (let i = 1; i < out.length - 1; i++) out[i] = [(out[i - 1][0] + out[i][0] * 2 + out[i + 1][0]) / 4, (out[i - 1][1] + out[i][1] * 2 + out[i + 1][1]) / 4];
  }
  out.push([port.x, port.y]);
  routeCache.set(key, out);
  return out;
}

/** A point a share `f` of the way along a route, and which way it runs there. */
export function alongRoute(route: [number, number][], f: number) {
  const seg = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]));
  let d = Math.max(0, Math.min(1, f)) * seg.reduce((n, x) => n + x, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const [a, b] = [route[i], route[i + 1]], k = seg[i] ? Math.min(1, d / seg[i]) : 0;
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, dx: b[0] - a[0], dy: b[1] - a[1] };
    }
    d -= seg[i];
  }
  return { x: route[0][0], y: route[0][1], dx: 1, dy: 0 };
}

/** Where each caravan is on its way: out to the market for the first half of the trip, then back. */
export function caravanPositions(s: GameState, places: Place[], now: number) {
  return (s.caravans ?? []).flatMap((c) => {
    const m = places.find((p) => p.kind === "market" && p.id === c.market);
    if (!m || !marketById(c.market)) return [];
    const f = Math.min(1, Math.max(0, (now - c.departs) / (c.returns - c.departs)));
    const d = f < 0.5 ? f * 2 : 2 - f * 2;
    const home = places[0];
    return [{ id: c.id, market: c.market, along: d, x: home.x + (m.x - home.x) * d, y: home.y + (m.y - home.y) * d, heading: f < 0.5 ? "out" : "home" as "out" | "home", good: c.good }];
  });
}
