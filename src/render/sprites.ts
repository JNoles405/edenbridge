// Building, tree, rock and prop sprites, baked by scripts/bake from the KayKit
// packs (CC0, by Kay Lousberg) and from models made in Blender (scripts/blender,
// scripts/props). Loaded in the background, and tried again if a load fails.

import { loadImage, loadJson } from "./assets";
import { P, type Ctx } from "./draw";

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
    for (const key of Object.keys(metas)) if (!key.startsWith("room_")) fetchSprite(key);
  });
}

const asked = new Set<string>();
function fetchSprite(key: string) {
  if (asked.has(key) || !metas[key]) return;
  asked.add(key);
  const { v } = metas[key];
  loadImage(`/sprites/${key}.png${v ? `?v=${v}` : ""}`, (img) => images.set(key, img));
}
/** Rooms are fetched only when a door is opened. True once the picture is here. */
export function wantSprite(key: string) {
  fetchSprite(key);
  return images.has(key);
}

export const hasSprite = (key: string) => images.has(key);

/** A sprite's size in screen pixels, with its footprint centre at (ax, ay) from the top left. */
export const spriteBox = (key: string) => {
  const m = metas[key];
  return m && images.has(key) ? { w: m.w / spr, h: m.h / spr, ax: m.ax / spr, ay: m.ay / spr } : null;
};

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
/** "roofsnow": the snow baked for this sprite, lying on whatever faces up. */
export type SpriteLook = keyof typeof LOOKS | "roofsnow" | `${keyof typeof LOOKS}+roofsnow`;
const variants = new Map<string, HTMLCanvasElement>();

/** Snow pictures, fetched the first time winter needs them. */
const snows = new Map<string, HTMLImageElement | null>();
function snowOf(key: string) {
  const v = metas[key]?.snow;
  if (!v) return null;
  if (!snows.has(key)) {
    snows.set(key, null);
    loadImage(`/sprites/${key}__snow.png?v=${v}`, (img) => {
      snows.set(key, img);
      for (const id of [...variants.keys()]) if (id.startsWith(key + "|") && id.includes("roofsnow")) variants.delete(id);
    });
  }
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
  if (!img || !m) return false;
  const k = scale / spr;
  ctx.drawImage(look ? variant(key, img, look) : img, px - m.ax * k, py - m.ay * k, m.w * k, m.h * k);
  return true;
}

/** As drawSpriteAt, with the sprite's foot fading out, so a mountain rises from the ground instead of standing on it. */
export function drawRising(ctx: Ctx, key: string, px: number, py: number, scale: number, look?: SpriteLook) {
  const plain = images.get(key), m = metas[key];
  if (!plain || !m) return;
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
