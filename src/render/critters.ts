// Pets and wild animals: cats and dogs about the streets, deer and foxes in the
// woods. Blender models (scripts/props/edenbridge_wilds.py), baked in two
// headings and mirrored for the others. Purely visual: where each one is
// follows from the clock and the town, and nothing is stored.

import { gameRoom, isWay, MAP_SIZE, isHome, type Analysis, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { emojiBubble } from "./buildings";
import { drawHeading } from "./horses";

type Obj = { depth: number; draw: () => void };
export const PETS = ["cat_ginger", "dog_hound", "cat_ink", "dog_collie", "cat_tabby", "dog_cream"];
const MAX_PETS = 10;
const NAMES = ["Biscuit", "Pepper", "Moss", "Button", "Clover", "Smudge", "Barley", "Nettle", "Pip", "Acorn", "Tansy", "Crumb", "Bramble", "Soot", "Honey", "Thistle"];
const COATS: Record<string, string> = { cat_ginger: "ginger cat", dog_hound: "hound", cat_ink: "black cat", dog_collie: "collie", cat_tabby: "grey cat", dog_cream: "cream dog" };
/** One pet to this many homes. */
const HOMES_PER_PET = 3;

type Walk = { path: [number, number][]; kind: string; seed: number };
let pets: { key: GameState["buildings"]; walks: Walk[] } | null = null;

/** A stroll of up to nine road tiles, starting beside a home. */
export function stroll(x: number, y: number, seed: number, isRoad: (x: number, y: number) => boolean) {
  const path: [number, number][] = [[x, y]], seen = new Set([y * MAP_SIZE + x]);
  while (path.length < 9) {
    const [cx, cy] = path[path.length - 1];
    const next = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).map(([a, b]) => [cx + a, cy + b] as [number, number]).filter(([a, b]) => isRoad(a, b) && !seen.has(b * MAP_SIZE + a));
    if (!next.length) break;
    const go = next[Math.floor(hash(seed, path.length) * next.length)];
    seen.add(go[1] * MAP_SIZE + go[0]);
    path.push(go);
  }
  return path;
}

function petWalks(s: GameState, a: Analysis): Walk[] {
  if (pets?.key === s.buildings) return pets.walks;
  const roads = new Set(s.buildings.filter((b) => isWay(b.type) && b.level > 0).map((b) => b.id));
  const isRoad = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && roads.has(a.occupancy[y * MAP_SIZE + x]);
  const homes = s.buildings.filter((b) => isHome(b.type) && b.level > 0).sort((p, q) => hash(p.id, 91) - hash(q.id, 91));
  const walks: Walk[] = [], want = Math.min(MAX_PETS, Math.ceil(homes.length / HOMES_PER_PET));
  for (const h of homes) {
    if (walks.length >= want) break;
    let door: [number, number] | null = null;
    for (let y = h.y - 1; y <= h.y + 2 && !door; y++) for (let x = h.x - 1; x <= h.x + 2 && !door; x++) if (isRoad(x, y)) door = [x, y];
    if (!door) continue;
    const path = stroll(...door, h.id, isRoad);
    if (path.length > 1) walks.push({ path, kind: PETS[(h.id + walks.length) % PETS.length], seed: h.id });
  }
  pets = { key: s.buildings, walks };
  return walks;
}

/** There and back along a path of `len` tiles, with a rest at each end: how far along, which way, and whether it is resting. */
export function outing(len: number, speed: number, rest: number, seconds: number) {
  const leg = len / speed, round = 2 * (leg + rest), u = ((seconds % round) + round) % round;
  if (u < leg) return { at: u * speed, way: 1, resting: false };
  if (u < leg + rest) return { at: len, way: 1, resting: true };
  if (u < 2 * leg + rest) return { at: len - (u - leg - rest) * speed, way: -1, resting: false };
  return { at: 0, way: -1, resting: true };
}

/** Where on its path a pet walks: along one side of the road, corners joined, so it never jumps when it turns or turns back. */
export function petSpot(path: [number, number][], at: number): [number, number] {
  const last = path.length - 1, i = Math.min(last - 1, Math.floor(at)), f = at - i, SIDE = 0.32;
  const normal = (k: number) => [-(path[k + 1][1] - path[k][1]), path[k + 1][0] - path[k][0]];
  const corner = (k: number): [number, number] => {
    const a = normal(Math.max(0, k - 1)), b = normal(Math.min(last - 1, k)), straight = a[0] === b[0] && a[1] === b[1];
    return [path[k][0] + 0.5 + (straight ? a[0] : a[0] + b[0]) * SIDE, path[k][1] + 0.5 + (straight ? a[1] : a[1] + b[1]) * SIDE];
  };
  const p = corner(i), q = corner(i + 1);
  return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
}

export interface Pet { home: number; name: string; coat: string; cat: boolean; /** One without a home, or which of the pets families have taken in (pets.ts). */ stray?: boolean; kept?: number; /** It has a bubble over it: a tap on that counts, whatever stands in front. */ wants?: boolean }
/** The pets on the last frame, for a tap; and which one was petted, and when. */
let about: (Pet & { px: number; py: number; x: number; y: number })[] = [], petted: { home: number; at: number } | null = null;
const PETTED_MS = 3500;

/** The pet at a point on the map (world pixels), if one can be seen there. */
export function petAt(wx: number, wy: number, slack: number, hidden: (x: number, y: number) => boolean): Pet | null {
  let best: Pet | null = null, near = Infinity;
  for (const p of about) {
    const d = Math.min(Math.hypot(wx - p.px, wy - (p.py - 5)), p.wants ? Math.hypot(wx - p.px, wy - (p.py - 26)) : Infinity);
    if (d < 9 + slack && d < near && (p.wants || !hidden(p.x, p.y))) { near = d; best = p; }
  }
  return best;
}
export const petsAbout = () => about;
/** Somebody else's animal, drawn this frame (pets.ts). */
export const seePet = (p: (typeof about)[number]) => { about.push(p); };
export const isStroked = (home: number, t: number) => petted?.home === home && t - petted.at < PETTED_MS;
export const strokePet = (p: Pet) => { petted = { home: p.home, at: performance.now() }; };

export function animal(ctx: Ctx, key: string, x: number, y: number, dx: number, dy: number, w: number) {
  const [px, py] = P(x, y);
  ctx.fillStyle = "rgba(20,30,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(px, py + 0.5, w, w * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  drawHeading(ctx, `pet_${key}`, dx, dy, px, py);
}

type Trail = { x: number; y: number; dx: number; dy: number; len: number };
let trails: { terrain: TerrainMap; key: GameState["buildings"]; list: Trail[] } | null = null;

/** Lines between the trees where a wild animal can walk: along the edge between two rows of free forest tiles. */
function wildTrails(s: GameState, a: Analysis, terrain: TerrainMap): Trail[] {
  if (trails?.key === s.buildings && trails.terrain === terrain) return trails.list;
  const free = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && !a.occupancy[y * MAP_SIZE + x] && terrain[y * MAP_SIZE + x] !== "water";
  const wood = (x: number, y: number) => free(x, y) && terrain[y * MAP_SIZE + x] === "forest";
  const all: (Trail & { r: number })[] = [];
  for (let y = 1; y < MAP_SIZE; y++) for (let x = 1; x < MAP_SIZE; x++) {
    if (!wood(x, y) && !wood(x - 1, y - 1)) continue;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      let len = 0;
      while (len < 4 && (dx ? free(x + len, y) && free(x + len, y - 1) : free(x, y + len) && free(x - 1, y + len))) len++;
      if (len < 2) continue;
      // The near edge of a wood first: trees standing in front would hide the animal.
      let hidden = 0;
      for (let k = 0; k < len; k++) for (const d of [0, 1]) if (wood(x + dx * k + dy * d, y + dy * k + dx * d)) hidden++;
      all.push({ x, y, dx, dy, len, r: hash(x * 3 + dx + s.seed % 997, y * 5 + dy) + hidden });
    }
  }
  all.sort((p, q) => p.r - q.r);
  const list: Trail[] = [];
  for (const t of all) {
    if (list.length >= 6) break;
    if (list.every((o) => Math.hypot(o.x - t.x, o.y - t.y) > 6)) list.push(t);
  }
  trails = { terrain, key: s.buildings, list };
  return list;
}

/** Every animal in view, for the depth sort. `sun` is 0 at night: the dogs go in, and the foxes come out. */
export function critterDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, t: number, sun: number, visible: (x: number, y: number) => boolean): Obj[] {
  const out: Obj[] = [], night = sun < 0.05;
  about = [];
  for (const { path, kind, seed } of petWalks(s, a)) {
    const cat = kind.startsWith("cat");
    if (night && !cat) continue;
    const len = path.length - 1, o = outing(len, cat ? 0.5 : 0.75, cat ? 14 : 7, t / 1000 + seed * 13);
    const i = Math.min(len - 1, Math.floor(o.at)), [x0, y0] = path[i], [x1, y1] = path[i + 1];
    const dx = (x1 - x0) * o.way, dy = (y1 - y0) * o.way, [x, y] = petSpot(path, o.at), [px, py] = P(x, y);
    if (!visible(px, py)) continue;
    about.push({ home: seed, name: NAMES[Math.floor(hash(seed, 17) * NAMES.length)], coat: COATS[kind], cat, px, py, x, y });
    const loved = isStroked(seed, t);
    const pose = o.resting ? "s" : Math.floor(t / (cat ? 230 : 190) + seed) % 2 ? "a" : "b";
    out.push({ depth: x + y + 0.03, draw: () => { animal(ctx, `${kind}_${pose}`, x, y, dx, dy, cat ? 5 : 6.5); if (loved) emojiBubble(ctx, P(x, y, 26), "❤️", t, "#f472b6"); } });
  }
  wildTrails(s, a, terrain).forEach((w, k) => {
    // Every third trail is a fox's; by full day only one fox is about. Wolves take the foxes' trails while a pack is here.
    const wild = s.woods, wolves = Math.floor(wild?.pack ?? 0), low = k % 3 === 2, wolf = low && wolves > 0, fox = low && !wolf, boar = k % 3 === 1 && !!wild;
    if (fox && k > 2 && sun > 0.5) return;
    // As many deer and boar as the woods are full of (hunting.ts).
    const g = boar ? "boar" : "deer", full = wild ? wild[g] / Math.max(1, gameRoom(s, g)) : 0.6;
    const herd = wolf ? Math.min(3, k > 2 ? wolves - 3 : wolves) : fox ? 1 : Math.min(3, Math.ceil(full * 3 - 0.05));
    for (let n = 0; n < herd; n++) {
      const o = outing(w.len, fox ? 0.8 : wolf ? 0.6 : 0.32, fox ? 5 : wolf ? 9 : 16, t / 1000 + k * 37 + n * 5), off = (n - (herd - 1) / 2) * 0.42;
      const x = w.x + w.dx * o.at + w.dy * off, y = w.y + w.dy * o.at + w.dx * off, dx = w.dx * o.way, dy = w.dy * o.way;
      if (!visible(...P(x, y))) continue;
      const pose = o.resting && !fox ? "s" : o.resting ? "a" : Math.floor(t / (fox ? 170 : wolf ? 210 : 330) + n) % 2 ? "a" : "b";
      out.push({ depth: x + y, draw: () => animal(ctx, `${fox ? "fox" : wolf ? "wolf" : boar ? "boar" : n ? "deer" : "stag"}_${pose}`, x, y, dx, dy, fox ? 7 : 9) });
    }
  });
  return out;
}
