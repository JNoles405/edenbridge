// The night sky as it is seen from the observatory (game/night.ts): only light,
// so all of it is drawn here.

import type { Sky } from "@/game";
import type { Ctx } from "./draw";

export interface SkyScene {
  sky: Sky;
  /** The middle of the view, in the sky's own units. */
  at: [number, number];
  /** Lines joined so far, as pairs of stars; and figures that are finished, with where their names go. */
  right: [number, number][];
  names: { name: string; x: number; y: number }[];
  /** The star a line is being drawn from, and where to. */
  from?: number;
  to?: [number, number];
  /** Lines that were wrong, and when. */
  wrong: { a: number; b: number; t: number }[];
  /** Two stars to look at, and since when. */
  hint?: { a: number; b: number; t: number };
}
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const DUST = Array.from({ length: 620 }, (_, i) => { const band = i < 340, u = rnd(i); return { u, v: band ? 0.75 - 0.5 * u + (rnd(i + 900) + rnd(i + 1900) + rnd(i + 2900) - 1.5) * 0.2 : rnd(i + 900), r: 0.35 + rnd(i + 3900) * 0.6, a: 0.12 + rnd(i + 4900) * 0.35 }; });
const TINTS = ["255,244,224", "214,228,255", "255,226,196", "232,238,255"];
export const HINT_MS = 3200, WRONG_MS = 900;

/** Draw a view `w` by `h`, at `k` pixels to the sky's unit. */
export function drawSky(ctx: Ctx, s: SkyScene, w: number, h: number, k: number, t: number, still: boolean) {
  const X = (x: number) => (x - s.at[0]) * k + w / 2, Y = (y: number) => (y - s.at[1]) * k + h / 2, { stars } = s.sky;
  const deep = ctx.createLinearGradient(0, 0, 0, h);
  deep.addColorStop(0, "#070b22");
  deep.addColorStop(0.65, "#101a3e");
  deep.addColorStop(1, "#1d2850");
  ctx.fillStyle = deep;
  ctx.fillRect(0, 0, w, h);
  // The milky way, a little further off than the rest: it moves less.
  const far = 0.7, FX = (u: number) => (u * 1700 - 100 - 750 - (s.at[0] - 750) * far) * k + w / 2, FY = (v: number) => (v * 1000 - 90 - 410 - (s.at[1] - 410) * far) * k + h / 2;
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9, x = FX(u), y = FY(0.75 - 0.5 * u), r = (190 + 70 * rnd(i + 70)) * k, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${i % 2 ? "150,140,220" : "120,160,230"},0.13)`);
    g.addColorStop(1, "rgba(120,150,230,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  ctx.fillStyle = "#dfe8ff";
  for (const d of DUST) { const x = FX(d.u), y = FY(d.v); if (x > 0 && x < w && y > 0 && y < h) { ctx.globalAlpha = d.a; ctx.fillRect(x, y, d.r, d.r); } }
  ctx.globalAlpha = 1;
  ctx.lineCap = "round";
  const line = (a: number, b: number, style: string, width: number, blur = 0) => {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.shadowColor = "#ffd877";
    ctx.shadowBlur = blur;
    ctx.beginPath();
    ctx.moveTo(X(stars[a].x), Y(stars[a].y));
    ctx.lineTo(X(stars[b].x), Y(stars[b].y));
    ctx.stroke();
    ctx.shadowBlur = 0;
  };
  for (const [a, b] of s.right) line(a, b, "rgba(255,222,140,0.85)", 1.8, 9);
  for (const f of s.wrong) { const p = (t - f.t) / WRONG_MS; if (p >= 0 && p < 1) line(f.a, f.b, `rgba(255,110,100,${0.8 * (1 - p)})`, 1.8); }
  if (s.from !== undefined && s.to) {
    ctx.strokeStyle = "rgba(255,240,200,0.55)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(X(stars[s.from].x), Y(stars[s.from].y));
    ctx.lineTo(X(s.to[0]), Y(s.to[1]));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  stars.forEach((o, i) => {
    const x = X(o.x), y = Y(o.y);
    if (x < -20 || x > w + 20 || y < -20 || y > h + 20) return;
    const tint = TINTS[i % 4], blink = still ? 1 : 0.88 + 0.12 * Math.sin(t / (400 + 60 * (i % 9)) + i), r = 0.8 + 2 * o.mag;
    if (o.mag > 0.3) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5);
      g.addColorStop(0, `rgba(${tint},${0.42 * o.mag * blink})`);
      g.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
    }
    ctx.fillStyle = `rgba(${tint},${(0.45 + 0.55 * o.mag) * blink})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  const ring = (i: number, r: number, style: string) => { ctx.strokeStyle = style; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(X(stars[i].x), Y(stars[i].y), r, 0, Math.PI * 2); ctx.stroke(); };
  if (s.from !== undefined) ring(s.from, 11, "#ffe08a");
  if (s.hint && t - s.hint.t < HINT_MS) { const p = still ? 0.5 : ((t - s.hint.t) / 800) % 1; for (const i of [s.hint.a, s.hint.b]) ring(i, 8 + 14 * p, `rgba(140,230,255,${still ? 0.9 : 1 - p * 0.8})`); }
  ctx.textAlign = "center";
  ctx.font = "600 15px Cinzel, Georgia, serif";
  ctx.fillStyle = "#ffe9b0";
  ctx.shadowColor = "#0a0f28";
  ctx.shadowBlur = 5;
  for (const n of s.names) ctx.fillText(n.name, X(n.x), Y(n.y));
  ctx.shadowBlur = 0;
}
