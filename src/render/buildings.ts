// The town's buildings and the small objects round them. Everything solid is a
// model baked to a sprite (sprites.ts); this file places them and adds what
// moves or shines: smoke, flames, sparks, glows, water. Until a sprite has
// arrived its building shows as a bare plot: there is no drawn stand-in.

import { BUILDINGS, WORK_TOP, formOf, isHolding, isIsle, isWork, specOf, type Building } from "@/game";
import { P, TH, TW, castShadow, hash, line, poly, tileDiamond, type Ctx, type Pt } from "./draw";
import { drawHeading } from "./horses";
import { drawSprite, drawSpriteAt, hasSprite, spriteHeight, type SpriteLook } from "./sprites";
import { bees, gulls } from "./wings";
import { drawFx, hasFx } from "./fx";
import { scene } from "./seasonArt";
import { fieldLife, rowKey, type Crop } from "./fields";

export interface Look {
  t: number; // animation clock, ms
  glow: number; // 0..1 window light (night)
  sun: number; // 0..1 cast-shadow strength
  active: boolean; // producing right now
  /** The season, for art that changes with it (hop bines are bare in winter). */
  season?: string;
  /** Farms: what grows in the field, and how far along it is (fields.ts). */
  crop?: Crop;
  /** A festival is on: bunting over the Town Hall square. */
  festival?: boolean;
  /** The Midwinter festival: strings of lanterns on homes and the Town Hall. */
  midwinter?: boolean;
  /** Is there a wall on this tile? Walls join up with their neighbours. */
  wallAt?: (x: number, y: number) => boolean;
  /** Is there an aqueduct on this tile, and does water run in it? */
  ductAt?: (x: number, y: number) => boolean | undefined;
  /** An aqueduct tile that lifts water from the bank. */
  head?: boolean;
  /** A fountain or bathhouse with running water. */
  fed?: boolean;
  /** Which side a watermill's wheel hangs on (see wheelSide in river.ts). */
  wheel?: -1 | 0 | 1;
  /** A piece of wall that carries a ballista: the way it points. */
  mount?: [number, number];
  /** The hour the town clock shows: none, and it has stopped. */
  hour?: number;
  /** Sheep farms and dairies: the animals kept here (livestock.ts). */
  stock?: number;
}

/** Screen pixels per tile of model height, for lights and effects on a model. */
const Z = 39.2;

/** A soft patch of shade under something small. */
function footShade(ctx: Ctx, x: number, y: number, r: number) {
  const [px, py] = P(x, y);
  ctx.fillStyle = "rgba(20,30,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(px + r * 0.25, py, r, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A soft glow round a lit lantern. */
function halo(ctx: Ctx, [x, y]: Pt, r: number, a: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,232,160,${0.95 * a})`);
  g.addColorStop(0.35, `rgba(255,205,110,${0.5 * a})`);
  g.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A run of town wall: a pier on the tile and a stretch toward each wall beside it. */
/** The better walls have sprites of their own (made in scripts/props/edenbridge_trades.py). */
const gradeKey = (grade: number) => (grade > 1 ? `_${Math.min(3, grade)}` : "");

function drawWall(ctx: Ctx, x: number, y: number, grade: number, wallAt: (x: number, y: number) => boolean, mount?: [number, number]) {
  const g = gradeKey(grade);
  const cx = x + 0.5, cy = y + 0.5, o = 0.355;
  // Back stretches first (toward -x and -y), then the pier, then the front ones.
  if (wallAt(x - 1, y)) drawSprite(ctx, `wall_x${g}`, cx - o, cy);
  if (wallAt(x, y - 1)) drawSprite(ctx, `wall_y${g}`, cx, cy - o);
  if (mount) drawHeading(ctx, "engine_ballista", ...mount, ...P(cx, cy));
  else drawSprite(ctx, `wall_pier${g}`, cx, cy);
  if (wallAt(x + 1, y)) drawSprite(ctx, `wall_x${g}`, cx + o, cy);
  if (wallAt(x, y + 1)) drawSprite(ctx, `wall_y${g}`, cx, cy + o);
}

/** An aqueduct pier, and the arches on toward the pieces in front; those behind have drawn theirs already. */
function drawAqueduct(ctx: Ctx, x: number, y: number, at: (x: number, y: number) => boolean | undefined, head: boolean) {
  const wet = at(x, y) ? "_wet" : "", cx = x + 0.5, cy = y + 0.5;
  drawSprite(ctx, `aqueduct_pier${wet}`, cx, cy);
  if (head) drawSprite(ctx, "aqueduct_head", cx, cy);
  if (at(x + 1, y) !== undefined) drawSprite(ctx, `aqueduct_x${wet}`, x + 1, cy);
  if (at(x, y + 1) !== undefined) drawSprite(ctx, `aqueduct_y${wet}`, cx, y + 1);
}

/** A gate on a road tile: two stone posts across the road, a lintel and timber doors standing open. */
export function drawGate(ctx: Ctx, b: Building, wallAt: (x: number, y: number) => boolean) {
  const { x, y } = b;
  // The wall runs along x if there is wall to either side in x; the posts stand on that line.
  const alongX = wallAt(x - 1, y) || wallAt(x + 1, y) || !(wallAt(x, y - 1) || wallAt(x, y + 1));
  drawSprite(ctx, `${alongX ? "gate_x" : "gate_y"}${gradeKey(b.gateLevel ?? 1)}`, x + 0.5, y + 0.5);
}

/** Light sources a building contributes at night: [x, y, z, radius]. */
export type Light = [number, number, number, number];

/** Traces a road tile, its corners rounded where the road ends or turns, and eased where two roads meet. */
function roadPath(path: Path2D, x: number, y: number, road: (x: number, y: number) => boolean) {
  const R = 0.34, F = 0.2;
  // Clockwise corners, each with the two neighbours that share it.
  const corners: [number, number, number, number][] = [[0, 0, -1, -1], [1, 0, 1, -1], [1, 1, 1, 1], [0, 1, -1, 1]];
  corners.forEach(([cx, cy, dx, dy], i) => {
    const px = x + cx, py = y + cy, sx = road(x + dx, y), sy = road(x, y + dy), r = sx || sy ? 0 : R;
    // Where we come from and go to along the tile's edge: x first on even corners.
    const ax = P(px - dx * r, py), ay = P(px, py - dy * r);
    const [from, to] = i % 2 ? [ax, ay] : [ay, ax];
    if (i === 0) path.moveTo(...from);
    else path.lineTo(...from);
    path.quadraticCurveTo(...P(px, py), ...to);
  });
  path.closePath();
  // A fillet in the inside of each bend.
  for (const [cx, cy, dx, dy] of corners) {
    if (!road(x + dx, y) || !road(x, y + dy) || road(x + dx, y + dy)) continue;
    const px = x + cx, py = y + cy;
    path.moveTo(...P(px, py));
    path.lineTo(...P(px + dx * F, py));
    path.quadraticCurveTo(...P(px, py), ...P(px, py + dy * F));
    path.closePath();
  }
}

/** All the roads in one go, as one joined shape: a worn verge, the packed earth, then cobbles. */
export function drawRoads(ctx: Ctx, tiles: { x: number; y: number }[], road: (x: number, y: number) => boolean) {
  if (!tiles.length) return;
  const path = new Path2D(), dark = new Path2D(), pale = new Path2D();
  for (const { x, y } of tiles) {
    roadPath(path, x, y, road);
    for (let i = 0; i < 6; i++) {
      const [cx, cy] = P(x + 0.15 + hash(x + i, y) * 0.7, y + 0.15 + hash(x, y + i) * 0.7), to = i % 2 ? dark : pale;
      to.moveTo(cx + 2.6, cy);
      to.ellipse(cx, cy, 2.6, 1.3, 0, 0, Math.PI * 2);
    }
  }
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(150,128,84,0.35)";
  ctx.lineWidth = 5;
  ctx.stroke(path);
  ctx.fillStyle = "#cdb88c";
  ctx.fill(path);
  ctx.fillStyle = "rgba(120,100,70,0.35)";
  ctx.fill(dark);
  ctx.fillStyle = "rgba(255,245,220,0.35)";
  ctx.fill(pale);
}

/** One repeat of a paving (2×2 tiles, PAVE_SCALE pixels a pixel): stones laid in tile space, wrapped at its edges. */
const PAVE_SCALE = 4;
const paving: Record<number, HTMLCanvasElement | null> = {};
function pavingTile(grade: number): HTMLCanvasElement | null {
  if (paving[grade] !== undefined) return paving[grade];
  if (typeof document === "undefined") return null;
  const N = 2, W = N * TW, H = N * TH, c = document.createElement("canvas");
  c.width = W * PAVE_SCALE; c.height = H * PAVE_SCALE;
  const g = c.getContext("2d");
  if (!g) return (paving[grade] = null);
  g.scale(PAVE_SCALE, PAVE_SCALE);
  g.fillStyle = grade === 2 ? "#857d70" : "#a39b8b";
  g.fillRect(0, 0, W, H);
  // Cobbles: 5 small round setts a tile, every other row half a stone along. Flags: broad slabs in a running bond.
  const rows = grade === 2 ? 5 : 3, cols = grade === 2 ? 5 : 2, gap = grade === 2 ? 0.022 : 0.014;
  const stones = grade === 2 ? ["#b3aa99", "#a69d8d", "#beb5a4", "#9c9485", "#aca596"] : ["#d6cebd", "#cbc3b1", "#ded7c7", "#c4bca9"];
  const lay = (ox: number, oy: number) => {
    for (let j = 0; j < rows * N; j++) for (let i = 0; i < cols * N; i++) {
      const h = hash(i * 7 + grade, j * 11), x0 = (i + (j % 2) * 0.5) / cols + gap, y0 = j / rows + gap, w = 1 / cols - 2 * gap, d = 1 / rows - 2 * gap, r = grade === 2 ? 0.065 : 0.03;
      const at = (x: number, y: number): Pt => { const [px, py] = P(x0 + x, y0 + y); return [px + ox, py + oy]; };
      const shape = (rise: number) => {
        g.beginPath();
        const q = [[0, 0], [w, 0], [w, d], [0, d]], to = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        q.forEach(([x, y], k) => {
          const [ux, uy] = to[(k + 3) % 4], [vx, vy] = to[k], a = at(x - ux * r, y - uy * r), m = at(x, y), b = at(x + vx * r, y + vy * r);
          if (k) g.lineTo(a[0], a[1] - rise); else g.moveTo(a[0], a[1] - rise);
          g.quadraticCurveTo(m[0], m[1] - rise, b[0], b[1] - rise);
        });
        g.closePath();
        g.fill();
      };
      g.fillStyle = "rgba(60,52,44,0.35)"; shape(-0.35);
      g.fillStyle = stones[Math.floor(h * stones.length)]; shape(0.15);
    }
  };
  // The repeat is a rectangle, the tiles are diamonds: lay the block at every offset that touches it.
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const [px, py] = P(a * N, b * N), [zx, zy] = P(0, 0); lay(px - zx, py - zy); }
  return (paving[grade] = c);
}

/** Cobbles or flagstones over the packed earth, with a kerb along the edge. */
export function drawPaving(ctx: Ctx, tiles: { x: number; y: number }[], grade: number, road: (x: number, y: number) => boolean) {
  const tile = tiles.length ? pavingTile(grade) : null;
  if (!tile) return;
  const path = new Path2D(), fill = ctx.createPattern(tile, "repeat");
  if (!fill) return;
  for (const { x, y } of tiles) roadPath(path, x, y, road);
  // The same stones wherever the camera is: the pattern hangs on the town's own origin.
  fill.setTransform(new DOMMatrix([1 / PAVE_SCALE, 0, 0, 1 / PAVE_SCALE, ...P(0, 0)]));
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(70,62,52,0.5)";
  ctx.lineWidth = 5;
  ctx.stroke(path);
  ctx.strokeStyle = grade === 2 ? "#c9c1b0" : "#ece6d8";
  ctx.lineWidth = 3.2;
  ctx.stroke(path);
  ctx.fillStyle = fill;
  ctx.fill(path);
}

/** Lamp posts stand on some road tiles. Deterministic per tile. */
export const hasLamp = (x: number, y: number) => hash(x * 3 + 1, y * 5 + 2) > 0.82;

function lampPost(ctx: Ctx, x: number, y: number, glow: number) {
  footShade(ctx, x, y, 4);
  drawSprite(ctx, "lamp", x, y);
  if (glow > 0.05) halo(ctx, P(x, y, 0.56 * Z), 9, glow);
}

export const drawLamp = (ctx: Ctx, x: number, y: number, glow: number) => lampPost(ctx, x + 0.2, y + 0.2, glow);

/** The two-lantern lamp of a paved street. */
export function drawStreetLamp(ctx: Ctx, x: number, y: number, glow: number) {
  if (!hasSprite("streetlamp")) return drawLamp(ctx, x, y, glow);
  footShade(ctx, x + 0.2, y + 0.2, 5);
  drawSprite(ctx, "streetlamp", x + 0.2, y + 0.2);
  if (glow > 0.05) for (const e of [-1, 1]) halo(ctx, P(x + 0.2 + e * 0.165, y + 0.2, 0.51 * Z), 9, glow);
}

/**
 * A building's frontage grows with its level: lantern posts either side of the
 * front from level 5 (lit at night), and flower boxes along it from level 8.
 */
function frontage(ctx: Ctx, x0: number, y1: number, s: number, level: number, L: Look, lights: Light[], bare = false) {
  if (level >= 8 && !bare) for (let k = 0; k < 2; k++) drawSprite(ctx, "flowerbox", x0 + 0.55 + k * (s - 1.1), y1 + 0.08, 1, L.season === "winter" ? "snowy" : undefined);
  for (const fx of [0.12, s - 0.12]) {
    lampPost(ctx, x0 + fx, y1 + 0.12, L.glow);
    if (L.glow > 0) lights.push([x0 + fx, y1 + 0.12, 22, 18]);
  }
}

/** The glassworks' furnace at (x, y), its mouth glowing and flickering while it works. */
function furnace(ctx: Ctx, x: number, y: number, t: number, on: boolean, lights: Light[]) {
  drawSprite(ctx, "furnace", x, y);
  if (!on || !hasSprite("furnace")) return;
  const f = 0.7 + 0.3 * Math.sin(t / 90) * Math.sin(t / 37), m = y + 0.11;
  poly(ctx, [P(x - 0.09, m, 1), P(x + 0.09, m, 1), P(x + 0.09, m, 0.15 * Z), P(x + 0.05, m, 0.18 * Z), P(x - 0.05, m, 0.18 * Z), P(x - 0.09, m, 0.15 * Z)],
    `rgba(255,${150 + Math.round(60 * f)},60,${0.85 * f})`);
  lights.push([x, y, 6, 30]);
}

/** Glints over the jeweller's roof while it works. */
function sparkle(ctx: Ctx, x0: number, y0: number, s: number, t: number, id: number) {
  for (let k = 0; k < 3; k++) {
    const p = (t / 1400 + k / 3 + hash(id, k + 40)) % 1;
    const a = Math.sin(p * Math.PI);
    const [x, y] = P(x0 + 0.4 + hash(id, k + 50) * (s - 0.8), y0 + 0.4 + hash(id, k + 60) * (s - 0.8), 40 + hash(id, k + 70) * 25);
    const r = 2 + a * 3;
    ctx.strokeStyle = `rgba(255,240,170,${a})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
    ctx.stroke();
  }
}

/** Fresh sheets hung to dry on a line by the printing house; they sway while it works. */
function paper(ctx: Ctx, x0: number, y1: number, t: number, on: boolean, id: number) {
  drawSprite(ctx, `paperline_${on ? Math.round(1 + Math.sin(t / 500 + id)) : 1}`, x0 + 1.6, y1 + 0.1);
}

function smoke(ctx: Ctx, [x, y]: Pt, t: number, dark = false) {
  for (let k = 0; k < 5; k++) {
    const p = (t / 1800 + k / 5) % 1;
    ctx.fillStyle = dark ? `rgba(90,90,90,${0.35 * (1 - p)})` : `rgba(240,240,240,${0.5 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(x + Math.sin(p * 6 + k) * 3 + p * 10, y - p * 34, 2.5 + p * 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Draw a building. Returns the night lights it emits (empty by day).
 * `b.level` 0 draws the finished look (used for ghosts and construction previews).
 */
/** Stone plaza with a border, under the Town Hall. */
function plaza(ctx: Ctx, x0: number, y0: number, s: number) {
  poly(ctx, tileDiamond(x0, y0, s), "#b8b2a4");
  poly(ctx, tileDiamond(x0, y0, s, 0.12), "#c9c3b4");
  for (let k = 0; k < 9; k++) line(ctx, P(x0 + 0.12, y0 + 0.12 + k * 0.31), P(x0 + s - 0.12, y0 + 0.12 + k * 0.31), "rgba(0,0,0,0.06)");
}

/** Two braziers in front of the Town Hall door; they light the plaza at night. */
function braziers(ctx: Ctx, x0: number, y1: number, t: number, lights: Light[]) {
  for (const dx of [0.55, 2.45]) {
    const x = x0 + dx, y = y1 - 0.15;
    footShade(ctx, x, y, 5);
    drawSprite(ctx, "brazier", x, y);
    const [fx, fy] = P(x, y, 0.26 * Z);
    if (!drawFx(ctx, "flame", fx, fy + 1, 15, t, dx)) halo(ctx, [fx, fy - 3], 6, 0.9);
    lights.push([x, y, 12, 46]);
  }
}

/** The model a level earns: the first, a bigger one from level 4, the grandest from level 8 (scripts/props/edenbridge_tiers.py). */
export const tierOf = (level: number) => (level >= 8 ? 3 : level >= 4 ? 2 : 1);

/** Buildings with a model for each tier. */
const TIERED = new Set<Building["type"]>(["townhall", "house", "townhouse", "manor", "woodcutter", "quarry", "farm", "sheepfarm", "dairy", "bakery", "sawmill", "warehouse", "herbalist",
  "fishery", "weaver", "brewery", "mine", "smithy", "school", "watchtower", "glassworks", "jeweller", "printer", "stables", "tavern", "harbour", "shipyard", "museum", "university", "watermill", "barracks", "range", "watchhouse", "theatre", "siege", "bathhouse", "chapel", "lodge", "park", "bank", "pottery", "vineyard"]);
const tiered = (key: string, level: number) => (tierOf(level) > 1 ? `${key}_${tierOf(level)}` : key);

/** Which baked sprite stands for a building. Null for those built up from several (drawBuildingBody). */
export function spriteKey(b: Pick<Building, "id" | "type" | "level" | "form" | "fine">): string | null {
  const key = baseKey(b);
  // A home on a good street looks a size better than it was built, and at last like nothing else (homes.ts).
  if (key && isHome(b) && (b.fine ?? 0) >= 2) return b.fine === 3 ? `${key}_grand` : `${key}_${Math.min(3, tierOf(b.level) + 1)}`;
  return key && TIERED.has(b.type) ? tiered(key, b.level) : key;
}

function baseKey(b: Pick<Building, "id" | "type" | "level" | "form">): string | null {
  // A great work has a model for every stage.
  if (isWork(b.type)) return `${b.type}_${Math.min(WORK_TOP, Math.max(1, b.level))}`;
  if (isHolding(b.type) || isIsle(b.type)) return b.type;
  switch (b.type) {
    case "house": return hash(b.id, 17) > 0.5 ? "house_b" : "house_a";
    case "townhouse": return hash(b.id, 17) > 0.5 ? "townhouse_b" : "townhouse_a";
    case "weaver": case "brewery": case "mine": case "smithy": case "school": case "watchtower": case "gardens": case "colossus": case "observatory": case "bandstand": case "maze": case "clock": return b.type;
    case "balloon": return "balloon_field";
    // Made in Blender (scripts/blender/edenbridge_models.py).
    case "bank": case "pottery": case "vineyard": case "manor": case "glassworks": case "jeweller": case "printer": case "stables": case "tavern": case "harbour": case "shipyard": case "museum": case "university": case "watermill": case "landing": case "barracks": case "range": case "dairy": case "watchhouse": case "theatre": case "siege": case "bathhouse": case "chapel": case "lodge": case "park": case "trophyhall": return b.type;
    case "bridge": return "bridge_x";
    case "fountain": return formOf(b)!.form.key;
    case "townhall": case "woodcutter": case "quarry": case "bakery":
    case "sawmill": case "warehouse": case "well": case "herbalist": case "levee": case "fishery": case "banner": case "tradepost": return b.type;
    default: return null;
  }
}

/**
 * How a building's level shows between new models: it grows a little each level.
 * Pennants fly from level 4 on buildings with one model only, and a gold one at level 10 on all.
 */
export function levelLook(b: Building) {
  const max = BUILDINGS[b.type].maxLevel;
  const lvl = Math.max(1, b.level);
  if (b.type === "balloon") return { scale: 1.4, flags: 0, color: "" };
  if (max <= 1 || b.type === "park" || isWork(b.type)) return { scale: 1, flags: 0, color: "" };
  if (TIERED.has(b.type)) return { scale: 1 + 0.012 * (lvl - [1, 4, 8][tierOf(lvl) - 1]), flags: lvl >= 10 ? 1 : 0, color: "#f5c542" };
  const scale = 1 + 0.015 * (lvl - 1);
  const flags = lvl >= 10 ? 1 : lvl >= 7 ? 2 : lvl >= 4 ? 1 : 0;
  const color = lvl >= 10 ? "#f5c542" : lvl >= 7 ? "#8b5cf6" : "#3b82f6";
  return { scale, flags, color };
}

const PENNANT_FRAMES = 6;

/** Pennants on poles at the roof line, fluttering. A gold one is bigger. */
function pennants(ctx: Ctx, b: Building, height: number, look: { flags: number; color: string }, t: number) {
  const s = BUILDINGS[b.type].size;
  const kind = look.color === "#f5c542" ? "gold" : look.color === "#8b5cf6" ? "purple" : "blue";
  for (let i = 0; i < look.flags; i++) {
    const off = look.flags === 1 ? 0 : i === 0 ? -0.28 : 0.28;
    const f = Math.floor(t / 150 + b.id + i * 2) % PENNANT_FRAMES;
    drawSpriteAt(ctx, `pennant_${kind}_${f}`, ...P(b.x + s / 2 + off, b.y + s / 2 - off, height * 0.7));
  }
}

const SAIL_FRAMES = 16; // over a quarter turn, after which the four sails look the same again

/** The windmill's sails, turning while the mill works (the mill itself is baked without them). */
function sails(ctx: Ctx, b: Building, scale: number, t: number, on: boolean) {
  const f = Math.floor((on ? t / 88 : 0) + b.id * 5) % SAIL_FRAMES;
  // From tier 2 the mill stands further back, behind its bakehouse.
  const back = tierOf(b.level) > 1;
  drawSprite(ctx, `sails_${f}`, b.x + (back ? 0.8 : 1), b.y + (back ? 0.78 : 1), scale);
}

/** A sawing bench at the front of the sawmill, its blade spinning while it works, throwing sawdust. */
function sawBench(ctx: Ctx, x0: number, y1: number, s: number, t: number, on: boolean) {
  const x = x0 + s * 0.7, y = y1 + 0.1;
  drawSprite(ctx, `sawbench_${on ? Math.floor(t / 45) % 3 : 0}`, x, y);
  if (!on) return;
  const [cx, cy] = P(x, y, 0.28 * Z);
  for (let k = 0; k < 7; k++) {
    const p = (t / 700 + k / 7) % 1;
    ctx.fillStyle = `rgba(222,190,130,${0.8 * (1 - p)})`;
    ctx.fillRect(cx + 3 + p * 14 + Math.sin(k * 3) * 3, cy - 2 - p * 10 + p * p * 18, 2.2, 2.2);
  }
}

/** A mine cart rolling out along a short track and back, while the mine works. */
function mineCart(ctx: Ctx, x0: number, y1: number, t: number, on: boolean, id: number) {
  const y = y1 + 0.18;
  drawSprite(ctx, "minetrack", x0 + 1, y);
  const ph = on ? (t / 4000 + id * 0.37) % 2 : 0.1;
  const f = ph < 1 ? ph : 2 - ph;
  // Ore heaped in it on the way out.
  drawSpriteAt(ctx, ph < 1 ? "minecart_full" : "minecart", ...P(x0 + 0.42 + f * f * (3 - 2 * f) * 1.12, y, 0.6));
}

/** The watermill's wheel in the river on one side, and the block that carries its axle; it turns with the stream. */
function waterwheel(ctx: Ctx, b: Building, side: -1 | 1, t: number, on: boolean) {
  const y = b.y + 1.5, x = side < 0 ? b.x - 0.22 : b.x + 2.22, f = Math.floor(on ? t / 70 : b.id) % 6;
  const wheel = () => drawSprite(ctx, `wheel_${f}`, x, y), block = () => drawSprite(ctx, "millblock", x - side * 0.36, y);
  if (side < 0) { wheel(); block(); } else { block(); wheel(); }
  if (!on) return;
  // White water where the paddles leave the river.
  for (let k = 0; k < 5; k++) {
    const p = (t / 620 + k / 5) % 1, [px, py] = P(x + (hash(k, b.id) - 0.5) * 0.24, y + 0.25 + p * 0.45);
    ctx.fillStyle = `rgba(255,255,255,${0.6 * (1 - p)})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 2 + p * 3, 1 + p * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

const LANTERN_COLS = ["#ff5a4a", "#ffd34a", "#5ad1ff", "#7cff7a", "#ff8ad8"];

/** A sagging string of coloured lanterns across a building's front during Midwinter; they glow after dark. */
function lanterns(ctx: Ctx, b: Building, t: number, glow: number, lights: Light[]) {
  const s = BUILDINGS[b.type].size, y = b.y + s - 0.05, z = (s === 3 ? 0.77 : 0.55) * Z;
  drawSprite(ctx, s === 3 ? "lanterns_3" : "lanterns_2", b.x + s / 2, b.y + s / 2);
  if (glow <= 0) return;
  // The same curve and colours as the model (scripts/props), twinkling.
  const n = 3 + s * 2, seed = b.id % 5;
  for (let i = 1; i < n; i++) {
    const k = i / n;
    const [px, py] = P(b.x + 0.15 + (s - 0.2) * k, y, z - Math.sin(k * Math.PI) * (4 + s) - 0.058 * Z);
    const twinkle = 0.65 + 0.35 * Math.sin(t / 420 + i * 1.7 + seed);
    ctx.fillStyle = LANTERN_COLS[i % 5];
    for (const [r, a] of [[4.5, 0.25], [2, 0.9]]) {
      ctx.globalAlpha = glow * a * twinkle;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  lights.push([b.x + s / 2, y, z, 18 + s * 6]);
}

/** A snowman beside a home in winter (some homes, picked by id). */
function snowman(ctx: Ctx, x0: number, y1: number, id: number) {
  if (id % 3) return;
  footShade(ctx, x0 - 0.05, y1 - 0.35, 7);
  drawSprite(ctx, "snowman", x0 - 0.05, y1 - 0.35);
}

/** Animals in a pen: each stands on its own spot, grazes, and now and then looks up. */
function penned(ctx: Ctx, look: string, spots: [number, number][], n: number, t: number, id: number) {
  spots.map((p, k) => ({ p, k })).slice(0, n).sort((a, b) => a.p[0] + a.p[1] - b.p[0] - b.p[1]).forEach(({ p: [x, y], k }) => {
    const u = (t / 1000 + hash(id, k) * 60) % (11 + k * 2.3), side = hash(id, 80 + k);
    footShade(ctx, x, y, look === "cow" ? 9 : 6);
    drawHeading(ctx, `herd_${look}_${u < 3.5 ? "u" : "s"}`, side < 0.5 ? (side < 0.25 ? 1 : -1) : 0, side < 0.5 ? 0 : side < 0.75 ? 1 : -1, ...P(x, y));
  });
}

/** A bare plot, for the moment before a building's sprite arrives. */
function plot(ctx: Ctx, b: Building) {
  poly(ctx, tileDiamond(b.x, b.y, BUILDINGS[b.type].size, 0.08), "rgba(184,154,106,0.55)");
}

const isHome = (b: Pick<Building, "type">) => b.type === "house" || b.type === "townhouse" || b.type === "manor";

/** Chimney tops of the higher-level models: tiles from the footprint centre (game x, y) and up. */
const CHIMNEYS: Record<string, [number, number, number]> = {
  house_a_2: [0.15, -0.4, 1.95], house_a_3: [0.12, -0.45, 2.4], townhouse_a_2: [0.15, -0.4, 1.95], townhouse_a_3: [0.12, -0.45, 2.4],
  house_b_2: [0.18, -0.3, 2], house_b_3: [0.15, -0.35, 2.5], townhouse_b_2: [0.18, -0.3, 2], townhouse_b_3: [0.15, -0.35, 2.5],
  house_a_grand: [0.18, -0.45, 2.45], townhouse_a_grand: [0.18, -0.45, 2.45], house_b_grand: [0.15, -0.4, 2.55], townhouse_b_grand: [0.15, -0.4, 2.55], manor_grand: [0.15, -0.36, 2.45],
  manor_2: [0.15, -0.35, 2.02], manor_3: [0.15, -0.35, 2.47], smithy_2: [0.82, 0.2, 1.57], smithy_3: [0.82, 0.2, 2.02],
  glassworks_2: [0.52, -0.5, 1.62], glassworks_3: [0.52, -0.5, 1.97],
};

function drawSpriteBuilding(ctx: Ctx, b: Building, key: string, L: Look): Light[] {
  const s = BUILDINGS[b.type].size;
  const x0 = b.x, y0 = b.y, x1 = b.x + s, y1 = b.y + s;
  const lights: Light[] = [];
  const inset = b.type === "townhall" ? 0.55 : 0.3;
  if (b.type === "townhall") plaza(ctx, x0, y0, s);
  if (!hasSprite(key)) {
    plot(ctx, b);
    return lights;
  }
  // Higher levels stand a little taller and fly pennants (see levelLook).
  const look = levelLook(b);
  // A park or a building site casts none worth drawing; the lighthouse is a slim one.
  const slim = b.type === "lighthouse" ? 0.95 : inset;
  if (b.type === "vineyard") castShadow(ctx, x0 + 0.35, y0 + 1.95, x0 + 1.4, y0 + 2.7, spriteHeight(key) * 0.7 * look.scale, L.sun);
  else if (b.type !== "park" && !(isWork(b.type) && b.level < 3)) castShadow(ctx, x0 + slim, y0 + slim, x1 - slim, y1 - slim, spriteHeight(key) * (isWork(b.type) ? 0.45 : 0.75) * look.scale, L.sun);
  const turning = L.active && L.season !== "winter";
  if (b.type === "watermill" && L.wheel === -1) waterwheel(ctx, b, -1, L.t, turning);
  // Snow lies on the roofs all winter, as it does on the ground.
  drawSprite(ctx, key, x0 + s / 2, y0 + s / 2, look.scale, roofLook(b, L.season === "winter"));
  if (b.type === "watermill" && L.wheel === 1) waterwheel(ctx, b, 1, L.t, turning);
  if (b.type === "glassworks") furnace(ctx, x0 + (tierOf(b.level) > 1 ? 1.6 : 0.35), tierOf(b.level) > 1 ? y0 + 1.58 : y1 - 0.05, L.t, L.active, lights);
  if (b.type === "clock") {
    // Stopped at ten past ten until its works are fitted.
    const h = L.hour ?? 10 + 1 / 6;
    drawSprite(ctx, `clock_h${Math.floor(h) % 12}`, x0 + s / 2, y0 + s / 2, look.scale);
    drawSprite(ctx, `clock_m${Math.floor((h % 1) * 12 + 0.01)}`, x0 + s / 2, y0 + s / 2, look.scale);
    if (L.glow > 0) lights.push([x0 + s / 2, y0 + s / 2, 2.2 * Z, 34]);
  }
  if (b.type === "jeweller" && L.active) sparkle(ctx, x0, y0, s, L.t, b.id);
  if (b.type === "printer") paper(ctx, x0, y1, L.t, L.active, b.id);
  if (b.type === "dairy") penned(ctx, "cow", [[x0 + 0.7, y1 - 0.5], [x0 + 1.75, y1 - 0.42], [x0 + 1.2, y1 - 0.72]], Math.min(3, L.stock ?? 3), L.t, b.id);
  if (b.type === "bakery") sails(ctx, b, look.scale, L.t, L.active);
  if (b.type === "sawmill") sawBench(ctx, x0, y1, s, L.t, L.active);
  if (b.type === "mine") mineCart(ctx, x0, y1, L.t, L.active, b.id);
  if ((b.type === "fishery" || b.type === "harbour" || b.type === "shipyard") && L.active) gulls(ctx, x0, y0, s, L.t, b.id);
  if (b.type === "townhall" && L.festival) drawSprite(ctx, "bunting", x0 + s / 2, y0 + s / 2);
  if (isHome(b) && L.season === "winter") snowman(ctx, x0, y1, b.id);
  if (isHome(b) && b.fine) drawSprite(ctx, `fine_${b.fine}`, x0 + s / 2, y0 + s / 2, 1, L.season === "winter" ? "roofsnow" : undefined);
  if (look.flags) pennants(ctx, b, spriteHeight(key) * look.scale, look, L.t);
  if (BUILDINGS[b.type].maxLevel > 1 && b.level >= 5 && !isWork(b.type)) frontage(ctx, x0, y1, s, b.level, L, lights, !!(b.dress?.step || b.dress?.flag || b.fine));
  if (b.type === "townhall") braziers(ctx, x0, y1, L.t, lights);
  if (b.type === "pottery" && L.active) smoke(ctx, P(x0 + s / 2 + 0.52, y0 + s / 2 + 0.42, [1.2, 1.5, 1.75][tierOf(b.level) - 1] * Z * look.scale), L.t + b.id * 700);
  if (b.type === "lodge" && L.active) {
    const k = tierOf(b.level);
    smoke(ctx, P(x0 + s / 2 - 0.03 + 0.09 * k + 0.01, y0 + s / 2 - 0.6, (1.2 + 0.135 * k) * Z), L.t + b.id * 700);
    if (k > 1) smoke(ctx, P(x0 + s / 2 + 0.62, y0 + s / 2 + 0.32, 0.95 * Z), L.t + b.id * 700 + 900);
  }
  // The furnace under the baths, and steam off the pools.
  if (b.type === "bathhouse" && L.active && L.fed) {
    smoke(ctx, P(x0 + s / 2 - 0.66, y0 + s / 2 - 0.68, (1.13 + 0.08 * tierOf(b.level)) * Z), L.t + b.id * 700);
    ctx.save();
    ctx.globalAlpha = 0.55;
    for (const [dx, k] of tierOf(b.level) > 2 ? [[-0.4, 0], [0.5, 900]] : [[0.05, 0], [0.45, 900]]) smoke(ctx, P(x0 + s / 2 + dx, y0 + s / 2 + 0.56, 5), L.t + b.id * 300 + k);
    ctx.restore();
  }
  if ((isHome(b) || b.type === "smithy" || b.type === "glassworks") && L.active) {
    const [sx, sy, sz] = CHIMNEYS[key] ?? [0.15, -0.3, 1.79];
    smoke(ctx, P(x0 + s / 2 + sx * look.scale, y0 + s / 2 + sy * look.scale, sz * Z * look.scale), L.t + b.id * 700);
  }
  // Warm window light spilling out the front at night.
  if (isWork(b.type)) {
    if (L.glow <= 0 || b.level < WORK_TOP) return lights;
    // The lantern (its middle is 3.42 tiles up), or a great many windows.
    if (b.type === "lighthouse") lights.push([x0 + s / 2 - 0.12, y0 + s / 2 - 0.2, 3.42 * Z, 90]);
    else for (const [dx, dy, z] of [[0.6, 1.5, 0.6], [-0.7, 1.4, 0.6], [1.5, 0.2, 0.6], [1.4, -0.9, 0.7]]) lights.push([x0 + s / 2 + dx, y0 + s / 2 + dy, z * Z, 38]);
    return lights;
  }
  if (L.glow > 0) lights.push([x0 + s / 2, y1 - 0.25, 10, 26 + s * 12]);
  return lights;
}

export function drawBuilding(ctx: Ctx, b: Building, L: Look): Light[] {
  const key = b.look ?? spriteKey(b);
  const lights = key ? drawSpriteBuilding(ctx, b, key, L) : drawBuildingBody(ctx, b, L);
  if (L.midwinter && b.level >= 1 && (isHome(b) || b.type === "townhall")) lanterns(ctx, b, L.t, L.glow, lights);
  if (b.dress && b.level >= 1) drawDress(ctx, b, L, lights);
  const sp = specOf(b);
  if (sp) specSign(ctx, b, sp.icon);
  return lights;
}

/** Paint and snow. */
const roofLook = (b: Building, snow: boolean): SpriteLook | undefined => (b.dress?.roof ? (snow ? `hue:${b.dress.roof}+roofsnow` : `hue:${b.dress.roof}`) : snow ? "roofsnow" : undefined);

/** The banner and the doorstep the player chose (looks.ts), along the front wall. */
function drawDress(ctx: Ctx, b: Building, L: Look, lights: Light[]) {
  const s = BUILDINGS[b.type].size, x = b.x, y = b.y + s, { flag, hue = "red", step } = b.dress!;
  if (step) {
    drawSprite(ctx, `step_${step}`, x + s / 2, y + 0.05, 1, L.season === "winter" && step !== "lanterns" ? "snowy" : undefined);
    if (step === "lanterns" && L.glow > 0) for (const dx of [-0.21, 0.21]) {
      halo(ctx, P(x + s / 2 + dx, y + 0.05, 0.36 * Z), 9, L.glow);
      lights.push([x + s / 2 + dx, y + 0.05, 12, 22]);
    }
  }
  if (!flag) return;
  const [px, py] = flag === "bunting" ? P(x + s / 2, y + 0.14) : P(x + s - 0.34, y + 0.08);
  ctx.save();
  ctx.translate(px, py);
  // The cloth lifts and falls about its pole.
  if (flag === "pole") ctx.transform(1, 0.07 * Math.sin(L.t / 420 + b.id) + 0.03 * Math.sin(L.t / 170 + b.id), 0, 1, 0, 0);
  drawSpriteAt(ctx, `flag_${flag}`, 0, 0, 1, hue === "red" ? undefined : `hue:${hue}`);
  ctx.restore();
}

/** A hanging sign by the front corner showing a specialised building's path (specs.ts). */
function specSign(ctx: Ctx, b: Building, icon: string) {
  const s = BUILDINGS[b.type].size, x = b.x + s - 0.1, y = b.y + s - 0.1;
  footShade(ctx, x, y, 4);
  if (!drawSprite(ctx, "sign", x, y)) return;
  // The trade's mark, on the board (its middle is 0.16 tiles along +x and -y, 0.455 up).
  const [bx, by] = P(x + 0.16, y - 0.16, 0.455 * Z);
  ctx.fillStyle = "#2a2018";
  ctx.font = "9px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(icon, bx + 0.5, by + 0.5);
}

const statueKey = (b: Building) => { const k = formOf(b)!.form.key; return k === "statue" && b.level >= 4 ? "statue_gold" : k; };
/** Where an ornament shines after dark: x, y from its middle, height in tiles, and size. */
const LAMPS: Record<string, [number, number, number, number][]> = {
  orn_bench: [[0.3, -0.2, 0.77, 10]], season_winter: [[0, 0.1, 0.2, 13]],
  orn_lanterns: [0, 1, 2, 3, 4, 5].map((i) => { const a = (i * Math.PI) / 3 - 0.2; return [0.27 * Math.cos(a), -0.27 * Math.sin(a), 0.4 + 0.05 * (i % 2), 6]; }),
};

/** Buildings put together from more than one model, or lying flat on the ground. */
function drawBuildingBody(ctx: Ctx, b: Building, L: Look): Light[] {
  const s = BUILDINGS[b.type].size;
  const x0 = b.x, y0 = b.y, x1 = b.x + s, y1 = b.y + s, cx = x0 + s / 2, cy = y0 + s / 2;
  const { t, glow, sun, active } = L;
  const winter = L.season === "winter";
  const lights: Light[] = [];
  switch (b.type) {
    case "farm": {
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#8a6a3a");
      const crop: Crop = L.crop ?? { crop: "wheat", grown: 1, crows: false };
      // Rows of the crop, the back ones cut short by the barn, swaying while worked.
      const row = (r: number) => {
        const y = y0 + 0.22 + r * 0.26, short = y < y0 + 1.3;
        const key = rowKey(crop, short);
        if (!key) return;
        const [px, py] = P(short ? x0 + 1.03 : cx, y);
        ctx.save();
        ctx.translate(px, py);
        // Pivot the lean on the row itself, which runs down-right across the screen.
        if (active) ctx.transform(1, 0, 0, 1 + 0.05 * Math.sin(t / 650 + r * 0.7), 0, 0);
        drawSpriteAt(ctx, key, 0, 0, 1, winter ? "snowy" : undefined);
        ctx.restore();
      };
      for (let r = 0; r < 5; r++) row(r);
      castShadow(ctx, x1 - 1, y0 + 0.15, x1 - 0.1, y0 + 1.15, 28, sun);
      drawSprite(ctx, tiered("barn", b.level), x1 - 0.55, y0 + 0.65, 1, winter ? "roofsnow" : undefined);
      for (let r = 5; r < 11; r++) row(r);
      fieldLife(ctx, crop, b.id, x0, y0, t, winter);
      break;
    }
    case "sheepfarm": {
      // A green pasture inside a rail fence, a shed in the back corner, sheep grazing.
      poly(ctx, tileDiamond(x0, y0, s, 0.04), winter ? "#c9dac8" : "#7fb24e");
      poly(ctx, tileDiamond(x0, y0, s, 0.3), winter ? "#d3e2d2" : "#8cbf58");
      // Back fence, then the shed and sheep, then the front fence over them.
      drawSprite(ctx, "fence_x", cx, y0 + 0.1);
      drawSprite(ctx, "fence_y", x0 + 0.1, cy);
      castShadow(ctx, x0 + 0.15, y0 + 0.15, x0 + 1.05, y0 + 1.05, 24, sun);
      drawSprite(ctx, tiered("shed", b.level), x0 + 0.6, y0 + 0.6, 1, winter ? "roofsnow" : undefined);
      penned(ctx, "sheep", [[1.6, 0.6], [2.4, 0.9], [0.55, 1.5], [1.35, 1.45], [2.1, 1.75], [0.8, 2.3], [1.65, 2.4], [2.5, 2.45]].map(([x, y], k) => [x0 + x + (hash(b.id, 40 + k) - 0.5) * 0.3, y0 + y + (hash(b.id, 60 + k) - 0.5) * 0.24]), Math.min(8, L.stock ?? 7), t, b.id);
      drawSprite(ctx, "fence_x", cx, y1 - 0.1);
      drawSprite(ctx, "fence_y", x1 - 0.1, cy);
      break;
    }
    case "hopfarm": {
      // Rows of tall poles with green bines climbing them; picked bare in winter. They sway a little while worked.
      poly(ctx, tileDiamond(x0, y0, s, 0.04), "#7a5c38");
      const lean = active ? Math.sin(t / 900) * 0.012 : 0;
      ctx.save();
      ctx.translate(...P(cx, cy));
      ctx.transform(1, 0, lean, 1, 0, 0);
      drawSpriteAt(ctx, winter ? "hopfarm_bare" : "hopfarm", 0, 0);
      ctx.restore();
      break;
    }
    case "orchard": {
      // Blossom, green, fruit and gold, or bare under the snow.
      drawSprite(ctx, `orchard_${L.season ?? "summer"}`, cx, cy, 1, winter ? "roofsnow" : undefined);
      break;
    }
    case "apiary":
      drawSprite(ctx, winter ? "apiary_bare" : "apiary", cx, cy, 1, winter ? "roofsnow" : undefined);
      if (active && !winter && sun > 0.1) bees(ctx, x0, y0, s, t, b.id);
      break;
    case "garden":
      poly(ctx, tileDiamond(x0, y0, s, 0.04), winter ? "#c9dac8" : "#5fa84a");
      drawSprite(ctx, "garden", cx, cy, 1, winter ? "snowy" : undefined);
      break;
    case "flowerbed":
      drawSprite(ctx, "flowerbed", cx, cy, 1, winter ? "snowy" : undefined);
      break;
    case "midwinter": {
      castShadow(ctx, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, 50, sun);
      drawSprite(ctx, "midwinter_tree", cx, cy);
      // The baubles and the star twinkle after dark.
      if (glow > 0) {
        for (let k = 0; k < 12; k++) {
          const f = k / 12, a = k * 2.4, on = 0.5 + 0.5 * Math.sin(t / 300 + k * 1.7);
          const [px, py] = P(cx, cy, 9 + f * 34);
          ctx.globalAlpha = glow * on;
          halo(ctx, [px + Math.cos(a) * (15 - f * 11), py + Math.sin(a) * 3], 3.5, 0.9);
        }
        ctx.globalAlpha = 1;
        halo(ctx, P(cx, cy, 1.34 * Z), 12, glow * (0.7 + 0.3 * Math.sin(t / 500)));
        lights.push([cx, cy, 30, 34]);
      }
      break;
    }
    case "statue":
      // Stone; the founder is golden from level 4.
      castShadow(ctx, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, 40, sun);
      drawSprite(ctx, statueKey(b), cx, cy, 1, winter && statueKey(b) !== "statue" ? "snowy" : undefined);
      break;
    case "ornament": {
      const key = formOf(b)!.form.key, at = key === "season" ? `season_${L.season ?? "summer"}` : key;
      castShadow(ctx, x0 + 0.25, y0 + 0.25, x1 - 0.25, y1 - 0.25, 26, sun);
      drawSprite(ctx, at, cx, cy, 1, winter && !["season_winter", "won_hearth"].includes(at) ? "snowy" : undefined);
      // The kept fire is never out; lamps and lanterns are lit at dusk.
      if (at === "won_hearth") {
        const [fx, fy] = P(cx, cy, 0.55 * Z);
        if (!drawFx(ctx, "flame", fx, fy + 3, 17, t, b.id)) halo(ctx, [fx, fy], 7, 0.9);
        lights.push([cx, cy, 22, 44]);
      } else if (glow > 0) for (const [dx, dy, z, r] of LAMPS[at] ?? []) {
        halo(ctx, P(cx + dx, cy + dy, z * Z), r, glow);
        lights.push([cx + dx, cy + dy, z * Z, r * 3.4]);
      }
      break;
    }
    case "wall":
      drawWall(ctx, x0, y0, b.level, L.wallAt ?? (() => false), L.mount);
      break;
    case "aqueduct":
      drawAqueduct(ctx, x0, y0, L.ductAt ?? (() => undefined), !!L.head);
      break;
    case "drain": {
      // A stone kerb round an iron grate, the water glinting below.
      drawSprite(ctx, "drain", cx, cy);
      const [gx, gy] = P(cx, cy, 2);
      ctx.fillStyle = `rgba(150,200,230,${0.25 + 0.2 * Math.sin(t / 700 + b.id)})`;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 3, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  return lights;
}

/** Scaffolding drawn over a building being raised a level; returns progress 0..1. */
export function scaffolding(ctx: Ctx, b: Building, now: number) {
  const s = BUILDINGS[b.type].size, c = b.construction!;
  drawSprite(ctx, `scaffold_${s}`, b.x + s / 2, b.y + s / 2);
  return Math.min(1, Math.max(0, (now - c.startedAt) / (c.endsAt - c.startedAt)));
}

/** A tuft of marsh reeds, leaning with the wind (`lean` is a slope). */
export function drawReeds(ctx: Ctx, x: number, y: number, scale: number, lean: number) {
  ctx.save();
  ctx.translate(...P(x, y));
  ctx.transform(1, 0, lean, 1, 0, 0);
  drawSpriteAt(ctx, "reeds", 0, 0, scale, scene.season === "winter" ? "snowy" : undefined);
  ctx.restore();
}

/** A bandit camp round (x, y): tents and a black flag (one model), and the fire in the middle. */
export function drawCamp(ctx: Ctx, x: number, y: number, t: number, id: number) {
  drawSprite(ctx, "camp", x, y);
  const [fx, fy] = P(x, y, 3);
  if (!drawFx(ctx, "flame", fx, fy + 2, 30, t, id * 0.37)) halo(ctx, [fx, fy - 5], 12, 0.9);
}

export function progressBar(ctx: Ctx, [x, y]: Pt, p: number) {
  const w = 46;
  ctx.fillStyle = "rgba(20,13,6,0.8)";
  ctx.beginPath();
  ctx.roundRect(x - w / 2 - 3, y - 3, w + 6, 10, 5);
  ctx.fill();
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, "#f2b84b");
  g.addColorStop(1, "#ffe08a");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, Math.max(4, w * p), 4, 2);
  ctx.fill();
}

export function warnBadge(ctx: Ctx, [x, y]: Pt, t: number) {
  const yy = y + Math.sin(t / 300) * 2.5;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e5484d";
  ctx.beginPath();
  ctx.arc(x, yy, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "white";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("!", x, yy + 0.5);
}


/** A round bubble with an emoji, bobbing: a visitor at the Town Hall, wolves by a woodcutter. */
export function emojiBubble(ctx: Ctx, [x, y]: Pt, emoji: string, t: number, ring = "#a78bfa") {
  const yy = y + Math.sin(t / 380) * 2.5;
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 7, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.strokeStyle = ring;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, yy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.font = "13px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, x, yy + 1);
}

/** A placard on a pole over a striking workplace, swaying a little. */
export function strikeSign(ctx: Ctx, [x, y]: Pt, t: number) {
  const sway = Math.sin(t / 420) * 0.08;
  ctx.save();
  ctx.translate(x, y + 12);
  ctx.rotate(sway);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6b4a2b";
  ctx.fillRect(-1.2, -26, 2.4, 28);
  ctx.fillStyle = "#f4ead5";
  ctx.strokeStyle = "#b3261e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-17, -40, 34, 17, 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b3261e";
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("STRIKE", 0, -31);
  ctx.restore();
}

/**
 * Flames over a burning building, with smoke; a doused fire (a well in reach)
 * is small and gives off steam instead. `pts` are the flame bases in screen pixels.
 */
export function fireFx(ctx: Ctx, pts: Pt[], t: number, doused: boolean, seed: number) {
  const k = doused ? 0.55 : 1.4;
  // Smoke (or steam) first, behind the flames.
  for (let i = 0; i < 8; i++) {
    const p = ((t / (doused ? 1600 : 2400)) + i / 8 + seed) % 1;
    const [bx, by] = pts[i % pts.length];
    const r = (5 + p * 16) * k;
    ctx.fillStyle = doused ? `rgba(235,240,245,${0.55 * (1 - p)})` : `rgba(40,36,34,${0.62 * (1 - p)})`;
    ctx.beginPath();
    ctx.arc(bx + Math.sin(p * 5 + i) * 6 + p * 14, by - 18 - p * 60 * k, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The pack's painted flames once loaded: a bed of fire at the base and tall
  // flames on the roof; a doused fire is a few small ones.
  if (hasFx("flame")) {
    pts.forEach(([bx, by], i) => {
      const o = (seed * 7 + i * 0.37) % 1;
      if (!doused) drawFx(ctx, "ground", bx, by + 3, 22 * k * 0.7, t, o + 0.5, 0.95);
      drawFx(ctx, "flame", bx + (i % 2 ? 2 : -2), by + 2, (30 + (i % 3) * 6) * k * 0.8, t, o);
    });
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  pts.forEach(([bx, by], i) => {
    const f = 0.75 + 0.25 * Math.sin(t / 90 + i * 2.1 + seed * 7) + 0.1 * Math.sin(t / 37 + i);
    const h = (26 + (i % 3) * 7) * f * k, w = (8 + (i % 2) * 3) * k;
    const g = ctx.createRadialGradient(bx, by - h * 0.25, 1, bx, by - h * 0.35, h * 0.75);
    g.addColorStop(0, "rgba(255,245,180,0.95)");
    g.addColorStop(0.35, "rgba(255,170,50,0.85)");
    g.addColorStop(1, "rgba(220,60,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - w, by);
    ctx.quadraticCurveTo(bx - w * 0.9, by - h * 0.55, bx + Math.sin(t / 120 + i) * 3, by - h);
    ctx.quadraticCurveTo(bx + w * 0.9, by - h * 0.55, bx + w, by);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}
