// Life about the town: sheep and cows grazing round the farms, ducks on the
// water, boats on the river, and fireworks over the Town Hall while a festival
// runs. Everything is worked out from the clock and the seed: nothing is
// stored and nothing touches the game state. None of it in winter, except the
// fireworks.

import { BUILDINGS, MAP_SIZE, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawSpriteAt } from "./sprites";

/** A Blender-made sprite (scripts/blender), mirrored for face -1. False until it has loaded. */
function mirrored(ctx: Ctx, key: string, px: number, py: number, face: number) {
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(face, 1);
  const ok = drawSpriteAt(ctx, key, 0, 0);
  ctx.restore();
  return ok;
}

type Obj = { depth: number; draw: () => void };

/** The river's middle per map row (x), or null where the row has no river water. Cached per map. */
const rivers = new WeakMap<TerrainMap, (number | null)[]>();
function riverLine(terrain: TerrainMap) {
  let line = rivers.get(terrain);
  if (line) return line;
  line = [];
  for (let y = 0; y < MAP_SIZE; y++) {
    const xs: number[] = [];
    for (let x = 2; x < 23; x++) if (terrain[y * MAP_SIZE + x] === "water") xs.push(x);
    line.push(xs.length >= 2 && xs.length <= 6 ? xs.reduce((a, b) => a + b, 0) / xs.length + 0.5 : null);
  }
  rivers.set(terrain, line);
  return line;
}

function boat(ctx: Ctx, x: number, y: number, dir: number, t: number, k: number) {
  const [px, py] = P(x, y);
  const bob = Math.sin(t / 420 + k) * 1.2;
  if (mirrored(ctx, "boat", px, py + bob, dir)) return;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.scale(dir, 1);
  ctx.fillStyle = "rgba(10,30,50,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 3, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a4a2a";
  ctx.beginPath();
  ctx.moveTo(-14, -3);
  ctx.lineTo(14, -3);
  ctx.lineTo(9, 3);
  ctx.lineTo(-10, 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5a3520";
  ctx.fillRect(-14, -4, 28, 2);
  ctx.strokeStyle = "#3b2a1c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -3);
  ctx.lineTo(0, -28);
  ctx.stroke();
  ctx.fillStyle = k % 2 ? "#f3ead8" : "#e8d2a8";
  ctx.beginPath();
  ctx.moveTo(1, -27);
  ctx.quadraticCurveTo(12, -16, 1, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function beast(ctx: Ctx, x: number, y: number, face: number, kind: "sheep" | "cow", t: number, k: number) {
  const [px, py] = P(x, y);
  const nod = Math.sin(t / 700 + k * 1.7) > 0.6 ? 2 : 0;
  const big = kind === "cow" ? 1.35 : 1;
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(px, py + 1, 7 * big, 2.5 * big, 0, 0, Math.PI * 2);
  ctx.fill();
  if (mirrored(ctx, kind === "cow" ? "cow" : "sheep_a", px, py - nod * 0.4, face)) return;
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(face * big, big);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, 1, 7, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#2b2420";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (const lx of [-4, -1.5, 2, 4.5]) { ctx.moveTo(lx, -2); ctx.lineTo(lx, 1); }
  ctx.stroke();
  ctx.fillStyle = kind === "sheep" ? "#f4f1ea" : "#f2ece4";
  ctx.beginPath();
  ctx.ellipse(0, -5, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kind === "cow") {
    ctx.fillStyle = "#5b3a26";
    ctx.beginPath();
    ctx.ellipse(-2.5, -6, 2.2, 1.8, 0.3, 0, Math.PI * 2);
    ctx.ellipse(3, -4, 1.8, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = kind === "sheep" ? "#2b2420" : "#6b4a34";
  ctx.beginPath();
  ctx.ellipse(7.5, -6 + nod, 2.6, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function duck(ctx: Ctx, x: number, y: number, face: number, t: number, k: number) {
  const [px, py] = P(x, y);
  if (mirrored(ctx, "duck", px, py + Math.sin(t / 300 + k) * 0.8, face)) return;
  ctx.save();
  ctx.translate(px, py + Math.sin(t / 300 + k) * 0.8);
  ctx.scale(face, 1);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.ellipse(-2, 1, 6, 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e9e2cf";
  ctx.beginPath();
  ctx.ellipse(0, -1.5, 4, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2f6b3a";
  ctx.beginPath();
  ctx.arc(3.2, -4, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f0a030";
  ctx.fillRect(4.6, -4.3, 2, 1);
  ctx.restore();
}

/** Animals and boats, as depth-sorted objects for the renderer. */
export function lifeDraws(ctx: Ctx, s: GameState, terrain: TerrainMap, t: number, winter: boolean, visible: (x: number, y: number) => boolean): Obj[] {
  if (winter) return [];
  const out: Obj[] = [];
  // Grazing: sheep round sheep farms, cows round farms, wandering a little.
  for (const b of s.buildings) {
    if (b.level < 1 || (b.type !== "sheepfarm" && b.type !== "farm")) continue;
    const kind = b.type === "sheepfarm" ? "sheep" : "cow";
    const n = kind === "sheep" ? 3 : 2, size = BUILDINGS[b.type].size;
    for (let i = 0; i < n; i++) {
      const h = hash(b.id * 7 + i, 13);
      const a = h * Math.PI * 2 + Math.sin(t / 9000 + i) * 0.35;
      const r = size / 2 + 0.55 + 0.25 * Math.sin(t / 5000 + h * 9);
      const x = b.x + size / 2 + Math.cos(a) * r, y = b.y + size / 2 + Math.sin(a) * r;
      if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE || terrain[Math.floor(y) * MAP_SIZE + Math.floor(x)] === "water") continue;
      if (!visible(...P(x, y))) continue;
      const face = Math.cos(t / 9000 + i) * -Math.sin(a) + Math.cos(a) > 0 ? 1 : -1;
      out.push({ depth: x + y, draw: () => beast(ctx, x, y, face, kind, t, b.id + i) });
    }
  }
  // Boats going up and down the river.
  const line = riverLine(terrain);
  const rows = line.map((x, y) => (x === null ? -1 : y)).filter((y) => y >= 0);
  if (rows.length >= 10) {
    const y0 = rows[0], y1 = rows[rows.length - 1], span = y1 - y0;
    for (let k = 0; k < 2; k++) {
      const u = ((t / 1000) * 0.35 + k * span * 0.9 + s.seed % 17) % (2 * span);
      const y = y0 + (u < span ? u : 2 * span - u), dir = u < span ? 1 : -1;
      const a = line[Math.floor(y)], b = line[Math.min(y1, Math.floor(y) + 1)];
      if (a == null) continue;
      const x = b == null ? a : a + (b - a) * (y - Math.floor(y));
      if (!visible(...P(x, y))) continue;
      // Moving down the map (+y) goes left on screen.
      out.push({ depth: x + y + 0.3, draw: () => boat(ctx, x, y, -dir, t, k) });
    }
    // Ducks paddling in small circles at a few seeded spots on the river.
    for (let k = 0; k < 3; k++) {
      const y = y0 + Math.floor(hash(s.seed + k, 71) * span), cx = line[y];
      if (cx == null) continue;
      const a = t / 6000 + k * 2;
      const x = cx + Math.cos(a) * 0.5, yy = y + 0.5 + Math.sin(a) * 0.5;
      if (!visible(...P(x, yy))) continue;
      out.push({ depth: x + yy + 0.2, draw: () => duck(ctx, x, yy, Math.sin(a) > 0 ? -1 : 1, t, k) });
    }
  }
  return out;
}

const SPARK = ["#ffd166", "#ef476f", "#06d6a0", "#73b7ff", "#f8f8ff", "#ff9f1c"];
const BURST_MS = 900, LIFE_MS = 2300, RISE_MS = 600;

/** Fireworks over the Town Hall while a festival runs: a new rocket every BURST_MS. */
export function drawFireworks(ctx: Ctx, s: GameState, t: number, sun: number) {
  const th = s.buildings.find((b) => b.type === "townhall");
  if (!th) return;
  const cx = th.x + BUILDINGS.townhall.size / 2, cy = th.y + BUILDINGS.townhall.size / 2;
  ctx.save();
  // Additive at night, plain by day (additive sparks vanish on sunlit grass).
  ctx.globalCompositeOperation = sun < 0.3 ? "lighter" : "source-over";
  ctx.lineCap = "round";
  const last = Math.floor(t / BURST_MS);
  for (let k = last - Math.ceil(LIFE_MS / BURST_MS); k <= last; k++) {
    const age = t - k * BURST_MS;
    if (age < 0 || age > LIFE_MS) continue;
    const h1 = hash(k, 3), h2 = hash(k, 5), h3 = hash(k, 9);
    const [bx, by] = P(cx + (h1 - 0.5) * 7, cy + (h2 - 0.5) * 7, 150 + 90 * h3);
    const gy = P(cx + (h1 - 0.5) * 7, cy + (h2 - 0.5) * 7)[1];
    const color = SPARK[Math.floor(h3 * SPARK.length)];
    const dim = 0.55 + 0.45 * (1 - sun);
    if (age < RISE_MS) {
      const f = age / RISE_MS, ry = gy + (by - gy) * (1 - (1 - f) * (1 - f));
      ctx.fillStyle = `rgba(255,220,160,${0.9 * dim})`;
      ctx.fillRect(bx - 1, ry - 1, 2, 5);
      continue;
    }
    const a = (age - RISE_MS) / (LIFE_MS - RISE_MS);
    const n = 28, r = 85 * Math.sqrt(a) * (0.8 + 0.4 * h1), drop = 45 * a * a;
    ctx.globalAlpha = Math.min(1, (1 - a) * 1.4) * dim;
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + h2, c = Math.cos(ang), sn = Math.sin(ang) * 0.85;
      ctx.moveTo(bx + c * r * 0.7, by + sn * r * 0.7 + drop * 0.8);
      ctx.lineTo(bx + c * r, by + sn * r + drop);
    }
    ctx.stroke();
    ctx.fillStyle = "#fffbe8";
    for (let i = 0; i < n; i += 2) {
      const ang = (i / n) * Math.PI * 2 + h2;
      ctx.beginPath();
      ctx.arc(bx + Math.cos(ang) * r, by + Math.sin(ang) * r * 0.85 + drop, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
