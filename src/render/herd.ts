// The grazing animals: cows by the dairies and farms, sheep by the sheep farms, horses by
// the stables. Each keeps to its own few tiles of open grass, eats for a while,
// then walks on to the next tile. Blender models (scripts/props/edenbridge_herd.py).
// Purely visual: where each one is follows from the clock and the town.

import { BUILDINGS, MAP_SIZE, STOCK, herdOf, levelScale, roomOf, stockOf, youngOf, type Analysis, type Building, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawHeading } from "./horses";

type Obj = { depth: number; draw: () => void };
type Tile = [number, number];
type Kind = "cow" | "sheep" | "horse";
export type Beast = { kind: Kind; look: string; young?: boolean; seed: number; run: Tile[]; ox: number; oy: number };

/** How many a full farm of the kind puts out to grass. The farm's own cow and the horses are not part of the town's herds. */
const KEEPS: Record<string, { kind: Kind; n: number }> = { farm: { kind: "cow", n: 1 }, dairy: { kind: "cow", n: 3 }, sheepfarm: { kind: "sheep", n: 3 }, stables: { kind: "horse", n: 2 } };
/** Calves and lambs are this much of a grown animal, and so are their steps (BABY in scripts/props/edenbridge_trades.py). */
const BABY = 0.62;
/** Tiles covered by one full round of steps: 4 x REACH in the model script, or the feet slide. */
const STRIDE: Record<Kind, number> = { cow: 0.22, sheep: 0.14, horse: 0.32 };
/** Tiles a second. */
const PACE: Record<Kind, number> = { cow: 0.2, sheep: 0.18, horse: 0.3 };
/** The longest run of tiles one animal has, and how far from its building it may go. */
const RUN = 5, ROAM = 2;
export const HERD_SPRITES = ["cow", "sheep", "bay", "white", "calf", "lamb"].flatMap((k) => ["a", "b", "u", "s"].flatMap((p) => ["xp", "yn"].map((d) => `herd_${k}_${p}_${d}`)));

const roomHere = (b: Building) => Math.round(STOCK[stockOf(b.type)!].room * levelScale(b.level));
/** The animals one farm keeps, of the whole town's herd. */
export function penCount(s: GameState, b: Building) {
  const k = stockOf(b.type)!, room = roomOf(s, k);
  return room ? Math.round((herdOf(s, k) / room) * roomHere(b)) : 0;
}

let kept: { key: GameState["buildings"]; stock: string; terrain: TerrainMap; list: Beast[] } | null = null;

/** Every grazing animal and the tiles it has to itself. One with no open grass beside its building stays indoors. */
export function herd(s: GameState, a: Analysis, terrain: TerrainMap): Beast[] {
  const stock = [herdOf(s, "cow"), herdOf(s, "sheep"), youngOf(s, "cow", s.time), youngOf(s, "sheep", s.time)].join();
  if (kept?.key === s.buildings && kept.terrain === terrain && kept.stock === stock) return kept.list;
  const list: Beast[] = [], claimed = new Set<number>(), young = { cow: youngOf(s, "cow", s.time), sheep: youngOf(s, "sheep", s.time) };
  for (const b of s.buildings) {
    const keep = KEEPS[b.type];
    if (!keep || b.level < 1) continue;
    const size = BUILDINGS[b.type].size;
    const away = (x: number, y: number) => Math.max(b.x - x, x - (b.x + size - 1), b.y - y, y - (b.y + size - 1));
    const open = (x: number, y: number) => {
      const i = y * MAP_SIZE + x;
      return x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && !a.occupancy[i] && terrain[i] === "grass" && !claimed.has(i) && away(x, y) <= ROAM;
    };
    // A thin herd leaves the grass emptier; a year's calves and lambs go out with the grown ones, two to a farm.
    const k = stockOf(b.type), share = k ? herdOf(s, k) / Math.max(1, roomOf(s, k)) : 1, grown = Math.ceil(keep.n * share), small = k ? Math.min(2, young[k]) : 0;
    if (k) young[k] -= small;
    for (let n = 0; n < grown + small; n++) {
      const seed = b.id * 7 + n;
      // Start against the building, sooner in front of it than hidden behind.
      let start: Tile | null = null, best = -Infinity;
      for (let y = b.y - 1; y <= b.y + size; y++) for (let x = b.x - 1; x <= b.x + size; x++) {
        if (away(x, y) !== 1 || !open(x, y)) continue;
        const score = hash(seed + x * 31, y) + (x - b.x + y - b.y) / (size * 2);
        if (score > best) { best = score; start = [x, y]; }
      }
      if (!start) break;
      const run: Tile[] = [start];
      claimed.add(start[1] * MAP_SIZE + start[0]);
      while (run.length < RUN) {
        const [x, y] = run[run.length - 1];
        const next = ([[1, 0], [0, 1], [-1, 0], [0, -1]] as const).map(([dx, dy]): Tile => [x + dx, y + dy]).filter(([u, v]) => open(u, v));
        if (!next.length) break;
        const go = next[Math.floor(hash(seed, run.length + 40) * next.length)];
        claimed.add(go[1] * MAP_SIZE + go[0]);
        run.push(go);
      }
      // One place within the tile for the whole run, so every leg is straight along the grid.
      list.push({ kind: keep.kind, look: keep.kind === "horse" ? (n % 2 ? "white" : "bay") : n >= grown ? (keep.kind === "cow" ? "calf" : "lamb") : keep.kind, ...(n >= grown ? { young: true } : {}), seed, run, ox: 0.44 + hash(seed, 21) * 0.12, oy: 0.44 + hash(seed, 22) * 0.12 });
    }
  }
  kept = { key: s.buildings, stock, terrain, list };
  return list;
}

const LOOK_UP = 2.2, TURN = 1.4;

/** Where an animal is at `seconds`, which way it faces and its pose: up its run and back, with a meal at each tile. */
export function beastAt(b: Beast, seconds: number): { x: number; y: number; dx: number; dy: number; pose: "a" | "b" | "u" | "s" } {
  const { run, seed } = b, legs = 2 * (run.length - 1), walk = 1 / PACE[b.kind];
  const [hx, hy] = run[0];
  if (!legs) {
    const u = (seconds + hash(seed, 5) * 40) % 17, side = hash(seed, 6) < 0.5;
    return { x: hx + b.ox, y: hy + b.oy, dx: side ? 1 : 0, dy: side ? 0 : -1, pose: u < 4 ? "u" : "s" };
  }
  const node = (k: number) => run[k < run.length ? k : legs - k];
  const meal = (k: number) => 9 + hash(seed, k + 60) * 14;
  let round = legs * walk;
  for (let k = 0; k < legs; k++) round += meal(k);
  let u = (seconds + hash(seed, 7) * round) % round;
  for (let k = 0; ; k = (k + 1) % legs) {
    const [x, y] = node(k), [nx, ny] = node((k + 1) % legs), [px, py] = node((k + legs - 1) % legs), rest = meal(k);
    if (u < rest) {
      // It arrives, looks about, eats, then lifts its head and turns before setting off.
      const turned = u > rest - TURN;
      return { x: x + b.ox, y: y + b.oy, dx: turned ? nx - x : x - px, dy: turned ? ny - y : y - py, pose: u < LOOK_UP || turned ? "u" : "s" };
    }
    u -= rest;
    if (u < walk) {
      const f = u / walk;
      return { x: x + (nx - x) * f + b.ox, y: y + (ny - y) * f + b.oy, dx: nx - x, dy: ny - y, pose: (["u", "a", "u", "b"] as const)[Math.floor((f / (STRIDE[b.kind] * (b.young ? BABY : 1))) * 4) % 4] };
    }
    u -= walk;
  }
}

const SHADOW: Record<Kind, number> = { cow: 10, sheep: 7, horse: 11 };

/** The animals in view, for the depth sort. A run with something set up on it (`busy`: fair stalls, a camp) is kept indoors. */
export function herdDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, t: number, visible: (x: number, y: number) => boolean, busy: (x: number, y: number) => boolean): Obj[] {
  const out: Obj[] = [];
  for (const b of herd(s, a, terrain)) {
    const { x, y, dx, dy, pose } = beastAt(b, t / 1000), [px, py] = P(x, y);
    if (!visible(px, py) || b.run.some(([u, v]) => busy(u, v))) continue;
    out.push({ depth: x + y, draw: () => {
      ctx.fillStyle = "rgba(20,30,20,0.2)";
      ctx.beginPath();
      const r = SHADOW[b.kind] * (b.young ? BABY : 1);
      ctx.ellipse(px, py + 0.5, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      drawHeading(ctx, `herd_${b.look}_${pose}`, dx, dy, px, py);
    } });
  }
  return out;
}
