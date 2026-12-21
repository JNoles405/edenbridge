// Weather on screen: rain streaks, a darker sky in a storm and lightning
// flashes. Screen space, drawn after everything else in the world.

import type { WeatherKind } from "@/game";
import type { Ctx } from "./draw";

type Drop = { x: number; y: number; v: number; len: number };
const drops: Drop[] = [];
let flashUntil = 0, nextFlash = 0;

/** `struckAt`: when lightning last really struck a building (a flash then too). */
export function drawWeather(ctx: Ctx, w: number, h: number, dt: number, t: number, kind: WeatherKind, struckAt: number | undefined, now: number) {
  const wet = kind === "rain" ? 1 : kind === "storm" ? 1.8 : 0;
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
