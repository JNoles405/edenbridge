// Canvas 2D isometric renderer. All art is drawn in code so the game has no
// asset pipeline yet; every drawing function takes tile coordinates, so
// swapping a building for a sprite later touches only that function.

import {
  BUILDINGS, MAP_SIZE, type Analysis, type Building, type BuildingType, type GameState, type TerrainMap,
} from "@/game";

export const TW = 64; // tile width in px at zoom 1
export const TH = 32;

export interface Camera { x: number; y: number; zoom: number }

export interface Ghost { type: BuildingType; x: number; y: number; valid: boolean }

export interface FrameInput {
  state: GameState;
  analysis: Analysis;
  terrain: TerrainMap;
  now: number;
  camera: Camera;
  hover: { x: number; y: number } | null;
  ghost: Ghost | null;
  selectedId: number | null;
  movingId: number | null;
}

type Pt = [number, number];
const P = (x: number, y: number, z = 0): Pt => [((x - y) * TW) / 2, ((x + y) * TH) / 2 - z];

export function screenToTile(cam: Camera, w: number, h: number, sx: number, sy: number) {
  const wx = (sx - w / 2) / cam.zoom + cam.x;
  const wy = (sy - h / 2) / cam.zoom + cam.y;
  const a = wx / (TW / 2), b = wy / (TH / 2);
  return { x: Math.floor((a + b) / 2), y: Math.floor((b - a) / 2) };
}

export function tileCenter(x: number, y: number): Pt {
  return P(x + 0.5, y + 0.5);
}

// ---------------------------------------------------------------------------
// Small drawing helpers
// ---------------------------------------------------------------------------

function poly(ctx: CanvasRenderingContext2D, pts: Pt[], fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function shade(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Axis-aligned box in tile space: x0..x1, y0..y1, z0..z0+h (px). */
function box(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, h: number, color: string, z0 = 0, topColor?: string) {
  poly(ctx, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], shade(color, -0.18)); // left/front face
  poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], shade(color, -0.36)); // right face
  poly(ctx, [P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], topColor ?? shade(color, 0.08));
}

/** Gabled roof on top of a box at height z, ridge along x. */
function gable(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, color: string) {
  const ym = (y0 + y1) / 2, o = 0.08;
  poly(ctx, [P(x0 - o, y0 - o, z), P(x1 + o, y0 - o, z), P(x1 + o, ym, z + rise), P(x0 - o, ym, z + rise)], shade(color, -0.25));
  poly(ctx, [P(x1, y0, z), P(x1, y1, z), P(x1, ym, z + rise)], shade(color, -0.45)); // gable end wall shadow
  poly(ctx, [P(x0 - o, y1 + o, z), P(x1 + o, y1 + o, z), P(x1 + o, ym, z + rise), P(x0 - o, ym, z + rise)], color);
  ctx.strokeStyle = shade(color, 0.3);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  const a = P(x0 - o, ym, z + rise), b = P(x1 + o, ym, z + rise);
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

/** Hipped/pyramid roof. */
function pyramid(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, color: string) {
  const top = P((x0 + x1) / 2, (y0 + y1) / 2, z + rise), o = 0.08;
  const a = P(x0 - o, y1 + o, z), b = P(x1 + o, y1 + o, z), c = P(x1 + o, y0 - o, z);
  poly(ctx, [a, b, top], color);
  poly(ctx, [b, c, top], shade(color, -0.3));
}

function windowOnLeft(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, lit: boolean) {
  const w = 0.16, h = 7;
  poly(ctx, [P(x, y, z), P(x + w, y, z), P(x + w, y, z + h), P(x, y, z + h)], lit ? "#ffd98a" : "#3b4a5a");
}

function windowOnRight(ctx: CanvasRenderingContext2D, x: number, y: number, z: number, lit: boolean) {
  const w = 0.16, h = 7;
  poly(ctx, [P(x, y, z), P(x, y + w, z), P(x, y + w, z + h), P(x, y, z + h)], lit ? "#f0c472" : "#2e3b48");
}

function shadow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, h: number) {
  const k = Math.min(0.9, h / 50);
  poly(ctx, [P(x0, y1), P(x1, y1), P(x1 + k, y1 + k * 0.4), P(x1 + k, y0 + k * 0.4), P(x1, y0)], "rgba(20,30,10,0.28)");
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number, t: number) {
  const [cx, cy] = P(x, y);
  const s = 0.8 + seed * 0.5;
  const sway = Math.sin(t / 900 + seed * 10) * 0.8;
  ctx.fillStyle = "rgba(20,40,10,0.3)";
  ctx.beginPath();
  ctx.ellipse(cx + 3, cy + 1, 9 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#5a3d24";
  ctx.fillRect(cx - 1.5, cy - 8 * s, 3, 8 * s);
  const greens = ["#2f6b2a", "#3c7d31", "#4b9139"];
  for (let i = 0; i < 3; i++) {
    const r = (10 - i * 2.5) * s, yy = cy - 8 * s - i * 7 * s;
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.moveTo(cx - r + sway * i * 0.5, yy);
    ctx.lineTo(cx + sway * (i + 1), yy - 12 * s);
    ctx.lineTo(cx + r + sway * i * 0.5, yy);
    ctx.closePath();
    ctx.fill();
  }
}

function rock(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const s = 0.6 + seed * 0.5;
  box(ctx, x + 0.2, y + 0.25, x + 0.2 + 0.45 * s, y + 0.25 + 0.4 * s, 10 * s, "#8c939b");
  box(ctx, x + 0.5, y + 0.5, x + 0.5 + 0.3 * s, y + 0.5 + 0.3 * s, 6 * s, "#a3a9b0");
}

// ---------------------------------------------------------------------------
// Terrain (cached offscreen)
// ---------------------------------------------------------------------------

const GRASS = ["#7fb24a", "#78ab45", "#86b850", "#73a541"];
let terrainCache: { seed: number; canvas: HTMLCanvasElement } | null = null;
const ORIGIN_X = (MAP_SIZE * TW) / 2;
const PAD = 40;

function terrainCanvas(seed: number, terrain: TerrainMap) {
  if (terrainCache?.seed === seed) return terrainCache.canvas;
  const c = document.createElement("canvas");
  c.width = MAP_SIZE * TW;
  c.height = MAP_SIZE * TH + PAD * 2;
  const ctx = c.getContext("2d")!;
  ctx.translate(ORIGIN_X, PAD);
  // Cliff edge under the island.
  poly(ctx, [P(0, MAP_SIZE), P(MAP_SIZE, MAP_SIZE), P(MAP_SIZE, MAP_SIZE, -24), P(0, MAP_SIZE, -24)], "#6b4f33");
  poly(ctx, [P(MAP_SIZE, 0), P(MAP_SIZE, MAP_SIZE), P(MAP_SIZE, MAP_SIZE, -24), P(MAP_SIZE, 0, -24)], "#553d27");
  for (let y = 0; y < MAP_SIZE; y++)
    for (let x = 0; x < MAP_SIZE; x++) {
      const t = terrain[y * MAP_SIZE + x];
      const h = hash(x, y);
      let col = GRASS[Math.floor(h * GRASS.length)];
      if (t === "water") col = "#3f8fc4";
      else if (t === "rock") col = shade("#8fa06a", h * 0.1);
      else if (t === "forest") col = shade("#5f9a3c", -h * 0.08);
      poly(ctx, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], col);
      if (t === "grass" && h > 0.82) {
        // tufts and flowers
        const [cx, cy] = P(x + 0.3 + h * 0.4, y + 0.5);
        ctx.fillStyle = h > 0.95 ? "#f4e27a" : "#5d8f35";
        ctx.fillRect(cx, cy, 2, 2);
        ctx.fillRect(cx + 6, cy + 2, 2, 2);
      }
      if (t === "water") {
        // shoreline foam where water meets land
        for (const [dx, dy, a, b] of [[0, -1, P(x, y), P(x + 1, y)], [-1, 0, P(x, y), P(x, y + 1)]] as const) {
          const nt = terrain[(y + dy) * MAP_SIZE + (x + dx)];
          if (x + dx >= 0 && y + dy >= 0 && nt !== "water") {
            ctx.strokeStyle = "rgba(235,245,255,0.6)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(a[0], a[1]);
            ctx.lineTo(b[0], b[1]);
            ctx.stroke();
          }
        }
      }
    }
  terrainCache = { seed, canvas: c };
  return c;
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

const ROOF_BY_LEVEL = ["#b5523b", "#b5523b", "#a8473a", "#8f3d4a", "#3f5f8f", "#2f4f7f", "#5a3f8f", "#7a2f5a", "#2f6f5f", "#c08a2a", "#c08a2a"];

function drawRoad(ctx: CanvasRenderingContext2D, b: Building) {
  const { x, y } = b;
  poly(ctx, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], "#c9b48a");
  const h = hash(x, y);
  ctx.fillStyle = "rgba(120,100,70,0.35)";
  for (let i = 0; i < 4; i++) {
    const [cx, cy] = P(x + 0.2 + hash(x + i, y) * 0.6, y + 0.2 + hash(x, y + i) * 0.6);
    ctx.fillRect(cx - 2, cy - 1, 4 + h * 2, 2);
  }
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building, t: number, lit: boolean, active: boolean) {
  const s = BUILDINGS[b.type].size;
  const x0 = b.x, y0 = b.y, x1 = b.x + s, y1 = b.y + s;
  const lvl = Math.max(1, b.level);
  const roof = ROOF_BY_LEVEL[Math.min(lvl, 10)];
  const i = 0.18; // inset
  switch (b.type) {
    case "townhall": {
      poly(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], "#aaa79f");
      shadow(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 60);
      box(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 26, "#e8dcc2");
      for (let k = 0; k < 4; k++) windowOnLeft(ctx, x0 + 0.55 + k * 0.55, y1 - 0.3, 10, lit);
      for (let k = 0; k < 4; k++) windowOnRight(ctx, x1 - 0.3, y0 + 0.55 + k * 0.55, 10, lit);
      gable(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 26, 22, roof);
      box(ctx, x0 + 1.15, y0 + 1.15, x0 + 1.85, y0 + 1.85, 64, "#efe5cf");
      pyramid(ctx, x0 + 1.15, y0 + 1.15, x0 + 1.85, y0 + 1.85, 64, 18, roof);
      const [fx, fy] = P(x0 + 1.5, y0 + 1.5, 82);
      ctx.strokeStyle = "#3a2a1a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 16);
      ctx.stroke();
      const wave = Math.sin(t / 250) * 2;
      ctx.fillStyle = "#2f7fbf";
      ctx.beginPath();
      ctx.moveTo(fx, fy - 16);
      ctx.quadraticCurveTo(fx + 7, fy - 16 + wave, fx + 13, fy - 13);
      ctx.lineTo(fx, fy - 9);
      ctx.fill();
      // door
      poly(ctx, [P(x0 + 1.3, y1 - 0.3), P(x0 + 1.7, y1 - 0.3), P(x0 + 1.7, y1 - 0.3, 14), P(x0 + 1.3, y1 - 0.3, 14)], "#5a3a22");
      break;
    }
    case "house": {
      const h = 14 + Math.min(lvl, 6) * 2;
      shadow(ctx, x0 + i, y0 + i, x1 - i, y1 - i, h + 14);
      box(ctx, x0 + i, y0 + i + 0.1, x1 - i, y1 - i, h, lvl >= 5 ? "#e9e1d3" : "#efdcb5");
      windowOnLeft(ctx, x0 + 0.5, y1 - i, h * 0.35, lit);
      windowOnLeft(ctx, x0 + 1.2, y1 - i, h * 0.35, lit);
      windowOnRight(ctx, x1 - i, y0 + 0.7, h * 0.35, lit);
      poly(ctx, [P(x0 + 0.85, y1 - i), P(x0 + 1.05, y1 - i), P(x0 + 1.05, y1 - i, 10), P(x0 + 0.85, y1 - i, 10)], "#6b4528");
      gable(ctx, x0 + i, y0 + i + 0.1, x1 - i, y1 - i, h, 13, roof);
      box(ctx, x1 - 0.65, y0 + 0.45, x1 - 0.45, y0 + 0.65, 10, "#8a6a55", h + 6);
      break;
    }
    case "woodcutter": {
      shadow(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.6, y1 - 0.6, 26);
      box(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.6, y1 - 0.6, 14, "#8a5a34");
      windowOnLeft(ctx, x0 + 0.6, y1 - 0.6, 5, lit);
      gable(ctx, x0 + 0.3, y0 + 0.2, x1 - 0.6, y1 - 0.6, 14, 11, "#5f7a3a");
      for (let k = 0; k < 3; k++) box(ctx, x0 + 0.2 + k * 0.08, y1 - 0.45 + k * 0.0, x1 - 0.2, y1 - 0.3, 4, "#b07a46", k * 4, "#d9b07a");
      // stump + axe swing
      box(ctx, x1 - 0.5, y0 + 0.3, x1 - 0.25, y0 + 0.55, 6, "#7a4f2a", 0, "#d4a76a");
      if (active) {
        const a = Math.sin(t / 180) * 0.6;
        const [sx, sy] = P(x1 - 0.37, y0 + 0.42, 14);
        ctx.strokeStyle = "#555";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a - 1.2) * 9, sy + Math.sin(a - 1.2) * 9);
        ctx.stroke();
      }
      break;
    }
    case "quarry": {
      poly(ctx, [P(x0 + 0.05, y0 + 0.05), P(x1 - 0.05, y0 + 0.05), P(x1 - 0.05, y1 - 0.05), P(x0 + 0.05, y1 - 0.05)], "#a39a86");
      poly(ctx, [P(x0 + 0.4, y0 + 0.4), P(x1 - 0.4, y0 + 0.4), P(x1 - 0.4, y1 - 0.4), P(x0 + 0.4, y1 - 0.4)], "#857c6a");
      box(ctx, x0 + 0.2, y1 - 0.6, x0 + 0.6, y1 - 0.2, 9, "#b9bec4");
      box(ctx, x0 + 0.7, y1 - 0.55, x0 + 1.05, y1 - 0.2, 7, "#aab0b7");
      box(ctx, x0 + 0.3, y1 - 0.5, x0 + 0.55, y1 - 0.25, 6, "#c6cbd0", 9);
      // crane
      const [bx, by] = P(x1 - 0.4, y0 + 0.4);
      const [tx, ty] = P(x1 - 0.4, y0 + 0.4, 34);
      ctx.strokeStyle = "#6b4a2a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(tx, ty);
      const swing = active ? Math.sin(t / 1200) * 10 : 0;
      ctx.lineTo(tx - 20 + swing, ty + 6);
      ctx.stroke();
      ctx.strokeStyle = "#333";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx - 20 + swing, ty + 6);
      ctx.lineTo(tx - 20 + swing, ty + 20);
      ctx.stroke();
      break;
    }
    case "farm": {
      poly(ctx, [P(x0 + 0.05, y0 + 0.05), P(x1 - 0.05, y0 + 0.05), P(x1 - 0.05, y1 - 0.05), P(x0 + 0.05, y1 - 0.05)], "#8a6a3a");
      for (let r = 0; r < 8; r++) {
        const yy = y0 + 0.15 + r * 0.22;
        const sway = active ? Math.sin(t / 700 + r) * 0.6 : 0;
        poly(ctx, [P(x0 + 0.15, yy), P(x1 - 1.1, yy), P(x1 - 1.1, yy + 0.12, 3 + sway), P(x0 + 0.15, yy + 0.12, 3 + sway)], r % 2 ? "#e0c25a" : "#d4b04a");
      }
      shadow(ctx, x1 - 1, y0 + 0.2, x1 - 0.15, y0 + 1.2, 26);
      box(ctx, x1 - 1, y0 + 0.2, x1 - 0.15, y0 + 1.2, 16, "#b0432f");
      gable(ctx, x1 - 1, y0 + 0.2, x1 - 0.15, y0 + 1.2, 16, 10, "#6b3a2a");
      box(ctx, x1 - 0.6, y1 - 0.8, x1 - 0.3, y1 - 0.5, 8, "#e6cf7a", 0, "#f0dc8a");
      break;
    }
    case "bakery": {
      shadow(ctx, x0 + i, y0 + i, x1 - i, y1 - i, 30);
      box(ctx, x0 + i, y0 + i, x1 - i, y1 - i, 18, "#c4785a");
      windowOnLeft(ctx, x0 + 0.5, y1 - i, 6, true);
      windowOnRight(ctx, x1 - i, y0 + 0.6, 6, lit);
      gable(ctx, x0 + i, y0 + i, x1 - i, y1 - i, 18, 12, "#d08a3a");
      box(ctx, x0 + 0.35, y0 + 0.4, x0 + 0.6, y0 + 0.65, 16, "#7a5040", 22);
      if (active) smoke(ctx, P(x0 + 0.48, y0 + 0.52, 40), t);
      break;
    }
    case "sawmill": {
      shadow(ctx, x0 + i, y0 + i, x1 - 0.5, y1 - i, 26);
      box(ctx, x0 + i, y0 + i, x1 - 0.5, y1 - i, 16, "#9a6a40");
      gable(ctx, x0 + i, y0 + i, x1 - 0.5, y1 - i, 16, 10, "#6a5a4a");
      // saw blade on the right face
      const [cx, cy] = P(x1 - 0.5, y0 + 1, 10);
      ctx.save();
      ctx.translate(cx + 4, cy);
      ctx.rotate(active ? t / 120 : 0);
      ctx.fillStyle = "#c9ccd0";
      ctx.beginPath();
      for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2, r = k % 2 ? 6 : 9;
        ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.fill();
      ctx.restore();
      for (let k = 0; k < 4; k++) box(ctx, x1 - 0.45, y0 + 0.3, x1 - 0.15, y1 - 0.3, 3, "#e0b884", k * 3, "#f0cc99");
      break;
    }
    case "warehouse": {
      shadow(ctx, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 30);
      box(ctx, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 20, "#8d7a62");
      poly(ctx, [P(x0 + 0.7, y1 - 0.12), P(x1 - 0.7, y1 - 0.12), P(x1 - 0.7, y1 - 0.12, 14), P(x0 + 0.7, y1 - 0.12, 14)], "#5a4532");
      gable(ctx, x0 + 0.12, y0 + 0.12, x1 - 0.12, y1 - 0.12, 20, 10, "#55606b");
      break;
    }
    case "garden": {
      poly(ctx, [P(x0 + 0.05, y0 + 0.05), P(x1 - 0.05, y0 + 0.05), P(x1 - 0.05, y1 - 0.05), P(x0 + 0.05, y1 - 0.05)], "#5fa84a");
      const flowers = ["#f26b8a", "#f5d04a", "#ffffff", "#b07af2"];
      for (let k = 0; k < 6 + lvl * 2; k++) {
        const [fx, fy] = P(x0 + 0.15 + hash(b.id, k) * 0.7, y0 + 0.15 + hash(k, b.id) * 0.7);
        ctx.fillStyle = flowers[k % 4];
        ctx.beginPath();
        ctx.arc(fx, fy - 2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      const [bx, by] = P(x0 + 0.5, y0 + 0.5);
      ctx.fillStyle = "#3f7f34";
      ctx.beginPath();
      ctx.arc(bx, by - 6, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "fountain": {
      poly(ctx, [P(x0 + 0.05, y0 + 0.05), P(x1 - 0.05, y0 + 0.05), P(x1 - 0.05, y1 - 0.05), P(x0 + 0.05, y1 - 0.05)], "#d8d0c0");
      box(ctx, x0 + 0.3, y0 + 0.3, x1 - 0.3, y1 - 0.3, 6, "#bdb5a5", 0, "#4f9fd4");
      box(ctx, x0 + 0.85, y0 + 0.85, x1 - 0.85, y1 - 0.85, 22, "#cfc7b7");
      const [cx, cy] = P(x0 + 1, y0 + 1, 22);
      ctx.strokeStyle = "rgba(200,230,255,0.85)";
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + t / 2000;
        const dx = Math.cos(ang) * 18, dy = Math.sin(ang) * 9;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.quadraticCurveTo(cx + dx * 0.5, cy - 14, cx + dx, cy + dy + 16);
        ctx.stroke();
      }
      break;
    }
    case "road":
      break;
  }
}

function smoke(ctx: CanvasRenderingContext2D, [x, y]: Pt, t: number) {
  for (let k = 0; k < 4; k++) {
    const p = ((t / 1600 + k / 4) % 1);
    ctx.fillStyle = `rgba(235,235,235,${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(p * 6 + k) * 3 + p * 8, y - p * 30, 3 + p * 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function scaffolding(ctx: CanvasRenderingContext2D, b: Building, now: number) {
  const s = BUILDINGS[b.type].size;
  const c = b.construction!;
  const p = Math.min(1, Math.max(0, (now - c.startedAt) / (c.endsAt - c.startedAt)));
  const h = 18 + s * 6;
  ctx.strokeStyle = "#8a5a2a";
  ctx.lineWidth = 1.6;
  const corners: Pt[] = [[b.x + 0.15, b.y + 0.15], [b.x + s - 0.15, b.y + 0.15], [b.x + s - 0.15, b.y + s - 0.15], [b.x + 0.15, b.y + s - 0.15]];
  ctx.beginPath();
  for (const [x, y] of corners) {
    const a = P(x, y), top = P(x, y, h);
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(top[0], top[1]);
  }
  for (const z of [h * 0.45, h]) {
    corners.forEach(([x, y], k) => {
      const [nx, ny] = corners[(k + 1) % 4];
      const a = P(x, y, z), bb = P(nx, ny, z);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(bb[0], bb[1]);
    });
  }
  ctx.stroke();
  return p;
}

function progressBar(ctx: CanvasRenderingContext2D, [x, y]: Pt, p: number) {
  const w = 44;
  ctx.fillStyle = "rgba(15,20,30,0.75)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2 - 2, y - 2, w + 4, 8, 4);
  ctx.fill();
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, "#f2b84b");
  g.addColorStop(1, "#ffe08a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w * p, 4, 2);
  ctx.fill();
}

function warnBadge(ctx: CanvasRenderingContext2D, [x, y]: Pt, t: number) {
  const yy = y + Math.sin(t / 300) * 2;
  ctx.fillStyle = "#e5484d";
  ctx.beginPath();
  ctx.arc(x, yy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "white";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", x, yy + 0.5);
}

// ---------------------------------------------------------------------------
// Walkers: little residents strolling along connected roads.
// ---------------------------------------------------------------------------

interface Walker { fx: number; fy: number; tx: number; ty: number; p: number; speed: number; color: string }
const walkers: Walker[] = [];
const COLORS = ["#c0392b", "#2980b9", "#8e44ad", "#16a085", "#d35400", "#2c3e50"];

function updateWalkers(state: GameState, a: Analysis, dt: number) {
  const roads = state.buildings.filter((b) => b.type === "road" && b.level > 0);
  if (!roads.length) {
    walkers.length = 0;
    return;
  }
  const isRoad = (x: number, y: number) => {
    const id = x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE ? a.occupancy[y * MAP_SIZE + x] : 0;
    return roads.some((r) => r.id === id);
  };
  const target = Math.min(40, Math.floor(a.residents / 2));
  while (walkers.length < target) {
    const r = roads[Math.floor(Math.random() * roads.length)];
    walkers.push({ fx: r.x, fy: r.y, tx: r.x, ty: r.y, p: 1, speed: 0.6 + Math.random() * 0.6, color: COLORS[walkers.length % COLORS.length] });
  }
  walkers.length = Math.min(walkers.length, target);
  for (const w of walkers) {
    w.p += (dt / 1000) * w.speed;
    if (w.p >= 1) {
      w.fx = w.tx;
      w.fy = w.ty;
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
}

function drawWalker(ctx: CanvasRenderingContext2D, w: Walker, t: number) {
  const x = w.fx + (w.tx - w.fx) * w.p + 0.5, y = w.fy + (w.ty - w.fy) * w.p + 0.5;
  const [sx, sy] = P(x, y);
  const bob = Math.abs(Math.sin(t / 120 + w.speed * 10)) * 1.5;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(sx, sy, 3, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = w.color;
  ctx.fillRect(sx - 1.5, sy - 7 - bob, 3, 6);
  ctx.fillStyle = "#f1c9a5";
  ctx.beginPath();
  ctx.arc(sx, sy - 9 - bob, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------------------------------------------------------------------
// Frame
// ---------------------------------------------------------------------------

let lastT = 0;

export function drawFrame(ctx: CanvasRenderingContext2D, f: FrameInput) {
  const t = performance.now();
  const dt = lastT ? Math.min(100, t - lastT) : 16;
  lastT = t;
  const { width, height } = ctx.canvas;
  const dpr = window.devicePixelRatio || 1;
  const w = width / dpr, h = height / dpr;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#1d3b4f");
  sky.addColorStop(1, "#0d1d29");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const z = f.camera.zoom;
  ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (w / 2 - f.camera.x * z), dpr * (h / 2 - f.camera.y * z));
  ctx.imageSmoothingEnabled = true;

  // Terrain
  ctx.drawImage(terrainCanvas(f.state.seed, f.terrain), -ORIGIN_X, -PAD);

  // Water shimmer
  for (let y = 0; y < MAP_SIZE; y++)
    for (let x = 0; x < MAP_SIZE; x++) {
      if (f.terrain[y * MAP_SIZE + x] !== "water") continue;
      const ph = Math.sin(t / 700 + x * 0.9 + y * 0.6);
      if (ph > 0.55) {
        const [cx, cy] = P(x + 0.5, y + 0.5);
        ctx.strokeStyle = `rgba(220,240,255,${(ph - 0.55) * 1.2})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy);
        ctx.lineTo(cx + 6, cy);
        ctx.stroke();
      }
    }

  // Ground layer: roads, footprint highlights
  for (const b of f.state.buildings) if (b.type === "road" && b.id !== f.movingId) drawRoad(ctx, b);

  if (f.selectedId != null) {
    const sb = f.state.buildings.find((b) => b.id === f.selectedId);
    const def = sb && BUILDINGS[sb.type];
    if (sb && def?.harmonyRadius) {
      const r = def.harmonyRadius, s = def.size;
      poly(ctx, [P(sb.x - r, sb.y - r), P(sb.x + s + r, sb.y - r), P(sb.x + s + r, sb.y + s + r), P(sb.x - r, sb.y + s + r)], "rgba(255,170,220,0.18)", "rgba(255,170,220,0.6)");
    }
    if (sb && def?.likes) {
      const s = def.size;
      poly(ctx, [P(sb.x - 2, sb.y - 2), P(sb.x + s + 2, sb.y - 2), P(sb.x + s + 2, sb.y + s + 2), P(sb.x - 2, sb.y + s + 2)], "rgba(140,220,255,0.12)", "rgba(140,220,255,0.5)");
    }
  }

  if (f.ghost) {
    const s = BUILDINGS[f.ghost.type].size;
    const { x, y } = f.ghost;
    const def = BUILDINGS[f.ghost.type];
    if (def.harmonyRadius) {
      const r = def.harmonyRadius;
      poly(ctx, [P(x - r, y - r), P(x + s + r, y - r), P(x + s + r, y + s + r), P(x - r, y + s + r)], "rgba(255,170,220,0.12)", "rgba(255,170,220,0.5)");
    }
    if (def.likes) {
      poly(ctx, [P(x - 2, y - 2), P(x + s + 2, y - 2), P(x + s + 2, y + s + 2), P(x - 2, y + s + 2)], "rgba(140,220,255,0.10)", "rgba(140,220,255,0.45)");
    }
    poly(ctx, [P(x, y), P(x + s, y), P(x + s, y + s), P(x, y + s)], f.ghost.valid ? "rgba(90,220,120,0.35)" : "rgba(240,80,80,0.4)", f.ghost.valid ? "#5ad878" : "#f05050");
  } else if (f.hover) {
    const { x, y } = f.hover;
    poly(ctx, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], "rgba(255,255,255,0.12)", "rgba(255,255,255,0.5)");
  }

  // Object layer, depth-sorted: trees, rocks, buildings, walkers.
  updateWalkers(f.state, f.analysis, dt);
  type Obj = { depth: number; draw: () => void };
  const objs: Obj[] = [];
  for (let y = 0; y < MAP_SIZE; y++)
    for (let x = 0; x < MAP_SIZE; x++) {
      const tt = f.terrain[y * MAP_SIZE + x];
      if (tt === "forest") {
        const hh = hash(x, y);
        objs.push({ depth: x + y + 1, draw: () => { tree(ctx, x + 0.35, y + 0.35, hh, t); if (hh > 0.4) tree(ctx, x + 0.75, y + 0.7, hash(y, x), t); } });
      } else if (tt === "rock") {
        objs.push({ depth: x + y + 1, draw: () => rock(ctx, x, y, hash(x, y)) });
      }
    }
  const lit = false;
  for (const b of f.state.buildings) {
    if (b.type === "road" || b.id === f.movingId) continue;
    const s = BUILDINGS[b.type].size;
    const rep = f.analysis.reports.get(b.id);
    objs.push({
      depth: b.x + b.y + s * 2 - 1,
      draw: () => {
        if (b.id === f.selectedId) {
          poly(ctx, [P(b.x, b.y), P(b.x + s, b.y), P(b.x + s, b.y + s), P(b.x, b.y + s)], "rgba(255,225,120,0.25)", "#ffd866");
        }
        if (b.level === 0 && b.construction) {
          poly(ctx, [P(b.x + 0.1, b.y + 0.1), P(b.x + s - 0.1, b.y + 0.1), P(b.x + s - 0.1, b.y + s - 0.1), P(b.x + 0.1, b.y + s - 0.1)], "#b89a6a");
          ctx.globalAlpha = 0.35;
          drawBuilding(ctx, b, t, lit, false);
          ctx.globalAlpha = 1;
        } else {
          drawBuilding(ctx, b, t, lit, !!rep?.active);
        }
        if (b.construction) {
          const p = scaffolding(ctx, b, f.now);
          progressBar(ctx, P(b.x + s / 2, b.y + s / 2, 30 + s * 12), p);
        } else if (rep && !rep.connected) {
          warnBadge(ctx, P(b.x + s / 2, b.y + s / 2, 30 + s * 10), t);
        }
      },
    });
  }
  for (const wk of walkers) {
    const x = wk.fx + (wk.tx - wk.fx) * wk.p, y = wk.fy + (wk.ty - wk.fy) * wk.p;
    objs.push({ depth: x + y + 1.01, draw: () => drawWalker(ctx, wk, t) });
  }
  if (f.ghost) {
    const g = f.ghost;
    const s = BUILDINGS[g.type].size;
    objs.push({
      depth: g.x + g.y + s * 2 - 0.5,
      draw: () => {
        ctx.globalAlpha = 0.7;
        const fake: Building = { id: -1, type: g.type, level: 1, x: g.x, y: g.y };
        if (g.type === "road") drawRoad(ctx, fake);
        else drawBuilding(ctx, fake, t, false, false);
        ctx.globalAlpha = 1;
      },
    });
  }
  objs.sort((a, b) => a.depth - b.depth);
  for (const o of objs) o.draw();
}

export function centerOn(x: number, y: number): { x: number; y: number } {
  const [px, py] = P(x, y);
  return { x: px, y: py };
}
