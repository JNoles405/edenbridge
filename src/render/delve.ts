// The old mine as it is seen (rules in game/delve.ts, models in
// scripts/props/edenbridge_delve.py): the room, what lives in it, the party in
// its lamplight, and the dark everywhere else. Same frame as inside.ts.

import type { DelveRoom, DelveRun } from "@/game";
import type { Ctx } from "./draw";
import { ROOM_H, ROOM_W, roomAt as at } from "./inside";
import { drawCharacter, wantCharacter, type Anim } from "./people";
import { drawSpriteAt, wantSprite } from "./sprites";

type Spot = [x: number, y: number];
interface Scene { base: string; party: [Spot, Spot, Spot]; /** Which way they look. */ face: Spot; glow?: [number, number, number, string, number][] }
const NEAR: [Spot, Spot, Spot] = [[-0.25, -0.35], [-0.6, -0.55], [-0.15, -0.8]];
const SCENES: Record<DelveRoom | "fork", Scene> = {
  fork: { base: "fork", party: [[0.05, -0.1], [-0.3, -0.4], [0.1, -0.6]], face: [0, 1], glow: [[-0.05, 1.1, 0.68, "255,205,130", 90], [-1.1, -0.75, 0.68, "255,205,130", 90]] },
  seam: { base: "seam", party: [[0.1, 0.35], [-0.35, 0.3], [-0.1, -0.15]], face: [0, 1], glow: [[0.2, 1.1, 0.45, "255,214,90", 120], [0.98, 0.8, 0.45, "255,205,130", 80]] },
  gems: { base: "gems", party: [[-0.35, 0.3], [-0.1, -0.1], [-0.6, -0.3]], face: [-1, 0], glow: [[-1.0, 0.7, 0.3, "178,120,255", 150], [-0.4, 1.1, 0.3, "120,220,230", 110]] },
  hoard: { base: "store", party: [[-0.3, 0.05], [-0.6, -0.4], [0.1, -0.6]], face: [0, 1], glow: [[0.95, 0.24, 0.3, "255,205,130", 90]] },
  fall: { base: "fall", party: [[-0.15, 0.1], [-0.55, 0.25], [-0.2, -0.45]], face: [1, 0], glow: [[-1.1, -0.6, 0.68, "255,205,130", 90]] },
  troll: { base: "lair", party: NEAR, face: [0, 1], glow: [[-1.0, -0.4, 0.05, "120,240,190", 70], [1.05, 1.0, 0.05, "120,240,190", 70]] },
  mole: { base: "lair", party: NEAR, face: [0, 1], glow: [[-1.0, -0.4, 0.05, "120,240,190", 70], [1.05, 1.0, 0.05, "120,240,190", 70]] },
  bats: { base: "fall", party: [[-0.1, -0.1], [-0.5, -0.2], [-0.2, -0.65]], face: [1, 0], glow: [[-1.1, -0.6, 0.68, "255,205,130", 90]] },
  glow: { base: "gems", party: NEAR, face: [1, 0], glow: [[0.45, -0.05, 0.1, "150,255,140", 150], [-1.0, 0.7, 0.3, "178,120,255", 110]] },
  pool: { base: "pool", party: [[-0.45, -0.6], [-0.85, -0.45], [-0.1, -0.85]], face: [0, 1], glow: [[0.12, 0.2, 0, "110,220,230", 130]] },
  crab: { base: "pool", party: [[-0.45, -0.6], [-0.85, -0.45], [-0.1, -0.85]], face: [0, 1], glow: [[0.12, 0.2, 0, "110,220,230", 130]] },
  store: { base: "store", party: [[0.0, 0.35], [0.5, -0.25], [-0.45, 0.1]], face: [0, 1], glow: [[0.95, 0.24, 0.3, "255,205,130", 90], [0.3, 1.1, 0.5, "255,205,130", 110]] },
  hall: { base: "hall", party: [[0.05, -0.05], [-0.35, -0.35], [0.3, -0.5]], face: [0, 1], glow: [[0.1, 0.7, 0.2, "127,227,255", 130], [-0.8, 0.95, 0.5, "127,227,255", 80], [0.95, 0.95, 0.5, "127,227,255", 80]] },
  stair: { base: "stair", party: [[-0.35, 0.0], [-0.6, -0.45], [-0.15, -0.6]], face: [1, 0], glow: [[-0.6, 1.1, 0.68, "255,205,130", 90], [0.95, -0.55, 0.08, "255,205,130", 80]] },
};
const FIGURES: Record<DelveRun["lead"], [string, string, string]> = { digger: ["in_b", "in_a", "in_d"], lamps: ["in_c", "in_b", "in_a"], scout: ["in_e", "in_a", "in_c"] };

const sprite = (ctx: Ctx, key: string, x: number, y: number, z = 0, k = 1, flip = false) => {
  if (!wantSprite(key)) return;
  const [px, py] = at(x, y, z);
  ctx.save();
  ctx.translate(px, py);
  if (flip) ctx.scale(-1, 1);
  drawSpriteAt(ctx, key, 0, 0, k);
  ctx.restore();
};
const shade = (ctx: Ctx, x: number, y: number, rx: number) => { const [px, py] = at(x, y); ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.beginPath(); ctx.ellipse(px, py, rx, rx * 0.5, 0, 0, Math.PI * 2); ctx.fill(); };

function creature(ctx: Ctx, room: DelveRoom, t: number) {
  const x = "room_delve_x_";
  if (room === "troll") { shade(ctx, 0.3, 0.5, 38); sprite(ctx, `${x}troll`, 0.3, 0.5, 0, 1 + 0.012 * Math.sin(t / 900)); }
  if (room === "mole") { shade(ctx, 0.35, 0.3, 30); sprite(ctx, `${x}mole`, 0.35, 0.3, 0, 1 + 0.015 * Math.sin(t / 260), true); }
  if (room === "crab") { shade(ctx, 0.85, -0.5, 24); sprite(ctx, `${x}crab`, 0.85, -0.5, 0.012 * Math.abs(Math.sin(t / 180)), 1, true); }
  if (room === "glow") sprite(ctx, `${x}glow`, 0.45, -0.05, 0, 1 + 0.02 * Math.sin(t / 500), true);
  if (room === "hoard") { shade(ctx, 0.15, 0.5, 20); sprite(ctx, `${x}chest`, 0.15, 0.5); }
  // They circle: each has its own ring and its own beat.
  if (room === "bats") for (let i = 0; i < 9; i++) {
    const a = t / (900 + 130 * (i % 4)) * (i % 2 ? 1 : -1) + i * 2.4, r = 0.45 + 0.12 * (i % 5), up = Math.floor(t / 110 + i) % 2;
    sprite(ctx, `${x}bat${up ? "" : "2"}`, 0.15 + r * Math.cos(a), 0.25 + r * Math.sin(a), 0.55 + 0.1 * (i % 4) + 0.05 * Math.sin(t / 300 + i), 0.75, (Math.cos(a) + Math.sin(a) > 0) === (i % 2 === 1));
  }
}

/** Whether all the pictures of a scene have come. */
export function drawDelve(ctx: Ctx, run: DelveRun, t: number, since: number): boolean {
  const key = run.room ?? "fork", scene = SCENES[key], base = `room_delve_${scene.base}`;
  if (!wantSprite(base)) return false;
  ctx.save();
  // The rock walls are thicker than a house's: a little smaller, so that nothing is cut off.
  ctx.translate(ROOM_W / 2, ROOM_H / 2 + 6);
  ctx.scale(0.86, 0.86);
  ctx.translate(-ROOM_W / 2, -ROOM_H / 2);
  const [ox, oy] = at(0, 0), anim: Anim = run.end === "home" ? "cheer" : "idle";
  drawSpriteAt(ctx, base, ox, oy);
  const figures = FIGURES[run.lead], cast = scene.party.map((p, i) => ({ p, who: figures[i], i })).concat(run.saved ? Array.from({ length: Math.min(3, run.saved) }, (_, i) => ({ p: [scene.party[1][0] - 0.28 - 0.12 * i, scene.party[1][1] - 0.22 + 0.2 * i] as Spot, who: "in_f", i: 3 + i })) : []);
  // From the back of the room to the front, with the creature among them.
  if (run.room) creature(ctx, run.room, t);
  for (const { p, who, i } of cast.sort((a, b) => a.p[0] - a.p[1] - (b.p[0] - b.p[1]))) {
    if (!wantCharacter(who)) continue;
    const [px, py] = at(...p);
    shade(ctx, ...p, 16);
    drawCharacter(ctx, who, anim, scene.face[0], -scene.face[1], t + i * 700, px, py);
  }
  const all = () => ctx.fillRect(-60, -60, ROOM_W + 120, ROOM_H + 120);
  // The dark: what no lamp reaches. Fewer lamps, smaller light.
  const lit = Math.min(1, 0.45 + run.lamps / 16), [lx, ly] = at(...scene.party[0], 0.3), flick = 1 + 0.02 * Math.sin(t / 130) + 0.015 * Math.sin(t / 47);
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  const g = ctx.createRadialGradient(lx, ly, 20, lx, ly, 330 * lit * flick);
  g.addColorStop(0, "rgba(10,6,20,0)");
  g.addColorStop(0.45, "rgba(10,6,20,0.28)");
  g.addColorStop(1, "rgba(8,5,18,0.86)");
  ctx.fillStyle = g;
  all();
  ctx.globalCompositeOperation = "soft-light";
  const warm = ctx.createRadialGradient(lx, ly, 4, lx, ly, 190 * lit * flick);
  warm.addColorStop(0, "rgba(255,214,150,0.95)");
  warm.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = warm;
  all();
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, z, rgb, r] of scene.glow ?? []) {
    const [gx, gy] = at(x, y, z), q = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
    q.addColorStop(0, `rgba(${rgb},${0.34 + 0.05 * Math.sin(t / 420 + x * 7)})`);
    q.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = q;
    all();
  }
  // Light that spilled past the walls goes.
  ctx.globalCompositeOperation = "destination-in";
  drawSpriteAt(ctx, base, ox, oy);
  ctx.restore();
  ctx.restore();
  // In out of the tunnel: each room comes up from black.
  const dim = 1 - Math.min(1, since / 420);
  if (dim > 0) { ctx.fillStyle = `rgba(6,5,12,${dim})`; ctx.fillRect(0, 0, ROOM_W, ROOM_H); }
  return true;
}
