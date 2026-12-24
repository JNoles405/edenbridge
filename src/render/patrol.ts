// The night watch on its rounds. Each manned watch house sends its watchmen
// along the roads it covers, out and home again: one by day, all of them after
// dark, with lanterns. A thief who got away runs for the edge of town; one who
// was caught stands under guard by the watch house. Purely visual: positions
// come from the clock and the state.

import { isWay, MAP_SIZE, watchReach, type Analysis, type Building, type GameState } from "@/game";
import { doorTiles, roadPath } from "./carts";
import { P, type Ctx } from "./draw";
import { lantern } from "./effects";
import { drawCharacter } from "./people";

type Obj = { depth: number; draw: () => void };
type Tile = [number, number];
const SPEED = 0.6;
/** Watchmen shown for one house at most. */
const SHOWN = 3;
/** How long a thief is seen running, and how long a caught one is shown. */
const FLEE_MS = 45_000;
export const HELD_MS = 10 * 60_000;

let cache: { key: GameState["buildings"]; rounds: Map<number, Tile[][]>; road: (x: number, y: number) => boolean } | null = null;

function roundsOf(s: GameState, a: Analysis) {
  if (cache?.key === s.buildings) return cache;
  const ids = new Set(s.buildings.filter((b) => isWay(b.type) && b.level > 0).map((b) => b.id));
  const road = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && ids.has(a.occupancy[y * MAP_SIZE + x]);
  const rounds = new Map<number, Tile[][]>();
  for (const b of s.buildings) if (b.type === "watchhouse" && b.level >= 1) rounds.set(b.id, roundsFrom(b, road));
  return (cache = { key: s.buildings, rounds, road });
}

/** One round for each watchman: from the door to the farthest corner of a third of the streets, and back. */
export function roundsFrom(b: Building, road: (x: number, y: number) => boolean): Tile[][] {
  const door = doorTiles(b, road), r = watchReach(b.level), out: Tile[][] = [];
  if (!door.length) return out;
  const near = (x: number, y: number) => road(x, y) && x >= b.x - r && y >= b.y - r && x < b.x + 2 + r && y < b.y + 2 + r;
  const best: (Tile[] | null)[] = Array(SHOWN).fill(null);
  for (let y = b.y - r; y < b.y + 2 + r; y++) for (let x = b.x - r; x < b.x + 2 + r; x++) {
    if (!near(x, y)) continue;
    const k = Math.min(SHOWN - 1, Math.floor(((Math.atan2(y - b.y - 0.5, x - b.x - 0.5) + Math.PI) / (2 * Math.PI)) * SHOWN)), had = best[k];
    if (had && Math.abs(x - b.x) + Math.abs(y - b.y) <= Math.abs(had[had.length - 1][0] - b.x) + Math.abs(had[had.length - 1][1] - b.y)) continue;
    const way = roadPath(door, [[x, y]], near);
    if (way) best[k] = way;
  }
  for (const w of best) if (w && w.length > 1) out.push(w);
  return out;
}

/** Where someone is who has walked `d` tiles along `way`, turning back at each end. */
export function along(way: Tile[], d: number) {
  const n = way.length - 1, m = ((d % (2 * n)) + 2 * n) % (2 * n), back = m > n, u = back ? 2 * n - m : m, i = Math.min(n - 1, Math.floor(u)), f = u - i;
  const [ax, ay] = way[i], [bx, by] = way[i + 1], k = back ? -1 : 1;
  return { x: ax + (bx - ax) * f + 0.5, y: ay + (by - ay) * f + 0.5, dx: (bx - ax) * k, dy: (by - ay) * k };
}

export function patrolDraws(ctx: Ctx, s: GameState, a: Analysis, now: number, t: number, night: boolean, visible: (x: number, y: number) => boolean, lights: [number, number, number, number][]): Obj[] {
  const out: Obj[] = [], { rounds, road } = roundsOf(s, a);
  const person = (who: string, anim: "walk" | "idle", x: number, y: number, dx: number, dy: number, clock: number, lit = false) => {
    const [px, py] = P(x, y);
    if (!visible(px, py)) return;
    out.push({ depth: x + y + 0.02, draw: () => { if (drawCharacter(ctx, who, anim, dx, dy, clock, px, py) && lit) lantern(ctx, px + 4, py - 9, clock); } });
    if (lit) lights.push([x, y, 10, 34]);
  };
  for (const b of s.buildings) {
    const ways = rounds.get(b.id);
    if (!ways || b.construction || !(b.workers ?? 0)) continue;
    ways.slice(0, night ? Math.min(SHOWN, b.workers!) : 1).forEach((way, i) => {
      const at = along(way, (t / 1000) * SPEED + b.id * 3 + i * 7);
      person("soldier_spear", "walk", at.x, at.y, at.dx, at.dy, t + i * 900, night);
    });
  }
  const last = s.lastTheft, age = last ? now - last.at : Infinity;
  if (last && !last.caught && age >= 0 && age < FLEE_MS) {
    const from = s.buildings.find((b) => b.id === last.id), door = from ? doorTiles(from, road) : [];
    const way = door.length ? roadPath(door, null, road) : null, d = (age / 1000) * 1.5;
    if (way && way.length > 1 && d < way.length - 1) { const at = along(way, d); person("hero_rogue", "walk", at.x, at.y, at.dx, at.dy, t * 1.8); }
  }
  if (last?.caught && age >= 0 && age < HELD_MS) {
    const w = s.buildings.find((b) => b.type === "watchhouse" && b.level >= 1 && (b.workers ?? 0) > 0);
    if (w) { person("hero_rogue", "idle", w.x + 1.05, w.y + 2.12, 0, 1, t); person("soldier_spear", "idle", w.x + 1.5, w.y + 2.12, -1, 0, t + 700); }
  }
  return out;
}
