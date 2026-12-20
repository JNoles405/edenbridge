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

/** Axis-aligned box in tile space: x0..x1, y0..y1, z0..z0+h (px). */
export function box(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, h: number, color: string, z0 = 0, topColor?: string) {
  // Front-left face (lit), with a soft vertical gradient for a little ambient occlusion at the base.
  const fl: Pt[] = [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x0, y1, z0 + h)];
  poly(ctx, fl, shade(color, -0.1));
  // Front-right face (shade).
  poly(ctx, [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z0 + h), P(x1, y0, z0 + h)], shade(color, -0.34));
  // Top.
  poly(ctx, [P(x0, y0, z0 + h), P(x1, y0, z0 + h), P(x1, y1, z0 + h), P(x0, y1, z0 + h)], topColor ?? shade(color, 0.12));
  if (z0 === 0 && h > 6) {
    // Contact shadow where the walls meet the ground.
    const a = P(x0, y1, 0), b = P(x1, y1, 0), c = P(x1, y0, 0);
    const g = ctx.createLinearGradient(0, a[1] - 5, 0, a[1]);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.18)");
    poly(ctx, [a, b, [b[0], b[1] - 5], [a[0], a[1] - 5]], g);
    poly(ctx, [b, c, [c[0], c[1] - 5], [b[0], b[1] - 5]], "rgba(0,0,0,0.12)");
  }
  // Crisp edge highlight on the lit vertical corner.
  line(ctx, P(x0, y1, z0), P(x0, y1, z0 + h), "rgba(255,255,255,0.18)");
}

/** Gabled roof on top of a box at height z, ridge along x, with tile courses. */
export function gable(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, color: string) {
  const ym = (y0 + y1) / 2, o = 0.08;
  poly(ctx, [P(x0 - o, y0 - o, z), P(x1 + o, y0 - o, z), P(x1 + o, ym, z + rise), P(x0 - o, ym, z + rise)], shade(color, -0.3));
  poly(ctx, [P(x1, y0, z), P(x1, y1, z), P(x1, ym, z + rise)], shade(color, -0.5)); // gable end
  const front: Pt[] = [P(x0 - o, y1 + o, z), P(x1 + o, y1 + o, z), P(x1 + o, ym, z + rise), P(x0 - o, ym, z + rise)];
  const [, ty] = front[3], [, by] = front[0];
  const g = ctx.createLinearGradient(0, ty, 0, by);
  g.addColorStop(0, shade(color, 0.18));
  g.addColorStop(1, shade(color, -0.08));
  poly(ctx, front, g);
  // Tile courses parallel to the ridge.
  const rows = 4;
  for (let i = 1; i < rows; i++) {
    const f = i / rows;
    const yy = ym + (y1 + o - ym) * f, zz = z + rise * (1 - f);
    line(ctx, P(x0 - o, yy, zz), P(x1 + o, yy, zz), "rgba(0,0,0,0.13)", 1);
  }
  line(ctx, P(x0 - o, ym, z + rise), P(x1 + o, ym, z + rise), shade(color, 0.35), 1.4);
  line(ctx, P(x0 - o, y1 + o, z), P(x1 + o, y1 + o, z), "rgba(0,0,0,0.25)", 1);
}

/** Hipped/pyramid roof. */
export function pyramid(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, z: number, rise: number, color: string) {
  const top = P((x0 + x1) / 2, (y0 + y1) / 2, z + rise), o = 0.08;
  const a = P(x0 - o, y1 + o, z), b = P(x1 + o, y1 + o, z), c = P(x1 + o, y0 - o, z);
  poly(ctx, [a, b, top], shade(color, 0.05));
  poly(ctx, [b, c, top], shade(color, -0.32));
}

/** Window on the front-left (y = const) face. `glow` 0..1 lights it from inside. */
export function windowL(ctx: Ctx, x: number, y: number, z: number, glow: number, w = 0.16, h = 7) {
  poly(ctx, [P(x - 0.02, y, z - 1), P(x + w + 0.02, y, z - 1), P(x + w + 0.02, y, z + h + 1), P(x - 0.02, y, z + h + 1)], "#f4ead4");
  poly(ctx, [P(x, y, z), P(x + w, y, z), P(x + w, y, z + h), P(x, y, z + h)], glow > 0 ? mix("#34495e", "#ffd27a", glow) : "#34495e");
  line(ctx, P(x + w / 2, y, z), P(x + w / 2, y, z + h), "rgba(244,234,212,0.9)", 0.8);
}

/** Window on the front-right (x = const) face. */
export function windowR(ctx: Ctx, x: number, y: number, z: number, glow: number, w = 0.16, h = 7) {
  poly(ctx, [P(x, y - 0.02, z - 1), P(x, y + w + 0.02, z - 1), P(x, y + w + 0.02, z + h + 1), P(x, y - 0.02, z + h + 1)], "#cfc5ae");
  poly(ctx, [P(x, y, z), P(x, y + w, z), P(x, y + w, z + h), P(x, y, z + h)], glow > 0 ? mix("#263646", "#f0b860", glow) : "#263646");
}

export function doorL(ctx: Ctx, x: number, y: number, w: number, h: number, color = "#6b4528") {
  poly(ctx, [P(x, y), P(x + w, y), P(x + w, y, h), P(x, y, h)], color);
  poly(ctx, [P(x, y, h), P(x + w, y, h), P(x + w, y, h + 2), P(x, y, h + 2)], shade(color, -0.3));
}

/** Soft cast shadow to the lower right, length scaled by height and sun angle. */
export function castShadow(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, h: number, sun: number) {
  if (sun <= 0.02) return;
  const k = Math.min(1.1, h / 45);
  ctx.globalAlpha = 0.26 * sun;
  poly(ctx, [P(x0, y1), P(x1, y1), P(x1 + k, y1 + k * 0.35), P(x1 + k, y0 + k * 0.35), P(x1, y0)], "#1a2a10");
  ctx.globalAlpha = 1;
}
