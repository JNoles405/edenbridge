// Nature, ambient life and short-lived effects.

import { BUILDINGS, MAP_SIZE, RESOURCE_META, outputMult, type Analysis, type GameState, type Resource } from "@/game";
import { P, hash, line, type Ctx } from "./draw";
import { drawSpriteAt, type SpriteLook } from "./sprites";
import { scene } from "./seasonArt";
import { VILLAGERS, drawCarry, drawCharacter } from "./people";

// ---------------------------------------------------------------- trees, rocks
// Trees and rocks are drawn once per variant into offscreen sprites and then
// stamped: redrawing ~600 trees from vector shapes each frame cost ~4,700
// fills and halved the frame rate.

const SPR = 2; // sprite resolution multiplier, so zooming in stays crisp
const sprites = new Map<string, { c: HTMLCanvasElement; w: number; h: number; ax: number; ay: number }>();

function sprite(key: string, w: number, h: number, ax: number, ay: number, draw: (c: Ctx) => void) {
  let s = sprites.get(key);
  if (!s) {
    const c = document.createElement("canvas");
    c.width = w * SPR;
    c.height = h * SPR;
    const g = c.getContext("2d")!;
    g.scale(SPR, SPR);
    g.translate(ax, ay);
    draw(g);
    s = { c, w, h, ax, ay };
    sprites.set(key, s);
  }
  return s;
}

/** A tree with its trunk base at (0, 0). */
function treeShape(ctx: Ctx, seed: number, autumn = false) {
  const s = 0.75 + seed * 0.55;
  ctx.fillStyle = "#5a3d24";
  ctx.fillRect(-1.5, -8 * s, 3, 8 * s);
  if (seed > 0.62) {
    const r = 9 * s, top = -12 * s;
    const blobs: [number, number, number][] = [[-r * 0.5, 2, r * 0.75], [r * 0.5, 3, r * 0.7], [0, -r * 0.45, r * 0.8]];
    for (const [dx, dy, rr] of blobs) {
      const g = ctx.createRadialGradient(dx - rr * 0.4, top + dy - rr * 0.4, rr * 0.1, dx, top + dy, rr);
      g.addColorStop(0, autumn ? "#e0aa40" : "#7fc858");
      g.addColorStop(1, autumn ? "#a3602a" : "#2f7a2e");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dx, top + dy, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  for (let i = 0; i < 3; i++) {
    const r = (10 - i * 2.5) * s, yy = -7 * s - i * 7 * s, tip = yy - 12 * s;
    ctx.fillStyle = ["#2f6b2a", "#3b7c32", "#4a8e3a"][i];
    ctx.beginPath();
    ctx.moveTo(-r, yy);
    ctx.lineTo(0, tip);
    ctx.lineTo(r, yy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,200,0.13)";
    ctx.beginPath();
    ctx.moveTo(-r, yy);
    ctx.lineTo(0, tip);
    ctx.lineTo(0, yy);
    ctx.closePath();
    ctx.fill();
  }
}

/** Adds a tree's ground shadow to the current path, so all shadows fill at once. */
export function treeShadow(ctx: Ctx, x: number, y: number, seed: number) {
  const [cx, cy] = P(x, y);
  const s = 0.75 + seed * 0.55;
  ctx.moveTo(cx + 15 * s, cy + 1);
  ctx.ellipse(cx + 5 * s, cy + 1, 10 * s, 4 * s, 0, 0, Math.PI * 2);
}

/** How a tree is posed beyond its sway: falling, regrowing or being chopped (people.ts). */
export interface TreePose { angle: number; scale: number; shake: number }

export function tree(ctx: Ctx, x: number, y: number, seed: number, t: number, pose?: TreePose) {
  const [cx, cy] = P(x, y);
  const sway = Math.sin(t / 1100 + seed * 10) * 0.035 + (pose?.shake ? Math.sin(t / 38) * 0.06 : 0);
  ctx.save();
  ctx.translate(cx, cy);
  if (pose && (pose.angle || pose.scale !== 1)) {
    ctx.rotate(pose.angle);
    ctx.scale(pose.scale, pose.scale);
    if (pose.angle) ctx.globalAlpha = Math.max(0, 1 - pose.angle / 1.6);
  }
  ctx.transform(1, 0, sway, 1, 0, 0);
  // KayKit trees: conifers (two species, four sizes) and broadleaf (four
  // species, two sizes). Broadleaf trees cluster in groves of about 6x6
  // tiles, so forests are patchy rather than evenly mixed.
  const grove = hash(Math.floor(x / 6), Math.floor(y / 6) + 31) > 0.5 ? 0.8 : 0.15;
  const roll = (seed * 997) % 1;
  const kay = roll < grove
    ? `broad_${Math.min(7, Math.floor(seed * 8))}`
    : `tree_${roll < (1 + grove) / 2 ? "a" : "b"}${Math.min(3, Math.floor(seed * 4))}`;
  const broad = kay.startsWith("broad_");
  const look: SpriteLook | undefined =
    scene.season === "autumn" ? (broad ? "autumn" : undefined)
    : scene.season === "winter" ? (broad ? "bare" : "snowy")
    : scene.season === "spring" && broad && (seed * 31) % 1 < 0.45 ? "blossom" : undefined;
  if (!drawSpriteAt(ctx, kay, 0, 0, 1, look)) {
    // 16 shape variants; 8% of broadleaf trees (about 3% of all) turn autumn-coloured.
    const v = Math.min(15, Math.floor(seed * 16));
    const autumn = (seed * 997) % 1 < 0.08 && seed > 0.62;
    const spr = sprite(autumn ? `tree${v}a` : `tree${v}`, 40, 54, 20, 50, (c) => treeShape(c, (v + 0.5) / 16, autumn));
    ctx.drawImage(spr.c, -spr.ax, -spr.ay, spr.w, spr.h);
  }
  ctx.restore();
}

/** What a woodcutter leaves behind until the tree grows back. */
export function stump(ctx: Ctx, x: number, y: number) {
  const [cx, cy] = P(x, y);
  ctx.fillStyle = "rgba(20,40,10,0.25)";
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy + 0.5, 5.5, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4a2a";
  ctx.beginPath();
  ctx.moveTo(cx - 3.6, cy - 4);
  ctx.lineTo(cx - 3.6, cy);
  ctx.ellipse(cx, cy, 3.6, 1.7, 0, Math.PI, 0, true);
  ctx.lineTo(cx + 3.6, cy - 4);
  ctx.fill();
  ctx.fillStyle = "#d9b27c";
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 3.6, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(122,74,42,0.6)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(cx, cy - 4, 1.8, 0.8, 0, 0, Math.PI * 2);
  ctx.stroke();
}

/** A low bush (KayKit) as forest undergrowth; nothing until its sprite loads. */
export function bush(ctx: Ctx, x: number, y: number, seed: number) {
  const [cx, cy] = P(x, y);
  drawSpriteAt(ctx, `bush_${Math.min(3, Math.floor(seed * 4))}`, cx, cy, 1, scene.season === "autumn" ? "autumn" : scene.season === "winter" ? "snowy" : undefined);
}

function rockShape(ctx: Ctx, seed: number) {
  const s = 0.6 + seed * 0.6;
  const draw = (ox: number, oy: number, w: number, h: number, base: string) => {
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.moveTo(ox - w, oy);
    ctx.lineTo(ox - w * 0.6, oy - h);
    ctx.lineTo(ox + w * 0.2, oy - h * 1.15);
    ctx.lineTo(ox + w, oy - h * 0.4);
    ctx.lineTo(ox + w * 0.8, oy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.beginPath();
    ctx.moveTo(ox - w, oy);
    ctx.lineTo(ox - w * 0.6, oy - h);
    ctx.lineTo(ox + w * 0.2, oy - h * 1.15);
    ctx.lineTo(ox - w * 0.1, oy - h * 0.3);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = "rgba(20,30,10,0.25)";
  ctx.beginPath();
  ctx.ellipse(4, 2, 14 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  draw(-3 * s, 0, 10 * s, 11 * s, "#8e959d");
  draw(7 * s, 3, 6 * s, 6 * s, "#a2a8af");
}

export function rock(ctx: Ctx, x: number, y: number, seed: number) {
  const v = Math.min(7, Math.floor(seed * 8));
  const spr = sprite(`rock${v}`, 44, 30, 22, 22, (c) => rockShape(c, (v + 0.5) / 8));
  const [cx, cy] = P(x + 0.5, y + 0.55);
  // KayKit rocks: five shapes at two sizes. Code-drawn fallback until loaded.
  const kay = `rock_${"abcde"[Math.min(4, Math.floor(seed * 5))]}${(seed * 997) % 1 < 0.45 ? 0 : 1}`;
  if (drawSpriteAt(ctx, kay, cx, cy, 1, scene.season === "winter" ? "snowy" : undefined)) return;
  ctx.drawImage(spr.c, cx - spr.ax, cy - spr.ay, spr.w, spr.h);
}

// ------------------------------------------------------------------- clouds

interface Cloud { x: number; y: number; r: number; speed: number; puffs: [number, number, number][] }
let clouds: Cloud[] = [];

function initClouds(seed: number) {
  clouds = Array.from({ length: 7 }, (_, i) => {
    const h = hash(seed + i, i * 7);
    return {
      x: hash(i, seed) * MAP_SIZE * 1.6 - MAP_SIZE * 0.3,
      y: hash(seed, i) * MAP_SIZE,
      r: 2.5 + h * 3,
      speed: 0.15 + h * 0.15,
      puffs: Array.from({ length: 5 }, (_, k) => [hash(i, k) - 0.5, hash(k, i) - 0.5, 0.5 + hash(i + k, k) * 0.6] as [number, number, number]),
    };
  });
}

/** Cloud shadows sliding over the ground (tiles per second drift). */
export function drawCloudShadows(ctx: Ctx, seed: number, dtMs: number, sun: number) {
  if (!clouds.length) initClouds(seed);
  for (const c of clouds) {
    c.x += (c.speed * dtMs) / 1000;
    c.y += (c.speed * 0.3 * dtMs) / 1000;
    if (c.x > MAP_SIZE * 1.3) {
      c.x = -MAP_SIZE * 0.3;
      c.y = Math.random() * MAP_SIZE;
    }
    if (sun < 0.05) continue;
    for (const [px, py, pr] of c.puffs) {
      const [sx, sy] = P(c.x + px * c.r, c.y + py * c.r);
      const rr = c.r * pr * 22;
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rr);
      g.addColorStop(0, `rgba(20,30,50,${0.13 * sun})`);
      g.addColorStop(1, "rgba(20,30,50,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(sx, sy, rr, rr * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Cloud bodies, shown when zoomed out, high above their shadows. */
export function drawCloudBodies(ctx: Ctx, zoom: number, tintAlpha: number) {
  const a = Math.max(0, Math.min(1, (0.85 - zoom) / 0.35)) * 0.75;
  if (a <= 0.01) return;
  for (const c of clouds) {
    for (const [px, py, pr] of c.puffs) {
      const [sx, sy] = P(c.x + px * c.r - 3, c.y + py * c.r - 3, 0);
      const rr = c.r * pr * 20;
      const g = ctx.createRadialGradient(sx - rr * 0.3, sy - 260 - rr * 0.3, rr * 0.1, sx, sy - 260, rr);
      g.addColorStop(0, `rgba(255,255,255,${a * (1 - tintAlpha * 0.5)})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy - 260, rr, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// -------------------------------------------------------------------- birds

interface Bird { x: number; y: number; vx: number; vy: number; phase: number }
let flock: Bird[] = [];
let nextFlock = 0;

export function drawBirds(ctx: Ctx, t: number, dt: number, view: { x0: number; y0: number; x1: number; y1: number }, sun: number) {
  if (!flock.length && t > nextFlock && sun > 0.3) {
    const fromLeft = Math.random() < 0.5;
    const y = view.y0 + (view.y1 - view.y0) * (0.15 + Math.random() * 0.4);
    const x = fromLeft ? view.x0 - 40 : view.x1 + 40;
    const vx = (fromLeft ? 1 : -1) * (60 + Math.random() * 30);
    flock = Array.from({ length: 5 + Math.floor(Math.random() * 4) }, (_, i) => ({
      x: x - Math.sign(vx) * (Math.abs(i - 3) * 14), y: y + i * 6 - 12, vx, vy: (Math.random() - 0.5) * 8, phase: Math.random() * 6,
    }));
  }
  for (const b of flock) {
    b.x += (b.vx * dt) / 1000;
    b.y += (b.vy * dt) / 1000;
    const flap = Math.sin(t / 110 + b.phase) * 3;
    ctx.strokeStyle = "rgba(40,40,50,0.85)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(b.x - 5, b.y - flap);
    ctx.quadraticCurveTo(b.x - 2, b.y - 1, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 2, b.y - 1, b.x + 5, b.y - flap);
    ctx.stroke();
  }
  if (flock.length && flock.every((b) => b.x < view.x0 - 120 || b.x > view.x1 + 120)) {
    flock = [];
    nextFlock = t + 15000 + Math.random() * 25000;
  }
}

// ------------------------------------------------------------- fireflies

export function drawFireflies(ctx: Ctx, terrainForest: [number, number][], t: number, lights: number) {
  if (lights < 0.3) return;
  for (let i = 0; i < terrainForest.length; i += 9) {
    const [x, y] = terrainForest[i];
    const h = hash(x, y);
    const [cx, cy] = P(x + 0.5 + Math.sin(t / 1300 + h * 9) * 0.6, y + 0.5 + Math.cos(t / 1700 + h * 5) * 0.6, 10 + Math.sin(t / 500 + h * 20) * 6);
    const a = (Math.sin(t / 400 + h * 30) * 0.5 + 0.5) * lights;
    ctx.fillStyle = `rgba(230,255,140,${a})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---------------------------------------------------------------- particles

interface Particle { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; color: string; size: number; kind: "dust" | "spark" | "ring" }
const particles: Particle[] = [];

export function dustBurst(x: number, y: number, n = 6) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, z: 2, vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, vz: 8 + Math.random() * 10, life: 0, max: 900, color: "#d8c8a4", size: 3 + Math.random() * 3, kind: "dust" });
}

/** Wood chips or stone grit flying off a worked tree or rock (tile coords). */
export function chipBurst(x: number, y: number, color: string, n = 3) {
  for (let i = 0; i < n; i++)
    particles.push({ x, y, z: 8 + Math.random() * 6, vx: (Math.random() - 0.3) * 1.2, vy: (Math.random() - 0.7) * 1.2, vz: 14 + Math.random() * 16, life: 0, max: 650, color, size: 1.1 + Math.random() * 0.8, kind: "spark" });
}

export function completionBurst(x: number, y: number, size: number) {
  particles.push({ x, y, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 700, color: "#ffe08a", size: size * 30, kind: "ring" });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    particles.push({ x, y, z: 10, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, vz: 30 + Math.random() * 40, life: 0, max: 1100, color: i % 2 ? "#ffe08a" : "#ffffff", size: 2.2, kind: "spark" });
  }
}

export function drawParticles(ctx: Ctx, dt: number) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.max) {
      particles.splice(i, 1);
      continue;
    }
    const s = dt / 1000, f = p.life / p.max;
    p.x += p.vx * s;
    p.y += p.vy * s;
    p.z += p.vz * s;
    if (p.kind === "spark") p.vz -= 60 * s;
    const [sx, sy] = P(p.x, p.y, Math.max(0, p.z));
    if (p.kind === "ring") {
      ctx.strokeStyle = `rgba(255,224,138,${0.8 * (1 - f)})`;
      ctx.lineWidth = 2.5 * (1 - f) + 0.5;
      ctx.beginPath();
      ctx.ellipse(sx, sy, p.size * f, p.size * f * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalAlpha = p.kind === "dust" ? 0.55 * (1 - f) : 1 - f;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(sx, sy, p.kind === "dust" ? p.size * (1 + f) : p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

// ---------------------------------------------------- floating output numbers

interface Popup { x: number; y: number; z: number; text: string; color: string; life: number }
const popups: Popup[] = [];
const lastPopup = new Map<number, number>();
const MIN_GAP = 8000;

/**
 * Each producing building shows a whole-number "+N" at the pace it really
 * produces: a 60/h woodcutter shows +1 every minute, a busy one bigger
 * numbers at least 8 s apart. Matches the resource bar, so it never lies.
 */
export function spawnPopups(state: GameState, a: Analysis, t: number) {
  for (const b of state.buildings) {
    const r = a.reports.get(b.id);
    if (!r?.active || b.type === "road") continue;
    const m = outputMult(state, b); // strikers make nothing; mood speeds or slows the rest
    const entries = (Object.entries(r.produces) as [Resource, number][]).filter(([, v]) => v * m > 0);
    if (!entries.length) continue;
    const [res, base] = entries[0];
    const rate = base * m;
    const amount = Math.max(1, Math.round((rate * MIN_GAP) / 3_600_000));
    const every = (amount * 3_600_000) / rate;
    const slot = Math.floor((t + hash(b.id, 3) * every) / every);
    const prev = lastPopup.get(b.id);
    lastPopup.set(b.id, slot);
    if (prev === undefined || prev === slot) continue;
    const s = (b.type === "farm" ? 3 : 2) / 2;
    popups.push({ x: b.x + s, y: b.y + s, z: 40 + s * 10, text: `+${amount}`, color: RESOURCE_META[res].color, life: 0 });
  }
}

export function drawPopups(ctx: Ctx, dt: number, zoom: number) {
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  for (let i = popups.length - 1; i >= 0; i--) {
    const p = popups[i];
    p.life += dt;
    const f = p.life / 1800;
    if (f >= 1) {
      popups.splice(i, 1);
      continue;
    }
    const [sx, sy] = P(p.x, p.y, p.z + f * 26);
    const a = f < 0.15 ? f / 0.15 : 1 - Math.max(0, (f - 0.6) / 0.4);
    const k = 1 / Math.max(0.8, zoom);
    ctx.globalAlpha = a;
    ctx.font = `700 ${12 * k}px var(--font-geist-sans), sans-serif`;
    const w = ctx.measureText(p.text).width;
    ctx.fillStyle = "rgba(10,15,25,0.7)";
    ctx.beginPath();
    ctx.roundRect(sx - (w / 2 + 14 * k), sy - 9 * k, w + 22 * k, 18 * k, 9 * k);
    ctx.fill();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(sx - w / 2 - 4 * k, sy, 4.5 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f4f1ea";
    ctx.fillText(p.text, sx - w / 2 + 4 * k, sy + 0.5);
    ctx.globalAlpha = 1;
  }
}

// ------------------------------------------------------------------ walkers

export interface Walker {
  fx: number; fy: number; tx: number; ty: number; p: number; speed: number; color: string; who: string; carry: string | null;
  /** Heading home for the night: the road tile by a home, and steps left before giving up. */
  home?: { x: number; y: number; steps: number };
  /** Out after dark with a lantern (the night watch). */
  lantern?: boolean;
}
/** How many stay out on the roads after dark, with lanterns. */
const NIGHT_WATCH = 2;
const CARRY_FALLBACK: Record<string, string> = { carry_log: "#a7703f", carry_sack: "#e6c86e", carry_stone: "#9aa3ad" };
export const walkers: Walker[] = [];
const COLORS = ["#c0392b", "#2980b9", "#8e44ad", "#16a085", "#d35400", "#2c3e50", "#7f8c8d"];

export function updateWalkers(state: GameState, a: Analysis, dt: number, night = false) {
  const roadIds = new Set(state.buildings.filter((b) => b.type === "road" && b.level > 0).map((b) => b.id));
  const roads = state.buildings.filter((b) => roadIds.has(b.id));
  if (!roads.length) {
    walkers.length = 0;
    return;
  }
  const isRoad = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && roadIds.has(a.occupancy[y * MAP_SIZE + x]);
  // Idle residents wander the roads (workers are drawn at their jobs by
  // people.ts), plus a few errand-runners so a fully employed town isn't empty.
  const day = a.residents ? Math.min(40, a.idle + 2 + Math.floor(a.residents / 12)) : 0;
  // At dusk most go home (they walk to a road by a home and step inside); a
  // couple keep watch with lanterns. At dawn the town fills up again.
  const target = night ? Math.min(day, NIGHT_WATCH) : day;
  if (night) {
    const homes = state.buildings.filter((b) => (b.type === "house" || b.type === "townhouse" || b.type === "manor") && b.level > 0);
    const doorRoads: [number, number][] = [];
    for (const h of homes) {
      const s = BUILDINGS[h.type].size;
      for (let k = -1; k <= s; k++)
        for (const [x, y] of [[h.x + k, h.y - 1], [h.x + k, h.y + s], [h.x - 1, h.y + k], [h.x + s, h.y + k]] as [number, number][])
          if (isRoad(x, y)) doorRoads.push([x, y]);
    }
    walkers.forEach((w, i) => {
      w.lantern = i < target;
      if (i < target || w.home || !doorRoads.length) return;
      let best = doorRoads[0], bd = Infinity;
      for (const [x, y] of doorRoads) {
        const d = Math.abs(x - w.tx) + Math.abs(y - w.ty);
        if (d < bd) { bd = d; best = [x, y]; }
      }
      w.home = { x: best[0], y: best[1], steps: 30 };
    });
  } else {
    for (const w of walkers) { w.lantern = false; delete w.home; }
  }
  while (walkers.length < target) {
    const r = roads[Math.floor(Math.random() * roads.length)];
    const carry = Math.random() < 0.3 ? ["carry_log", "carry_sack", "carry_stone"][Math.floor(Math.random() * 3)] : null;
    const i = walkers.length;
    walkers.push({ fx: r.x, fy: r.y, tx: r.x, ty: r.y, p: 1, speed: 0.5 + Math.random() * 0.4, color: COLORS[i % COLORS.length], who: VILLAGERS[i % VILLAGERS.length], carry });
  }
  // By day the surplus simply leaves; by night it walks home first.
  if (!night) walkers.length = Math.min(walkers.length, target);
  for (let i = walkers.length - 1; i >= 0; i--) {
    const w = walkers[i];
    if (w.home && w.p >= 1 && ((w.tx === w.home.x && w.ty === w.home.y) || w.home.steps <= 0)) walkers.splice(i, 1);
  }
  for (const w of walkers) {
    w.p += (dt / 1000) * w.speed * (w.home ? 1.3 : 1);
    if (w.p < 1) continue;
    w.fx = w.tx;
    w.fy = w.ty;
    if (w.home) {
      w.home.steps--;
      const h = w.home;
      const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => isRoad(w.fx + dx, w.fy + dy));
      steps.sort((p, q) => Math.abs(w.fx + p[0] - h.x) + Math.abs(w.fy + p[1] - h.y) - (Math.abs(w.fx + q[0] - h.x) + Math.abs(w.fy + q[1] - h.y)) || Math.random() - 0.5);
      if (steps.length && !(w.fx === h.x && w.fy === h.y)) {
        w.tx = w.fx + steps[0][0];
        w.ty = w.fy + steps[0][1];
        w.p = 0;
      }
      continue;
    }
    if (!isRoad(w.fx, w.fy)) {
      const r = roads[Math.floor(Math.random() * roads.length)];
      w.fx = w.tx = r.x;
      w.fy = w.ty = r.y;
    }
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => isRoad(w.fx + dx, w.fy + dy));
    if (opts.length) {
      const [dx, dy] = opts[Math.floor(Math.random() * opts.length)];
      w.tx = w.fx + dx;
      w.ty = w.fy + dy;
    }
    w.p = 0;
  }
}

export function walkerPos(w: Walker) {
  return { x: w.fx + (w.tx - w.fx) * w.p + 0.5, y: w.fy + (w.ty - w.fy) * w.p + 0.5 };
}

/** A small swinging lantern with a warm halo. */
function lantern(ctx: Ctx, x: number, y: number, t: number) {
  const sw = Math.sin(t / 260) * 1.2;
  const g = ctx.createRadialGradient(x + sw, y + 3, 0, x + sw, y + 3, 14);
  g.addColorStop(0, "rgba(255,214,120,0.55)");
  g.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x + sw, y + 3, 14, 0, Math.PI * 2);
  ctx.fill();
  line(ctx, [x, y], [x + sw, y + 2], "#3a2a1a", 0.8);
  ctx.fillStyle = "#ffd36e";
  ctx.fillRect(x + sw - 1.6, y + 2, 3.2, 3.6);
}

export function drawWalker(ctx: Ctx, w: Walker, t: number) {
  const { x, y } = walkerPos(w);
  const [sx, sy] = P(x, y);
  const moving = w.tx !== w.fx || w.ty !== w.fy;
  // Face the way they walk; a walker standing still faces tile +x. (Not `dx || 1`:
  // that also turned everyone walking along y a quarter-turn, so they crab-walked.)
  const [fdx, fdy] = moving ? [w.tx - w.fx, w.ty - w.fy] : [1, 0];
  if (drawCharacter(ctx, w.who, moving ? "walk" : "idle", fdx, fdy, t + w.speed * 7000, sx, sy)) {
    if (w.carry && !w.lantern) drawCarry(ctx, w.carry, sx, sy);
    if (w.lantern) lantern(ctx, sx + 4, sy - 9, t + w.speed * 5000);
    return;
  }
  if (w.lantern) lantern(ctx, sx + 3, sy - 7, t);
  const bob = Math.abs(Math.sin(t / 120 + w.speed * 10)) * 1.5;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(sx, sy, 3.2, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  const step = Math.sin(t / 120 + w.speed * 10) * 1.5;
  line(ctx, [sx - 0.8, sy - 3 - bob * 0.3], [sx - 0.8 + step * 0.5, sy], "#3a3a3a", 1);
  line(ctx, [sx + 0.8, sy - 3 - bob * 0.3], [sx + 0.8 - step * 0.5, sy], "#3a3a3a", 1);
  ctx.fillStyle = w.color;
  ctx.beginPath();
  ctx.roundRect(sx - 2, sy - 8 - bob, 4, 5.5, 1.5);
  ctx.fill();
  ctx.fillStyle = "#f1c9a5";
  ctx.beginPath();
  ctx.arc(sx, sy - 10 - bob, 1.9, 0, Math.PI * 2);
  ctx.fill();
  if (w.carry) {
    ctx.fillStyle = CARRY_FALLBACK[w.carry] ?? "#a7703f";
    ctx.fillRect(sx - 2.5, sy - 15 - bob, 5, 3);
  }
}

// -------------------------------------------------------------- intro reveal

/**
 * Golden dot-matrix reveal on load: the dark screen breaks into a grid of
 * glowing dots that shrink away from the centre outward. Screen space.
 */
export function drawIntro(ctx: Ctx, w: number, h: number, elapsed: number) {
  const DUR = 1100;
  if (elapsed >= DUR) return false;
  const gap = 18;
  const cx = w / 2, cy = h / 2, maxD = Math.hypot(cx, cy);
  for (let y = 0; y < h + gap; y += gap)
    for (let x = 0; x < w + gap; x += gap) {
      const d = Math.hypot(x - cx, y - cy) / maxD;
      const k = Math.min(1, Math.max(0, (elapsed / DUR) * 1.7 - d * 0.7));
      if (k >= 1) continue;
      const cover = (1 - k) * gap;
      ctx.fillStyle = "#0d1d29";
      ctx.fillRect(x - cover / 2, y - cover / 2, cover, cover);
      const glow = Math.sin(k * Math.PI);
      if (glow > 0.05) {
        ctx.fillStyle = `rgba(242,184,75,${glow})`;
        ctx.beginPath();
        ctx.arc(x, y, 2 + glow * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  return true;
}
