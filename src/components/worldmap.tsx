"use client";

// The world map (src/game/world.ts): one shared continent, WORLD_SIZE units
// across, drawn on a canvas. Far out it is a painted overview (built once, a
// few rows a frame); closer in, detail tiles with the scenery on them are
// drawn on demand, sharper the closer you look, and cached. Everything standing
// on the ground is a baked sprite (src/render/worldart.ts). Towns that crowd
// together at a low zoom merge into numbered clusters, and a search box finds
// any town by name. Seasons, weather, ships and night come from worldsky.ts.

import { ColonyCard, type ColonyOrder } from "./colony";
import { drawCrest } from "@/render/crest";
import { drawSpriteAt, loadSprites, spriteBox } from "@/render/sprites";
import { clearingOf, drawColumn, drawWagon, paintScenery, sceneryReady, sizeOf, townScale, townSprite, type Clearing } from "@/render/worldart";
import { LAND, drawClouds, drawFacing, drawFall, drawMist, drawNight, drawSail, drawShips, mapSeason, sailScale, type Pane } from "@/render/worldsky";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  COLONY_MS, COLONY_TRADES, isCleared, type Force, type Tactic, LOST_PLACES, OUTPOST_MS, WORLD_SIZE, alongRoute, caravanPositions, convoyPositions, islePlaces, parseCrest, portPlaces, seaRoute, seasonAt, weatherAt, wildPlaces, worldHeight, worldPlaces, worldWet,
  type Analysis, type Convoy, type GameState, type OtherTown, type OutpostKind, type Place, type Season,
} from "@/game";
import { VentureCard } from "./ventures";
import { Rich } from "./glyph";

const BASE_PX = 800; // overview image size; 5 world units a pixel
const TILE = 64; // detail tile size in world units
/** Tile sharpness, in pixels a world unit: the first that covers the screen's own pixels is used. */
const SHARP = [4, 8, 16];
/** Tiles kept, by total pixels (4 bytes each). A screenful needs up to about 20 million. */
const MAX_TILE_PIXELS = 26_000_000;
// Each tile is drawn with a border of this many world units on every side, and
// only its inside is shown, so smoothing at the edge samples real ground, not
// empty space: no seams between tiles.
const PAD = 2;
const CLUSTER_PX = 34;
type RGB = [number, number, number];
const DEEP: RGB = [29, 79, 110], SEA: RGB = [47, 126, 166];
/** The season the overview and the tiles are painted for, and its ground colours. */
let painted: Season = "spring", land = LAND.spring;

/** 0 below a, 1 above b, easing between. */
const ease = (a: number, b: number, v: number) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const blend = (a: RGB, b: RGB, k: number): RGB => (k <= 0 ? a : k >= 1 ? b : [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]);
const SHALLOWS: RGB = [86, 170, 186];

/**
 * Ground colour at a point, shaded by slope (light from the north-west) and
 * tinted by depth. Each kind of ground eases into the next across a band
 * centred on its border in biomeAt (world.ts): nothing changes at a hard line.
 */
function ground(x: number, y: number, oct: number): RGB {
  // Slope sampled over a fixed distance, so the overview and the detail tiles shade alike.
  const step = 6;
  const h = worldHeight(x, y, oct);
  let sea: RGB = SEA;
  if (h < 0.008) {
    sea = blend(SEA, DEEP, ease(-0.05, -0.2, h));
    sea = blend(sea, SHALLOWS, ease(-0.045, 0, h) * 0.8);
    // Out to open ocean at the rim, the colour of the backdrop, so the world has no visible edge.
    sea = blend(DEEP, sea, ease(0, 220, Math.min(x, y, WORLD_SIZE - x, WORLD_SIZE - y)));
    if (h <= -0.008) return sea;
  }
  let soil = blend(land.wet, land.sand, ease(0, 0.014, h));
  if (h > 0.022) {
    const wet = worldWet(x, y);
    let c = blend(land.meadow, land.grass, ease(-0.33, -0.17, wet));
    c = blend(c, land.forest, ease(0.05, 0.19, wet));
    c = blend(c, land.hills, ease(0.36, 0.48, h));
    c = blend(c, land.mountain, ease(0.54, 0.66, h));
    c = blend(c, land.snow, ease(0.74, 0.86, h));
    soil = blend(soil, c, ease(0.022, 0.048, h));
  }
  const dh = worldHeight(x - step, y - step, oct) - h;
  // A gentle cap on the bright side: more washes the sand and grass out.
  const k = 1 + Math.max(-0.3, Math.min(0.14, dh * 7));
  soil = [Math.min(255, soil[0] * k), Math.min(255, soil[1] * k), Math.min(255, soil[2] * k)];
  return blend(sea, soil, ease(-0.008, 0.008, h));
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
let tilePixels = 0;
/** Where towns stand, and what that was made from: when it changes, the tiles are drawn again. */
let clearings: Clearing[] = [], cleared = "";
/** Scratch canvas for a tile's ground before it is smoothed up to size. */
let soft: HTMLCanvasElement | null = null;

function drawTile(tx: number, ty: number, q: number) {
  const c = document.createElement("canvas");
  const span = TILE + 2 * PAD, x0 = tx * TILE - PAD, y0 = ty * TILE - PAD;
  c.width = c.height = span * q;
  const ctx = c.getContext("2d")!;
  // Ground at two samples a unit, smoothed up to size: plenty for a painted
  // look, and a sharper tile costs no more than a soft one.
  const n = span * 2;
  soft ??= document.createElement("canvas");
  soft.width = soft.height = n;
  const sg = soft.getContext("2d")!;
  const img = sg.createImageData(n, n), d = img.data;
  for (let py = 0, i = 0; py < n; py++)
    for (let px = 0; px < n; px++, i += 4) {
      const [r, g, b] = ground(x0 + (px + 0.5) / 2, y0 + (py + 0.5) / 2, 6);
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255;
    }
  sg.putImageData(img, 0, 0);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(soft, 0, 0, c.width, c.height);
  paintScenery(ctx, x0, y0, span, q, clearings, painted);
  return c;
}

function keepTile(key: string, t: HTMLCanvasElement) {
  tiles.set(key, t);
  tilePixels += t.width * t.height;
}

/** Forget the tiles used longest ago (the map is kept in order of use). */
function trimTiles() {
  for (const [key, t] of tiles) {
    if (tilePixels <= MAX_TILE_PIXELS) break;
    tiles.delete(key);
    tilePixels -= t.width * t.height;
  }
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  ctx.font = "600 12px ui-sans-serif, system-ui, sans-serif";
  const w = ctx.measureText(text).width + 10;
  ctx.fillStyle = "rgba(20,13,6,0.78)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 8, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 0.5);
}

/** Paint the world again in another season's colours. The old picture stays until the new rows cover it. */
function turnTo(season: Season) {
  if (season === painted) return;
  painted = season;
  land = LAND[season];
  baseRows = 0;
  tiles.clear();
  tilePixels = 0;
}

type View = { cx: number; cy: number; scale: number };
/** `w` and `h` are a town's picture on screen: its half width, and its height above and depth below the spot. */
type Drawn = { p: Place; x: number; y: number; w: number; up: number; down: number } | { cluster: Place[]; x: number; y: number };

export function WorldMap({ state, analysis, townhall, now, others, me, halls, convoys, weatherFx = true, focus, onPlace, onExplore, onMarch, onOutpost, onColony, onVisit, onClose }: {
  state: GameState; analysis: Analysis; townhall: number; now: number;
  /** Clouds, rain and snow (a setting). */
  weatherFx?: boolean;
  /** The place to open the map on, by key. */
  focus?: string;
  onExplore: (id: number) => void; onMarch: (id: number, send: Force, tactic: Tactic, catapults: number) => void; onOutpost: (kind: OutpostKind) => void; onColony: (o: ColonyOrder) => void; /** Go to the second settlement. */ onVisit: () => void;
  others: OtherTown[]; me: string | null;
  /** Guild halls and player caravans (convoys.ts): only with accounts. */
  halls?: Place[]; convoys?: Pick<Convoy, "id" | "sender" | "recipient" | "sentAt" | "arriveAt" | "good">[];
  onPlace: (p: Place) => void; onClose: () => void;
}) {
  const places = useMemo(() => {
    const towns = worldPlaces(state, townhall, others, me);
    return [...towns, ...(halls ?? []), ...portPlaces(townhall, towns[0]), ...islePlaces(state), ...wildPlaces(state, townhall, towns)];
  }, [state, townhall, others, me, halls]);
  const home = places[0];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [first] = useState(() => places.find((p) => p.key === focus) ?? home);
  const view = useRef<View>({ cx: first.x, cy: first.y + (focus && window.innerWidth < 640 ? 40 : 0), scale: 6 });
  const drawn = useRef<Drawn[]>([]);
  // By key: the places are worked out afresh every second.
  const [pickedKey, setPickedKey] = useState<string | null>(focus ?? null);
  const picked = places.find((p) => p.key === pickedKey) ?? null;
  const setPicked = (p: Place | null) => setPickedKey(p?.key ?? null);
  const [ready, setReady] = useState(baseRows >= BASE_PX);
  const [query, setQuery] = useState("");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; dist: number } | null>(null);
  const live = useRef({ places, state, now, convoys, townhall, weatherFx });
  useEffect(() => { live.current = { places, state, now, convoys, townhall, weatherFx }; }, [places, state, now, convoys, townhall, weatherFx]);
  useEffect(loadSprites, []);

  // The render loop.
  useEffect(() => {
    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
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
      const clock = Date.now(), t = performance.now();
      turnTo(mapSeason(seasonAt(live.current.state, clock).season));
      const pane: Pane = { cx: v.cx, cy: v.cy, scale: v.scale, W, H, at: toScreen };
      ctx.fillStyle = "rgb(29,79,110)";
      ctx.fillRect(0, 0, W, H);
      // Overview.
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const [bx, by] = toScreen(0, 0);
      if (base) ctx.drawImage(base, bx, by, WORLD_SIZE * v.scale, WORLD_SIZE * v.scale);
      let busy = false;
      // Detail tiles once a unit is more than a pixel or so.
      if (v.scale > 1.3 && sceneryReady()) {
        const { places: all, townhall: th } = live.current;
        const sig = all.map((p) => { const c = clearingOf(p, th); return `${c.x},${c.y},${Math.round(c.r)}`; }).join(";");
        if (sig !== cleared) {
          cleared = sig;
          clearings = all.map((p) => clearingOf(p, th));
          tiles.clear();
          tilePixels = 0;
        }
        const x0 = Math.floor((v.cx - W / 2 / v.scale) / TILE), x1 = Math.floor((v.cx + W / 2 / v.scale) / TILE);
        const y0 = Math.floor((v.cy - H / 2 / v.scale) / TILE), y1 = Math.floor((v.cy + H / 2 / v.scale) / TILE);
        const q = SHARP.find((s) => s >= v.scale * dpr * 0.8) ?? SHARP[SHARP.length - 1];
        // Two new tiles a frame, from the middle of the view outward.
        const todo: [number, number][] = [];
        for (let ty = Math.max(0, y0); ty <= y1 && ty * TILE < WORLD_SIZE; ty++)
          for (let tx = Math.max(0, x0); tx <= x1 && tx * TILE < WORLD_SIZE; tx++) todo.push([tx, ty]);
        const off = ([tx, ty]: [number, number]) => Math.hypot((tx + 0.5) * TILE - v.cx, (ty + 0.5) * TILE - v.cy);
        todo.sort((a, b) => off(a) - off(b));
        let budget = 2;
        for (const [tx, ty] of todo) {
          let key = `${tx},${ty},${q}`;
          if (!tiles.has(key) && budget-- > 0) keepTile(key, drawTile(tx, ty, q));
          // Until its turn comes, a tile of another sharpness will do.
          if (!tiles.has(key)) key = SHARP.map((s) => `${tx},${ty},${s}`).find((k) => tiles.has(k)) ?? key;
          const t = tiles.get(key);
          if (!t) continue;
          tiles.delete(key);
          tiles.set(key, t);
          // Snap both edges to whole pixels so neighbours meet exactly, and show only the inside.
          const [ax, ay] = toScreen(tx * TILE, ty * TILE), [bx2, by2] = toScreen((tx + 1) * TILE, (ty + 1) * TILE);
          const sx = Math.round(ax), sy = Math.round(ay), tq = t.width / (TILE + 2 * PAD);
          ctx.globalAlpha = Math.min(1, (v.scale - 1.3) / 0.7);
          ctx.drawImage(t, PAD * tq, PAD * tq, TILE * tq, TILE * tq, sx, sy, Math.round(bx2) - sx, Math.round(by2) - sy);
          ctx.globalAlpha = 1;
        }
        trimTiles();
        busy = budget <= 0;
      }
      // The overview waits while there are tiles to draw: they are what is being looked at.
      if (!busy && baseRows < BASE_PX && growBase(40)) setReady(true);
      const { places: ps, state: st, now: nw, convoys: cvs, townhall: th, weatherFx: fx } = live.current;
      const sky = weatherAt(st, clock).kind, winter = painted === "winter";
      // Lost places and camps come into sight as you look closer.
      const near = Math.max(0, Math.min(1, (v.scale - 1.6) / 0.8));
      drawShips(ctx, pane, t);
      // Roads to linked places: a trodden track, or faint dots where none is built yet.
      const [hx, hy] = toScreen(ps[0].x, ps[0].y);
      const bend = (x: number, y: number): [number, number] => [(hx + x) / 2 + (y - hy) * 0.12, (hy + y) / 2 - (x - hx) * 0.12];
      const wide = Math.max(1, Math.min(2.2, v.scale / 5));
      ctx.lineCap = "round";
      for (const p of ps) {
        if (p.kind !== "neighbour" && p.kind !== "market" && !((p.kind === "outpost" || p.kind === "colony") && p.linked && near)) continue;
        const [x, y] = toScreen(p.x, p.y);
        const line = (color: string, w: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = w * wide;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.quadraticCurveTo(...bend(x, y), x, y);
          ctx.stroke();
        };
        if (p.linked) {
          line("rgba(110,80,46,0.55)", 4);
          line("#cdb07c", 2.6);
        } else {
          ctx.setLineDash([1, 7 * wide]);
          line("rgba(92,64,34,0.6)", 2.2);
          ctx.setLineDash([]);
        }
      }
      const wagon = Math.max(0.8, Math.min(1.5, v.scale / 7));
      for (const cv of caravanPositions(st, ps, nw)) {
        const m = ps.find((p) => p.kind === "market" && p.id === cv.market);
        if (!m) continue;
        // Along the bend of the road, not straight across.
        const [mx, my] = toScreen(m.x, m.y), [qx, qy] = bend(mx, my), f = cv.along, g = 1 - f;
        const way = cv.heading === "out" ? 1 : -1;
        drawWagon(ctx, g * g * hx + 2 * g * f * qx + f * f * mx, g * g * hy + 2 * g * f * qy + f * f * my,
          (g * (qx - hx) + f * (mx - qx)) * way, (g * (qy - hy) + f * (my - qy)) * way, cv.good, cv.heading === "out", wagon);
        const escort = st.caravans?.find((c) => c.id === cv.id)?.escort;
        if (escort) drawColumn(ctx, g * g * hx + 2 * g * f * qx + f * f * mx, g * g * hy + 2 * g * f * qy + f * f * my, (g * (qx - hx) + f * (mx - qx)) * way, (g * (qy - hy) + f * (my - qy)) * way, escort.force, wagon * 0.9, t, 20);
      }
      // A point on the bend to a place, `f` of the way there, and which way it runs.
      const onBend = (p: Place, f: number) => {
        const [mx, my] = toScreen(p.x, p.y), [qx, qy] = bend(mx, my), g = 1 - f;
        return { x: g * g * hx + 2 * g * f * qx + f * f * mx, y: g * g * hy + 2 * g * f * qy + f * f * my, dx: g * (qx - hx) + f * (mx - qx), dy: g * (qy - hy) + f * (my - qy) };
      };
      // Outpost wagons: out empty in the first half of the round, home laden in the second.
      if (near) for (const o of st.outposts ?? []) {
        const p = ps.find((q) => q.kind === "outpost" && q.id === o.kind);
        if (!p) continue;
        const u = Math.max(0, Math.min(1, 1 - (o.next - nw) / OUTPOST_MS)), home = u > 0.5, w = onBend(p, home ? 2 - 2 * u : 2 * u), way = home ? -1 : 1;
        drawWagon(ctx, w.x, w.y, w.dx * way, w.dy * way, o.kind === "lumber" ? "wood" : o.kind === "mining" ? "stone" : "fish", home, wagon * 0.85);
      }
      // The settlement's wagon, the same way.
      const vale = st.colony && ps.find((p) => p.kind === "colony");
      if (near && st.colony && vale) {
        const u = Math.max(0, Math.min(1, 1 - (st.colony.next - nw) / COLONY_MS)), home = u > 0.5, w = onBend(vale, home ? 2 - 2 * u : 2 * u), way = home ? -1 : 1;
        drawWagon(ctx, w.x, w.y, w.dx * way, w.dy * way, COLONY_TRADES[st.colony.trade].good, home, wagon * 0.85);
      }
      // Explorers riding to a lost place, looking round it, and riding back.
      const trip = st.survey, goal = trip && ps.find((p) => p.kind === "lost" && p.id === trip.place);
      if (trip && goal) {
        const u = Math.max(0, Math.min(1, (nw - trip.departs) / (trip.returns - trip.departs))), back = u > 0.55, w = onBend(goal, u < 0.45 ? u / 0.45 : back ? (1 - u) / 0.45 : 1), way = back ? -1 : 1;
        const [gx, gy] = toScreen(goal.x, goal.y);
        ctx.setLineDash([2, 7]);
        ctx.strokeStyle = "rgba(255,247,214,0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(...bend(gx, gy), gx, gy);
        ctx.stroke();
        ctx.setLineDash([]);
        drawFacing(ctx, `rider_green_${Math.floor(t / 220) % 2 ? "a" : "b"}`, w.x, w.y, w.dx * way, w.dy * way, wagon * 0.95);
      }
      // The army on its way to a lost place, or home from it.
      const march = st.army?.march, held = march && ps.find((p) => p.kind === "lost" && p.id === march.place);
      if (march && held) {
        const u = Math.max(0, Math.min(1, (nw - march.departs) / (march.returns - march.departs))), back = u > 0.5, w = onBend(held, back ? 2 - 2 * u : 2 * u), way = back ? -1 : 1, [gx, gy] = toScreen(held.x, held.y);
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = "rgba(214,74,58,0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.quadraticCurveTo(...bend(gx, gy), gx, gy);
        ctx.stroke();
        ctx.setLineDash([]);
        drawColumn(ctx, w.x, w.y, w.dx * way, w.dy * way, march.force, wagon * 0.95, t);
      }
      // The town's own boats, on their way round the land.
      for (const b of st.fleet ?? []) {
        const p = b.voyage && ps.find((q) => q.kind === "port" && q.id === b.voyage!.port);
        if (!b.voyage || !p) continue;
        const way = seaRoute(ps[0], p), u = Math.max(0, Math.min(1, (nw - b.voyage.departs) / (b.voyage.returns - b.voyage.departs))), back = u > 0.5;
        ctx.setLineDash([5, 7]);
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (const [x, y] of way) ctx.lineTo(...toScreen(x, y));
        ctx.stroke();
        ctx.setLineDash([]);
        const q = alongRoute(way, back ? 2 - 2 * u : 2 * u), [x, y] = toScreen(q.x, q.y);
        drawSail(ctx, x, y, back ? -q.dx : q.dx, back ? -q.dy : q.dy, Math.max(0.34, sailScale(v.scale)), t);
        if (v.scale > 0.12) label(ctx, b.name, x, y + 16, "#fde68a");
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
        drawWagon(ctx, x, y, bx - ax, by - ay, cv.good, true, wagon);
      }
      // Places, merged into clusters where they crowd.
      const out: Drawn[] = [];
      const ts = townScale(v.scale);
      const pts = ps.filter((p) => near || (p.kind !== "lost" && p.kind !== "outpost" && p.kind !== "colony")).map((p) => {
        const [x, y] = toScreen(p.x, p.y), b = spriteBox(townSprite(p, th)) ?? { w: 80, h: 60, ax: 40, ay: 40 }, k = ts * sizeOf(p);
        return { p, x, y, w: (b.w / 2) * k, up: b.ay * k, down: (b.h - b.ay) * k };
      }).filter((q) => q.x > -90 && q.y > -90 && q.x < W + 90 && q.y < H + 90);
      // Never merged into a number: the town itself, and what stands in the wilds.
      const lone = (p: Place) => p.kind === "home" || p.kind === "lost" || p.kind === "outpost" || p.kind === "colony" || p.kind === "port" || p.kind === "isle";
      const used = new Set<Place>();
      // Far out, the home town stands for its own neighbours and markets too: a number on top would hide it.
      for (const q of pts) if ((q.p.kind === "neighbour" || q.p.kind === "market") && Math.hypot(q.x - hx, q.y - hy) < CLUSTER_PX) used.add(q.p);
      for (const q of pts) {
        if (used.has(q.p)) continue;
        used.add(q.p);
        if (lone(q.p)) { out.push(q); continue; }
        const group = pts.filter((o) => !used.has(o.p) && !lone(o.p) && Math.hypot(o.x - q.x, o.y - q.y) < CLUSTER_PX);
        if (!group.length) { out.push(q); continue; }
        for (const g of group) used.add(g.p);
        const all = [q, ...group];
        out.push({ cluster: all.map((g) => g.p), x: all.reduce((s, g) => s + g.x, 0) / all.length, y: all.reduce((s, g) => s + g.y, 0) / all.length });
      }
      out.sort((a, b) => a.y - b.y);
      for (const d of out) {
        if ("cluster" in d) {
          ctx.fillStyle = "rgba(20,13,6,0.85)";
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
          const wild = d.p.kind === "lost" || d.p.kind === "outpost" || d.p.kind === "colony";
          ctx.globalAlpha = (d.p.locked && d.p.kind !== "lost" ? 0.55 : 1) * (wild ? near : 1);
          drawSpriteAt(ctx, townSprite(d.p, th), d.x, d.y, ts * sizeOf(d.p), winter ? "roofsnow" : undefined);
          // Who holds it: the band's tents, or our banner once they are gone.
          if (d.p.kind === "lost" && !d.p.locked && (!d.p.hidden || isCleared(st, Number(d.p.id)))) {
            const won = isCleared(st, Number(d.p.id));
            drawSpriteAt(ctx, won ? "map_won" : "map_band", d.x + 62 * ts, d.y + 8 * ts, ts * (won ? 1.1 : 1.2));
          }
          // Bandits on the settlement's road, or our banner over its guard.
          if (d.p.kind === "colony" && st.vale?.band) drawSpriteAt(ctx, "map_band", d.x + 62 * ts, d.y + 8 * ts, ts * 1.2);
          if (d.p.kind === "colony" && st.vale?.guard && st.vale.guard.arrives <= nw) drawSpriteAt(ctx, "map_won", d.x - 62 * ts, d.y + 8 * ts, ts * 1.1);
          ctx.globalAlpha = 1;
          if (d.p.kind === "lost" && d.p.hidden && near > 0.5) drawMist(ctx, d.x, d.y - d.up * 0.3, d.w * 1.5, t, Number(d.p.id));
        }
      }
      if (fx) drawClouds(ctx, pane, clock, sky, true);
      if (fx) drawClouds(ctx, pane, clock, sky, false);
      drawNight(ctx, W, H, clock, out.flatMap((d): [number, number, number][] => ("cluster" in d ? [] : d.p.hidden || (d.p.kind === "lost" && LOST_PLACES.find((l) => l.id === d.p.id)?.kind !== "shrine") ? [] : [[d.x, d.y - d.up * 0.25, Math.max(10, d.w * 1.3)]])));
      if (fx) drawFall(ctx, W, H, t, sky);
      // Labels last, over every village.
      for (const d of out)
        if (!("cluster" in d) && (v.scale > 0.9 || d.p.kind === "home" || (d.p.kind === "port" && v.scale > 0.12)) && !((d.p.kind === "lost" || d.p.kind === "outpost" || d.p.kind === "colony") && d.p.hidden && v.scale < 4))
          label(ctx, `${d.p.name}${d.p.locked ? " 🔒" : ""}`, d.x, d.y + d.down + 7,
            d.p.kind === "home" ? "#fde68a" : d.p.kind === "port" || d.p.kind === "isle" ? "#a5f3fc" : d.p.kind === "lost" && d.p.hidden ? "#cbd5e1" : d.p.kind === "player" ? "#bae6fd" : d.p.kind === "hall" || d.p.kind === "gwonder" ? "#e9d5ff" : d.p.locked ? "#a8a29e" : "#fef3c7");
      // Crests last of all, at each town's upper right, so no label covers them.
      for (const d of out) {
        if ("cluster" in d) continue;
        const crest = parseCrest(d.p.crest);
        if (crest && (v.scale > 0.6 || d.p.kind === "home")) drawCrest(ctx, crest, d.x + d.w * 0.9, d.y - d.up * 0.8, Math.max(16, d.w * 0.5));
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
    let best: Drawn | null = null, bd = 0;
    // A cluster wins over a town under it: tapping it is how you get in.
    for (const d of drawn.current) {
      const dist = "cluster" in d ? Math.hypot(d.x - x, d.y - y) - 38
        : Math.hypot(d.x - x, d.y - (d.up - d.down) / 2 - y) - Math.max(26, d.w);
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
  const settled = picked?.kind === "colony", wild = picked && (picked.kind === "lost" || picked.kind === "outpost" || picked.kind === "port");
  const players = places.filter((p) => p.kind === "player").length;

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-slate-950/70 p-3 backdrop-blur-sm">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 pb-2">
        <h2 className="font-display text-2xl text-amber-100">The wide world</h2>
        <div className="flex items-center gap-1">
          <div className="relative">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a town…"
              className="h-8 w-36 rounded-lg bg-veil/10 px-2 text-sm text-stone-100 placeholder:text-stone-400 focus:outline-none focus:ring-1 focus:ring-amber-300/60 sm:w-48" />
            {found.length > 0 && (
              <ul className="absolute right-0 top-9 z-10 w-56 overflow-hidden rounded-lg border border-veil/10 bg-slate-900/95 text-sm shadow-xl">
                {found.map((p) => (
                  <li key={p.key}><button onClick={() => { goTo(p); setQuery(""); }} className="block w-full px-3 py-1.5 text-left text-stone-200 hover:bg-veil/10"><Rich>{`${p.icon} ${p.name}`}</Rich></button></li>
                ))}
              </ul>
            )}
          </div>
          <button onClick={() => zoomAt(1.4)} className="h-8 w-8 rounded-lg btn-plain text-stone-100" aria-label="Zoom in">+</button>
          <button onClick={() => zoomAt(1 / 1.4)} className="h-8 w-8 rounded-lg btn-plain text-stone-100" aria-label="Zoom out">−</button>
          <button onClick={() => { view.current = { cx: WORLD_SIZE / 2, cy: WORLD_SIZE / 2, scale: 0.01 }; }} className="h-8 rounded-lg btn-plain px-2 text-xs text-stone-100"><span className="hidden sm:inline">Whole world</span><span className="sm:hidden">World</span></button>
          <button onClick={() => goTo(home)} className="h-8 rounded-lg btn-plain px-2 text-xs text-stone-100">Home</button>
          <button onClick={onClose} className="h-8 w-8 rounded-lg btn-plain text-stone-100" aria-label="Close">✕</button>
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
          <div className="absolute inset-x-3 bottom-3 max-h-[calc(100%-1.5rem)] overflow-y-auto rounded-xl border border-veil/10 bg-slate-950/90 p-3 text-sm text-stone-200 sm:left-auto sm:w-80">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-amber-100"><Rich>{`${picked.icon} ${picked.name}`}</Rich></div>
                <div className="text-xs text-stone-400">{picked.note}{picked.locked && !wild && !settled ? " · opens at a higher Town Hall" : ""}</div>
                {picked.kind !== "home" && <div className="text-xs text-stone-500">{Math.round(Math.hypot(picked.x - home.x, picked.y - home.y))} leagues from your town</div>}
              </div>
              <button onClick={() => setPicked(null)} className="text-stone-400 hover:text-stone-100" aria-label="Close">✕</button>
            </div>
            {wild && <VentureCard key={picked.key} place={picked} state={state} analysis={analysis} now={now} onExplore={onExplore} onMarch={onMarch} onOutpost={onOutpost} onPort={() => onPlace(picked)} />}
            {settled && <ColonyCard state={state} analysis={analysis} now={now} onOrder={onColony} onVisit={onVisit} />}
            {!wild && !settled && picked.kind !== "home" && !picked.locked && (
              (picked.kind !== "gwonder" || picked.residents === state.guild?.id) && <button onClick={() => onPlace(picked)} className="mt-2 w-full rounded-lg btn-main py-1.5 font-semibold">
                {picked.kind === "isle" ? "Go there" : picked.kind === "player" ? "Visit" : picked.kind === "gwonder" ? "See what it needs" : picked.kind === "hall" ? "Guilds" : picked.kind === "market" ? "Send a caravan" : "Trade"}
              </button>
            )}
            {picked.kind === "home" && <button onClick={onClose} className="mt-2 w-full rounded-lg btn-plain py-1.5">Go home</button>}
          </div>
        )}
      </div>
      <p className="mx-auto mt-2 w-full max-w-5xl text-[11px] text-stone-400">
        <span className="hidden sm:inline">{players ? `${players} other ${players === 1 ? "village" : "villages"} in the world.` : me ? "No other players' towns yet: invite a friend from the Friends menu." : "Sign in to see other players' towns here."} </span>{`You have explored ${state.found?.length ?? 0} of ${LOST_PLACES.length} lost places near your town.`}<span className="hidden sm:inline"> Drag to look around; scroll, pinch or use +/− to zoom. Crowded towns merge into numbered circles: tap one to zoom in.</span>
      </p>
    </div>
  );
}
