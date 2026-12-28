// Shade over whole plots of land (fog on unowned land, mud on marsh) with soft,
// slightly ragged edges in place of the plots' straight lines.

import { MAP_SIZE, PLOT, PLOTS, plotAt } from "@/game";
import { TH, TW, type Ctx } from "./draw";
import { ease, noise } from "./ground";

const RES = 4; // texture pixels per tile

const cache = new Map<string, { key: string; canvas: HTMLCanvasElement }>();

/** Shades plots by `alpha(plot)`, easing over about `soft` tiles either side of each edge. */
export function drawPlotShade(ctx: Ctx, layer: string, rgb: string, soft: number, alpha: (plot: number) => number) {
  const a = Array.from({ length: PLOTS * PLOTS }, (_, p) => alpha(p)), key = a.join();
  let hit = cache.get(layer);
  if (hit?.key !== key) {
    const size = MAP_SIZE * RES, canvas = hit?.canvas ?? document.createElement("canvas");
    canvas.width = canvas.height = size;
    const c = canvas.getContext("2d")!, img = c.createImageData(size, size), col = rgb.split(",").map(Number);
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i + 0.5) / RES, y = (j + 0.5) / RES;
        const v = plotBlend(a, x + (noise(x, y) - 0.5) * soft, y + (noise(x + 40, y) - 0.5) * soft, soft), o = (j * size + i) * 4;
        img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = v * 255;
      }
    c.putImageData(img, 0, 0);
    hit = { key, canvas };
    cache.set(layer, hit);
  }
  ctx.save();
  ctx.transform(TW / 2 / RES, TH / 2 / RES, -TW / 2 / RES, TH / 2 / RES, 0, 0);
  ctx.drawImage(hit.canvas, 0, 0);
  ctx.restore();
}

/** The plots' values at a point, eased across the edges between them. */
export function plotBlend(a: number[], x: number, y: number, soft: number) {
  const axis = (v: number): [number, number, number] => {
    // The nearest edge between two plots, and how far past it we are.
    const e = Math.max(1, Math.min(PLOTS - 1, Math.round(v / PLOT)));
    return [e - 1, e, ease(-soft, soft, v - e * PLOT)];
  };
  const [x0, x1, u] = axis(x), [y0, y1, w] = axis(y);
  // Far from the nearest edge ease() is 0 or 1, but that edge's plots are still the right ones.
  return (a[plotAt(x0, y0)] * (1 - u) + a[plotAt(x1, y0)] * u) * (1 - w) + (a[plotAt(x0, y1)] * (1 - u) + a[plotAt(x1, y1)] * u) * w;
}
