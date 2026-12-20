// Pre-rendered building, tree and rock sprites (baked from the KayKit Medieval Hexagon Pack,
// CC0, by Kay Lousberg; see scripts/bake). Loaded once in the background; until
// an image has arrived the code-drawn art in buildings.ts is used instead, so
// the game never waits on them and still works if they fail to load.

import { P, type Ctx } from "./draw";

interface Meta {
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
  fetch("/sprites/manifest.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((m: { spr: number; sprites: Record<string, Meta> } | null) => {
      if (!m) return;
      spr = m.spr;
      metas = m.sprites;
      for (const key of Object.keys(metas)) {
        const img = new Image();
        img.onload = () => images.set(key, img);
        img.src = `/sprites/${key}.png`;
      }
    })
    .catch(() => {
      /* keep the code-drawn art */
    });
}

export const hasSprite = (key: string) => images.has(key);

/** Height of a sprite's model in screen pixels (for cast shadows and labels). */
export const spriteHeight = (key: string) => (metas[key]?.height ?? 1) * Z_PER_TILE;

/** Draw a sprite with its footprint centre at world pixel (px, py). */
export function drawSpriteAt(ctx: Ctx, key: string, px: number, py: number, scale = 1) {
  const img = images.get(key);
  const m = metas[key];
  if (!img || !m) return false;
  const k = scale / spr;
  ctx.drawImage(img, px - m.ax * k, py - m.ay * k, m.w * k, m.h * k);
  return true;
}

/** Draw a sprite with its footprint centre at tile point (x, y). */
export function drawSprite(ctx: Ctx, key: string, x: number, y: number, scale = 1) {
  const [px, py] = P(x, y);
  return drawSpriteAt(ctx, key, px, py, scale);
}
