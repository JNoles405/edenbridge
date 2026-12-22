// Drawing primitives shared by every layer of the renderer.
// Light comes from the upper left: front-left faces are lit, front-right faces are in shade.

export const TW = 64; // tile width in px at zoom 1
export const TH = 32;

export type Pt = [number, number];
export type Ctx = CanvasRenderingContext2D;

/** Tile coordinates (x, y) and height z in px -> world pixels. */
export const P = (x: number, y: number, z = 0): Pt => [((x - y) * TW) / 2, ((x + y) * TH) / 2 - z];

export function poly(ctx: Ctx, pts: Pt[], fill: string | CanvasGradient, stroke?: string, lw = 1) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
}

export function line(ctx: Ctx, a: Pt, b: Pt, color: string, lw = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
}

/** Parse "#rrggbb" or "rgb(r,g,b)" (what `mix` returns). */
export function rgb(hex: string): [number, number, number] {
  if (hex.startsWith("rgb")) {
    const [r, g, b] = hex.match(/\d+/g)!.map(Number);
    return [r, g, b];
  }
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

/** Lighten (f > 0) or darken (f < 0) a #rrggbb colour. */
export function shade(hex: string, f: number) {
  const [r, g, b] = rgb(hex);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

export function mix(a: string, b: string, t: number) {
  const A = rgb(a), B = rgb(b);
  const c = (i: number) => Math.round(A[i] + (B[i] - A[i]) * t);
  return `rgb(${c(0)},${c(1)},${c(2)})`;
}

export function hash(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const tileDiamond = (x: number, y: number, s = 1, inset = 0): Pt[] => [
  P(x + inset, y + inset), P(x + s - inset, y + inset), P(x + s - inset, y + s - inset), P(x + inset, y + s - inset),
];

/** Soft cast shadow to the lower right, length scaled by height and sun angle. */
export function castShadow(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, h: number, sun: number) {
  if (sun <= 0.02) return;
  const k = Math.min(1.1, h / 45);
  ctx.globalAlpha = 0.26 * sun;
  poly(ctx, [P(x0, y1), P(x1, y1), P(x1 + k, y1 + k * 0.35), P(x1 + k, y0 + k * 0.35), P(x1, y0)], "#1a2a10");
  ctx.globalAlpha = 1;
}
