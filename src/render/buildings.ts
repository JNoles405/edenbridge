// Code-drawn building art. One function per building type, all in tile space,
// so any of them can later be swapped for a sprite without touching the rest.

import { BUILDINGS, specOf, type Building } from "@/game";
import {
  P, box, castShadow, doorL, gable, hash, line, poly, pyramid, tileDiamond, windowL, windowR, type Ctx, type Pt,
} from "./draw";
import { drawSprite, drawSpriteAt, hasSprite, spriteHeight, spritePin } from "./sprites";
import { drawFx, hasFx } from "./fx";

const ROOF_BY_LEVEL = ["#b5523b", "#b5523b", "#a8473a", "#9a3f45", "#3f5f8f", "#2f4f7f", "#5a3f8f", "#7a2f5a", "#2f6f5f", "#c08a2a", "#c08a2a"];

export interface Look {
  t: number; // animation clock, ms
  glow: number; // 0..1 window light (night)
  sun: number; // 0..1 cast-shadow strength
  active: boolean; // producing right now
  /** The season, for art that changes with it (hop bines are bare in winter). */
  season?: string;
  /** A festival is on: bunting over the Town Hall square. */
  festival?: boolean;
  /** The Midwinter festival: strings of lanterns on homes and the Town Hall. */
  midwinter?: boolean;
  /** Is there a wall on this tile? Walls join up with their neighbours. */
  wallAt?: (x: number, y: number) => boolean;
}

const WALL_H = 17, WALL_STONE = "#9b958a", WALL_TOP = "#b9b3a6";

/** A run of town wall: a pier on the tile and a stretch toward each wall beside it. */
function drawWall(ctx: Ctx, x: number, y: number, wallAt: (x: number, y: number) => boolean) {
  const a = 0.3, b = 0.7;
  // Back stretches first (toward -x and -y), then the pier, then the front ones.
  if (wallAt(x - 1, y)) box(ctx, x, y + a, x + a, y + b, WALL_H - 2, WALL_STONE, 0, WALL_TOP);
  if (wallAt(x, y - 1)) box(ctx, x + a, y, x + b, y + a, WALL_H - 2, WALL_STONE, 0, WALL_TOP);
  box(ctx, x + a - 0.04, y + a - 0.04, x + b + 0.04, y + b + 0.04, WALL_H, WALL_STONE, 0, WALL_TOP);
  if (wallAt(x + 1, y)) box(ctx, x + b, y + a, x + 1, y + b, WALL_H - 2, WALL_STONE, 0, WALL_TOP);
  if (wallAt(x, y + 1)) box(ctx, x + a, y + b, x + b, y + 1, WALL_H - 2, WALL_STONE, 0, WALL_TOP);
  // Crenellations on the pier.
  for (const [cx, cy] of [[a, a], [b - 0.12, b - 0.12]]) box(ctx, x + cx, y + cy, x + cx + 0.12, y + cy + 0.12, 4, WALL_TOP, WALL_H);
}

/** A gate on a road tile: two stone posts across the road, a lintel and timber doors standing open. */
export function drawGate(ctx: Ctx, b: Building, wallAt: (x: number, y: number) => boolean) {
  const { x, y } = b;
  // The wall runs along x if there is wall to either side in x; the posts stand on that line.
  const alongX = wallAt(x - 1, y) || wallAt(x + 1, y) || !(wallAt(x, y - 1) || wallAt(x, y + 1));
  const H = WALL_H + 8;
  if (alongX) {
    box(ctx, x, y + 0.35, x + 0.2, y + 0.65, H, WALL_STONE, 0, WALL_TOP);
    box(ctx, x + 0.2, y + 0.4, x + 0.8, y + 0.6, 5, "#6b4a2b", H - 6);
    box(ctx, x + 0.8, y + 0.35, x + 1, y + 0.65, H, WALL_STONE, 0, WALL_TOP);
  } else {
    box(ctx, x + 0.35, y, x + 0.65, y + 0.2, H, WALL_STONE, 0, WALL_TOP);
    box(ctx, x + 0.4, y + 0.2, x + 0.6, y + 0.8, 5, "#6b4a2b", H - 6);
    box(ctx, x + 0.35, y + 0.8, x + 0.65, y + 1, H, WALL_STONE, 0, WALL_TOP);
  }
}

/** Light sources a building contributes at night: [x, y, z, radius]. */
export type Light = [number, number, number, number];

export function drawRoad(ctx: Ctx, b: Building) {
  const { x, y } = b;
  const g = ctx.createLinearGradient(...P(x, y), ...P(x + 1, y + 1));
  g.addColorStop(0, "#d6c296");
  g.addColorStop(1, "#c4ae82");
  poly(ctx, tileDiamond(x, y), g);
  // Cobbles.
  for (let i = 0; i < 6; i++) {
    const [cx, cy] = P(x + 0.15 + hash(x + i, y) * 0.7, y + 0.15 + hash(x, y + i) * 0.7);
    ctx.fillStyle = i % 2 ? "rgba(120,100,70,0.35)" : "rgba(255,245,220,0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, cy, 2.6, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Lamp posts stand on some road tiles. Deterministic per tile. */
export const hasLamp = (x: number, y: number) => hash(x * 3 + 1, y * 5 + 2) > 0.82;

export function drawLamp(ctx: Ctx, x: number, y: number, glow: number) {
  const base = P(x + 0.2, y + 0.2), top = P(x + 0.2, y + 0.2, 22);
  line(ctx, base, top, "#3a3a40", 1.6);
  ctx.fillStyle = glow > 0.05 ? `rgba(255,220,140,${0.5 + glow * 0.5})` : "#d9d2b0";
  ctx.beginPath();
  ctx.arc(top[0], top[1] - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A building's frontage grows with its level: lantern posts either side of the
 * front from level 5 (lit at night), and flower boxes along it from level 8.
 */
function frontage(ctx: Ctx, x0: number, y1: number, s: number, level: number, glow: number, lights: Light[]) {
  if (level >= 8) {
    for (let k = 0; k < 2; k++) {
      const [x, y] = P(x0 + 0.55 + k * (s - 1.1), y1 + 0.08, 0);
      ctx.fillStyle = "#6b4a2f";
      ctx.fillRect(x - 6, y - 3, 12, 4);
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = ["#ff7aa8", "#ffd34d", "#ffffff", "#c77dff"][(j + k) % 4];
        ctx.beginPath();
        ctx.arc(x - 4.5 + j * 3, y - 4, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  for (const fx of [0.12, s - 0.12]) {
    const [bx, by] = P(x0 + fx, y1 + 0.12, 0), [tx, ty] = P(x0 + fx, y1 + 0.12, 22);
    ctx.strokeStyle = "#2b2b30";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.fillStyle = glow > 0 ? `rgba(255,214,120,${0.5 + 0.5 * glow})` : "#d9c58a";
    ctx.fillRect(tx - 2.5, ty - 4, 5, 5);
    if (glow > 0) lights.push([x0 + fx, y1 + 0.12, 22, 18]);
  }
}

/** The glassworks' furnace mouth at the front, glowing and flickering while it works. */
function furnace(ctx: Ctx, x0: number, y1: number, t: number, on: boolean, lights: Light[]) {
  const [x, y] = P(x0 + 0.35, y1 - 0.05, 6);
  ctx.fillStyle = "#4a4038";
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 7, 0, Math.PI, 0);
  ctx.lineTo(x + 9, y + 3);
  ctx.lineTo(x - 9, y + 3);
  ctx.fill();
  if (!on) return;
  const f = 0.7 + 0.3 * Math.sin(t / 90) * Math.sin(t / 37);
  ctx.fillStyle = `rgba(255,${150 + Math.round(60 * f)},60,${0.85 * f})`;
  ctx.beginPath();
  ctx.ellipse(x, y + 1, 5.5, 4.5, 0, Math.PI, 0);
  ctx.lineTo(x + 5.5, y + 3);
  ctx.lineTo(x - 5.5, y + 3);
  ctx.fill();
  lights.push([x0 + 0.35, y1, 6, 30]);
}

/** Glints over the jeweller's roof while it works. */
function sparkle(ctx: Ctx, x0: number, y0: number, s: number, t: number, id: number) {
  for (let k = 0; k < 3; k++) {
    const p = (t / 1400 + k / 3 + hash(id, k + 40)) % 1;
    const a = Math.sin(p * Math.PI);
    const [x, y] = P(x0 + 0.4 + hash(id, k + 50) * (s - 0.8), y0 + 0.4 + hash(id, k + 60) * (s - 0.8), 40 + hash(id, k + 70) * 25);
    const r = 2 + a * 3;
    ctx.strokeStyle = `rgba(255,240,170,${a})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
  }
}

/** Fresh sheets hung to dry on a line by the printing house; they sway while it works. */
function paper(ctx: Ctx, x0: number, y1: number, t: number, on: boolean, id: number) {
  const [ax, ay] = P(x0 + 1.25, y1 + 0.1, 18), [bx, by] = P(x0 + 1.95, y1 + 0.1, 18);
  ctx.strokeStyle = "#5b4636";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ax, ay); ctx.lineTo(ax, ay + 18);
  ctx.moveTo(bx, by); ctx.lineTo(bx, by + 18);
  ctx.moveTo(ax, ay); ctx.lineTo(bx, by);
  ctx.stroke();
  for (let k = 0; k < 4; k++) {
    const f = (k + 0.5) / 4, x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
    const sway = on ? Math.sin(t / 500 + k + id) * 1.5 : 0;
    ctx.fillStyle = k % 2 ? "#f4efe2" : "#e9e1cf";
    ctx.fillRect(x - 2.5 + sway, y, 5, 7);
  }
}

function smoke(ctx: Ctx, [x, y]: Pt, t: number, dark = false) {
  for (let k = 0; k < 5; k++) {
    const p = (t / 1800 + k / 5) % 1;
    ctx.fillStyle = dark ? `rgba(90,90,90,${0.35 * (1 - p)})` : `rgba(240,240,240,${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(p * 6 + k) * 3 + p * 10, y - p * 34, 2.5 + p * 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw a building. Returns the night lights it emits (empty by day).
 * `b.level` 0 draws the finished look (used for ghosts and construction previews).
 */
/** Stone plaza with a border, under the Town Hall. */
function plaza(ctx: Ctx, x0: number, y0: number, s: number) {
  poly(ctx, tileDiamond(x0, y0, s), "#b8b2a4");
  poly(ctx, tileDiamond(x0, y0, s, 0.12), "#c9c3b4");
  for (let k = 0; k < 9; k++) line(ctx, P(x0 + 0.12, y0 + 0.12 + k * 0.31), P(x0 + s - 0.12, y0 + 0.12 + k * 0.31), "rgba(0,0,0,0.06)");
}

/** Two braziers in front of the Town Hall door; they light the plaza at night. */
function braziers(ctx: Ctx, x0: number, y1: number, t: number, lights: Light[]) {
  for (const dx of [0.55, 2.45]) {
    const [bx, by] = P(x0 + dx, y1 - 0.15, 0);
    ctx.fillStyle = "#4a3a2a";
    ctx.fillRect(bx - 1.5, by - 9, 3, 9);
    const fl = 3 + Math.sin(t / 90 + dx * 10) * 1.2;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.ellipse(bx, by - 11, 2.4, fl, 0, 0, Math.PI * 2);
    ctx.fill();
    lights.push([x0 + dx, y1 - 0.15, 12, 46]);
  }
}

/** Which baked sprite stands for a building, if any (farm and garden stay code-drawn). */
export function spriteKey(b: Pick<Building, "id" | "type">): string | null {
  switch (b.type) {
    case "house": return hash(b.id, 17) > 0.5 ? "house_b" : "house_a";
    case "townhouse": return hash(b.id, 17) > 0.5 ? "townhouse_b" : "townhouse_a";
    case "weaver": case "brewery": case "mine": case "smithy": case "school": case "watchtower": case "gardens": case "colossus": case "observatory": return b.type;
    // Made in Blender (scripts/blender/edenbridge_models.py).
    case "manor": case "glassworks": case "jeweller": case "printer": return b.type;
    case "townhall": case "woodcutter": case "quarry": case "bakery":
    case "sawmill": case "warehouse": case "fountain": case "well": case "herbalist": case "levee": case "fishery": case "banner": case "tradepost": return b.type;
    default: return null;
  }
}

/** Sprite version of a building. Returns null if its sprite has not loaded yet. */
/** How a building's level shows: a slightly bigger model, and pennants from level 4. */
export function levelLook(b: Building) {
  const max = BUILDINGS[b.type].maxLevel;
  const lvl = Math.max(1, b.level);
  if (max <= 1) return { scale: 1, flags: 0, color: "" };
  const scale = 1 + 0.015 * (lvl - 1);
  const flags = lvl >= 10 ? 1 : lvl >= 7 ? 2 : lvl >= 4 ? 1 : 0;
  const color = lvl >= 10 ? "#f5c542" : lvl >= 7 ? "#8b5cf6" : "#3b82f6";
  return { scale, flags, color };
}

/** Pennants on poles at the roof line, fluttering. A gold one is bigger. */
function pennants(ctx: Ctx, b: Building, height: number, look: { flags: number; color: string }, t: number) {
  const s = BUILDINGS[b.type].size;
  const gold = look.color === "#f5c542";
  for (let i = 0; i < look.flags; i++) {
    const off = look.flags === 1 ? 0 : i === 0 ? -0.28 : 0.28;
    const [x, y] = P(b.x + s / 2 + off, b.y + s / 2 - off, height * 0.7);
    const pole = gold ? 26 : 19, w = gold ? 17 : 12, hgt = gold ? 11 : 8;
    ctx.strokeStyle = "#4a3426";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - pole);
    ctx.stroke();
    const flap = Math.sin(t / 260 + b.id + i * 2) * 2;
    ctx.fillStyle = look.color;
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y - pole);
    ctx.quadraticCurveTo(x + w / 2, y - pole + flap, x + w, y - pole + hgt / 2 + flap * 0.5);
    ctx.lineTo(x, y - pole + hgt);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/**
 * Windmill sails, turning while the mill works. Four lattice sails drawn in the
 * plane of the baked (hidden) fan: a blade at angle a runs along u·cos a + v·sin a.
 */
function sails(ctx: Ctx, pin: ReturnType<typeof spritePin>, t: number, id: number) {
  if (!pin) return;
  const { x, y, u, v } = pin;
  const rot = t / 900 + id;
  const at = (a: number, r: number, side: number): [number, number] => {
    const c = Math.cos(a), s = Math.sin(a), pc = -s, ps = c;
    return [x + (u[0] * c + v[0] * s) * r + (u[0] * pc + v[0] * ps) * side, y + (u[1] * c + v[1] * s) * r + (u[1] * pc + v[1] * ps) * side];
  };
  for (let k = 0; k < 4; k++) {
    const a = rot + (k * Math.PI) / 2;
    // Cloth on one side of the spar, then the spar.
    const quad = [at(a, 0.22, 0.02), at(a, 1, 0.02), at(a, 1, 0.2), at(a, 0.22, 0.17)];
    ctx.fillStyle = "rgba(242,232,210,0.95)";
    ctx.strokeStyle = "#6b4a2e";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(...quad[0]);
    for (const p of quad.slice(1)) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const f of [0.48, 0.74]) { ctx.beginPath(); ctx.moveTo(...at(a, f, 0.02)); ctx.lineTo(...at(a, f, 0.19)); ctx.stroke(); }
    ctx.strokeStyle = "#5a3c24";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(...at(a, 1.02, 0));
    ctx.stroke();
  }
  ctx.fillStyle = "#4a3220";
  ctx.beginPath();
  ctx.arc(x, y, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

/** A circular saw at the front of the sawmill, spinning while it works, throwing sawdust. */
function sawBlade(ctx: Ctx, x0: number, y1: number, s: number, t: number, on: boolean, id: number) {
  // A low sawing bench, the blade standing up through it.
  box(ctx, x0 + s * 0.55, y1 - 0.05, x0 + s * 0.92, y1 + 0.2, 5, "#8a5f3a");
  const [cx, cy] = P(x0 + s * 0.735, y1 + 0.075, 9);
  const r = 6, rot = on ? t / 90 : id;
  ctx.save();
  ctx.translate(cx, cy);
  // Seen edge-on along the bench: a narrow upright ellipse.
  ctx.transform(0.55, -0.28, 0, 1, 0, 0);
  ctx.fillStyle = "#c9ced6";
  ctx.strokeStyle = "#5d636d";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  for (let k = 0; k < 24; k++) {
    const a = rot + (k * Math.PI) / 12, rr = k % 2 ? r : r + 1.4;
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "rgba(80,86,96,0.7)";
  for (let k = 0; k < 3; k++) {
    const a = rot * 1 + (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.stroke();
  }
  ctx.fillStyle = "#4a3220";
  ctx.beginPath();
  ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!on) return;
  for (let k = 0; k < 7; k++) {
    const p = (t / 700 + k / 7) % 1;
    ctx.fillStyle = `rgba(222,190,130,${0.8 * (1 - p)})`;
    ctx.fillRect(cx + 3 + p * 14 + Math.sin(k * 3) * 3, cy - 2 - p * 10 + p * p * 18, 2.2, 2.2);
  }
}

/** A mine cart rolling out along a short track and back, while the mine works. */
function mineCart(ctx: Ctx, x0: number, y1: number, s: number, t: number, on: boolean, id: number) {
  const a = P(x0 + 0.25, y1 + 0.15), b = P(x0 + s - 0.3, y1 + 0.15);
  ctx.strokeStyle = "#5b4a3a";
  ctx.lineWidth = 1;
  for (const off of [-1.6, 1.6]) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1] + off);
    ctx.lineTo(b[0], b[1] + off);
    ctx.stroke();
  }
  ctx.strokeStyle = "#7a5a3a";
  for (let k = 0; k <= 6; k++) {
    const f = k / 6, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    ctx.beginPath();
    ctx.moveTo(x - 1.5, y - 2.4);
    ctx.lineTo(x + 1.5, y + 2.4);
    ctx.stroke();
  }
  const ph = on ? (t / 4000 + id * 0.37) % 2 : 0.1;
  const f = ph < 1 ? ph : 2 - ph;
  const e = f * f * (3 - 2 * f);
  const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e;
  ctx.fillStyle = "#6e5640";
  ctx.beginPath();
  ctx.moveTo(x - 5, y - 7);
  ctx.lineTo(x + 5, y - 7);
  ctx.lineTo(x + 4, y - 1);
  ctx.lineTo(x - 4, y - 1);
  ctx.closePath();
  ctx.fill();
  // Ore heaped in it on the way out.
  if (ph < 1) {
    ctx.fillStyle = "#59606b";
    ctx.beginPath();
    ctx.ellipse(x, y - 7, 4, 2, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillStyle = "#2c2c2c";
  for (const dx of [-2.6, 2.6]) { ctx.beginPath(); ctx.arc(x + dx, y - 0.6, 1.3, 0, Math.PI * 2); ctx.fill(); }
}

/** Gulls wheeling over the fishery. */
function gulls(ctx: Ctx, x0: number, y0: number, s: number, t: number, id: number) {
  const [cx, cy] = P(x0 + s / 2, y0 + s / 2, 80);
  ctx.strokeStyle = "rgba(250,250,250,0.95)";
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 2; k++) {
    const a = t / (2600 + k * 500) + k * 2.4 + id;
    const x = cx + Math.cos(a) * (16 + k * 6), y = cy + Math.sin(a) * (6 + k * 2) - k * 6;
    const flap = Math.sin(t / 140 + k * 2) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 4, y - flap);
    ctx.quadraticCurveTo(x - 2, y - 2.5, x, y);
    ctx.quadraticCurveTo(x + 2, y - 2.5, x + 4, y - flap);
    ctx.stroke();
  }
}

/** A sagging string of coloured lanterns across a building's front during Midwinter; they glow after dark. */
function lanterns(ctx: Ctx, x0: number, y1: number, s: number, z: number, t: number, glow: number, lights: Light[], seed: number) {
  const cols = ["#ff5a4a", "#ffd34a", "#5ad1ff", "#7cff7a", "#ff8ad8"];
  const a = P(x0 + 0.15, y1 - 0.05, z), b = P(x0 + s - 0.05, y1 - 0.05, z);
  const sag = 4 + s;
  const at = (k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * sag];
  ctx.strokeStyle = "rgba(40,30,20,0.85)";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let k = 0; k <= 16; k++) ctx.lineTo(...at(k / 16));
  ctx.stroke();
  const n = 3 + s * 2;
  for (let i = 1; i < n; i++) {
    const [x, y] = at(i / n);
    const twinkle = 0.65 + 0.35 * Math.sin(t / 420 + i * 1.7 + seed);
    ctx.fillStyle = cols[(i + seed) % cols.length];
    ctx.globalAlpha = glow > 0 ? 0.6 + 0.4 * twinkle : 0.9;
    ctx.beginPath();
    ctx.arc(x, y + 1.8, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (glow > 0) lights.push([x0 + s / 2, y1 - 0.05, z, 18 + s * 6]);
}

/** Strings of coloured flags across the Town Hall square during a festival. */
function bunting(ctx: Ctx, x0: number, y0: number, s: number, t: number) {
  const cols = ["#e0533a", "#f0c23a", "#4aa3df", "#6cc26a", "#d86fb0"];
  const strings: [number, number, number, number][] = [
    [x0 - 0.2, y0 + s + 0.1, x0 + s + 0.1, y0 + s + 0.1],
    [x0 + s + 0.1, y0 - 0.2, x0 + s + 0.1, y0 + s + 0.1],
  ];
  for (const [ax, ay, bx, by] of strings) {
    const a = P(ax, ay, 34), b = P(bx, by, 34);
    const sag = 9;
    const at = (f: number): Pt => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * sag];
    for (const p of [a, b]) line(ctx, [p[0], p[1] + 34], p, "#5a3c24", 1.4);
    ctx.strokeStyle = "rgba(60,40,25,0.8)";
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let k = 0; k <= 20; k++) ctx.lineTo(...at(k / 20));
    ctx.stroke();
    for (let k = 1; k < 12; k++) {
      const [x, y] = at(k / 12);
      const sway = Math.sin(t / 300 + k) * 0.8;
      ctx.fillStyle = cols[k % cols.length];
      ctx.beginPath();
      ctx.moveTo(x - 2.2, y);
      ctx.lineTo(x + 2.2, y);
      ctx.lineTo(x + sway, y + 5);
      ctx.closePath();
      ctx.fill();
    }
  }
}

/** A snowman beside a home in winter (some homes, picked by id). */
function snowman(ctx: Ctx, x0: number, y1: number, id: number) {
  if (id % 3) return;
  const [x, y] = P(x0 - 0.05, y1 - 0.35);
  ctx.fillStyle = "#f7f9fc";
  ctx.strokeStyle = "rgba(120,140,170,0.6)";
  ctx.lineWidth = 0.6;
  for (const [dy, r] of [[-3.5, 4], [-9.5, 3], [-14, 2.2]] as const) {
    ctx.beginPath();
    ctx.arc(x, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = "#e07a2a";
  ctx.beginPath();
  ctx.moveTo(x, y - 14);
  ctx.lineTo(x + 3.2, y - 13.5);
  ctx.lineTo(x, y - 13.2);
  ctx.fill();
  ctx.fillStyle = "#c0392b";
  ctx.fillRect(x - 2.6, y - 12.2, 5.2, 1.2);
}

function drawSpriteBuilding(ctx: Ctx, b: Building, L: Look): Light[] | null {
  const key = spriteKey(b);
  if (!key || !hasSprite(key)) return null;
  const s = BUILDINGS[b.type].size;
  const x0 = b.x, y0 = b.y, x1 = b.x + s, y1 = b.y + s;
  const lights: Light[] = [];
  const inset = b.type === "townhall" ? 0.55 : 0.3;
  if (b.type === "townhall") plaza(ctx, x0, y0, s);
  // Higher levels stand a little taller and fly pennants (see levelLook).
  const look = levelLook(b);
  castShadow(ctx, x0 + inset, y0 + inset, x1 - inset, y1 - inset, spriteHeight(key) * 0.75 * look.scale, L.sun);
  // Snow lies on the roofs all winter, as it does on the ground.
  drawSprite(ctx, key, x0 + s / 2, y0 + s / 2, look.scale, L.season === "winter" ? "roofsnow" : undefined);
  if (b.type === "glassworks") furnace(ctx, x0, y1, L.t, L.active, lights);
  if (b.type === "jeweller" && L.active) sparkle(ctx, x0, y0, s, L.t, b.id);
  if (b.type === "printer") paper(ctx, x0, y1, L.t, L.active, b.id);
  if (b.type === "bakery") sails(ctx, spritePin(key, x0 + s / 2, y0 + s / 2, look.scale), L.active ? L.t : 0, b.id);
  if (b.type === "sawmill") sawBlade(ctx, x0, y1, s, L.t, L.active, b.id);
  if (b.type === "mine") mineCart(ctx, x0, y1, s, L.t, L.active, b.id);
  if (b.type === "fishery" && L.active) gulls(ctx, x0, y0, s, L.t, b.id);
  if (b.type === "townhall" && L.festival) bunting(ctx, x0, y0, s, L.t);
  if ((b.type === "house" || b.type === "townhouse" || b.type === "manor") && L.season === "winter") snowman(ctx, x0, y1, b.id);
  if (look.flags) pennants(ctx, b, spriteHeight(key) * look.scale, look, L.t);
  if (BUILDINGS[b.type].maxLevel > 1 && b.level >= 5) frontage(ctx, x0, y1, s, b.level, L.glow, lights);
  if (b.type === "townhall") braziers(ctx, x0, y1, L.t, lights);
  if ((b.type === "house" || b.type === "townhouse" || b.type === "manor" || b.type === "smithy" || b.type === "glassworks") && L.active) smoke(ctx, P(x0 + 1.15, y0 + 0.7, 70), L.t + b.id * 700);
  // Warm window light spilling out the front at night.
  if (L.glow > 0) lights.push([x0 + s / 2, y1 - 0.25, 10, 26 + s * 12]);
  return lights;
}

export function drawBuilding(ctx: Ctx, b: Building, L: Look): Light[] {
  const lights = drawBuildingBody(ctx, b, L);
  if (L.midwinter && b.level >= 1 && (b.type === "house" || b.type === "townhouse" || b.type === "manor" || b.type === "townhall")) {
    const s = BUILDINGS[b.type].size;
    lanterns(ctx, b.x, b.y + s, s, b.type === "townhall" ? 30 : 20, L.t, L.glow, lights, b.id % 5);
  }
  const sp = specOf(b);
  if (sp) specSign(ctx, b, sp.icon);
  return lights;
}

/** A hanging sign by the front corner showing a specialised building's path (specs.ts). */
function specSign(ctx: Ctx, b: Building, icon: string) {
  const s = BUILDINGS[b.type].size;
  const [bx, by] = P(b.x + s - 0.1, b.y + s - 0.1, 0), [tx, ty] = P(b.x + s - 0.1, b.y + s - 0.1, 26);
  ctx.strokeStyle = "#4a3422";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(tx, ty);
  ctx.lineTo(tx + 8, ty);
  ctx.stroke();
  ctx.fillStyle = "#e9d7a8";
  ctx.strokeStyle = "#6b4a2f";
  ctx.lineWidth = 1;
  ctx.fillRect(tx + 1, ty + 2, 14, 12);
  ctx.strokeRect(tx + 1, ty + 2, 14, 12);
  ctx.font = "9px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, tx + 8, ty + 8.5);
}

function drawBuildingBody(ctx: Ctx, b: Building, L: Look): Light[] {
  const sprited = drawSpriteBuilding(ctx, b, L);
  if (sprited) return sprited;
  const s = BUILDINGS[b.type].size;
  const x0 = b.x, y0 = b.y, x1 = b.x + s, y1 = b.y + s;
  const lvl = Math.max(1, b.level);
  const roof = ROOF_BY_LEVEL[Math.min(lvl, 10)];
  const { t, glow, sun, active } = L;
  const lights: Light[] = [];
  const i = 0.18;
  switch (b.type) {
    case "townhall": {
      plaza(ctx, x0, y0, s);
      castShadow(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 70, sun);
      box(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 28, "#ece2c8");
      // Stone plinth band.
      box(ctx, x0 + 0.28, y0 + 0.28, x1 - 0.28, y1 - 0.28, 5, "#b7ad96");
      for (let k = 0; k < 4; k++) windowL(ctx, x0 + 0.5 + k * 0.55, y1 - 0.3, 11, glow, 0.18, 9);
      for (let k = 0; k < 4; k++) windowR(ctx, x1 - 0.3, y0 + 0.5 + k * 0.55, 11, glow, 0.18, 9);
      doorL(ctx, x0 + 1.3, y1 - 0.3, 0.4, 15, "#5a3a22");
      gable(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 28, 22, roof);
      // Clock tower.
      box(ctx, x0 + 1.15, y0 + 1.15, x0 + 1.85, y0 + 1.85, 66, "#f2e9d4");
      const [cx, cy] = P(x0 + 1.5, y0 + 1.85, 56);
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      const hAng = (t / 60000) * Math.PI * 2;
      line(ctx, [cx, cy], [cx + Math.sin(hAng) * 3.5, cy - Math.cos(hAng) * 3], "#333", 1);
      pyramid(ctx, x0 + 1.12, y0 + 1.12, x0 + 1.88, y0 + 1.88, 66, 20, roof);
      // Flag.
      const [fx, fy] = P(x0 + 1.5, y0 + 1.5, 86);
      line(ctx, [fx, fy], [fx, fy - 16], "#3a2a1a", 1.5);
      const w1 = Math.sin(t / 250) * 2, w2 = Math.sin(t / 250 + 1.5) * 2;
      ctx.fillStyle = "#e0b23a";
      ctx.beginPath();
      ctx.moveTo(fx, fy - 16);
      ctx.quadraticCurveTo(fx + 7, fy - 17 + w1, fx + 14, fy - 14 + w2);
      ctx.lineTo(fx + 13, fy - 8 + w2);
      ctx.quadraticCurveTo(fx + 7, fy - 11 + w1, fx, fy - 9);
      ctx.fill();
      braziers(ctx, x0, y1, t, lights);
      if (glow > 0) lights.push([x0 + 1.5, y1 - 0.2, 14, 70], [x1 - 0.2, y0 + 1.5, 14, 60]);
      break;
    }
    case "herbalist": case "fishery": case "townhouse": case "manor": case "weaver": case "brewery": case "smithy": case "school": case "glassworks": case "jeweller": case "printer": // look like a cottage until their sprites load
    case "house": {
      const h = 15 + Math.min(lvl, 6) * 2;
      const wall = lvl >= 5 ? "#efe7d8" : lvl >= 3 ? "#f2e2bf" : "#e9d3a8";
      castShadow(ctx, x0 + i, y0 + i, x1 - i, y1 - i, h + 16, sun);
      // Little garden plot in front.
      poly(ctx, [P(x0 + 0.1, y1 - 0.12), P(x1 - 0.1, y1 - 0.12), P(x1 - 0.1, y1 - 0.02), P(x0 + 0.1, y1 - 0.02)], "#6aa34a");
      box(ctx, x0 + i, y0 + i + 0.1, x1 - i, y1 - i, h, wall);
      if (lvl >= 3) {
        // Timber framing.
        for (const f of [0.35, 1.0, 1.65]) line(ctx, P(x0 + f, y1 - i, 0), P(x0 + f, y1 - i, h), "rgba(90,60,35,0.6)", 1.2);
        line(ctx, P(x0 + i, y1 - i, h * 0.55), P(x1 - i, y1 - i, h * 0.55), "rgba(90,60,35,0.6)", 1.2);
      }
      windowL(ctx, x0 + 0.5, y1 - i, h * 0.32, glow);
      windowL(ctx, x0 + 1.25, y1 - i, h * 0.32, glow);
      windowR(ctx, x1 - i, y0 + 0.75, h * 0.32, glow);
      doorL(ctx, x0 + 0.85, y1 - i, 0.22, 11);
      // Flower box.
      poly(ctx, [P(x0 + 1.2, y1 - i + 0.04, h * 0.32 - 2), P(x0 + 1.46, y1 - i + 0.04, h * 0.32 - 2), P(x0 + 1.46, y1 - i + 0.04, h * 0.32), P(x0 + 1.2, y1 - i + 0.04, h * 0.32)], "#8a5a34");
      for (let k = 0; k < 3; k++) {
        const [fx, fy] = P(x0 + 1.24 + k * 0.08, y1 - i + 0.05, h * 0.32 + 1);
        ctx.fillStyle = ["#f26b8a", "#ffd34a", "#ffffff"][k];
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      }
      gable(ctx, x0 + i, y0 + i + 0.1, x1 - i, y1 - i, h, 14, roof);
      box(ctx, x1 - 0.66, y0 + 0.45, x1 - 0.44, y0 + 0.67, 11, "#8a6a55", h + 6);
      smoke(ctx, P(x1 - 0.55, y0 + 0.56, h + 20), t + b.id * 700);
      if (glow > 0) lights.push([x0 + 1, y1 - i, h * 0.4, 40]);
      break;
    }
    case "woodcutter": {
      castShadow(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.6, y1 - 0.6, 26, sun);
      box(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.6, y1 - 0.6, 15, "#94643c");
      for (let k = 1; k < 4; k++) line(ctx, P(x0 + 0.3, y1 - 0.6, k * 3.8), P(x1 - 0.6, y1 - 0.6, k * 3.8), "rgba(60,35,15,0.45)");
      windowL(ctx, x0 + 0.6, y1 - 0.6, 5, glow);
      gable(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.6, y1 - 0.6, 15, 11, "#5f7a3a");
      // Log pile: cylinders seen end-on.
      for (let row = 0; row < 3; row++)
        for (let k = 0; k < 4 - row; k++) {
          const [lx, ly] = P(x0 + 0.35 + k * 0.28 + row * 0.14, y1 - 0.3, 4 + row * 6);
          ctx.fillStyle = "#8a5a2e";
          ctx.beginPath();
          ctx.ellipse(lx, ly, 4, 3.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#e2bb82";
          ctx.beginPath();
          ctx.ellipse(lx + 0.6, ly - 0.3, 2.8, 2.3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      box(ctx, x1 - 0.5, y0 + 0.3, x1 - 0.25, y0 + 0.55, 6, "#7a4f2a", 0, "#d4a76a");
      if (active) {
        const a = Math.sin(t / 180) * 0.7;
        const [sx, sy] = P(x1 - 0.37, y0 + 0.42, 14);
        line(ctx, [sx, sy], [sx + Math.cos(a - 1.2) * 10, sy + Math.sin(a - 1.2) * 10], "#6b4a2a", 2);
        ctx.fillStyle = "#c9ccd0";
        ctx.fillRect(sx + Math.cos(a - 1.2) * 10 - 2, sy + Math.sin(a - 1.2) * 10 - 2, 4, 3);
      }
      break;
    }
    case "mine": // looks like a quarry until its sprite loads
    case "quarry": {
      poly(ctx, tileDiamond(x0, y0, s, 0.05), "#a8a08c");
      // Terraced pit.
      poly(ctx, tileDiamond(x0, y0, s, 0.3), "#948b78");
      poly(ctx, tileDiamond(x0, y0, s, 0.55), "#7d7564");
      line(ctx, P(x0 + 0.3, y1 - 0.3), P(x1 - 0.3, y1 - 0.3), "rgba(255,255,255,0.25)");
      box(ctx, x0 + 0.15, y1 - 0.6, x0 + 0.55, y1 - 0.2, 9, "#bcc1c7");
      box(ctx, x0 + 0.62, y1 - 0.55, x0 + 0.98, y1 - 0.2, 7, "#adb3ba");
      box(ctx, x0 + 0.25, y1 - 0.5, x0 + 0.5, y1 - 0.25, 6, "#c9ced3", 9);
      const [bx, by] = P(x1 - 0.4, y0 + 0.4);
      const [tx, ty] = P(x1 - 0.4, y0 + 0.4, 36);
      line(ctx, [bx, by], [tx, ty], "#6b4a2a", 3);
      const swing = active ? Math.sin(t / 1200) * 10 : 0;
      line(ctx, [tx, ty], [tx - 22 + swing, ty + 6], "#6b4a2a", 2.5);
      line(ctx, [tx - 22 + swing, ty + 6], [tx - 22 + swing, ty + 22], "#333", 1);
      ctx.fillStyle = "#b7bcc2";
      ctx.fillRect(tx - 26 + swing, ty + 22, 8, 5);
      break;
    }
    case "farm": {
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#8a6a3a");
      for (let r = 0; r < 8; r++) {
        const yy = y0 + 0.15 + r * 0.22;
        for (let k = 0; k < 8; k++) {
          const xx = x0 + 0.2 + k * 0.23;
          const sway = active ? Math.sin(t / 650 + r * 0.7 + k * 0.4) * 1.5 : 0;
          const [sx, sy] = P(xx, yy + 0.06);
          const col = (r + k) % 3 ? "#e6c75a" : "#d8b44a";
          line(ctx, [sx, sy], [sx + sway, sy - 7], col, 2.2);
          ctx.fillStyle = "#f2d877";
          ctx.fillRect(sx + sway - 1, sy - 9, 2, 3);
        }
      }
      // Barn sits in the back corner: the Blender model, or a box until it loads.
      castShadow(ctx, x1 - 1, y0 + 0.15, x1 - 0.1, y0 + 1.15, 28, sun);
      if (drawSprite(ctx, "barn", x1 - 0.55, y0 + 0.65, 1, L.season === "winter" ? "roofsnow" : undefined)) break;
      box(ctx, x1 - 1, y0 + 0.15, x1 - 0.1, y0 + 1.15, 17, "#b0432f");
      doorL(ctx, x1 - 0.7, y0 + 1.15, 0.3, 11, "#f2e6d0");
      line(ctx, P(x1 - 0.7, y0 + 1.15, 0), P(x1 - 0.4, y0 + 1.15, 11), "#b0432f", 1);
      gable(ctx, x1 - 1, y0 + 0.15, x1 - 0.1, y0 + 1.15, 17, 10, "#6b3a2a");
      box(ctx, x1 - 0.6, y1 - 0.75, x1 - 0.3, y1 - 0.45, 8, "#e6cf7a", 0, "#f0dc8a");
      break;
    }
    case "bakery": {
      castShadow(ctx, x0 + i, y0 + i, x1 - i, y1 - i, 32, sun);
      box(ctx, x0 + i, y0 + i, x1 - i, y1 - i, 19, "#c4785a");
      // Brick courses.
      for (let k = 1; k < 5; k++) line(ctx, P(x0 + i, y1 - i, k * 3.8), P(x1 - i, y1 - i, k * 3.8), "rgba(90,40,25,0.3)");
      windowL(ctx, x0 + 0.5, y1 - i, 6, Math.max(glow, 0.7));
      windowR(ctx, x1 - i, y0 + 0.6, 6, glow);
      doorL(ctx, x0 + 1.1, y1 - i, 0.24, 11);
      // Awning.
      poly(ctx, [P(x0 + 0.4, y1 - i, 15), P(x0 + 1.5, y1 - i, 15), P(x0 + 1.5, y1 - i + 0.25, 11), P(x0 + 0.4, y1 - i + 0.25, 11)], "#e8e2d0");
      for (let k = 0; k < 5; k += 2) poly(ctx, [P(x0 + 0.4 + k * 0.22, y1 - i, 15), P(x0 + 0.62 + k * 0.22, y1 - i, 15), P(x0 + 0.62 + k * 0.22, y1 - i + 0.25, 11), P(x0 + 0.4 + k * 0.22, y1 - i + 0.25, 11)], "#d0503a");
      gable(ctx, x0 + i, y0 + i, x1 - i, y1 - i, 19, 12, "#d08a3a");
      box(ctx, x0 + 0.35, y0 + 0.4, x0 + 0.6, y0 + 0.65, 16, "#7a5040", 23);
      if (active) smoke(ctx, P(x0 + 0.48, y0 + 0.52, 42), t);
      lights.push([x0 + 0.6, y1 - i, 8, 34]);
      break;
    }
    case "sawmill": {
      castShadow(ctx, x0 + i, y0 + i, x1 - 0.5, y1 - i, 28, sun);
      box(ctx, x0 + i, y0 + i, x1 - 0.5, y1 - i, 17, "#9a6a40");
      for (let k = 1; k < 5; k++) line(ctx, P(x0 + i, y1 - i, k * 3.5), P(x1 - 0.5, y1 - i, k * 3.5), "rgba(60,35,15,0.4)");
      windowL(ctx, x0 + 0.5, y1 - i, 6, glow);
      gable(ctx, x0 + i, y0 + i, x1 - 0.5, y1 - i, 17, 10, "#6a5a4a");
      const [cx, cy] = P(x1 - 0.5, y0 + 1, 10);
      ctx.save();
      ctx.translate(cx + 4, cy);
      ctx.rotate(active ? t / 120 : 0);
      ctx.fillStyle = "#c9ccd0";
      ctx.beginPath();
      for (let k = 0; k < 16; k++) {
        const ang = (k / 16) * Math.PI * 2, r = k % 2 ? 6.5 : 9.5;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.fill();
      ctx.fillStyle = "#777";
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      for (let k = 0; k < 4; k++) box(ctx, x1 - 0.45, y0 + 0.3, x1 - 0.15, y1 - 0.3, 3, "#e0b884", k * 3, "#f0cc99");
      break;
    }
    case "warehouse": {
      castShadow(ctx, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 32, sun);
      box(ctx, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 21, "#8d7a62");
      for (let k = 1; k < 6; k++) line(ctx, P(x0 + 0.12 + k * 0.29, y1 - 0.12, 0), P(x0 + 0.12 + k * 0.29, y1 - 0.12, 21), "rgba(40,25,10,0.3)");
      poly(ctx, [P(x0 + 0.7, y1 - 0.12), P(x1 - 0.7, y1 - 0.12), P(x1 - 0.7, y1 - 0.12, 14), P(x0 + 0.7, y1 - 0.12, 14)], "#5a4532");
      line(ctx, P(x0 + 0.7, y1 - 0.12), P(x1 - 0.7, y1 - 0.12, 14), "rgba(255,230,190,0.3)", 1.2);
      line(ctx, P(x1 - 0.7, y1 - 0.12), P(x0 + 0.7, y1 - 0.12, 14), "rgba(255,230,190,0.3)", 1.2);
      gable(ctx, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 21, 10, "#55606b");
      // Crates.
      box(ctx, x1 - 0.42, y1 - 0.1, x1 - 0.12, y1 + 0.15, 7, "#b8925c");
      break;
    }
    case "sheepfarm": {
      // A green pasture inside a rail fence, a shed in the back corner, sheep grazing.
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#7fb24e");
      poly(ctx, tileDiamond(x0, y0, s, 0.3), "#8cbf58");
      const rail = (ax: number, ay: number, bx: number, by: number) => {
        line(ctx, P(ax, ay, 5), P(bx, by, 5), "#8a6440", 1.3);
        line(ctx, P(ax, ay, 2.5), P(bx, by, 2.5), "#8a6440", 1.3);
        const n = Math.round(Math.hypot(bx - ax, by - ay) / 0.5);
        for (let k = 0; k <= n; k++) {
          const px = ax + ((bx - ax) * k) / n, py = ay + ((by - ay) * k) / n;
          line(ctx, P(px, py, 0), P(px, py, 6.5), "#6e4e30", 1.4);
        }
      };
      // Back fence, then the shed and sheep, then the front fence over them.
      rail(x0 + 0.1, y0 + 0.1, x1 - 0.1, y0 + 0.1);
      rail(x0 + 0.1, y0 + 0.1, x0 + 0.1, y1 - 0.1);
      castShadow(ctx, x0 + 0.15, y0 + 0.15, x0 + 1.05, y0 + 1.05, 24, sun);
      if (!drawSprite(ctx, "shed", x0 + 0.6, y0 + 0.6, 1, L.season === "winter" ? "roofsnow" : undefined)) {
        box(ctx, x0 + 0.15, y0 + 0.15, x0 + 1.05, y0 + 1.05, 13, "#c9a46a");
        gable(ctx, x0 + 0.15, y0 + 0.15, x0 + 1.05, y0 + 1.05, 13, 8, "#6b5a48");
      }
      for (let k = 0; k < 7; k++) {
        const wander = active ? Math.sin(t / 2400 + k * 1.9) * 0.25 : 0;
        const sx0 = x0 + 0.5 + hash(b.id, 40 + k) * (s - 1) + wander, sy0 = y0 + 1.2 + hash(b.id, 60 + k) * (s - 1.5);
        const [sx, sy] = P(sx0, sy0, 0);
        const bob = active ? Math.abs(Math.sin(t / 500 + k)) * 0.8 : 0;
        ctx.fillStyle = "rgba(0,0,0,0.18)";
        ctx.beginPath();
        ctx.ellipse(sx, sy + 1, 5, 2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (drawSpriteAt(ctx, k % 2 ? "sheep_a" : "sheep_b", sx, sy - bob)) continue;
        ctx.fillStyle = "#f4f1ea";
        ctx.beginPath();
        ctx.ellipse(sx, sy - 4 - bob, 5.2, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3b3330";
        ctx.beginPath();
        ctx.ellipse(sx + (k % 2 ? 4.5 : -4.5), sy - 5 - bob, 1.8, 1.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      rail(x0 + 0.1, y1 - 0.1, x1 - 0.1, y1 - 0.1);
      rail(x1 - 0.1, y0 + 0.1, x1 - 0.1, y1 - 0.1);
      break;
    }
    case "hopfarm": {
      // Rows of tall poles with green bines climbing them; picked bare in winter.
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#7a5c38");
      const bare = L.season === "winter";
      // The Blender model (sways a little while worked); code-drawn until it loads.
      const lean = active ? Math.sin(t / 900) * 0.012 : 0;
      ctx.save();
      const [ox, oy] = P(x0 + s / 2, y0 + s / 2);
      ctx.translate(ox, oy);
      ctx.transform(1, 0, lean, 1, 0, 0);
      ctx.translate(-ox, -oy);
      const drawn = drawSprite(ctx, bare ? "hopfarm_bare" : "hopfarm", x0 + s / 2, y0 + s / 2);
      ctx.restore();
      if (drawn) break;
      for (let r = 0; r < 4; r++)
        for (let k = 0; k < 4; k++) {
          const [px, py] = P(x0 + 0.25 + k * 0.5, y0 + 0.25 + r * 0.5, 0);
          const sway = active ? Math.sin(t / 900 + r + k * 0.6) * 1.2 : 0;
          line(ctx, [px, py], [px + sway, py - 26], "#8a6a46", 1.5);
          if (bare) continue;
          ctx.fillStyle = (r + k) % 2 ? "#5f9e3a" : "#6fae44";
          ctx.beginPath();
          ctx.ellipse(px + sway * 0.6, py - 15, 3.6, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#b5d86a";
          for (let c = 0; c < 3; c++) ctx.fillRect(px + sway * 0.6 - 2 + c * 1.6, py - 20 + c * 4, 2, 2.5);
        }
      // Wires between the pole tops.
      for (let r = 0; r < 4; r++) line(ctx, P(x0 + 0.25, y0 + 0.25 + r * 0.5, 26), P(x0 + 1.75, y0 + 0.25 + r * 0.5, 26), "rgba(60,45,30,0.5)", 0.8);
      break;
    }
    case "garden": {
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#5fa84a");
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "rgba(0,0,0,0)", "#8a6a44", 1.5);
      if (drawSprite(ctx, "garden", x0 + 0.5, y0 + 0.5, 1, L.season === "winter" ? "snowy" : undefined)) break;
      const flowers = ["#f26b8a", "#f5d04a", "#ffffff", "#b07af2", "#ff8f4a"];
      for (let k = 0; k < 6 + lvl * 3; k++) {
        const [fx, fy] = P(x0 + 0.12 + hash(b.id, k) * 0.76, y0 + 0.12 + hash(k, b.id) * 0.76);
        line(ctx, [fx, fy], [fx, fy - 3], "#3f7f34", 1);
        ctx.fillStyle = flowers[k % flowers.length];
        ctx.beginPath();
        ctx.arc(fx, fy - 4, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      const [bx, by] = P(x0 + 0.5, y0 + 0.45);
      const g = ctx.createRadialGradient(bx - 2, by - 9, 1, bx, by - 6, 7);
      g.addColorStop(0, "#6fb85a");
      g.addColorStop(1, "#2f6f2a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by - 6, 6.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "flowerbed": {
      if (drawSprite(ctx, "flowerbed", x0 + 0.5, y0 + 0.5, 1, L.season === "winter" ? "snowy" : undefined)) break;
      poly(ctx, tileDiamond(x0, y0, s, 0.14), "#6b4a2e");
      const flowers = ["#f26b8a", "#f5d04a", "#ffffff", "#b07af2", "#ff8f4a", "#5ab4f2"];
      for (let k = 0; k < 10 + lvl * 4; k++) {
        const [fx, fy] = P(x0 + 0.2 + hash(b.id, k) * 0.6, y0 + 0.2 + hash(k, b.id) * 0.6);
        line(ctx, [fx, fy], [fx, fy - 2.5], "#3f7f34", 1);
        ctx.fillStyle = flowers[(k + b.id) % flowers.length];
        ctx.beginPath();
        ctx.arc(fx, fy - 3.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case "banner": {
      // Stand-in until the baked sprite loads: a pole and a blue flag.
      const [px, py] = P(x0 + 0.5, y0 + 0.5);
      line(ctx, [px, py], [px, py - 34], "#4a3426", 2);
      ctx.fillStyle = "#3b6fd8";
      ctx.fillRect(px, py - 34, 13, 9);
      break;
    }
    case "midwinter": {
      castShadow(ctx, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, 50, sun);
      if (!drawSpriteAt(ctx, "tree_a2", ...P(x0 + 0.5, y0 + 0.5), 1.35, L.season === "winter" ? "snowy" : undefined)) box(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 40, "#2f6b3a");
      // Lanterns in a spiral, twinkling, glowing at night; a star on top.
      const [cx, cy] = P(x0 + 0.5, y0 + 0.5);
      for (let k = 0; k < 9; k++) {
        const f = k / 9, ang = f * Math.PI * 5 + 0.6;
        const x = cx + Math.cos(ang) * (13 - f * 9), y = cy - 10 - f * 38 + Math.sin(ang) * 3;
        const on = 0.55 + 0.45 * Math.sin(t / 300 + k * 1.7);
        ctx.fillStyle = [`rgba(255,90,80,${on})`, `rgba(255,215,90,${on})`, `rgba(120,190,255,${on})`][k % 3];
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#ffe27a";
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 2.2 : 5, a = (k / 10) * Math.PI * 2 - Math.PI / 2;
        ctx.lineTo(cx + Math.cos(a) * r, cy - 54 + Math.sin(a) * r);
      }
      ctx.fill();
      if (glow > 0) lights.push([x0 + 0.5, y0 + 0.5, 30, 34]);
      break;
    }
    case "statue": {
      castShadow(ctx, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, 40, sun);
      // The Blender model: stone, golden from level 4. Code-drawn until it loads.
      if (drawSprite(ctx, lvl >= 4 ? "statue_gold" : "statue", x0 + 0.5, y0 + 0.5)) break;
      box(ctx, x0 + 0.2, y0 + 0.2, x1 - 0.2, y1 - 0.2, 6, "#b7ad96");
      box(ctx, x0 + 0.32, y0 + 0.32, x1 - 0.32, y1 - 0.32, 14, "#cfc6b0");
      // A robed figure: body, shoulders, head, one arm raised.
      const stone = lvl >= 4 ? "#e8c860" : "#d9d3c4";
      box(ctx, x0 + 0.4, y0 + 0.4, x1 - 0.4, y1 - 0.4, 34, stone);
      const [hx, hy] = P(x0 + 0.5, y0 + 0.5, 40);
      ctx.fillStyle = stone;
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      line(ctx, P(x0 + 0.58, y0 + 0.42, 30), P(x0 + 0.7, y0 + 0.35, 46), stone, 2.5);
      break;
    }
    case "levee": {
      // Code-drawn stand-in until the baked sprite loads: a low bank of stone.
      box(ctx, x0 + 0.1, y0 + 0.3, x1 - 0.1, y1 - 0.3, 9, "#a39c8f");
      box(ctx, x0 + 0.18, y0 + 0.38, x1 - 0.18, y1 - 0.38, 12, "#8d877b");
      break;
    }
    case "well": {
      // Code-drawn stand-in until the baked sprite loads: a stone ring and a little roof.
      box(ctx, x0 + 0.22, y0 + 0.22, x1 - 0.22, y1 - 0.22, 8, "#9aa0a8", 0, "#3d7fb0");
      box(ctx, x0 + 0.3, y0 + 0.3, x0 + 0.38, y0 + 0.38, 24, "#6b4a2b");
      box(ctx, x1 - 0.38, y1 - 0.38, x1 - 0.3, y1 - 0.3, 24, "#6b4a2b");
      pyramid(ctx, x0 + 0.15, y0 + 0.15, x1 - 0.15, y1 - 0.15, 24, 10, "#3f6fa8");
      break;
    }
    case "fountain": {
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#d8d0c0");
      poly(ctx, tileDiamond(x0, y0, s, 0.2), "#cfc6b4");
      box(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 7, "#bdb5a5", 0, "#4f9fd4");
      // Ripples in the basin.
      const [cx0, cy0] = P(x0 + 1, y0 + 1, 7);
      for (let k = 0; k < 2; k++) {
        const p = (t / 1500 + k / 2) % 1;
        ctx.strokeStyle = `rgba(230,245,255,${0.6 * (1 - p)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(cx0, cy0, 6 + p * 22, 3 + p * 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      box(ctx, x0 + 0.85, y0 + 0.85, x1 - 0.85, y1 - 0.85, 22, "#d9d1c1");
      const [cx, cy] = P(x0 + 1, y0 + 1, 22);
      ctx.strokeStyle = "rgba(210,236,255,0.9)";
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2 + t / 2400;
        const dx = Math.cos(ang) * 20, dy = Math.sin(ang) * 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + dx * 0.5, cy - 15, cx + dx, cy + dy + 15);
        ctx.stroke();
      }
      if (glow > 0) lights.push([x0 + 1, y0 + 1, 10, 50]);
      break;
    }
    case "wall":
      drawWall(ctx, x0, y0, L.wallAt ?? (() => false));
      break;
    case "drain": {
      // A stone kerb round an iron grate, the water glinting below.
      box(ctx, x0 + 0.2, y0 + 0.2, x1 - 0.2, y1 - 0.2, 3, "#8f897d", 0, "#a7a093");
      poly(ctx, tileDiamond(x0, y0, s, 0.3), "#2e3a40");
      for (let k = 1; k < 5; k++) line(ctx, P(x0 + 0.3 + k * 0.08, y0 + 0.3, 3), P(x0 + 0.3 + k * 0.08, y1 - 0.3, 3), "#55595c", 1);
      const [gx, gy] = P(x0 + 0.5, y0 + 0.5, 3);
      ctx.fillStyle = `rgba(150,200,230,${0.25 + 0.2 * Math.sin(t / 700 + b.id)})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "road":
      break;
  }
  return lights;
}

/** Scaffolding drawn over a building under construction; returns progress 0..1. */
export function scaffolding(ctx: Ctx, b: Building, now: number) {
  const s = BUILDINGS[b.type].size;
  const c = b.construction!;
  const p = Math.min(1, Math.max(0, (now - c.startedAt) / (c.endsAt - c.startedAt)));
  const h = 18 + s * 6;
  const corners: [number, number][] = [[b.x + 0.12, b.y + 0.12], [b.x + s - 0.12, b.y + 0.12], [b.x + s - 0.12, b.y + s - 0.12], [b.x + 0.12, b.y + s - 0.12]];
  ctx.strokeStyle = "#8a5a2a";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (const [x, y] of corners) {
    const a = P(x, y), top = P(x, y, h);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(top[0], top[1]);
  }
  for (const z of [h * 0.33, h * 0.66, h]) {
    corners.forEach(([x, y], k) => {
      const [nx, ny] = corners[(k + 1) % 4];
      const a = P(x, y, z), bb = P(nx, ny, z);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(bb[0], bb[1]);
    });
  }
  ctx.stroke();
  // Diagonal braces on the two visible faces.
  line(ctx, P(corners[3][0], corners[3][1], 0), P(corners[2][0], corners[2][1], h * 0.66), "rgba(138,90,42,0.8)", 1.2);
  line(ctx, P(corners[2][0], corners[2][1], 0), P(corners[1][0], corners[1][1], h * 0.66), "rgba(138,90,42,0.8)", 1.2);
  return p;
}

export function progressBar(ctx: Ctx, [x, y]: Pt, p: number) {
  const w = 46;
  ctx.fillStyle = "rgba(15,20,30,0.8)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2 - 3, y - 3, w + 6, 10, 5);
  ctx.fill();
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, "#f2b84b");
  g.addColorStop(1, "#ffe08a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, Math.max(4, w * p), 4, 2);
  ctx.fill();
}

export function warnBadge(ctx: Ctx, [x, y]: Pt, t: number) {
  const yy = y + Math.sin(t / 300) * 2.5;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5484d";
  ctx.beginPath();
  ctx.arc(x, yy, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "white";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", x, yy + 0.5);
}


/** A round bubble with an emoji, bobbing: a visitor at the Town Hall, wolves by a woodcutter. */
export function emojiBubble(ctx: Ctx, [x, y]: Pt, emoji: string, t: number, ring = "#a78bfa") {
  const yy = y + Math.sin(t / 380) * 2.5;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 7, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.strokeStyle = ring;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, yy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, x, yy + 1);
}

/** A placard on a pole over a striking workplace, swaying a little. */
export function strikeSign(ctx: Ctx, [x, y]: Pt, t: number) {
  const sway = Math.sin(t / 420) * 0.08;
  ctx.save();
  ctx.translate(x, y + 12);
  ctx.rotate(sway);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b4a2b";
  ctx.fillRect(-1.2, -26, 2.4, 28);
  ctx.fillStyle = "#f4ead5";
  ctx.strokeStyle = "#b3261e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-17, -40, 34, 17, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b3261e";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STRIKE", 0, -31);
  ctx.restore();
}

/**
 * Flames over a burning building, with smoke; a doused fire (a well in reach)
 * is small and gives off steam instead. `pts` are the flame bases in screen pixels.
 */
export function fireFx(ctx: Ctx, pts: Pt[], t: number, doused: boolean, seed: number) {
  const k = doused ? 0.55 : 1.4;
  // Smoke (or steam) first, behind the flames.
  for (let i = 0; i < 8; i++) {
    const p = ((t / (doused ? 1600 : 2400)) + i / 8 + seed) % 1;
    const [bx, by] = pts[i % pts.length];
    const r = (5 + p * 16) * k;
    ctx.fillStyle = doused ? `rgba(235,240,245,${0.55 * (1 - p)})` : `rgba(40,36,34,${0.62 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(bx + Math.sin(p * 5 + i) * 6 + p * 14, by - 18 - p * 60 * k, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The pack's painted flames once loaded: a bed of fire at the base and tall
  // flames on the roof; a doused fire is a few small ones.
  if (hasFx("flame")) {
    pts.forEach(([bx, by], i) => {
      const o = (seed * 7 + i * 0.37) % 1;
      if (!doused) drawFx(ctx, "ground", bx, by + 3, 22 * k * 0.7, t, o + 0.5, 0.95);
      drawFx(ctx, "flame", bx + (i % 2 ? 2 : -2), by + 2, (30 + (i % 3) * 6) * k * 0.8, t, o);
    });
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  pts.forEach(([bx, by], i) => {
    const f = 0.75 + 0.25 * Math.sin(t / 90 + i * 2.1 + seed * 7) + 0.1 * Math.sin(t / 37 + i);
    const h = (26 + (i % 3) * 7) * f * k, w = (8 + (i % 2) * 3) * k;
    const g = ctx.createRadialGradient(bx, by - h * 0.25, 1, bx, by - h * 0.35, h * 0.75);
    g.addColorStop(0, "rgba(255,245,180,0.95)");
    g.addColorStop(0.35, "rgba(255,170,50,0.85)");
    g.addColorStop(1, "rgba(220,60,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - w, by);
    ctx.quadraticCurveTo(bx - w * 0.9, by - h * 0.55, bx + Math.sin(t / 120 + i) * 3, by - h);
    ctx.quadraticCurveTo(bx + w * 0.9, by - h * 0.55, bx + w, by);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}
