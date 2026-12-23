// The living side of the world map: the season's colours, ships at sea, clouds
// with their shadows, rain and snow, night with the towns' lights, and the mist
// over places nobody has explored. Ships are baked sprites; the rest is light
// and weather, painted here. All of it follows from the clock: nothing is stored.

import { worldHeight, type Season, type WeatherKind } from "@/game";
import { daylight, multiplyColor } from "./daylight";
import { drawHeading } from "./horses";

type Ctx = CanvasRenderingContext2D;
type RGB = [number, number, number];
/** World point to screen. */
type At = (x: number, y: number) => [number, number];
export interface Pane { cx: number; cy: number; scale: number; W: number; H: number; at: At }

function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
const ease = (a: number, b: number, v: number) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

// ----------------------------------------------------------------- the seasons
export type Land = Record<"sand" | "wet" | "grass" | "meadow" | "forest" | "hills" | "mountain" | "snow", RGB>;
const SPRING: Land = { sand: [227, 210, 155], wet: [196, 184, 136], grass: [127, 176, 74], meadow: [167, 194, 90], forest: [86, 140, 58], hills: [140, 160, 88], mountain: [139, 143, 148], snow: [242, 244, 246] };
/** The ground's colours in each season. */
export const LAND: Record<Season, Land> = {
  spring: SPRING,
  summer: { ...SPRING, grass: [141, 173, 70], meadow: [188, 189, 86], forest: [77, 128, 52], hills: [154, 160, 84] },
  autumn: { ...SPRING, grass: [160, 158, 74], meadow: [190, 172, 88], forest: [156, 118, 58], hills: [160, 147, 86] },
  winter: { sand: [219, 215, 200], wet: [186, 184, 170], grass: [221, 229, 235], meadow: [231, 236, 240], forest: [198, 210, 214], hills: [211, 219, 226], mountain: [172, 179, 189], snow: [246, 248, 251] },
};
/** The season to paint. `window.edenSeason` pins it for testing, as in the town. */
export const mapSeason = (season: Season): Season => (typeof window !== "undefined" ? (window as { edenSeason?: Season }).edenSeason : undefined) ?? season;

// --------------------------------------------------------------- ships at sea
const LANE = 130;
const lanes = new Map<string, { x: number; y: number; r: number; way: number } | null>();
/** The round a merchant ship sails in one square of the sea, if there is open water for it. */
function laneIn(i: number, j: number) {
  const key = `${i},${j}`;
  let l = lanes.get(key);
  if (l !== undefined) return l;
  l = null;
  if (hash(i * 7 + 3, j * 11 + 5) < 0.75) {
    const r = 20 + 24 * hash(i, j * 3 + 1), x = (i + 0.35 + 0.3 * hash(i + 9, j)) * LANE, y = (j + 0.35 + 0.3 * hash(i, j + 9)) * LANE;
    let sea = true;
    for (let k = 0; k < 16 && sea; k++) for (const f of [1, 1.25]) if (worldHeight(x + Math.cos((k / 16) * Math.PI * 2) * r * f, y + Math.sin((k / 16) * Math.PI * 2) * r * f, 4) > -0.04) sea = false;
    if (sea) l = { x, y, r, way: hash(i + 1, j + 2) < 0.5 ? 1 : -1 };
  }
  lanes.set(key, l);
  return l;
}

/** The way (dx, dy) on screen as one of the four baked headings. */
export function drawFacing(ctx: Ctx, key: string, x: number, y: number, dx: number, dy: number, s: number) {
  const wx = dx >= 0 ? 1 : -1, wy = dy >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  drawHeading(ctx, key, wx === wy ? wx : 0, wx === wy ? 0 : wy, 0, 0);
  ctx.restore();
}

/** A ship under sail, rocking, with a pale wake. */
export function drawSail(ctx: Ctx, x: number, y: number, dx: number, dy: number, s: number, t: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.ellipse(x, y + 5 * s, 46 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  drawFacing(ctx, "ship", x, y + Math.sin(t / 700 + x * 0.01) * 1.5 * s, dx, dy, s);
}
export const sailScale = (scale: number) => Math.max(0.24, Math.min(0.62, scale * 0.06));

/** Merchant ships going about the open sea, for the eye only. */
export function drawShips(ctx: Ctx, v: Pane, t: number) {
  if (v.scale < 0.8) return;
  ctx.globalAlpha = ease(0.8, 1.2, v.scale);
  const x0 = Math.floor((v.cx - v.W / 2 / v.scale) / LANE) - 1, x1 = Math.floor((v.cx + v.W / 2 / v.scale) / LANE) + 1;
  const y0 = Math.floor((v.cy - v.H / 2 / v.scale) / LANE) - 1, y1 = Math.floor((v.cy + v.H / 2 / v.scale) / LANE) + 1;
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const l = laneIn(i, j);
    if (!l) continue;
    const a = l.way * (t / 1000 / l.r) * 0.9 + hash(i, j) * 6.28, [x, y] = v.at(l.x + Math.cos(a) * l.r, l.y + Math.sin(a) * l.r);
    if (x < -60 || y < -60 || x > v.W + 60 || y > v.H + 60) continue;
    drawSail(ctx, x, y, -Math.sin(a) * l.way, Math.cos(a) * l.way, sailScale(v.scale), t);
  }
  ctx.globalAlpha = 1;
}

// --------------------------------------------------------------------- clouds
const puffs = new Map<string, HTMLCanvasElement>();
/** A soft cloud, painted once: white with a grey underside, or its shadow. */
function puff(k: number, shade: boolean) {
  const key = `${k}${shade}`;
  let c = puffs.get(key);
  if (c) return c;
  c = document.createElement("canvas");
  c.width = 256;
  c.height = 144;
  const g = c.getContext("2d")!;
  for (const [dy, rgb, a] of shade ? [[0, "18,30,44", 0.55]] as const : [[9, "168,182,200", 0.5], [0, "255,255,255", 0.75]] as const)
    for (let i = 0; i < 11; i++) {
      const u = (i + 0.5) / 11, x = 44 + u * 168 + (hash(i, k) - 0.5) * 22, r = 22 + 30 * Math.sin(u * Math.PI) * (0.6 + 0.5 * hash(i + 3, k)), y = 84 - r * 0.35 + (hash(i, k + 7) - 0.5) * 12 + dy;
      const s = g.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(0, `rgba(${rgb},${a})`);
      s.addColorStop(0.55, `rgba(${rgb},${a * 0.6})`);
      s.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = s;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  puffs.set(key, c);
  return c;
}
const COVER: Record<WeatherKind, number> = { clear: 0.3, cloudy: 0.8, rain: 0.8, storm: 0.95, snow: 0.7 };

/** Clouds sailing east over the land, or the shadows they cast. Close in they thin out, so they never hide a town. */
export function drawClouds(ctx: Ctx, v: Pane, now: number, kind: WeatherKind, shade: boolean) {
  const wind = ((now % 86_400_000) / 1000) * 1.6;
  for (const [cell, k] of [[120, ease(0.6, 1.1, v.scale)], [640, 1 - ease(0.6, 1.1, v.scale)]] as const) {
    if (k <= 0) continue;
    const alpha = k * (shade ? 0.4 : 0.8 - 0.55 * ease(2, 7, v.scale)), off = shade ? cell * 0.11 : 0;
    ctx.globalAlpha = alpha;
    const [L, R] = [v.cx - v.W / 2 / v.scale - wind, v.cx + v.W / 2 / v.scale - wind], [T, B] = [v.cy - v.H / 2 / v.scale, v.cy + v.H / 2 / v.scale];
    for (let j = Math.floor(T / cell) - 1; j <= Math.floor(B / cell) + 1; j++) for (let i = Math.floor(L / cell) - 1; i <= Math.floor(R / cell) + 1; i++) {
      const h = hash(i * 13 + 1, j * 17 + 2);
      if (h > COVER[kind] * (cell > 200 ? 0.55 : 1)) continue;
      const w = cell * (0.3 + 0.75 * hash(i, j + 5) ** 1.5), [x, y] = v.at((i + hash(i + 2, j)) * cell + wind + off, (j + hash(i, j + 2)) * cell + off * 1.3);
      ctx.drawImage(puff(Math.floor(h * 40) % 4, shade), x - (w * v.scale) / 2, y - w * v.scale * 0.28, w * v.scale, w * v.scale * 0.5625);
    }
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ weather and night
/** Rain or snow over the whole view; every drop's place follows from the time. */
export function drawFall(ctx: Ctx, W: number, H: number, t: number, kind: WeatherKind) {
  const grey = kind === "storm" ? 0.26 : kind === "rain" ? 0.13 : kind === "cloudy" || kind === "snow" ? 0.04 : 0;
  if (grey) {
    ctx.fillStyle = `rgba(28,36,52,${grey})`;
    ctx.fillRect(0, 0, W, H);
  }
  const wet = kind === "rain" || kind === "storm";
  if (!wet && kind !== "snow") return;
  const n = Math.round(((W * H) / 10_000) * (kind === "storm" ? 7 : kind === "rain" ? 4 : 2.2)), speed = wet ? 0.75 : 0.045, lean = wet ? 0.2 : 0.25;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const v = speed * (0.75 + 0.5 * hash(i, 3)), run = t * v + hash(i, 7) * (H + 40), y = (run % (H + 40)) - 20;
    const x = (((hash(i, 11 + Math.floor(run / (H + 40)) % 997) * W + y * lean + (wet ? 0 : Math.sin(t / 900 + i) * 8)) % W) + W) % W;
    if (wet) { ctx.moveTo(x, y); ctx.lineTo(x - 11 * lean, y - 11); } else { ctx.moveTo(x + 1.7, y); ctx.arc(x, y, 1 + hash(i, 5), 0, Math.PI * 2); }
  }
  if (wet) { ctx.strokeStyle = "rgba(205,222,242,0.5)"; ctx.lineWidth = 1; ctx.stroke(); } else { ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill(); }
}

/** Dusk, night and dawn over the map, the same hour as in the town; then a glow for every lit place [x, y, radius]. */
export function drawNight(ctx: Ctx, W: number, H: number, now: number, lit: [number, number, number][]) {
  const day = daylight(now);
  if (day.strength > 0.01) {
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = multiplyColor(day);
    ctx.fillRect(0, 0, W, H);
  }
  if (day.lights > 0.01) {
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r] of lit) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,186,100,${0.5 * day.lights})`);
      g.addColorStop(0.45, `rgba(255,150,70,${0.18 * day.lights})`);
      g.addColorStop(1, "rgba(255,140,60,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalCompositeOperation = "source-over";
}

// ------------------------------------------------------------------- the mist
/** A slowly turning bank of mist, `r` pixels across half, over a place nobody has explored. */
export function drawMist(ctx: Ctx, x: number, y: number, r: number, t: number, seed: number) {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + seed + (t / 9000) * (i % 2 ? 1 : -1), d = i ? r * (0.3 + 0.28 * hash(i, seed)) : 0, w = r * (1.15 + 0.35 * hash(i, seed + 3));
    ctx.globalAlpha = 0.62;
    ctx.drawImage(puff(i % 4, false), x + Math.cos(a) * d - w / 2, y + Math.sin(a) * d * 0.55 - w * 0.36, w, w * 0.6);
  }
  ctx.globalAlpha = 1;
}
