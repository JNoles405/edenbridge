// Building, tree, rock and prop sprites, baked by scripts/bake from the KayKit
// packs (CC0, by Kay Lousberg) and from models made in Blender (scripts/blender,
// scripts/props). Loaded in the background, and tried again if a load fails.

import { loadJson } from "./assets";
import { loadArt } from "./packs";
import { lacks, listKnown } from "./ready";
import { P, type Ctx } from "./draw";
import { HUES, type Hue } from "../game/looks";

interface Meta {
  /** Hash of the picture: part of its URL, so a new bake is never hidden by a cached old one. */
  v?: string;
  /** Hash of its snow picture (<key>__snow.png), for things that stand out all winter. */
  snow?: string;
  w: number; // image size in sprite pixels
  h: number;
  ax: number; // footprint centre within the image
  ay: number;
  height: number; // model height in tiles
}

let spr = 2;
let metas: Record<string, Meta> = {};
const images = new Map<string, HTMLImageElement>();
let started = false;

/** Screen pixels per tile of model height (30° camera elevation). */
const Z_PER_TILE = (64 / 2 / Math.SQRT1_2) * Math.cos(Math.PI / 6);

export function loadSprites() {
  if (started || typeof window === "undefined") return;
  started = true;
  loadJson<{ spr: number; sprites: Record<string, Meta> }>("/sprites/manifest.json", (m) => {
    spr = m.spr;
    metas = m.sprites;
    listKnown();
    for (const key of Object.keys(metas)) if (!/^(room|hall|under)_/.test(key)) fetchSprite(key);
  });
}

const asked = new Set<string>();
function fetchSprite(key: string) {
  if (asked.has(key) || !metas[key]) return;
  asked.add(key);
  const { v } = metas[key];
  void loadArt(key, (img) => images.set(key, img), v);
}
/** Rooms, and what the Great Hall is furnished with, are fetched only when a door is opened. True once the picture is here. */
export function wantSprite(key: string) {
  fetchSprite(key);
  return images.has(key);
}

/** Note a picture that this frame cannot draw yet. One that was never made is not waited for. */
const missed = (key: string) => { if (metas[key]) lacks(key); };

export const hasSprite = (key: string) => { const here = images.has(key); if (!here) missed(key); return here; };

/** A sprite's size in screen pixels, with its footprint centre at (ax, ay) from the top left. */
export const spriteBox = (key: string) => {
  const m = metas[key];
  return m && images.has(key) ? { w: m.w / spr, h: m.h / spr, ax: m.ax / spr, ay: m.ay / spr } : null;
};

let probe: CanvasRenderingContext2D | null = null;
/** Whether a sprite has a solid pixel this far (in world pixels) from its footprint centre. */
export function spriteSolid(key: string, dx: number, dy: number) {
  const img = images.get(key), m = metas[key];
  if (!img || !m) return false;
  const x = Math.round(m.ax + dx * spr), y = Math.round(m.ay + dy * spr);
  if (x < 0 || y < 0 || x >= m.w || y >= m.h) return false;
  if (!probe) { const c = document.createElement("canvas"); c.width = c.height = 1; probe = c.getContext("2d", { willReadFrequently: true })!; }
  probe.clearRect(0, 0, 1, 1);
  probe.drawImage(img, -x, -y, m.w, m.h);
  return probe.getImageData(0, 0, 1, 1).data[3] > 100;
}

/** Height of a sprite's model in screen pixels (for cast shadows and labels). */
export const spriteHeight = (key: string) => (metas[key]?.height ?? 1) * Z_PER_TILE;

/**
 * Seasonal recolourings of a sprite, as compositing steps over the whole image;
 * the sprite's own alpha is then put back, so only its pixels change.
 */
const LOOKS: Record<string, [GlobalCompositeOperation, string, number][]> = {
  blossom: [["screen", "#ffb8d6", 0.35]],
  autumn: [["color", "#d0772a", 0.75]],
  bare: [["saturation", "#808080", 0.7], ["screen", "#b9c6d6", 0.45]],
  snowy: [["saturation", "#808080", 0.4], ["screen", "#d8e3f0", 0.55]],
};

/** The colours roofs and cloth are baked in. None is a colour of timber (hue 16 to 24), so walls and beams keep theirs. */
const BAKED: ((h: number, s: number) => boolean)[] = [
  (h, s) => s > 0.5 && (h >= 340 || h <= 9), // red
  (h, s) => s > 0.42 && h >= 190 && h <= 217, // blue
  (h, s) => s > 0.28 && h >= 136 && h <= 170, // green
  (h, s) => s > 0.22 && h >= 260 && h <= 297, // violet
  (h, s) => s > 0.1 && s < 0.46 && h >= 220 && h <= 243, // slate
];
/** Repaint whichever baked colour a sprite has most of, keeping its light and shade. */
function repaint(g: CanvasRenderingContext2D, w: number, h: number, [H, S, V]: readonly [number, number, number]) {
  const img = g.getImageData(0, 0, w, h), d = img.data, kind = new Int8Array(w * h).fill(-1);
  const count = BAKED.map(() => 0), sum = BAKED.map(() => 0);
  for (let i = 0; i < kind.length; i++) {
    const o = i * 4, r = d[o], gr = d[o + 1], b = d[o + 2], max = Math.max(r, gr, b), c = max - Math.min(r, gr, b);
    if (d[o + 3] < 8 || !c) continue;
    const hue = 60 * (max === r ? ((gr - b) / c + 6) % 6 : max === gr ? (b - r) / c + 2 : (r - gr) / c + 4), k = BAKED.findIndex((f) => f(hue, c / max));
    if (k < 0) continue;
    kind[i] = k; count[k]++; sum[k] += max;
  }
  const k = count.indexOf(Math.max(...count));
  if (!count[k]) return;
  const mean = sum[k] / count[k], tint = [5, 3, 1].map((n) => { const q = (n + H / 60) % 6; return 1 - S * Math.max(0, Math.min(1, q, 4 - q)); });
  for (let i = 0; i < kind.length; i++) if (kind[i] === k) {
    const o = i * 4, v = 255 * Math.min(1, V * (0.35 + 0.65 * Math.max(d[o], d[o + 1], d[o + 2]) / mean));
    for (let n = 0; n < 3; n++) d[o + n] = v * tint[n];
  }
  g.putImageData(img, 0, 0);
}
/** "roofsnow": the snow baked for this sprite, lying on whatever faces up. */
export type SpriteLook = keyof typeof LOOKS | "roofsnow" | `${keyof typeof LOOKS}+roofsnow` | `hue:${Hue}` | `hue:${Hue}+roofsnow`;
const variants = new Map<string, HTMLCanvasElement>();

/** Snow pictures, fetched the first time winter needs them. */
const snows = new Map<string, HTMLImageElement | null>();
function snowOf(key: string) {
  const v = metas[key]?.snow;
  if (!v) return null;
  if (!snows.has(key)) {
    snows.set(key, null);
    void loadArt(`${key}__snow`, (img) => {
      snows.set(key, img);
      for (const id of [...variants.keys()]) if (id.startsWith(key + "|") && id.includes("roofsnow")) variants.delete(id);
    }, v);
  }
  if (!snows.get(key)) lacks(`${key}__snow`);
  return snows.get(key) ?? null;
}

function variant(key: string, img: HTMLImageElement, look: string) {
  const id = key + "|" + look;
  let c = variants.get(id);
  if (!c) {
    c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const parts = look.split("+");
    if (parts[0].startsWith("hue:")) repaint(g, c.width, c.height, HUES[parts[0].slice(4) as Hue].hsv);
    for (const part of parts) if (part !== "roofsnow") for (const [op, color, alpha] of LOOKS[part] ?? []) {
      g.globalCompositeOperation = op;
      g.globalAlpha = alpha;
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
    }
    if (parts.includes("roofsnow")) {
      g.globalCompositeOperation = "source-atop";
      g.globalAlpha = 1;
      const snow = snowOf(key);
      if (snow) g.drawImage(snow, 0, 0);
    }
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = 1;
    g.drawImage(img, 0, 0);
    variants.set(id, c);
  }
  return c;
}

/** Draw a sprite with its footprint centre at world pixel (px, py), optionally recoloured for the season. */
export function drawSpriteAt(ctx: Ctx, key: string, px: number, py: number, scale = 1, look?: SpriteLook) {
  const img = images.get(key);
  const m = metas[key];
  if (!img || !m) { missed(key); return false; }
  const k = scale / spr;
  ctx.drawImage(look ? variant(key, img, look) : img, px - m.ax * k, py - m.ay * k, m.w * k, m.h * k);
  return true;
}

/** As drawSpriteAt, with the sprite's foot fading out, so a mountain rises from the ground instead of standing on it. */
export function drawRising(ctx: Ctx, key: string, px: number, py: number, scale: number, look?: SpriteLook) {
  const plain = images.get(key), m = metas[key];
  if (!plain || !m) { missed(key); return; }
  const img = look ? variant(key, plain, look) : plain;
  const id = `${key}|rising${look ?? ""}`;
  let c = variants.get(id);
  if (!c) {
    c = document.createElement("canvas");
    c.width = plain.naturalWidth;
    c.height = plain.naturalHeight;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    // Keep an ellipse about the middle of the foot, and everything above it.
    const rx = m.w * 0.52, ry = m.h - m.ay;
    g.globalCompositeOperation = "destination-in";
    g.setTransform(rx, 0, 0, ry, m.ax, m.ay);
    const soft = g.createRadialGradient(0, 0, 0.62, 0, 0, 1);
    soft.addColorStop(0, "#000");
    soft.addColorStop(1, "transparent");
    g.fillStyle = soft;
    const top = -m.ay / ry;
    g.beginPath();
    g.rect(-3, top, 6, 1 - top);
    g.fill();
    g.setTransform(1, 0, 0, 1, 0, 0);
    // The upper part whole again, its flanks fading only near the ground.
    g.globalCompositeOperation = "destination-over";
    const upper = document.createElement("canvas");
    upper.width = c.width;
    upper.height = c.height;
    const u = upper.getContext("2d")!;
    u.drawImage(img, 0, 0);
    u.globalCompositeOperation = "destination-in";
    const up = u.createLinearGradient(0, m.ay - ry * 0.9, 0, m.ay);
    up.addColorStop(0, "#000");
    up.addColorStop(1, "transparent");
    u.fillStyle = up;
    u.fillRect(0, 0, c.width, c.height);
    g.drawImage(upper, 0, 0);
    variants.set(id, c);
  }
  const k = scale / spr;
  ctx.drawImage(c, px - m.ax * k, py - m.ay * k, m.w * k, m.h * k);
}

/** Draw a sprite with its footprint centre at tile point (x, y). */
export function drawSprite(ctx: Ctx, key: string, x: number, y: number, scale = 1, look?: SpriteLook) {
  const [px, py] = P(x, y);
  return drawSpriteAt(ctx, key, px, py, scale, look);
}
