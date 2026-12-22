// Building, tree, rock and prop sprites, baked by scripts/bake from the KayKit
// packs (CC0, by Kay Lousberg) and from models made in Blender (scripts/blender,
// scripts/props). Loaded in the background, and tried again if a load fails.

import { loadImage, loadJson } from "./assets";
import { P, type Ctx } from "./draw";

interface Meta {
  /** Hash of the picture: part of its URL, so a new bake is never hidden by a cached old one. */
  v?: string;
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
    for (const [key, { v }] of Object.entries(metas)) loadImage(`/sprites/${key}.png${v ? `?v=${v}` : ""}`, (img) => images.set(key, img));
  });
}

export const hasSprite = (key: string) => images.has(key);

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
/** "roofsnow": white laid over the top of a building sprite, where its roof is. */
export type SpriteLook = keyof typeof LOOKS | "roofsnow" | `${keyof typeof LOOKS}+roofsnow`;
const variants = new Map<string, HTMLCanvasElement>();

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
      // Only on the sprite's own pixels, fading out down the walls.
      g.globalCompositeOperation = "source-atop";
      const grad = g.createLinearGradient(0, 0, 0, c.height * 0.55);
      grad.addColorStop(0, "rgba(248,250,255,0.95)");
      grad.addColorStop(0.6, "rgba(240,245,252,0.8)");
      grad.addColorStop(1, "rgba(236,242,250,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, c.width, c.height);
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

/** Draw a sprite with its footprint centre at tile point (x, y). */
export function drawSprite(ctx: Ctx, key: string, x: number, y: number, scale = 1, look?: SpriteLook) {
  const [px, py] = P(x, y);
  return drawSpriteAt(ctx, key, px, py, scale, look);
}
