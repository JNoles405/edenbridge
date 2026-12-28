// Terrain: a cached, textured ground layer plus animated water on top.
// The ground is smooth (ground.ts): banks, beaches and depth are derived from the
// terrain map for looks only; the rules still see plain square tiles.

import { MAP_SIZE, type Island, type TerrainMap } from "@/game";
import { landDrawn } from "./lands";
import { P, TH, TW, hash, line, poly, shade, type Ctx } from "./draw";
import { RES, SOILS, WHOLE, bankOf, changedBox, fieldsOf, paintGround, paintIce, sample, wetAt, type BankBit, type Box } from "./ground";

export const ORIGIN_X = (MAP_SIZE * TW) / 2;
export const PAD_TOP = 40;
export const CLIFF = 46;

interface TerrainInfo {
  /** Distance (tiles, capped at 4) from a water tile to the nearest land; 0 for land. */
  depth: Uint8Array;
  /** The curved bank, in short bits (tile coordinates). */
  bank: BankBit[];
  /** Water tiles on the map's front edges, where waterfalls pour off the island. */
  falls: { x: number; y: number; side: "left" | "right" }[];
}

const infoCache = new WeakMap<TerrainMap, TerrainInfo>();

export function terrainInfo(seed: number, t: TerrainMap): TerrainInfo {
  const hit = infoCache.get(t);
  if (hit) return hit;
  const n = MAP_SIZE;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? undefined : t[y * n + x]);
  const depth = new Uint8Array(n * n);
  const falls: TerrainInfo["falls"] = [];
  // Multi-source BFS from land into water.
  let frontier: number[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (t[y * n + x] !== "water") continue;
      depth[y * n + x] = 255;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = at(x + dx, y + dy);
        if (v !== undefined && v !== "water") depth[y * n + x] = 1;
      }
      if (depth[y * n + x] === 1) frontier.push(y * n + x);
    }
  for (let d = 2; d <= 4 && frontier.length; d++) {
    const next: number[] = [];
    for (const i of frontier) {
      const x = i % n, y = (i / n) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = (y + dy) * n + (x + dx);
        if (at(x + dx, y + dy) === "water" && depth[j] === 255) {
          depth[j] = d;
          next.push(j);
        }
      }
    }
    frontier = next;
  }
  for (let i = 0; i < n * n; i++) if (depth[i] === 255) depth[i] = 4;

  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (t[y * n + x] !== "water") continue;
      if (y === n - 1) falls.push({ x, y, side: "left" });
      if (x === n - 1) falls.push({ x, y, side: "right" });
    }
  const info = { depth, bank: bankOf(fieldsOf(t, depth)), falls };
  infoCache.set(t, info);
  return info;
}

let cache: { key: string; canvas: HTMLCanvasElement; scale: number; t: TerrainMap } | null = null;

/** Textured ground for the whole map, drawn once per seed; when labourers change a square, only the ground around it is painted again. */
export function groundCanvas(seed: number, t: TerrainMap) {
  // Phones refuse a canvas of more than 16.7 million pixels.
  const most = Math.sqrt(16e6 / (MAP_SIZE * TW * (MAP_SIZE * TH + PAD_TOP + CLIFF + 30)));
  const scale = typeof window !== "undefined" && window.devicePixelRatio >= 2 ? Math.min(1.5, Math.floor(most * 100) / 100) : 1;
  const key = `${seed}:${scale}`;
  if (cache?.key === key && cache.t === t) return cache;
  if (cache?.key === key) {
    const box = changedBox(cache.t, t);
    if (box) layLand(cache.canvas.getContext("2d")!, seed, t, box);
    cache.t = t;
    return cache;
  }
  const n = MAP_SIZE;
  const c = document.createElement("canvas");
  c.width = Math.ceil(n * TW * scale);
  c.height = Math.ceil((n * TH + PAD_TOP + CLIFF + 30) * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.translate(ORIGIN_X, PAD_TOP);

  // Island cliff: earth strata, darker toward the bottom.
  const strata = ["#7a5a3a", "#6b4d31", "#5d4229", "#4f3822"];
  for (let i = 0; i < strata.length; i++) {
    const z0 = -(CLIFF / strata.length) * i, z1 = -(CLIFF / strata.length) * (i + 1);
    poly(ctx, [P(0, n, z0), P(n, n, z0), P(n, n, z1), P(0, n, z1)], strata[i]);
    poly(ctx, [P(n, 0, z0), P(n, n, z0), P(n, n, z1), P(n, 0, z1)], shade(strata[i], -0.25));
  }
  // Grass lip along the cliff top and a few hanging roots.
  line(ctx, P(0, n), P(n, n), "#5f8f35", 3);
  line(ctx, P(n, 0), P(n, n), "#4f7a2c", 3);
  for (let i = 0; i < 60; i++) {
    const f = hash(i, seed) * n, len = 6 + hash(seed, i) * 14;
    const [x, y] = i % 2 ? P(f, n) : P(n, f);
    line(ctx, [x, y], [x + (hash(i, i) - 0.5) * 4, y + len], "rgba(60,90,30,0.6)", 1);
  }

  layLand(ctx, seed, t, WHOLE);
  cache = { key, canvas: c, scale, t };
  return cache;
}

/** The land itself, or a part of it: painted flat, as one texture, and laid down in perspective. */
function layLand(ctx: CanvasRenderingContext2D, seed: number, t: TerrainMap, box: Box) {
  const n = MAP_SIZE, f = fieldsOf(t, terrainInfo(seed, t).depth), w = (box.x1 - box.x0) * RES, h = (box.y1 - box.y0) * RES;
  ctx.save();
  if (box !== WHOLE) {
    ctx.beginPath();
    for (const [x, y] of [[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]]) ctx.lineTo(...P(x, y));
    ctx.clip();
  }
  const tex = document.createElement("canvas");
  tex.width = w;
  tex.height = h;
  tex.getContext("2d")!.putImageData(new ImageData(paintGround(f, box, SOILS[landDrawn() ?? "river"]), w, h), 0, 0);
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.transform(TW / 2 / RES, TH / 2 / RES, -TW / 2 / RES, TH / 2 / RES, 0, 0);
  ctx.drawImage(tex, box.x0 * RES, box.y0 * RES);
  ctx.restore();

  // Blades of grass, pebbles and wildflowers, each fitting the ground it stands on.
  for (let y = box.y0; y < box.y1; y++)
    for (let x = box.x0; x < box.x1; x++) {
      for (let k = 0; k < 5; k++) {
        const tx = x + hash(x * 3 + k, y), ty = y + hash(x, y * 3 + k);
        if (wetAt(f, tx, ty) > 0.42) continue;
        const [px, py] = P(tx, ty), sandy = sample(f.near, tx, ty) > 0.25;
        if (sandy || sample(f.rock, tx, ty) > 0.5) {
          if (k > 2) continue;
          ctx.fillStyle = sandy ? "rgba(160,140,90,0.35)" : "rgba(110,110,100,0.5)";
          ctx.beginPath();
          ctx.ellipse(px, py, 1.6, 1, 0, 0, Math.PI * 2);
          ctx.fill();
        } else line(ctx, [px, py], [px + (hash(k, x) - 0.5) * 2, py - 2.5], k % 2 ? "rgba(255,255,220,0.25)" : "rgba(40,80,20,0.3)", 1);
      }
      if (t[y * n + x] === "grass" && hash(y + 101, x + 7) > 0.93 && sample(f.near, x + 0.5, y + 0.5) < 0.1) {
        const [px, py] = P(x + 0.5, y + 0.5);
        ctx.fillStyle = ["#f6e27a", "#ffffff", "#f29ab4", "#b9a4f2"][Math.floor(hash(x, y) * 4)];
        for (let k = 0; k < 4; k++) ctx.fillRect(px + (hash(k, y) - 0.5) * 16, py + (hash(x, k) - 0.5) * 8, 1.6, 1.6);
      }
    }
  ctx.restore();
}

/** The whole land as a flat square, for a small picture of it. */
export function groundPicture(seed: number, t: TerrainMap, island?: Island): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = MAP_SIZE * RES;
  c.getContext("2d")!.putImageData(new ImageData(paintGround(fieldsOf(t, terrainInfo(seed, t).depth), WHOLE, SOILS[island ?? "river"]), c.width, c.height), 0, 0);
  return c;
}

/** Animated water details: moving glints, bobbing shoreline foam, waterfalls. */
let ice: { t: TerrainMap; canvas: HTMLCanvasElement } | null = null;
/** The frozen river, `k` of the way to being frozen (0..1): painted once a winter, with the cracks and the marks of skates in it. */
export function drawIce(ctx: Ctx, seed: number, t: TerrainMap, k: number) {
  if (k <= 0) return;
  if (ice?.t !== t) {
    const n = MAP_SIZE, c = document.createElement("canvas"), { depth } = terrainInfo(seed, t), to = c.getContext("2d")!;
    c.width = c.height = n * RES;
    to.putImageData(new ImageData(paintIce(fieldsOf(t, depth)), n * RES, n * RES), 0, 0);
    to.lineCap = to.lineJoin = "round";
    for (let i = 0; i < n * n; i++) {
      if (t[i] !== "water" || depth[i] < 2) continue;
      const x = ((i % n) + hash(i, 61)) * RES, y = (Math.floor(i / n) + hash(i, 62)) * RES, a = hash(i, 63) * Math.PI * 2, l = RES * (0.35 + hash(i, 64) * 0.6);
      if (hash(i, 65) < 0.45) {
        // A crack, with a branch to it.
        to.strokeStyle = "rgba(255,255,255,0.8)";
        to.lineWidth = 0.9;
        to.beginPath();
        to.moveTo(x, y);
        to.lineTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5);
        to.lineTo(x + Math.cos(a + 0.5) * l, y + Math.sin(a + 0.5) * l);
        to.moveTo(x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5);
        to.lineTo(x + Math.cos(a - 0.7) * l * 0.9, y + Math.sin(a - 0.7) * l * 0.9);
        to.stroke();
      } else if (hash(i, 66) < 0.55) {
        // The curve somebody skated.
        to.strokeStyle = "rgba(92,146,172,0.35)";
        to.lineWidth = 0.7;
        to.beginPath();
        to.arc(x, y, l * 0.8, a, a + 2.4);
        to.stroke();
      }
    }
    ice = { t, canvas: c };
  }
  ctx.save();
  ctx.globalAlpha *= k;
  ctx.imageSmoothingQuality = "high";
  ctx.transform(TW / 2 / RES, TH / 2 / RES, -TW / 2 / RES, TH / 2 / RES, 0, 0);
  ctx.drawImage(ice.canvas, 0, 0);
  ctx.restore();
}

export function drawWater(ctx: Ctx, seed: number, t: TerrainMap, time: number, visible: (x: number, y: number) => boolean, frozen = false) {
  const info = terrainInfo(seed, t);
  const n = MAP_SIZE;
  if (!frozen) {
  // Glints drift along the river.
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (t[i] !== "water") continue;
      const [cx, cy] = P(x + 0.5, y + 0.5);
      if (!visible(cx, cy)) continue;
      const ph = Math.sin(time / 900 + x * 0.8 + y * 0.5);
      if (ph > 0.35) {
        const a = (ph - 0.35) * 0.9;
        const off = ((time / 60 + hash(x, y) * 40) % 24) - 12;
        line(ctx, [cx - 7 + off * 0.4, cy - 2], [cx + 3 + off * 0.4, cy - 2], `rgba(235,248,255,${a * 0.8})`, 1.2);
        if (info.depth[i] >= 3) line(ctx, [cx - 2, cy + 4], [cx + 6, cy + 4], `rgba(200,230,255,${a * 0.5})`, 1);
      }
    }
  // Foam: little puffs that bob in and out along the bank.
  // Batched into three paths by brightness: one fill each instead of one per puff.
  const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
  for (const s of info.bank) {
    // Neighbouring bits bob together, so the foam rolls along rather than flickering.
    const bob = Math.sin(time / 700 + (s.x0 + s.y0 * 0.7) * 2.2) * 0.5 + 0.5, out = 0.04 + bob * 0.09 + s.seed * 0.03;
    const [px, py] = P((s.x0 + s.x1) / 2 + s.nx * out, (s.y0 + s.y1) / 2 + s.ny * out);
    if (!visible(px, py)) continue;
    const path = buckets[Math.min(2, Math.floor(bob * 3))], rx = 2.8 + bob * 1.8 + s.seed;
    path.moveTo(px + rx, py);
    path.ellipse(px, py, rx, 1.1 + bob * 0.8, 0, 0, Math.PI * 2);
  }
  buckets.forEach((path, i) => {
    ctx.fillStyle = `rgba(255,255,255,${0.34 + i * 0.14})`;
    ctx.fill(path);
  });
  }
  // Waterfalls off the island edge, with mist at the bottom.
  for (const f of info.falls) {
    const a = f.side === "left" ? P(f.x, f.y + 1) : P(f.x + 1, f.y);
    const b = f.side === "left" ? P(f.x + 1, f.y + 1) : P(f.x + 1, f.y + 1);
    if (!visible(a[0], a[1])) continue;
    const g = ctx.createLinearGradient(0, a[1], 0, a[1] + CLIFF + 30);
    g.addColorStop(0, "rgba(120,190,230,0.95)");
    g.addColorStop(1, "rgba(220,240,255,0)");
    poly(ctx, [a, b, [b[0], b[1] + CLIFF + 30], [a[0], a[1] + CLIFF + 30]], g);
    for (let k = 0; k < 4; k++) {
      const p = ((time / 500 + k / 4 + hash(f.x, f.y)) % 1);
      const fx = a[0] + (b[0] - a[0]) * ((k + 0.5) / 4);
      const fy = a[1] + (b[1] - a[1]) * ((k + 0.5) / 4) + p * (CLIFF + 20);
      line(ctx, [fx, fy], [fx, fy + 8], `rgba(255,255,255,${0.7 * (1 - p)})`, 1.4);
    }
    const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + CLIFF + 10];
    ctx.fillStyle = `rgba(230,245,255,${0.25 + Math.sin(time / 400 + f.x) * 0.08})`;
    ctx.beginPath();
    ctx.ellipse(mx, my, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
