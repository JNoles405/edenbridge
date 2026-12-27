// The people of Edenbridge, drawn from KayKit Adventurers characters (CC0, by
// Kay Lousberg) baked into animated atlases by scripts/bake (?chars).
//
// Two kinds of people walk the map:
//   - workers: one figure per assigned worker (up to MAX_SHOWN per building),
//     who walk out to a tree, rock or field, work it, and carry the goods home.
//   - townsfolk: idle residents wandering the roads (effects.ts walkers).
//
// Everything here is presentation. Production is decided by the simulation in
// src/game; a figure chopping a tree does not make the wood, it shows it.

import { BUILDINGS, isWay, MAP_SIZE, type Analysis, type Building, type BuildingType, type GameState, type TerrainMap } from "@/game";
import { loadJson } from "./assets";
import { lacks } from "./ready";
import { loadArt } from "./packs";
import { P, hash, type Ctx } from "./draw";
import { drawSpriteAt } from "./sprites";
import { chipBurst } from "./effects";
import { clearLine, walkable, wayTo, type Point } from "./routes";

// ------------------------------------------------------------------ atlases

/** The last three only soldiers have. */
export type Anim = "walk" | "idle" | "chop" | "tend" | "run" | "fall" | "cheer";
type Anims = Partial<Record<Anim, { frames: number; fps: number; once?: boolean }>>;

interface CharManifest {
  spr: number;
  cell: [number, number];
  anchor: [number, number];
  anims: Anims;
  facings: string[];
  /** Soldiers have cells and animations of their own: a spear needs room. */
  characters: Record<string, { w: number; h: number; cell?: [number, number]; anchor?: [number, number]; anims?: Anims }>;
}

let manifest: CharManifest | null = null;
const atlases = new Map<string, HTMLImageElement>();
let started = false;

export function loadCharacters() {
  if (started || typeof window === "undefined") return;
  started = true;
  loadJson<CharManifest>("/sprites/characters.json", (m) => {
    manifest = m;
    for (const key of Object.keys(m.characters)) if (!key.startsWith("in_")) void loadArt(`char_${key}`, (img) => atlases.set(key, img));
  });
}

const asked = new Set<string>();
/** The large figures seen indoors ("in_") are fetched only when a door is opened. True once this one is here. */
export function wantCharacter(key: string) {
  if (manifest?.characters[key] && !asked.has(key)) {
    asked.add(key);
    void loadArt(`char_${key}`, (img) => atlases.set(key, img));
  }
  return atlases.has(key);
}

export const VILLAGERS = ["villager_a", "villager_b", "villager_c", "villager_d"];

/**
 * Draw a character with its feet at world pixel (px, py), facing tile
 * direction (dx, dy). Atlases hold two facings (tile +x and tile -y); the
 * other two are mirror images. `t` is in ms and drives the animation frame.
 */
export function drawCharacter(ctx: Ctx, who: string, anim: Anim, dx: number, dy: number, t: number, px: number, py: number) {
  const img = atlases.get(who);
  const m = manifest;
  if (!img || !m) { if (!m || m.characters[who]) lacks(`char_${who}`); return false; }
  const own = m.characters[who], anims = own?.anims ?? m.anims, a = anims[anim];
  if (!a) return false;
  const at = Math.floor((t / 1000) * a.fps), frame = a.once ? Math.min(a.frames - 1, Math.max(0, at)) : at % a.frames;
  const sx = dx - dy, sy = dx + dy; // direction on screen
  const row = Object.keys(anims).indexOf(anim) * 2 + (sy >= 0 ? 0 : 1);
  const k = 1 / m.spr;
  const [cw, ch] = own?.cell ?? m.cell, [ax, ay] = own?.anchor ?? m.anchor;
  if (!who.startsWith("in_")) {
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(px, py, 4, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(px, py);
  if (sx < 0) ctx.scale(-1, 1);
  ctx.drawImage(img, frame * cw, row * ch, cw, ch, -ax * k, -ay * k, cw * k, ch * k);
  ctx.restore();
  return true;
}

/** A carried good, drawn on the shoulder of a figure standing at (px, py). */
export function drawCarry(ctx: Ctx, key: string, px: number, py: number) {
  return drawSpriteAt(ctx, key, px, py - 15);
}

// ----------------------------------------------------------------- workers

type Job = "wood" | "stone" | "field" | "shop";

const JOBS: Partial<Record<BuildingType, { job: Job; who: string; anim: Anim; work: number; carry: string }>> = {
  woodcutter: { job: "wood", who: "woodcutter", anim: "chop", work: 6500, carry: "carry_log" },
  quarry: { job: "stone", who: "quarryman", anim: "chop", work: 5200, carry: "carry_stone" },
  farm: { job: "field", who: "farmer", anim: "tend", work: 3400, carry: "carry_sack" },
  bakery: { job: "shop", who: "villager_c", anim: "tend", work: 3000, carry: "carry_sack" },
  sawmill: { job: "shop", who: "villager_d", anim: "tend", work: 3000, carry: "carry_log" },
  shipyard: { job: "shop", who: "villager_c", anim: "tend", work: 2400, carry: "carry_log" },
  university: { job: "shop", who: "villager_a", anim: "tend", work: 2600, carry: "carry_sack" },
  museum: { job: "shop", who: "villager_a", anim: "tend", work: 2600, carry: "carry_sack" },
  harbour: { job: "shop", who: "villager_d", anim: "tend", work: 2400, carry: "carry_sack" },
  tavern: { job: "shop", who: "villager_b", anim: "tend", work: 2600, carry: "carry_sack" },
  orchard: { job: "shop", who: "farmer", anim: "tend", work: 3400, carry: "carry_sack" },
  dairy: { job: "shop", who: "farmer", anim: "tend", work: 3200, carry: "carry_sack" },
  apiary: { job: "shop", who: "villager_b", anim: "tend", work: 3400, carry: "carry_sack" },
  watermill: { job: "shop", who: "villager_d", anim: "tend", work: 3000, carry: "carry_sack" },
  landing: { job: "shop", who: "villager_c", anim: "tend", work: 2400, carry: "carry_sack" },
  warehouse: { job: "shop", who: "villager_a", anim: "tend", work: 3000, carry: "carry_sack" },
};

/** Most figures shown per building; more workers still count, they just stay indoors. */
const MAX_SHOWN = 4;
const SPEED = 0.85; // tiles per second
const REACH = 4; // how far workers go for trees and rocks
const FALL_MS = 900;
const REGROW_MS = 50_000;
const GROW_MS = 2500;

interface Worker {
  /** Off for the day, or out on an errand (errands.ts): they finish the job in hand and start no other. */
  off?: boolean;
  /** Just come into being: nobody has seen them yet. */
  fresh?: boolean;
  b: number;
  who: string;
  job: Job;
  anim: Anim;
  carryKey: string;
  work: number;
  /** "picket": on strike, standing outside the workplace. */
  phase: "home" | "out" | "work" | "back" | "picket";
  /** Walk from (fx,fy) to (tx,ty); p is 0..1 along it. */
  fx: number; fy: number; tx: number; ty: number; p: number;
  /** Corners still to turn on this walk, and the whole way out, to come home by. */
  way: Point[];
  out: Point[];
  until: number;
  /** Tile being worked (index into the map), or -1. */
  tile: number;
  face: [number, number];
  carrying: boolean;
  swings: number;
  seed: number;
  /** Its building is on the night shift, so night does not send it home. */
  ns?: boolean;
}

const workers = new Map<string, Worker>();
/** Farm footprints, for drawing field hands over their crops. */
const fieldOf = new Map<number, { x: number; y: number; s: number }>();
/** Trees cut down: tile index -> renderer time it was felled. */
const felled = new Map<number, number>();
/** Tiles being chopped right now, for the shake. */
const chopping = new Set<number>();
// Testing hooks (like window.edenPhase): inspect figures and felled trees from the console.
if (typeof window !== "undefined") Object.assign(window, { edenWorkers: workers, edenFelled: felled });

export interface TreeFx {
  stump: boolean;
  angle: number; // falling rotation, radians
  scale: number; // regrowth
  shake: number; // 0..1
}
const STILL: TreeFx = { stump: false, angle: 0, scale: 1, shake: 0 };

/** How the first tree on a forest tile should look now. */
export function treeFx(tile: number, t: number): TreeFx {
  const at = felled.get(tile);
  if (at === undefined) return chopping.has(tile) ? { ...STILL, shake: 1 } : STILL;
  const e = t - at;
  if (e < FALL_MS) return { stump: false, angle: Math.pow(e / FALL_MS, 2) * 1.45, scale: 1, shake: 0 };
  if (e < REGROW_MS) return { stump: true, angle: 0, scale: 1, shake: 0 };
  if (e < REGROW_MS + GROW_MS) return { stump: false, angle: 0, scale: (e - REGROW_MS) / GROW_MS, shake: 0 };
  felled.delete(tile);
  return STILL;
}

export const isFelled = (tile: number, t: number) => {
  const at = felled.get(tile);
  return at !== undefined && t - at >= FALL_MS * 0.6 && t - at < REGROW_MS + GROW_MS;
};

/** What stands on each tile, as of the last updateWorkers. */
let plots: ArrayLike<number> = [], byPlot = new Map<number, Building>();

/** Tiles nobody can walk on: off the map, water, and every building but a road or a bridge. */
const shut = (terrain: TerrainMap) => (x: number, y: number) => {
  if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) return true;
  const i = y * MAP_SIZE + x, on = plots[i] ? byPlot.get(plots[i]) : undefined;
  return on ? !isWay(on.type) : terrain[i] === "water";
};

/** The point on a building's footprint edge nearest (x, y), nudged outside. */
function doorToward(bx: number, by: number, s: number, x: number, y: number): [number, number] {
  const cx = Math.min(bx + s, Math.max(bx, x)), cy = Math.min(by + s, Math.max(by, y));
  const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1;
  return [cx + (dx / d) * 0.2, cy + (dy / d) * 0.2];
}

/** Set off along a way with corners in it. */
function follow(w: Worker, way: Point[]) {
  w.way = way.slice(2);
  startWalk(w, ...way[0], ...way[1]);
}

function startWalk(w: Worker, fx: number, fy: number, tx: number, ty: number) {
  w.fx = fx; w.fy = fy; w.tx = tx; w.ty = ty; w.p = 0;
  const d = Math.hypot(tx - fx, ty - fy);
  if (d > 0.01) w.face = [(tx - fx) / d, (ty - fy) / d];
}

const pos = (w: Worker) => ({ x: w.fx + (w.tx - w.fx) * w.p, y: w.fy + (w.ty - w.fy) * w.p });

export function updateWorkers(state: GameState, a: Analysis, terrain: TerrainMap, t: number, dt: number, night: boolean) {
  const n = MAP_SIZE;
  const byId = new Map(state.buildings.map((b) => [b.id, b]));
  plots = a.occupancy;
  byPlot = byId;
  // Which figures should exist.
  const want = new Set<string>();
  for (const b of state.buildings) {
    const spec = JOBS[b.type];
    const rep = a.reports.get(b.id);
    if (!spec || !rep?.active) continue;
    const shown = Math.min(MAX_SHOWN, rep.staffed);
    for (let i = 0; i < shown; i++) {
      const key = `${b.id}:${i}`;
      want.add(key);
      if (workers.has(key)) continue;
      const s = BUILDINGS[b.type].size;
      const [dx, dy] = doorToward(b.x, b.y, s, b.x + s + 1, b.y + s / 2);
      workers.set(key, {
        b: b.id, who: spec.who, job: spec.job, anim: spec.anim, carryKey: spec.carry, work: spec.work,
        phase: "home", fx: dx, fy: dy, tx: dx, ty: dy, p: 1, way: [], out: [], until: t + 400 + hash(b.id, i) * 3000,
        tile: -1, face: [1, 0], carrying: false, swings: 0, seed: hash(i, b.id), fresh: true,
      });
    }
  }
  for (const [key, w] of workers) if (!want.has(key)) { if (w.tile >= 0) chopping.delete(w.tile); workers.delete(key); }

  fieldOf.clear();
  for (const b of state.buildings) if (b.type === "farm") fieldOf.set(b.id, { x: b.x, y: b.y, s: BUILDINGS.farm.size });

  const blocked = shut(terrain);
  const claimed = new Set<number>();
  for (const w of workers.values()) if (w.tile >= 0) claimed.add(w.tile);

  for (const w of workers.values()) {
    const b = byId.get(w.b)!;
    const s = BUILDINGS[b.type].size;
    w.ns = !!b.nightShift;
    const dark = (night && !w.ns) || !!w.off;
    // On strike: down tools, walk out front and stand there until it is over.
    if (b.strike) {
      if (w.out.length && (w.phase === "out" || w.phase === "work")) {
        // Out in the woods: home the way they came, then out front with the others.
        if (w.tile >= 0) { chopping.delete(w.tile); claimed.delete(w.tile); w.tile = -1; }
        goHome(w);
        w.carrying = false;
      } else if (w.phase === "back" && w.out.length) {
        if (stroll(w, dt)) { w.phase = "home"; w.out = []; }
      } else if (w.phase !== "picket") {
        if (w.tile >= 0) { chopping.delete(w.tile); claimed.delete(w.tile); w.tile = -1; }
        const here = w.phase === "home" ? { x: w.fx + (w.tx - w.fx) * w.p, y: w.fy + (w.ty - w.fy) * w.p } : pos(w);
        // Spread along the front (+x) edge, one step outside it, facing the viewer.
        const spotX = b.x + s + 0.55 + (w.seed % 0.25), spotY = b.y + 0.35 + w.seed * (s - 0.7);
        const [doorX, doorY] = doorToward(b.x, b.y, s, spotX, spotY);
        startWalk(w, w.phase === "home" ? doorX : here.x, w.phase === "home" ? doorY : here.y, spotX, spotY);
        w.phase = "picket";
        w.carrying = false;
      } else if (w.p < 1) {
        const d = Math.hypot(w.tx - w.fx, w.ty - w.fy) || 0.01;
        w.p = Math.min(1, w.p + ((dt / 1000) * SPEED) / d);
        if (w.p >= 1) w.face = [0.7, 0.7];
      }
      continue;
    }
    if (w.phase === "picket") {
      // Strike over: back inside, then the usual round.
      const here = pos(w);
      const [doorX, doorY] = doorToward(b.x, b.y, s, here.x, here.y);
      w.way = [];
      startWalk(w, here.x, here.y, doorX, doorY);
      w.phase = "back";
      continue;
    }
    // Nightfall ends the shift: finish the job in hand and walk home.
    if (dark && w.phase === "work") w.until = Math.min(w.until, t);
    if (w.phase === "home") {
      if (t < w.until || dark) continue;
      // Pick the next piece of work.
      let tx = 0, ty = 0;
      if (w.job === "wood" || w.job === "stone") {
        const kind = w.job === "wood" ? "forest" : "rock";
        // Only what can be walked to: a wood across the river, or shut in behind houses, is left alone.
        const from = walkable(blocked, b.x, b.y, s, REACH);
        const options: number[] = [];
        for (const i of from.keys()) if (!plots[i] && terrain[i] === kind && !claimed.has(i) && !(w.job === "wood" && felled.has(i))) options.push(i);
        if (!options.length) { w.until = t + 3000; continue; }
        // Prefer near tiles: sort a few random picks by distance.
        const cx = b.x + s / 2, cy = b.y + s / 2;
        const dist = (i: number) => Math.hypot((i % n) + 0.5 - cx, Math.floor(i / n) + 0.5 - cy);
        let best = options[Math.floor(Math.random() * options.length)];
        for (let k = 0; k < 3; k++) {
          const c = options[Math.floor(Math.random() * options.length)];
          if (dist(c) < dist(best)) best = c;
        }
        w.tile = best;
        claimed.add(best);
        // Stand on the near side of the tree or rock.
        const ox = (best % n) + (w.job === "wood" ? 0.3 : 0.5), oy = Math.floor(best / n) + (w.job === "wood" ? 0.35 : 0.55);
        const way = wayTo(blocked, from, b.x, b.y, s, best, [ox, oy]), [lx, ly] = way[way.length - 2];
        const d = Math.hypot(lx - ox, ly - oy) || 1, near = Math.min(0.42, d / 2);
        way[way.length - 1] = [ox + ((lx - ox) / d) * near, oy + ((ly - oy) / d) * near];
        w.out = way;
        follow(w, way);
      } else if (w.job === "field") {
        tx = b.x + 0.4 + Math.random() * (s - 0.8);
        ty = b.y + 0.4 + Math.random() * (s - 0.8);
        const [doorX, doorY] = doorToward(b.x, b.y, s, tx, ty);
        startWalk(w, doorX, doorY, tx, ty);
      } else {
        // Shops: a delivery to the road and back, then work at the door.
        // The first way round from there with nothing in the road.
        const ang = w.seed * Math.PI * 2 + t / 7000;
        let doorX = 0, doorY = 0, ok = false;
        for (let k = 0; k < 12 && !ok; k++) {
          tx = b.x + s / 2 + Math.cos(ang + (k * Math.PI) / 6) * (s / 2 + 1.2);
          ty = b.y + s / 2 + Math.sin(ang + (k * Math.PI) / 6) * (s / 2 + 1.2);
          [doorX, doorY] = doorToward(b.x, b.y, s, tx, ty);
          ok = clearLine(blocked, doorX, doorY, tx, ty);
        }
        if (!ok) { w.until = t + 3000; continue; }
        startWalk(w, doorX, doorY, tx, ty);
        w.carrying = true;
      }
      w.phase = "out";
      continue;
    }
    if (w.phase === "out" || w.phase === "back") {
      if (!stroll(w, dt)) continue;
      if (w.phase === "back") {
        w.out = [];
        w.phase = "home";
        w.carrying = false;
        w.until = t + 900 + Math.random() * 1800;
        continue;
      }
      if (w.job === "shop" && w.carrying) {
        // Delivered: walk back and work at the door.
        w.carrying = false;
        const [doorX, doorY] = doorToward(b.x, b.y, s, w.tx, w.ty);
        startWalk(w, w.tx, w.ty, doorX, doorY);
        w.phase = "back";
        w.until = 0;
        continue;
      }
      w.phase = "work";
      w.swings = 0;
      w.until = t + w.work * (0.8 + Math.random() * 0.4);
      if (w.job === "wood") chopping.add(w.tile);
      continue;
    }
    // Working.
    if (w.job === "wood" || w.job === "stone") {
      // One impact per swing, near the end of the overhead chop.
      // Same clock as the animation (see workerDraws); the axe lands about
      // three quarters of the way through the Throw clip.
      const period = 8000 / 9;
      const swing = Math.floor((t + w.seed * 5000 - period * 0.72) / period);
      if (swing !== w.swings) {
        w.swings = swing;
        const ix = (w.tile % n) + 0.5, iy = Math.floor(w.tile / n) + 0.5;
        chipBurst(ix - 0.1, iy - 0.1, w.job === "wood" ? "#c8925a" : "#b9bec4", 3);
      }
    }
    if (t < w.until) continue;
    if (w.job === "wood") {
      chopping.delete(w.tile);
      felled.set(w.tile, t);
    }
    if (w.job === "field" && Math.random() < 0.6) {
      // Tend another patch before heading in.
      const x = b.x + 0.4 + Math.random() * (s - 0.8), y = b.y + 0.4 + Math.random() * (s - 0.8);
      startWalk(w, w.tx, w.ty, x, y);
      w.phase = "out";
      continue;
    }
    if (w.out.length) goHome(w);
    else {
      const here = pos(w);
      const [doorX, doorY] = doorToward(b.x, b.y, s, here.x, here.y);
      startWalk(w, here.x, here.y, doorX, doorY);
      w.phase = "back";
    }
    w.tile = -1;
    w.carrying = true;
  }
}

/** Move along the walk; true once the last corner is behind them and they are there. */
function stroll(w: Worker, dt: number) {
  const d = Math.hypot(w.tx - w.fx, w.ty - w.fy) || 0.01;
  w.p = Math.min(1, w.p + ((dt / 1000) * SPEED) / d);
  if (w.p < 1) return false;
  const next = w.way.shift();
  if (!next) return true;
  startWalk(w, w.tx, w.ty, ...next);
  return false;
}

/** Back the way they came, from wherever along it they are. */
function goHome(w: Worker) {
  const here = pos(w), turned = w.out.length - 1 - w.way.length;
  follow(w, [[here.x, here.y], ...w.out.slice(0, turned).reverse()]);
  w.phase = "back";
}

/** For errands.ts: who has a place at work, how they look, and whether they are indoors there and free to go. */
export const crewKeys = () => workers.keys();
export const crewLook = (key: string) => workers.get(key)?.who;
export const crewReady = (key: string) => workers.get(key)?.phase === "home";
/** Take somebody off work, or put them back on. True when they had not been seen at work yet. */
export function keepOff(key: string, off: boolean) {
  const w = workers.get(key), fresh = !!w?.fresh;
  if (w) { w.off = off; w.fresh = false; }
  return fresh;
}

let dark = false;
const outdoors = (w: Worker, night: boolean) => w.phase !== "home" && (!night || w.ns || w.phase !== "work");

/** Every worker who can be seen now: their workplace, their number there, and where they stand. */
export function workersOut() {
  const out: { b: number; i: number; x: number; y: number }[] = [];
  for (const [key, w] of workers) if (outdoors(w, dark)) out.push({ b: w.b, i: Number(key.split(":")[1]), ...pos(w) });
  return out;
}

/** Visible workers as depth-sortable draw calls (tile coords for depth). */
export function workerDraws(ctx: Ctx, t: number, night: boolean, visible: (sx: number, sy: number) => boolean) {
  const out: { depth: number; draw: () => void }[] = [];
  dark = night;
  for (const w of workers.values()) {
    if (!outdoors(w, night)) continue;
    const { x, y } = pos(w);
    const [sx, sy] = P(x, y);
    if (!visible(sx, sy)) continue;
    const walking = w.phase === "out" || w.phase === "back" || (w.phase === "picket" && w.p < 1);
    const anim: Anim = walking ? "walk" : w.phase === "picket" ? "idle" : w.anim;
    const offset = w.seed * 5000;
    // Field hands stand inside their farm, which is drawn as one object at its
    // middle's depth (renderer: b.x + b.y + s); draw them just after it.
    const inField = w.job === "field" && w.phase === "work";
    const b = inField ? fieldOf.get(w.b) : undefined;
    out.push({
      depth: b ? b.x + b.y + b.s + 0.01 : x + y + 0.02,
      draw: () => {
        if (!drawCharacter(ctx, w.who, anim, w.face[0], w.face[1], t + offset, sx, sy)) return;
        if (w.carrying) drawCarry(ctx, w.carryKey, sx, sy);
      },
    });
  }
  return out;
}
