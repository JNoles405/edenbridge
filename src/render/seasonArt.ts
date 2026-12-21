// Seasons on the map. Purely visual: the simulation's seasons live in
// src/game/seasons.ts. The renderer calls setScene() once a frame; trees,
// bushes and rocks read `scene.season` to pick a recoloured sprite.

import { MAP_SIZE, type Season } from "@/game";
import { mix } from "./draw";
import { tileDiamond, type Ctx } from "./draw";

export const scene: { season: Season; fade: number } = { season: "spring", fade: 1 };

/** How long a new season's ground and light take to blend in. */
const FADE_MS = 3 * 60 * 1000;

/**
 * For testing, `window.edenSeason = "winter"` in the console pins the look
 * (the simulation is unaffected).
 */
export function setScene(season: Season, sinceStart: number) {
  const forced = typeof window !== "undefined" ? (window as { edenSeason?: Season }).edenSeason : undefined;
  scene.season = forced ?? season;
  scene.fade = forced ? 1 : Math.min(1, Math.max(0, sinceStart / FADE_MS));
}

// Ground wash over the whole island, under roads and buildings.
const GROUND: Record<Season, { op: GlobalCompositeOperation; color: string; alpha: number }> = {
  spring: { op: "soft-light", color: "#a6ef7e", alpha: 0.3 },
  summer: { op: "multiply", color: "#f2dca0", alpha: 0.45 },
  autumn: { op: "multiply", color: "#e8b07a", alpha: 0.6 },
  winter: { op: "source-over", color: "#eef3fa", alpha: 0.62 },
};

/** Washes the island with the season's colour; in winter, a layer of snow. */
export function drawSeasonGround(ctx: Ctx) {
  const g = GROUND[scene.season];
  ctx.save();
  ctx.globalCompositeOperation = g.op;
  ctx.globalAlpha = g.alpha * scene.fade;
  ctx.beginPath();
  for (const [px, py] of tileDiamond(0, 0, MAP_SIZE)) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fillStyle = g.color;
  ctx.fill();
  ctx.restore();
}

// Light over everything (multiplied, like the night tint).
const GRADE: Record<Season, [string, number]> = {
  spring: ["#ffffff", 0],
  summer: ["#ffe3ac", 0.22],
  autumn: ["#ffc890", 0.22],
  winter: ["#cfdcff", 0.28],
};

export function seasonGrade() {
  const [c, k] = GRADE[scene.season];
  return { color: mix("#ffffff", c, k * scene.fade), strength: k * scene.fade };
}

// Falling snow, leaves and petals, in screen space.
interface Flake { x: number; y: number; r: number; v: number; phase: number; spin: number }
let flakes: Flake[] = [];
let flakeSeason: Season | null = null;

const FALL: Record<Season, { per100k: number; colors: string[]; speed: number; drift: number } | null> = {
  spring: { per100k: 3, colors: ["#ffd1e3", "#ffe6ef", "#ffbfd6"], speed: 28, drift: 22 },
  summer: null,
  autumn: { per100k: 4, colors: ["#d9822b", "#e7a33c", "#b8541f", "#f0c060"], speed: 40, drift: 30 },
  winter: { per100k: 14, colors: ["#ffffff", "#eef4ff"], speed: 45, drift: 14 },
};

const MIDWINTER_SNOW = { per100k: 5, colors: ["#ffffff", "#eef4ff"], speed: 38, drift: 12 };

/** Draws the season's falling particles over a w x h (CSS pixel) screen. Call with an identity-ish transform. */
export function drawSeasonFall(ctx: Ctx, w: number, h: number, dt: number, t: number, midwinter = false) {
  // During the Midwinter festival a light snow falls in any season but winter.
  const snowy = scene.season === "winter" || midwinter;
  const fall = scene.season !== "winter" && midwinter ? MIDWINTER_SNOW : FALL[scene.season];
  if (!fall) { flakes = []; return; }
  const want = Math.round((w * h) / 100_000 * fall.per100k * 4);
  const key = midwinter && scene.season !== "winter" ? "winter" : scene.season;
  if (flakeSeason !== key) { flakes = []; flakeSeason = key; }
  while (flakes.length < want) {
    flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random(), v: 0.6 + Math.random() * 0.8, phase: Math.random() * 6.3, spin: Math.random() * 6.3 });
  }
  if (flakes.length > want) flakes.length = want;
  const s = dt / 1000;
  ctx.save();
  ctx.globalAlpha = 0.85 * scene.fade;
  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i];
    f.y += fall.speed * f.v * s;
    f.x += Math.sin(t / 900 + f.phase) * fall.drift * s + fall.drift * 0.4 * s;
    f.spin += s * 2 * f.v;
    if (f.y > h + 10) { f.y = -10; f.x = Math.random() * w; }
    if (f.x > w + 10) f.x = -10;
    ctx.fillStyle = fall.colors[i % fall.colors.length];
    ctx.beginPath();
    if (snowy) ctx.arc(f.x, f.y, 1.1 + f.r, 0, Math.PI * 2);
    else ctx.ellipse(f.x, f.y, 2.2 + f.r * 1.6, 1 + f.r * 0.6, f.spin, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
