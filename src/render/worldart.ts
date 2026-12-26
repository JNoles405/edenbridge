// What stands on the world map, all of it baked sprites: the town's own trees
// and rocks, Blender-made mountains, hills and flowers, and towns put together
// from the same building models the player builds with (scripts/bake/models.json
// and scripts/props/edenbridge_map.py). Only waves, roads and shadows are drawn.

import { GUILD_WONDER_IDS, LOST_PLACES, TROOPS, type Force, biomeAt, worldHeight, type Place, type Resource, type Season } from "@/game";
import { spriteKey } from "./buildings";
import { LOADS } from "./carts";
import { drawHeading } from "./horses";
import { drawCharacter } from "./people";
import { drawRising, drawSpriteAt, hasSprite, spriteBox, type SpriteLook } from "./sprites";

type Ctx = CanvasRenderingContext2D;

const keys = (p: string, n: number) => Array.from({ length: n }, (_, i) => `${p}${i}`);
const PINES = [...keys("tree_a", 4), ...keys("tree_b", 4)], BROAD = keys("broad_", 8), FLOWERS = keys("map_flowers_", 3);
const ROCKS = ["rock_a0", "rock_b0", "rock_c1", "rock_e1"];
const HIGH = ["map_peak_0", "map_peak_1", "map_peak_3"], LOW = ["map_peak_4", "map_peak_2"], SNOWY = keys("map_snow_", 3), HILLS = keys("map_hill_", 3);
const SCENERY = [...PINES, ...BROAD, ...FLOWERS, ...ROCKS, ...HIGH, ...LOW, ...SNOWY, ...HILLS];
/** Every sprite the map can ask for (assets.test.ts checks they exist). */
export const WORLD_SPRITES = [
  ...SCENERY, ...[1, 2, 3].map((k) => `map_home_${k}`), ...keys("map_village_", 3), ...[1, 2, 3, 4].flatMap((k) => [`map_player_${k}`, `map_market_${k}`, `map_port_${k}`]), "map_hall", "map_gw_site", ...GUILD_WONDER_IDS.flatMap((w) => [1, 2, 3, 4].map((k) => `map_gw_${w}_${k}`)),
  ...["ruin", "tower", "shrine", "stones", "mine", "cave"].map((k) => `map_lost_${k}`), ...["site", "lumber", "mining", "fishing"].map((k) => `map_camp_${k}`), "map_band", "map_won", "lancer_a_xp", "lancer_a_yn", "lancer_b_xp", "lancer_b_yn", "ship_xp", "ship_yn", "rider_green_a_xp", "rider_green_a_yn",
];

let ready = false;
/** Whether all the scenery has loaded: a tile painted sooner would keep its gaps. */
export const sceneryReady = () => (ready ||= SCENERY.every(hasSprite));

function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
const pick = <T,>(list: T[], r: number) => list[Math.floor(r * list.length) % list.length];

/** A round patch kept free of scenery, where a town stands. */
export interface Clearing { x: number; y: number; r: number }
export interface Item { key: string; x: number; y: number; /** Sprite scale per pixel a world unit. */ s: number }

/** How far, in world units, a thing can reach from its foot: up, down and to a side. */
const REACH = { up: 17, down: 7, side: 11 };

/**
 * Everything standing in a box of the world, back to front. It is laid out on
 * jittered grids over the whole world, never per tile, so neighbouring tiles
 * agree about whatever crosses their edge.
 */
export function sceneryIn(x0: number, y0: number, x1: number, y1: number, clear: Clearing[] = []): Item[] {
  const out: Item[] = [];
  const [ax, ay, bx, by] = [x0 - REACH.side, y0 - REACH.down, x1 + REACH.side, y1 + REACH.up];
  const near = clear.filter((c) => c.x + c.r > ax && c.x - c.r < bx && c.y + c.r > ay && c.y - c.r < by);
  const grid = (cell: number, salt: number, put: (x: number, y: number, r: number, r2: number) => Item | null) => {
    for (let gy = Math.floor(ay / cell); gy <= Math.floor(by / cell); gy++)
      for (let gx = Math.floor(ax / cell); gx <= Math.floor(bx / cell); gx++) {
        const x = (gx + hash(gx * 97 + salt, gy * 89 + 3)) * cell, y = (gy + hash(gx * 31 + 5, gy * 37 + 7 + salt)) * cell;
        if (near.some((c) => Math.hypot(x - c.x, (y - c.y) * 1.4) < c.r + cell / 4)) continue;
        const it = put(x, y, hash(gx * 13 + salt, gy * 17 + 11), hash(gx * 53 + 1, gy * 59 + salt));
        if (it) out.push(it);
      }
  };
  // Trees, flowers and loose rocks.
  grid(3, 0, (x, y, r, r2) => {
    const b = biomeAt(x, y, 6);
    const tree = (pines: number): Item => (r2 < pines ? { key: pick(PINES, r * 7), x, y, s: 0.076 + r * 0.019 } : { key: pick(BROAD, r * 7), x, y, s: 0.07 + r * 0.018 });
    // Woods are mostly broadleaf in the lowlands and pine higher up.
    if (b === "forest") return r < 0.86 ? tree(worldHeight(x, y, 4) > 0.24 ? 0.75 : 0.35) : null;
    if (b === "grass") return r < 0.1 ? { ...tree(0.3), s: 0.078 } : null;
    if (b === "hills") return r < 0.16 ? { key: pick(PINES, r2), x, y, s: 0.078 } : r > 0.96 ? { key: pick(ROCKS, r2), x, y, s: 0.1 } : null;
    if (b === "mountain") return r < 0.12 ? { key: pick(ROCKS, r2), x, y, s: 0.12 } : null;
    if (b === "meadow") return r < 0.2 ? { key: pick(FLOWERS, r2), x, y, s: 0.11 } : r > 0.98 ? { key: pick(BROAD, r2), x, y, s: 0.078 } : null;
    return null;
  });
  // Ranges: the higher the ground, the bigger the peaks.
  grid(7.5, 401, (x, y, r, r2) => {
    const b = biomeAt(x, y, 6);
    if (b === "hills") return r < 0.42 ? { key: pick(HILLS, r2), x, y, s: 0.09 + r * 0.09 } : null;
    if (b !== "mountain" && b !== "snow") return null;
    const up = Math.min(1, Math.max(0, (worldHeight(x, y, 6) - 0.6) / 0.22));
    if (r > (b === "snow" ? 0.5 : 0.6 + up * 0.15)) return null;
    return { key: pick(b === "snow" ? SNOWY : up > 0.08 + r * 0.3 ? HIGH : LOW, r2), x, y, s: 0.105 + up * 0.055 + r * 0.03 };
  });
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

/** How a piece of scenery looks in a season, as in the town (effects.ts): undefined for its own colours, null to leave it out. */
function lookOf(it: Item, season: Season): SpriteLook | undefined | null {
  const { key } = it, broad = key.startsWith("broad");
  if (season === "winter") return key.startsWith("map_flowers") ? null : broad ? "bare" : key.startsWith("map_snow") ? undefined : "snowy";
  if (season === "autumn") return key.startsWith("map_flowers") ? null : broad ? "autumn" : undefined;
  return season === "spring" && broad && hash(Math.round(it.x * 9), Math.round(it.y * 9)) < 0.3 ? "blossom" : undefined;
}

/** Paint the scenery of a tile whose top left is world point (x0, y0), at `q` pixels a world unit. */
export function paintScenery(ctx: Ctx, x0: number, y0: number, w: number, q: number, clear: Clearing[], season: Season = "summer") {
  ctx.imageSmoothingQuality = "high";
  for (let gy = Math.floor(y0 / 5); gy <= Math.ceil((y0 + w) / 5); gy++)
    for (let gx = Math.floor(x0 / 5); gx <= Math.ceil((x0 + w) / 5); gx++) {
      const x = (gx + hash(gx * 41, gy * 43)) * 5, y = (gy + hash(gx * 47, gy * 61)) * 5;
      if (hash(gx * 7, gy * 5) < 0.16 && biomeAt(x, y, 6) === "sea") wave(ctx, (x - x0) * q, (y - y0) * q, q / 4);
    }
  for (const it of sceneryIn(x0, y0, x0 + w, y0 + w, clear)) {
    const look = lookOf(it, season);
    if (look === null) continue;
    const px = (it.x - x0) * q, py = (it.y - y0) * q, s = it.s * q, box = spriteBox(it.key);
    if (/^map_(peak|snow|hill)/.test(it.key)) {
      // Hills let some of the ground through, so they are as light or as shaded as the slope they stand on.
      ctx.globalAlpha = it.key.startsWith("map_hill") ? 0.62 : 1;
      drawRising(ctx, it.key, px, py, s, look);
      ctx.globalAlpha = 1;
      continue;
    }
    if (box && !it.key.startsWith("map_")) shadow(ctx, px + box.w * s * 0.12, py, box.w * s * 0.42);
    drawSpriteAt(ctx, it.key, px, py, s, look);
  }
}

function shadow(ctx: Ctx, x: number, y: number, r: number) {
  ctx.fillStyle = "rgba(24,40,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
}

function wave(ctx: Ctx, x: number, y: number, s: number) {
  ctx.strokeStyle = "rgba(255,255,255,0.3)";
  ctx.lineWidth = 0.9 * s;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 4 * s, y);
  ctx.quadraticCurveTo(x - 2 * s, y - 2 * s, x, y);
  ctx.quadraticCurveTo(x + 2 * s, y - 2 * s, x + 4 * s, y);
  ctx.stroke();
}

/** The picture of a town. The player's own has their Town Hall as it looks now; other players' grow with their residents. */
export function townSprite(p: Pick<Place, "kind" | "id" | "residents" | "hidden">, townhall: number): string {
  if (p.kind === "home") {
    const tier = /_([23])$/.exec(spriteKey({ id: 0, type: "townhall", level: townhall }) ?? "");
    return `map_home_${tier ? tier[1] : 1}`;
  }
  if (p.kind === "hall") return "map_hall";
  if (p.kind === "gwonder") return `map_gw_${p.id}`;
  if (p.kind === "lost") return `map_lost_${LOST_PLACES.find((l) => l.id === p.id)?.kind ?? "ruin"}`;
  if (p.kind === "outpost") return `map_camp_${p.hidden ? "site" : p.id}`;
  if (p.kind === "colony") return p.hidden ? "map_camp_site" : `map_colony_${p.id}`;
  if (p.kind === "isle") return "map_isle";
  if (p.kind === "port") return `map_port_${p.id}`;
  if (p.kind === "market") return `map_market_${p.id}`;
  if (p.kind === "neighbour") return `map_village_${Number(p.id) % 3}`;
  const n = p.residents ?? 0;
  return `map_player_${n < 25 ? 1 : n < 75 ? 2 : n < 150 ? 3 : 4}`;
}

/** World units a town takes up per pixel of its picture, when the map is close enough for it to be drawn to scale. */
export const TOWN_UNITS = 0.088;
/** A town's size on screen at a map scale: to scale, but never too small to see nor big enough to blur. */
export const townScale = (scale: number) => Math.max(0.32, Math.min(1, scale * TOWN_UNITS));

/** Lost places and camps are drawn a little smaller than towns. */
export const sizeOf = (p: Pick<Place, "kind">) => (p.kind === "lost" || p.kind === "outpost" ? 0.8 : 1);

export function clearingOf(p: Place, townhall: number): Clearing {
  const box = spriteBox(townSprite(p, townhall));
  return { x: p.x, y: p.y, r: ((box?.w ?? 100) / 2) * TOWN_UNITS * sizeOf(p) * (p.kind === "lost" ? 1.4 : 1) + 0.6 }; // a lost place shares its clearing with the band's tents
}

/** Soldiers on the road, a figure for each kind that came, facing the way they go on screen. `side` shifts them off the middle of it. */
export function drawColumn(ctx: Ctx, x: number, y: number, dx: number, dy: number, force: Force, s: number, t: number, side = 0) {
  const wx = dx >= 0 ? 1 : -1, wy = dy >= 0 ? 1 : -1, hx = wx === wy ? wx : 0, hy = wx === wy ? 0 : wy;
  const ranks = TROOPS.filter((k) => force[k] > 0).reverse().flatMap((k) => (force[k] > 5 ? [k, k] : [k]));
  const at = ranks.map((k, i) => ({ k, i, x: x + (wx * (((ranks.length - 1) / 2 - i) * 15) - wx * side) * s, y: y + (wy * (((ranks.length - 1) / 2 - i) * 7.5) + wy * side * 0.5) * s }));
  for (const r of at.sort((a, b) => a.y - b.y)) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.scale(s, s);
    if (r.k === "horse") { shadow(ctx, 0, 1, 10); drawHeading(ctx, `lancer_${Math.floor(t / 220 + r.i) % 2 ? "a" : "b"}`, hx, hy, 0, 0); }
    else drawCharacter(ctx, `soldier_${r.k}`, "walk", hx, hy, t + r.i * 170, 0, 0);
    ctx.restore();
  }
}

/** A horse-drawn wagon and its load, facing the way it goes on screen. */
export function drawWagon(ctx: Ctx, x: number, y: number, dx: number, dy: number, good: Resource, laden: boolean, s: number) {
  const wx = dx >= 0 ? 1 : -1, wy = dy >= 0 ? 1 : -1; // the road's way, as one of the four baked headings
  const horse = () => {
    ctx.save();
    ctx.translate(x + wx * 17 * s, y + wy * 8.5 * s);
    ctx.scale(s, s);
    shadow(ctx, 0, 1, 10);
    // Down right is the game's +x, down left its +y.
    drawHeading(ctx, "horse_a", wx === wy ? wx : 0, wx === wy ? 0 : wy, 0, 0);
    ctx.restore();
  };
  if (wy < 0) horse();
  shadow(ctx, x, y + 1, 10 * s);
  drawSpriteAt(ctx, `cart_${dx >= 0 ? (dy >= 0 ? "xp" : "yn") : dy >= 0 ? "yp" : "xn"}`, x, y, s);
  if (laden) drawSpriteAt(ctx, `load_${LOADS[good] ?? "crates"}`, x, y - 5 * s, s);
  if (wy > 0) horse();
}
