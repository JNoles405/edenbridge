"use client";

// The world map (src/game/world.ts): one shared continent, WORLD_SIZE units
// across, drawn on a canvas. Far out it is a painted overview (built once, a
// few rows a frame); closer in, detail tiles with trees, peaks and waves are
// drawn on demand and cached. Towns are little drawn villages; when they
// crowd together at a low zoom they merge into numbered clusters, and a search
// box finds any town by name.

import { drawCrest } from "@/render/crest";
import { useEffect, useMemo, useRef, useState } from "react";
import { convoyPositions, type Convoy, parseCrest, WORLD_SIZE, biomeAt, caravanPositions, worldHeight, worldWet, worldPlaces, type Biome, type GameState, type OtherTown, type Place } from "@/game";

const BASE_PX = 800; // overview image size; 5 world units a pixel
const TILE = 64; // detail tile size in world units
const TILE_PX = 256; // detail tile size in pixels (4 px a unit)
const MAX_TILES = 120;
// Each tile is drawn with a border of this many pixels on every side, and only
// its inside is shown. Scenery that spills over an edge is then drawn by both
// tiles alike, and smoothing at the edge samples real ground, not empty space:
// no seams between tiles.
const PAD = 24;
const CLUSTER_PX = 34;
/** The colour of a caravan's load on the map. */
const RESOURCE_TINT: Partial<Record<string, string>> = { wood: "#8a5a2b", stone: "#a8a29e", planks: "#d6a25c", grain: "#e8c35a", bread: "#c98a3c", fish: "#7fb3c8", fine: "#c084fc", iron: "#6b7280", tools: "#9ca3af", wool: "#f5f5f4", cloth: "#93c5fd", hops: "#84cc16", ale: "#d97706", fruit: "#e8695a", honey: "#f2ab2e" };

type RGB = [number, number, number];
const COLOR: Record<Biome, RGB> = {
  deep: [29, 79, 110], sea: [47, 126, 166], sand: [227, 210, 155], grass: [127, 176, 74], meadow: [167, 194, 90],
  forest: [86, 140, 58], hills: [140, 160, 88], mountain: [139, 143, 148], snow: [242, 244, 246],
};

/** 0 below a, 1 above b, easing between. */
const ease = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const blend = (a: RGB, b: RGB, k: number): RGB => (k <= 0 ? a : k >= 1 ? b : [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
const SHALLOWS: RGB = [86, 170, 186];
const WET_SAND: RGB = [196, 184, 136];

/**
 * Ground colour at a point, shaded by slope (light from the north-west) and
 * tinted by depth. Each kind of ground eases into the next across a band
 * centred on its border in biomeAt (world.ts): nothing changes at a hard line.
 */
function ground(x: number, y: number, oct: number): RGB {
  // Slope sampled over a fixed distance, so the overview and the detail tiles shade alike.
  const step = 6;
  const h = worldHeight(x, y, oct);
  let sea: RGB = COLOR.sea;
  if (h < 0.008) {
    sea = blend(COLOR.sea, COLOR.deep, ease(-0.05, -0.2, h));
    sea = blend(sea, SHALLOWS, ease(-0.045, 0, h) * 0.8);
    // Out to open ocean at the rim, the colour of the backdrop, so the world has no visible edge.
    sea = blend(COLOR.deep, sea, ease(0, 220, Math.min(x, y, WORLD_SIZE - x, WORLD_SIZE - y)));
    if (h <= -0.008) return sea;
  }
  let land = blend(WET_SAND, COLOR.sand, ease(0, 0.014, h));
  if (h > 0.022) {
    const wet = worldWet(x, y);
    let c = blend(COLOR.meadow, COLOR.grass, ease(-0.33, -0.17, wet));
    c = blend(c, COLOR.forest, ease(0.05, 0.19, wet));
    c = blend(c, COLOR.hills, ease(0.36, 0.48, h));
    c = blend(c, COLOR.mountain, ease(0.54, 0.66, h));
    c = blend(c, COLOR.snow, ease(0.74, 0.86, h));
    land = blend(land, c, ease(0.022, 0.048, h));
  }
  const dh = worldHeight(x - step, y - step, oct) - h;
  // A gentle cap on the bright side: more washes the sand and grass out.
  const k = 1 + Math.max(-0.3, Math.min(0.14, dh * 7));
  land = [Math.min(255, land[0] * k), Math.min(255, land[1] * k), Math.min(255, land[2] * k)];
  return blend(sea, land, ease(-0.008, 0.008, h));
}

// ------------------------------------------------------------- overview image
let base: HTMLCanvasElement | null = null;
let baseRows = 0;
let baseData: ImageData | null = null;

/** Draw some more rows of the overview. Returns true when it is complete. */
function growBase(rows: number) {
  if (!base) {
    base = document.createElement("canvas");
    base.width = base.height = BASE_PX;
    baseData = base.getContext("2d")!.createImageData(BASE_PX, BASE_PX);
  }
  if (baseRows >= BASE_PX) return true;
  const k = WORLD_SIZE / BASE_PX, d = baseData!.data;
  const end = Math.min(BASE_PX, baseRows + rows);
  for (let py = baseRows; py < end; py++)
    for (let px = 0; px < BASE_PX; px++) {
      const [r, g, b] = ground((px + 0.5) * k, (py + 0.5) * k, 5);
      const i = (py * BASE_PX + px) * 4;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  baseRows = end;
  base.getContext("2d")!.putImageData(baseData!, 0, 0);
  return baseRows >= BASE_PX;
}

// --------------------------------------------------------------- detail tiles
const tiles = new Map<string, HTMLCanvasElement>();
/** Scratch canvas for a tile's ground before it is smoothed up to size. */
let soft: HTMLCanvasElement | null = null;

function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

function drawTile(tx: number, ty: number) {
  const c = document.createElement("canvas");
  const size = TILE_PX + 2 * PAD;
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const k = TILE / TILE_PX, x0 = tx * TILE - PAD * k, y0 = ty * TILE - PAD * k;
  // Ground at half resolution, smoothed up to size: plenty for a painted look.
  // PAD is even, so neighbouring tiles sample the same points.
  const half = size / 2;
  soft ??= document.createElement("canvas");
  soft.width = soft.height = half;
  const sg = soft.getContext("2d")!;
  const img = sg.createImageData(half, half), d = img.data;
  for (let py = 0, i = 0; py < half; py++)
    for (let px = 0; px < half; px++, i += 4) {
      const [r, g, b] = ground(x0 + (px * 2 + 1) * k, y0 + (py * 2 + 1) * k, 6);
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  sg.putImageData(img, 0, 0);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(soft, 0, 0, size, size);
  // Scenery on one jittered grid for the whole world, back to front so nearer
  // things overlap. Every cell that reaches into this canvas is drawn.
  const cell = 3, span = size * k;
  const gx0 = Math.floor(x0 / cell) - 1, gy0 = Math.floor(y0 / cell) - 1;
  const gx1 = Math.ceil((x0 + span) / cell) + 1, gy1 = Math.ceil((y0 + span) / cell) + 1;
  for (let gy = gy0; gy <= gy1; gy++)
    for (let gx = gx0; gx <= gx1; gx++) {
      const wx = (gx + hash(gx * 97, gy * 89 + 3)) * cell, wy = (gy + hash(gx * 31 + 5, gy * 37 + 7)) * cell;
      const b = biomeAt(wx, wy, 6), rnd = hash(Math.floor(wx * 3), Math.floor(wy * 3));
      const sx = (wx - x0) / k, sy = (wy - y0) / k;
      if (b === "forest" || (b === "grass" && rnd < 0.12) || (b === "hills" && rnd < 0.18)) tree(ctx, sx, sy, 0.8 + rnd * 0.5, rnd);
      else if ((b === "mountain" || b === "snow") && rnd < 0.45) peak(ctx, sx, sy, 7 + rnd * 7, b === "snow" || rnd < 0.25);
      else if (b === "hills" && rnd < 0.5) hill(ctx, sx, sy, 6 + rnd * 4);
      else if (b === "sea" && rnd < 0.08) wave(ctx, sx, sy);
      else if (b === "meadow" && rnd < 0.25) flowers(ctx, sx, sy, rnd);
    }
  return c;
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rnd: number) {
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.ellipse(x + 2 * s, y + 1, 4 * s, 1.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  if (rnd < 0.5) {
    // A pine: two stacked cones.
    ctx.fillStyle = rnd < 0.25 ? "#2f6b3a" : "#356f34";
    for (const [dy, w] of [[0, 4.2], [-4, 3.2]] as const) {
      ctx.beginPath();
      ctx.moveTo(x - w * s, y + dy * s);
      ctx.lineTo(x + w * s, y + dy * s);
      ctx.lineTo(x, y + (dy - 7) * s);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.moveTo(x - 1.5 * s, y - 4 * s);
    ctx.lineTo(x, y - 11 * s);
    ctx.lineTo(x, y - 4 * s);
    ctx.fill();
  } else {
    // A round broadleaf.
    ctx.fillStyle = "#6b4a2e";
    ctx.fillRect(x - 0.6 * s, y - 2.5 * s, 1.2 * s, 2.5 * s);
    ctx.fillStyle = rnd < 0.75 ? "#4f8f3c" : "#5f9d42";
    ctx.beginPath();
    ctx.arc(x, y - 5 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,230,0.18)";
    ctx.beginPath();
    ctx.arc(x - 1.3 * s, y - 6.3 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

function peak(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, snow: boolean) {
  const w = h * 0.9;
  ctx.fillStyle = "#7d8187";
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#a3a7ad";
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.lineTo(x, y - h);
  ctx.lineTo(x - w * 0.1, y);
  ctx.closePath();
  ctx.fill();
  if (snow) {
    ctx.fillStyle = "#f4f6f8";
    ctx.beginPath();
    ctx.moveTo(x - w * 0.38, y - h * 0.6);
    ctx.lineTo(x, y - h);
    ctx.lineTo(x + w * 0.38, y - h * 0.6);
    ctx.lineTo(x + w * 0.1, y - h * 0.66);
    ctx.lineTo(x - w * 0.12, y - h * 0.56);
    ctx.closePath();
    ctx.fill();
  }
}

function hill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = "rgba(70,90,40,0.35)";
  ctx.beginPath();
  ctx.ellipse(x, y, w, w * 0.55, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,220,0.15)";
  ctx.beginPath();
  ctx.ellipse(x - w * 0.25, y - w * 0.15, w * 0.45, w * 0.3, 0, Math.PI, 0);
  ctx.fill();
}

function wave(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.quadraticCurveTo(x - 2, y - 2, x, y);
  ctx.quadraticCurveTo(x + 2, y - 2, x + 4, y);
  ctx.stroke();
}

function flowers(ctx: CanvasRenderingContext2D, x: number, y: number, rnd: number) {
  ctx.fillStyle = rnd < 0.1 ? "#f2d24b" : rnd < 0.18 ? "#e9748a" : "#f5f2ea";
  for (let i = 0; i < 3; i++) ctx.fillRect(x + i * 2 - 2, y + ((i * 5) % 3) - 1, 1.5, 1.5);
}

// ------------------------------------------------------------------ villages
/** A little village drawn at (x, y), `size` pixels wide. */
function village(ctx: CanvasRenderingContext2D, p: Place, x: number, y: number, size: number) {
  const u = size / 24;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 2 * u, 12 * u, 4.5 * u, 0, 0, Math.PI * 2);
  ctx.fill();
  const house = (hx: number, hy: number, w: number, h: number, roof: string) => {
    ctx.fillStyle = "#efe2c4";
    ctx.fillRect(hx - w / 2, hy - h, w, h);
    ctx.fillStyle = "#c9b58e";
    ctx.fillRect(hx, hy - h, w / 2, h);
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(hx - w / 2 - u, hy - h);
    ctx.lineTo(hx, hy - h - w * 0.6);
    ctx.lineTo(hx + w / 2 + u, hy - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(hx - w * 0.12, hy - h * 0.5, w * 0.24, h * 0.5);
  };
  const tower = (tx: number, ty: number, w: number, h: number) => {
    ctx.fillStyle = "#b8b2a6";
    ctx.fillRect(tx - w / 2, ty - h, w, h);
    ctx.fillStyle = "#948d80";
    ctx.fillRect(tx, ty - h, w / 2, h);
    ctx.fillStyle = "#b8322a";
    ctx.beginPath();
    ctx.moveTo(tx - w / 2 - u * 0.6, ty - h);
    ctx.lineTo(tx, ty - h - w * 1.1);
    ctx.lineTo(tx + w / 2 + u * 0.6, ty - h);
    ctx.closePath();
    ctx.fill();
  };
  if (p.kind === "home") {
    house(x - 7 * u, y + 1 * u, 7 * u, 5 * u, "#b8322a");
    house(x + 7 * u, y + 1.5 * u, 7 * u, 5 * u, "#b8322a");
    tower(x, y, 8 * u, 13 * u);
    ctx.strokeStyle = "#3a2a1a";
    ctx.lineWidth = Math.max(1, u * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y - 21.8 * u);
    ctx.lineTo(x, y - 27 * u);
    ctx.stroke();
    ctx.fillStyle = "#f0c23a";
    ctx.beginPath();
    ctx.moveTo(x, y - 27 * u);
    ctx.lineTo(x + 6 * u, y - 25.5 * u);
    ctx.lineTo(x, y - 24 * u);
    ctx.fill();
  } else if (p.kind === "hall") {
    // A guild hall: a long hall with a tall gable and the guild's banner.
    house(x, y + 1 * u, 16 * u, 7 * u, "#6b2c91");
    tower(x - 9 * u, y + 2 * u, 4 * u, 9 * u);
    tower(x + 9 * u, y + 2 * u, 4 * u, 9 * u);
    ctx.fillStyle = "#e8b923";
    ctx.fillRect(x - 1 * u, y - 14 * u, 5 * u, 4 * u);
  } else if (p.kind === "market") {
    ctx.fillStyle = "#a9a294";
    ctx.beginPath();
    ctx.ellipse(x, y - 1 * u, 11 * u, 5 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#cfc8b8";
    ctx.beginPath();
    ctx.ellipse(x, y - 2.2 * u, 9.5 * u, 4 * u, 0, 0, Math.PI * 2);
    ctx.fill();
    house(x - 3 * u, y - 1 * u, 6 * u, 6 * u, "#3f6fb0");
    house(x + 4 * u, y - 0.5 * u, 6 * u, 5 * u, "#b8322a");
    tower(x - 10 * u, y + 1 * u, 4 * u, 8 * u);
    tower(x + 10 * u, y + 1 * u, 4 * u, 8 * u);
  } else {
    const n = p.kind === "player" ? Math.min(5, 2 + Math.floor((p.residents ?? 4) / 25)) : 3;
    const spots: [number, number][] = [[-6, 1], [6, 2], [0, -3], [-10, -3], [10, -2]];
    const roof = p.kind === "player" ? "#2f7d8f" : "#b8322a";
    for (const [dx, dy] of spots.slice(0, n).sort((a, b) => a[1] - b[1])) house(x + dx * u, y + dy * u, 6.5 * u, 4.5 * u, roof);
  }
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  ctx.font = "600 12px ui-sans-serif, system-ui, sans-serif";
  const w = ctx.measureText(text).width + 10;
  ctx.fillStyle = "rgba(15,23,42,0.78)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 8, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
}

type View = { cx: number; cy: number; scale: number };
type Drawn = { p: Place; x: number; y: number } | { cluster: Place[]; x: number; y: number };

export function WorldMap({ state, townhall, now, others, me, halls, convoys, onPlace, onClose }: {
  state: GameState; townhall: number; now: number;
  others: OtherTown[]; me: string | null;
  /** Guild halls and player caravans (convoys.ts): only with accounts. */
  halls?: Place[]; convoys?: Pick<Convoy, "id" | "sender" | "recipient" | "sentAt" | "arriveAt" | "good">[];
  onPlace: (p: Place) => void; onClose: () => void;
}) {
  const places = useMemo(() => [...worldPlaces(state, townhall, others, me), ...(halls ?? [])], [state, townhall, others, me, halls]);
  const home = places[0];
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<View>({ cx: home.x, cy: home.y, scale: 6 });
  const drawn = useRef<Drawn[]>([]);
  const [picked, setPicked] = useState<Place | null>(null);
  const [ready, setReady] = useState(baseRows >= BASE_PX);
  const [query, setQuery] = useState("");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; dist: number } | null>(null);
  const live = useRef({ places, state, now, convoys });
  useEffect(() => { live.current = { places, state, now, convoys }; }, [places, state, now, convoys]);

  // The render loop.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (baseRows < BASE_PX && growBase(40)) setReady(true);
      const c = canvas.current;
      if (!c) return;
      const dpr = window.devicePixelRatio || 1;
      const r = c.getBoundingClientRect();
      if (c.width !== Math.round(r.width * dpr) || c.height !== Math.round(r.height * dpr)) {
        c.width = Math.round(r.width * dpr);
        c.height = Math.round(r.height * dpr);
      }
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = r.width, H = r.height;
      const v = view.current;
      const minScale = Math.min(W, H) / WORLD_SIZE * 0.95;
      v.scale = Math.max(minScale, Math.min(14, v.scale));
      const toScreen = (x: number, y: number): [number, number] => [(x - v.cx) * v.scale + W / 2, (y - v.cy) * v.scale + H / 2];
      ctx.fillStyle = "rgb(29,79,110)";
      ctx.fillRect(0, 0, W, H);
      // Overview.
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const [bx, by] = toScreen(0, 0);
      ctx.drawImage(base!, bx, by, WORLD_SIZE * v.scale, WORLD_SIZE * v.scale);
      // Detail tiles once a unit is more than a pixel or so.
      if (v.scale > 1.3) {
        const x0 = Math.floor((v.cx - W / 2 / v.scale) / TILE), x1 = Math.floor((v.cx + W / 2 / v.scale) / TILE);
        const y0 = Math.floor((v.cy - H / 2 / v.scale) / TILE), y1 = Math.floor((v.cy + H / 2 / v.scale) / TILE);
        let budget = 2;
        for (let ty = y0; ty <= y1; ty++)
          for (let tx = x0; tx <= x1; tx++) {
            if (tx < 0 || ty < 0 || tx * TILE >= WORLD_SIZE || ty * TILE >= WORLD_SIZE) continue;
            const key = `${tx},${ty}`;
            let t = tiles.get(key);
            if (!t && budget-- > 0) {
              t = drawTile(tx, ty);
              tiles.set(key, t);
              if (tiles.size > MAX_TILES) tiles.delete(tiles.keys().next().value!);
            }
            if (t) {
              // Snap both edges to whole pixels so neighbours meet exactly, and show only the inside.
              const [ax, ay] = toScreen(tx * TILE, ty * TILE), [bx2, by2] = toScreen((tx + 1) * TILE, (ty + 1) * TILE);
              const sx = Math.round(ax), sy = Math.round(ay);
              ctx.globalAlpha = Math.min(1, (v.scale - 1.3) / 0.7);
              ctx.drawImage(t, PAD, PAD, TILE_PX, TILE_PX, sx, sy, Math.round(bx2) - sx, Math.round(by2) - sy);
              ctx.globalAlpha = 1;
            }
          }
      }
      const { places: ps, state: st, now: nw, convoys: cvs } = live.current;
      // Roads to linked places.
      const [hx, hy] = toScreen(ps[0].x, ps[0].y);
      ctx.setLineDash([6, 5]);
      for (const p of ps) {
        if (p.kind !== "neighbour" && p.kind !== "market") continue;
        const [x, y] = toScreen(p.x, p.y);
        ctx.strokeStyle = p.linked ? "rgba(122,84,44,0.9)" : "rgba(122,84,44,0.35)";
        ctx.lineWidth = p.linked ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo((hx + x) / 2 + (y - hy) * 0.12, (hy + y) / 2 - (x - hx) * 0.12, x, y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const cv of caravanPositions(st, ps, nw)) {
        const [x, y] = toScreen(cv.x, cv.y);
        ctx.fillStyle = "#6b4a2e";
        ctx.fillRect(x - 5, y - 6, 10, 5);
        ctx.fillStyle = cv.heading === "out" ? "#f2e8d2" : "#f0c23a";
        ctx.beginPath();
        ctx.ellipse(x, y - 6, 5, 3.5, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#2c2c2c";
        for (const dx of [-3, 3]) { ctx.beginPath(); ctx.arc(x + dx, y - 0.5, 1.6, 0, Math.PI * 2); ctx.fill(); }
      }
      // Player caravans on the road between towns: a faint track and a wagon with its load.
      for (const cv of convoyPositions(cvs ?? [], Date.now())) {
        const [ax, ay] = toScreen(cv.from[0], cv.from[1]), [bx, by] = toScreen(cv.to[0], cv.to[1]);
        ctx.setLineDash([3, 6]);
        ctx.strokeStyle = "rgba(240,194,58,0.45)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.setLineDash([]);
        const [x, y] = toScreen(cv.x, cv.y);
        ctx.fillStyle = "#6b4a2e";
        ctx.fillRect(x - 6, y - 6, 12, 5);
        ctx.fillStyle = RESOURCE_TINT[cv.good] ?? "#d8c8a8";
        ctx.fillRect(x - 5, y - 10, 10, 4);
        ctx.fillStyle = "#2c2c2c";
        for (const dx of [-4, 4]) { ctx.beginPath(); ctx.arc(x + dx, y - 0.5, 1.8, 0, Math.PI * 2); ctx.fill(); }
      }
      // Places, merged into clusters where they crowd.
      const out: Drawn[] = [];
      const pts = ps.map((p) => { const [x, y] = toScreen(p.x, p.y); return { p, x, y }; })
        .filter((q) => q.x > -60 && q.y > -60 && q.x < W + 60 && q.y < H + 60);
      const used = new Set<Place>();
      for (const q of pts) {
        if (used.has(q.p)) continue;
        used.add(q.p);
        if (q.p.kind === "home") { out.push(q); continue; }
        const group = pts.filter((o) => !used.has(o.p) && o.p.kind !== "home" && Math.hypot(o.x - q.x, o.y - q.y) < CLUSTER_PX);
        if (!group.length) { out.push(q); continue; }
        for (const g of group) used.add(g.p);
        const all = [q, ...group];
        out.push({ cluster: all.map((g) => g.p), x: all.reduce((s, g) => s + g.x, 0) / all.length, y: all.reduce((s, g) => s + g.y, 0) / all.length });
      }
      out.sort((a, b) => a.y - b.y);
      const size = Math.max(16, Math.min(40, 10 + v.scale * 4));
      for (const d of out) {
        if ("cluster" in d) {
          ctx.fillStyle = "rgba(15,23,42,0.85)";
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(d.x, d.y, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#fde68a";
          ctx.font = "700 13px ui-sans-serif, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(d.cluster.length), d.x, d.y + 0.5);
        } else {
          ctx.globalAlpha = d.p.locked ? 0.55 : 1;
          village(ctx, d.p, d.x, d.y, d.p.kind === "home" ? size * 1.2 : size);
          ctx.globalAlpha = 1;
        }
      }
      // Labels last, over every village.
      for (const d of out)
        if (!("cluster" in d) && (v.scale > 0.9 || d.p.kind === "home"))
          label(ctx, `${d.p.name}${d.p.locked ? " 🔒" : ""}`, d.x, d.y + size * 0.45 + 8,
            d.p.kind === "home" ? "#fde68a" : d.p.kind === "player" ? "#bae6fd" : d.p.kind === "hall" ? "#e9d5ff" : d.p.locked ? "#a8a29e" : "#fef3c7");
      // Crests last of all, at each town's upper right, so no label covers them.
      for (const d of out) {
        if ("cluster" in d) continue;
        const crest = parseCrest(d.p.crest);
        const k = d.p.kind === "home" ? 1.2 : 1;
        if (crest && (v.scale > 0.6 || d.p.kind === "home")) drawCrest(ctx, crest, d.x + size * 0.55 * k, d.y - size * 0.45 * k, Math.max(16, size * 0.5 * k));
      }
      drawn.current = out;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Wheel zoom about the pointer (not passive, so the page does not scroll).
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, []);

  function zoomAt(f: number, clientX?: number, clientY?: number) {
    const v = view.current, r = canvas.current!.getBoundingClientRect();
    const sx = (clientX ?? r.left + r.width / 2) - r.left - r.width / 2, sy = (clientY ?? r.top + r.height / 2) - r.top - r.height / 2;
    const wx = v.cx + sx / v.scale, wy = v.cy + sy / v.scale;
    v.scale = Math.max(0.05, Math.min(14, v.scale * f));
    v.cx = wx - sx / v.scale;
    v.cy = wy - sy / v.scale;
  }
  const goTo = (p: Place, scale = 6) => { view.current = { cx: p.x, cy: p.y, scale }; setPicked(p); };

  const tap = (clientX: number, clientY: number) => {
    const r = canvas.current!.getBoundingClientRect();
    const x = clientX - r.left, y = clientY - r.top;
    let best: Drawn | null = null, bd = 26;
    // A cluster wins over a town under it: tapping it is how you get in.
    for (const d of drawn.current) {
      const dist = Math.hypot(d.x - x, d.y - y) - ("cluster" in d ? 12 : 0);
      if (dist < bd) { bd = dist; best = d; }
    }
    if (!best) return setPicked(null);
    if ("cluster" in best) {
      const v = view.current;
      v.cx = v.cx + (best.x - r.width / 2) / v.scale;
      v.cy = v.cy + (best.y - r.height / 2) / v.scale;
      v.scale = Math.min(14, v.scale * 2.5);
    } else setPicked(best.p);
  };

  const found = query.trim().length >= 2
    ? places.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8) : [];
  const players = places.filter((p) => p.kind === "player").length;

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-slate-950/70 p-3 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 pb-2">
        <h2 className="font-display text-2xl text-amber-100">The wide world</h2>
        <div className="flex items-center gap-1">
          <div className="relative">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a town…"
              className="h-8 w-36 rounded-lg bg-white/10 px-2 text-sm text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-300/60 sm:w-48" />
            {found.length > 0 && (
              <ul className="absolute right-0 top-9 z-10 w-56 overflow-hidden rounded-lg border border-white/10 bg-slate-900/95 text-sm shadow-xl">
                {found.map((p) => (
                  <li key={p.key}><button onClick={() => { goTo(p); setQuery(""); }} className="block w-full px-3 py-1.5 text-left text-stone-200 hover:bg-white/10">{p.icon} {p.name}</button></li>
                ))}
              </ul>
            )}
          </div>
          <button onClick={() => zoomAt(1.4)} className="h-8 w-8 rounded-lg bg-white/10 text-stone-100 hover:bg-white/20" aria-label="Zoom in">+</button>
          <button onClick={() => zoomAt(1 / 1.4)} className="h-8 w-8 rounded-lg bg-white/10 text-stone-100 hover:bg-white/20" aria-label="Zoom out">−</button>
          <button onClick={() => { view.current = { cx: WORLD_SIZE / 2, cy: WORLD_SIZE / 2, scale: 0.01 }; }} className="h-8 rounded-lg bg-white/10 px-2 text-xs text-stone-100 hover:bg-white/20">Whole world</button>
          <button onClick={() => goTo(home)} className="h-8 rounded-lg bg-white/10 px-2 text-xs text-stone-100 hover:bg-white/20">Home</button>
          <button onClick={onClose} className="h-8 w-8 rounded-lg bg-white/10 text-stone-100 hover:bg-white/20" aria-label="Close">✕</button>
        </div>
      </div>
      <div className="relative mx-auto min-h-0 w-full max-w-5xl flex-1 overflow-hidden rounded-2xl border border-amber-200/20 shadow-2xl">
        <canvas ref={canvas} className="h-full w-full touch-none select-none"
          onPointerDown={(e) => {
            (e.target as Element).setPointerCapture?.(e.pointerId);
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const ps = [...pointers.current.values()];
            gesture.current = { moved: ps.length > 1, dist: ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0 };
          }}
          onPointerMove={(e) => {
            const prev = pointers.current.get(e.pointerId);
            if (!prev || !gesture.current) return;
            pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const ps = [...pointers.current.values()];
            if (ps.length > 1) {
              // Pinch: zoom by the change in finger spread, about their midpoint.
              const dist = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
              if (gesture.current.dist) zoomAt(dist / gesture.current.dist, (ps[0].x + ps[1].x) / 2, (ps[0].y + ps[1].y) / 2);
              gesture.current.dist = dist;
              return;
            }
            const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
            if (Math.abs(dx) + Math.abs(dy) > 0) {
              const v = view.current;
              v.cx -= dx / v.scale;
              v.cy -= dy / v.scale;
            }
            if (Math.abs(dx) + Math.abs(dy) > 3) gesture.current.moved = true;
          }}
          onPointerUp={(e) => {
            pointers.current.delete(e.pointerId);
            if (gesture.current && !gesture.current.moved && pointers.current.size === 0) tap(e.clientX, e.clientY);
            if (pointers.current.size === 0) gesture.current = null;
          }}
          onPointerCancel={(e) => { pointers.current.delete(e.pointerId); gesture.current = null; }} />
        {!ready && <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-slate-950/80 px-2 py-1 text-xs text-stone-300">Drawing the world…</div>}
        {picked && (
          <div className="absolute inset-x-3 bottom-3 rounded-xl border border-white/10 bg-slate-950/90 p-3 text-sm text-stone-200 sm:left-auto sm:w-80">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-amber-100">{picked.icon} {picked.name}</div>
                <div className="text-xs text-stone-400">{picked.note}{picked.locked ? " · opens at a higher Town Hall" : ""}</div>
                {picked.kind !== "home" && <div className="text-xs text-stone-500">{Math.round(Math.hypot(picked.x - home.x, picked.y - home.y))} leagues from your town</div>}
              </div>
              <button onClick={() => setPicked(null)} className="text-stone-400 hover:text-stone-100" aria-label="Close">✕</button>
            </div>
            {picked.kind !== "home" && !picked.locked && (
              <button onClick={() => onPlace(picked)} className="mt-2 w-full rounded-lg bg-amber-400 py-1.5 font-semibold text-slate-950 hover:bg-amber-300">
                {picked.kind === "player" ? "Visit" : picked.kind === "market" ? "Send a caravan" : "Trade"}
              </button>
            )}
            {picked.kind === "home" && <button onClick={onClose} className="mt-2 w-full rounded-lg bg-white/10 py-1.5 hover:bg-white/20">Go home</button>}
          </div>
        )}
      </div>
      <p className="mx-auto mt-2 w-full max-w-5xl text-[11px] text-stone-400">
        {players ? `${players} other ${players === 1 ? "village" : "villages"} in the world.` : "Other players' villages appear here once accounts are switched on."} Drag to look around; scroll, pinch or use +/− to zoom. Crowded towns merge into numbered circles: tap one to zoom in.
      </p>
    </div>
  );
}
