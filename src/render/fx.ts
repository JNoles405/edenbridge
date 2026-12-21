// Animated effect sheets (flames from the Fire VFX Pack by Dolkyns; built by
// scripts/fire-sheets.mjs). Loaded once in the background; until they arrive,
// or if they fail, fireFx falls back to its code-drawn flames.

import type { Ctx } from "./draw";

interface Sheet { w: number; h: number; cols: number; frames: number }

let fps = 24;
let sheets: Record<string, Sheet> = {};
const images = new Map<string, HTMLImageElement>();
let started = false;

export function loadFx() {
  if (started || typeof window === "undefined") return;
  started = true;
  fetch("/sprites/fx.json")
    .then((r) => (r.ok ? r.json() : null))
    .then((m: { fps: number; sheets: Record<string, Sheet> } | null) => {
      if (!m) return;
      fps = m.fps;
      sheets = m.sheets;
      for (const key of Object.keys(sheets)) {
        const img = new Image();
        img.onload = () => images.set(key, img);
        img.src = `/sprites/fx_${key}.png`;
      }
    })
    .catch(() => {
      /* keep the code-drawn flames */
    });
}

export const hasFx = (key: string) => images.has(key);

/**
 * Draw one frame of an effect with its bottom centre at (x, y), `height` screen
 * pixels tall. The frame follows the clock `t` (ms); `offset` desynchronises copies.
 */
export function drawFx(ctx: Ctx, key: string, x: number, y: number, height: number, t: number, offset = 0, alpha = 1) {
  const img = images.get(key), s = sheets[key];
  if (!img || !s) return false;
  const f = Math.floor((t / 1000) * fps + offset * s.frames) % s.frames;
  const w = (s.w / s.h) * height;
  const prev = ctx.globalAlpha;
  ctx.globalAlpha = prev * alpha;
  ctx.drawImage(img, (f % s.cols) * s.w, Math.floor(f / s.cols) * s.h, s.w, s.h, x - w / 2, y - height, w, height);
  ctx.globalAlpha = prev;
  return true;
}
