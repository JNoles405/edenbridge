// Weather on screen: rain streaks, a darker sky in a storm and lightning
// flashes. Screen space, drawn after everything else in the world.

import { WEATHER_MS, weatherAt, type GameState, type WeatherKind } from "@/game";
import type { Ctx } from "./draw";

const isWet = (k: WeatherKind) => k === "rain" || k === "storm";

/**
 * How wet the ground is, 0..1: it fills over 20 minutes of rain, and dries
 * over the hour after the rain stops.
 */
export function wetness(s: GameState, now: number) {
  const w = weatherAt(s, now);
  if (isWet(w.kind)) return Math.min(1, (now - w.startsAt) / (20 * 60_000));
  const before = weatherAt(s, w.startsAt - WEATHER_MS / 2);
  if (!isWet(before.kind)) return 0;
  return Math.max(0, 1 - (now - w.startsAt) / (60 * 60_000));
}

/** Morning mist, 0..1, from the time of day (daylight phase: dawn is 0). */
export function fogAt(phase: number, season: string, kind: WeatherKind) {
  const dawn = phase < 0.14 ? 1 - phase / 0.14 : phase > 0.95 ? (phase - 0.95) / 0.05 : 0;
  if (!dawn) return 0;
  const k = season === "autumn" || season === "spring" ? 1 : season === "winter" ? 0.8 : 0.5;
  return dawn * k * (kind === "storm" ? 0.4 : 1);
}

type Splash = { x: number; y: number; age: number };
const splashes: Splash[] = [];
type Bank = { y: number; x: number; v: number; h: number };
const banks: Bank[] = [];

type Drop = { x: number; y: number; v: number; len: number };
const drops: Drop[] = [];
let flashUntil = 0, nextFlash = 0;

/** `struckAt`: when lightning last really struck a building (a flash then too). `fog`: morning mist, 0..1. */
export function drawWeather(ctx: Ctx, w: number, h: number, dt: number, t: number, kind: WeatherKind, struckAt: number | undefined, now: number, fog = 0) {
  const wet = kind === "rain" ? 1 : kind === "storm" ? 1.8 : 0;
  // Mist banks drifting slowly across the screen at dawn.
  if (fog > 0.01) {
    while (banks.length < 6) banks.push({ y: Math.random(), x: Math.random() * 1.6 - 0.3, v: 0.004 + Math.random() * 0.006, h: 0.12 + Math.random() * 0.14 });
    for (const b of banks) {
      b.x += b.v * (dt / 1000);
      if (b.x > 1.4) { b.x = -0.6; b.y = Math.random(); }
      const cx = b.x * w, cy = b.y * h, rx = w * 0.7, ry = h * b.h;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      grad.addColorStop(0, `rgba(232,236,240,${0.55 * fog})`);
      grad.addColorStop(1, "rgba(232,236,240,0)");
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.translate(-cx, -cy);
      ctx.fillStyle = grad;
      ctx.fillRect(cx - rx, cy - rx, rx * 2, rx * 2);
      ctx.restore();
    }
    ctx.fillStyle = `rgba(225,230,236,${0.2 * fog})`;
    ctx.fillRect(0, 0, w, h);
  }
  // A grey sky.
  const grey = kind === "storm" ? 0.32 : kind === "rain" ? 0.16 : kind === "cloudy" ? 0.06 : kind === "snow" ? 0.05 : 0;
  if (grey) {
    ctx.fillStyle = `rgba(28,36,52,${grey})`;
    ctx.fillRect(0, 0, w, h);
  }
  const want = Math.round((w * h) / 100_000 * 60 * wet);
  while (drops.length < want) drops.push({ x: Math.random() * (w + 200) - 100, y: Math.random() * h, v: 0.8 + Math.random() * 0.5, len: 9 + Math.random() * 9 });
  if (drops.length > want) drops.length = want;
  if (drops.length) {
    const s = dt / 1000, slant = kind === "storm" ? 0.32 : 0.18;
    ctx.save();
    ctx.strokeStyle = "rgba(200,218,240,0.6)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of drops) {
      d.y += 900 * d.v * s;
      d.x += 900 * d.v * slant * s;
      if (d.y > h + 20) { d.y = -20; d.x = Math.random() * (w + 200) - 100; }
      if (d.x > w + 100) d.x -= w + 200;
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * slant, d.y - d.len);
    }
    ctx.stroke();
    ctx.restore();
  }
  // Splashes where drops land: small rings that widen and fade.
  const wantSplash = Math.round(wet * (w * h) / 100_000 * 14);
  while (splashes.length < wantSplash) splashes.push({ x: Math.random() * w, y: h * (0.15 + Math.random() * 0.85), age: Math.random() * 300 });
  if (splashes.length > wantSplash) splashes.length = wantSplash;
  if (splashes.length) {
    ctx.save();
    ctx.lineWidth = 1;
    for (const p of splashes) {
      p.age += dt;
      if (p.age > 300) { p.age = 0; p.x = Math.random() * w; p.y = h * (0.15 + Math.random() * 0.85); }
      const k = p.age / 300;
      ctx.strokeStyle = `rgba(215,230,245,${0.55 * (1 - k)})`;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 1 + k * 4, 0.5 + k * 1.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Lightning: now and then in a storm, and whenever it really strikes.
  if (kind === "storm") {
    if (t > nextFlash) {
      if (nextFlash) flashUntil = t + 160;
      nextFlash = t + 9000 + Math.random() * 16000;
    }
  } else nextFlash = 0;
  if (struckAt !== undefined && now - struckAt < 400) flashUntil = Math.max(flashUntil, t + 220);
  if (t < flashUntil) {
    ctx.fillStyle = `rgba(235,240,255,${0.35 * ((flashUntil - t) / 220)})`;
    ctx.fillRect(0, 0, w, h);
  }
}
