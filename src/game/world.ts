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
import type { GameState } from "./sim";

export type PlaceKind = "home" | "neighbour" | "market" | "player" | "hall";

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
  for (let k = 0; k < 40; k++) {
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
