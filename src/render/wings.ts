// What flies: the passing flock of swallows, gulls over the quays, bees at the
// hives and fireflies in the woods. Blender models (scripts/props/edenbridge_wings.py);
// only a firefly's glow is drawn here, as light. Purely visual: nothing is stored.

import { P, hash, type Ctx } from "./draw";
import { drawSpriteAt } from "./sprites";

/** Baked at twice the size they are drawn, so they stay sharp zoomed in. */
const HALF = 0.5;
const POSES = ["a", "b", "c"] as const;
const HEADINGS = 5;

export const WING_SPRITES = [
  ...POSES.flatMap((p) => [`fly_bird_${p}`, ...Array.from({ length: HEADINGS }, (_, i) => `fly_gull_${p}_${i}`)]),
  "fly_bee_a", "fly_bee_b", "fly_firefly",
];

/** Wings up, level, down, level. */
const flap = (t: number, beat: number) => "abcb"[Math.floor(t / beat) & 3];

/** Which baked heading (0 towards the viewer, 2 to the right, 4 away) suits a flight across the screen, and whether to mirror it. */
export function heading(vx: number, vy: number): { i: number; face: 1 | -1 } {
  // The ground is seen at half height, so up the screen counts double.
  return { i: Math.round(Math.atan2(-2 * vy, Math.abs(vx)) / (Math.PI / 4)) + 2, face: vx < 0 ? -1 : 1 };
}

function flyer(ctx: Ctx, key: string, px: number, py: number, face: number, scale: number) {
  ctx.save();
  ctx.translate(px, py);
  if (face < 0) ctx.scale(-1, 1);
  drawSpriteAt(ctx, key, 0, 0, scale);
  ctx.restore();
}

/** Gulls wheeling over the fishery, the harbour and the shipyard: long glides, then a few beats. */
export function gulls(ctx: Ctx, x0: number, y0: number, s: number, t: number, id: number) {
  const [cx, cy] = P(x0 + s / 2, y0 + s / 2, 98);
  for (let k = 0; k < 2; k++) {
    const a = t / (2000 + k * 450) + k * 2.4 + id, rx = 24 + k * 9, ry = rx / 2;
    const { i, face } = heading(-Math.sin(a) * rx, Math.cos(a) * ry);
    const gliding = (t / 1000 + k * 1.9 + (id % 7)) % 4.2 < 2.6;
    flyer(ctx, `fly_gull_${gliding ? "b" : flap(t + k * 90, 110)}_${i}`, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry - k * 9, face, HALF);
  }
}

/** Bees looping between the hives and the flowers. */
export function bees(ctx: Ctx, x0: number, y0: number, s: number, t: number, id: number) {
  for (let k = 0; k < 10; k++) {
    const h = hash(id + k, 91), a = t / (900 + h * 700) + k * 1.7;
    const [x, y] = P(x0 + s * (0.2 + 0.6 * h) + Math.cos(a) * 0.32, y0 + s * (0.2 + 0.6 * hash(k, id)) + Math.sin(a * 1.3) * 0.32, 10 + Math.sin(a * 2.1) * 6 + h * 8);
    flyer(ctx, Math.floor(t / 45 + k) % 2 ? "fly_bee_a" : "fly_bee_b", x, y, -Math.sin(a) - 1.3 * Math.cos(a * 1.3), HALF);
  }
}

interface Bird { x: number; y: number; vx: number; vy: number; phase: number }
let flock: Bird[] = [];
let nextFlock = 0;

/** Now and then by day, a flock of swallows crosses the view. */
export function drawBirds(ctx: Ctx, t: number, dt: number, view: { x0: number; y0: number; x1: number; y1: number }, sun: number) {
  if (!flock.length && t > nextFlock && sun > 0.3) {
    const fromLeft = Math.random() < 0.5;
    const y = view.y0 + (view.y1 - view.y0) * (0.15 + Math.random() * 0.4);
    const x = fromLeft ? view.x0 - 40 : view.x1 + 40;
    const vx = (fromLeft ? 1 : -1) * (60 + Math.random() * 30);
    flock = Array.from({ length: 5 + Math.floor(Math.random() * 4) }, (_, i) => ({
      x: x - Math.sign(vx) * (Math.abs(i - 3) * 18), y: y + i * 9 - 18, vx, vy: (Math.random() - 0.5) * 8, phase: Math.random() * 6,
    }));
  }
  for (const b of flock) {
    b.x += (b.vx * dt) / 1000;
    b.y += (b.vy * dt) / 1000;
    const gliding = (t / 1000 + b.phase) % 2.4 < 0.8;
    flyer(ctx, `fly_bird_${gliding ? "b" : flap(t + b.phase * 100, 70)}`, b.x, b.y, b.vx, HALF * 1.3);
  }
  if (flock.length && flock.every((b) => b.x < view.x0 - 120 || b.x > view.x1 + 120)) {
    flock = [];
    nextFlock = t + 15000 + Math.random() * 25000;
  }
}

/** Fireflies over the woods after dark; the light in their tails comes and goes. */
export function drawFireflies(ctx: Ctx, terrainForest: [number, number][], t: number, lights: number) {
  if (lights < 0.3) return;
  for (let i = 0; i < terrainForest.length; i += 9) {
    const [x, y] = terrainForest[i];
    const h = hash(x, y), ax = t / 1300 + h * 9, ay = t / 1700 + h * 5;
    const [cx, cy] = P(x + 0.5 + Math.sin(ax) * 0.6, y + 0.5 + Math.cos(ay) * 0.6, 10 + Math.sin(t / 500 + h * 20) * 6);
    const face = Math.cos(ax) / 1300 + Math.sin(ay) / 1700 < 0 ? -1 : 1;
    ctx.globalAlpha = lights;
    flyer(ctx, "fly_firefly", cx, cy, face, HALF * 0.8);
    ctx.globalAlpha = 1;
    const a = (Math.sin(t / 400 + h * 30) * 0.5 + 0.5) * lights;
    const gx = cx - face * 1.1, glow = ctx.createRadialGradient(gx, cy, 0, gx, cy, 6);
    glow.addColorStop(0, `rgba(240,255,170,${a})`);
    glow.addColorStop(0.3, `rgba(230,255,140,${a * 0.45})`);
    glow.addColorStop(1, "rgba(230,255,140,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}
