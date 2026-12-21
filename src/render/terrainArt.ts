// Terrain: a cached, textured ground layer plus animated water on top.
// Beaches and water depth are derived from the terrain map for looks only;
// the rules still see plain grass/water.

import { MAP_SIZE, type TerrainMap } from "@/game";
import { P, TH, TW, hash, line, mix, poly, shade, type Ctx, type Pt } from "./draw";

export const ORIGIN_X = (MAP_SIZE * TW) / 2;
export const PAD_TOP = 40;
export const CLIFF = 46;

interface TerrainInfo {
  /** Distance (tiles, capped at 4) from a water tile to the nearest land; 0 for land. */
  depth: Uint8Array;
  /** Land tiles touching water (4-neighbour). */
  beach: Uint8Array;
  /** Shoreline edges as [a, b] world points, on the water side, with an outward normal. */
  shore: { a: Pt; b: Pt; nx: number; ny: number; seed: number }[];
  /** Water tiles on the map's front edges, where waterfalls pour off the island. */
  falls: { x: number; y: number; side: "left" | "right" }[];
}

const infoCache = new Map<TerrainMap, TerrainInfo>();

export function terrainInfo(seed: number, t: TerrainMap): TerrainInfo {
  const hit = infoCache.get(t);
  if (hit) return hit;
  const n = MAP_SIZE;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= n || y >= n ? undefined : t[y * n + x]);
  const depth = new Uint8Array(n * n);
  const beach = new Uint8Array(n * n);
  const shore: TerrainInfo["shore"] = [];
  const falls: TerrainInfo["falls"] = [];
  // Multi-source BFS from land into water.
  let frontier: number[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (t[y * n + x] !== "water") continue;
      depth[y * n + x] = 255;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const v = at(x + dx, y + dy);
        if (v !== undefined && v !== "water") {
          depth[y * n + x] = 1;
          beach[(y + dy) * n + (x + dx)] = 1;
        }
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
      const edges: [number, number, Pt, Pt][] = [
        [0, -1, P(x, y), P(x + 1, y)],
        [1, 0, P(x + 1, y), P(x + 1, y + 1)],
        [0, 1, P(x, y + 1), P(x + 1, y + 1)],
        [-1, 0, P(x, y), P(x, y + 1)],
      ];
      for (const [dx, dy, a, b] of edges) {
        const v = at(x + dx, y + dy);
        if (v !== undefined && v !== "water") shore.push({ a, b, nx: dx, ny: dy, seed: hash(x * 7 + dx, y * 13 + dy) });
      }
      if (y === n - 1) falls.push({ x, y, side: "left" });
      if (x === n - 1) falls.push({ x, y, side: "right" });
    }
  const info = { depth, beach, shore, falls };
  infoCache.set(t, info);
  return info;
}

const GRASS = ["#86bb4f", "#80b44b", "#8cc155", "#7aad46", "#83b84d"];
const WATER = ["", "#5ab4dc", "#469fcf", "#3a8cc0", "#2f7ab0"];

let cache: { key: string; canvas: HTMLCanvasElement; scale: number; t: TerrainMap } | null = null;

/** Textured ground for the whole map, drawn once per seed. */
export function groundCanvas(seed: number, t: TerrainMap) {
  const scale = typeof window !== "undefined" && window.devicePixelRatio >= 2 ? 1.5 : 1;
  const key = `${seed}:${scale}`;
  if (cache?.key === key && cache.t === t) return cache;
  const info = terrainInfo(seed, t);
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

  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const tt = t[i];
      const h = hash(x, y), h2 = hash(y + 101, x + 7);
      const quad = [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)];
      if (tt === "water") {
        const d = info.depth[i];
        poly(ctx, quad, WATER[d]);
        continue;
      }
      let base = GRASS[Math.floor(h * GRASS.length)];
      if (tt === "forest") base = mix("#5c9a3a", "#4e8a33", h);
      else if (tt === "rock") base = mix("#9aa27a", "#8d9670", h);
      else if (info.beach[i]) base = mix("#d9cc8e", "#cfc483", h);
      // Light from the top corner of each tile.
      const g = ctx.createLinearGradient(quad[0][0], quad[0][1], quad[2][0], quad[2][1]);
      g.addColorStop(0, shade(base, 0.06));
      g.addColorStop(1, shade(base, -0.05));
      poly(ctx, quad, g);
      // Texture: blades of grass, pebbles, moss.
      const count = tt === "grass" && !info.beach[i] ? 5 : 3;
      for (let k = 0; k < count; k++) {
        const [px, py] = P(x + 0.15 + hash(x * 3 + k, y) * 0.7, y + 0.15 + hash(x, y * 3 + k) * 0.7);
        if (tt === "rock" || info.beach[i]) {
          ctx.fillStyle = info.beach[i] ? "rgba(160,140,90,0.35)" : "rgba(110,110,100,0.5)";
          ctx.beginPath();
          ctx.ellipse(px, py, 1.6, 1, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          line(ctx, [px, py], [px + (hash(k, x) - 0.5) * 2, py - 2.5], k % 2 ? "rgba(255,255,220,0.25)" : "rgba(40,80,20,0.3)", 1);
        }
      }
      if (tt === "grass" && !info.beach[i] && h2 > 0.93) {
        // Wildflowers.
        const [px, py] = P(x + 0.5, y + 0.5);
        const col = ["#f6e27a", "#ffffff", "#f29ab4", "#b9a4f2"][Math.floor(h * 4)];
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = col;
          ctx.fillRect(px + (hash(k, y) - 0.5) * 16, py + (hash(x, k) - 0.5) * 8, 1.6, 1.6);
        }
      }
    }
  // Wet sand line along the shore.
  for (const s of info.shore) line(ctx, s.a, s.b, "rgba(240,230,190,0.55)", 2);

  cache = { key, canvas: c, scale, t };
  return cache;
}

/** Animated water details: moving glints, bobbing shoreline foam, waterfalls. */
export function drawWater(ctx: Ctx, seed: number, t: TerrainMap, time: number, visible: (x: number, y: number) => boolean) {
  const info = terrainInfo(seed, t);
  const n = MAP_SIZE;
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
  // Foam: little puffs that bob in and out along every shoreline edge.
  // Batched into three paths by brightness: one fill each instead of one per puff.
  const buckets: Path2D[] = [new Path2D(), new Path2D(), new Path2D()];
  for (const s of info.shore) {
    const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2;
    if (!visible(mx, my)) continue;
    const bob = Math.sin(time / 600 + s.seed * 12) * 0.5 + 0.5;
    // Pull the foam into the water (opposite of the normal toward land).
    const [ox, oy] = P(-s.nx * (0.06 + bob * 0.1), -s.ny * (0.06 + bob * 0.1));
    const path = buckets[Math.min(2, Math.floor(bob * 3))];
    for (let k = 0; k < 3; k++) {
      const f = (k + 0.5) / 3;
      const px = s.a[0] + (s.b[0] - s.a[0]) * f + ox, py = s.a[1] + (s.b[1] - s.a[1]) * f + oy;
      const rx = 3 + bob * 2;
      path.moveTo(px + rx, py);
      path.ellipse(px, py, rx, 1.4 + bob, 0, 0, Math.PI * 2);
    }
  }
  buckets.forEach((path, i) => {
    ctx.fillStyle = `rgba(255,255,255,${0.42 + i * 0.16})`;
    ctx.fill(path);
  });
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
