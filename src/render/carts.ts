// Carts on the roads: the supply chains made visible. Each working producer
// sends a cart along the roads to the nearest building that uses what it makes
// (a woodcutter to the sawmill, a farm to the bakery), or to the warehouse or
// Town Hall if nothing does. The cart goes out laden and comes back empty.
// Purely visual: it reads the state and never changes it.

import { isWay, BUILDINGS, MAP_SIZE, type Analysis, type Building, type GameState, type Resource } from "@/game";
import { P, type Ctx } from "./draw";
import { drawSpriteAt } from "./sprites";

/** Tiles a second. */
const CART_SPEED = 0.9;
/** At most this many carts on the roads at once. */
const MAX_CARTS = 14;

export interface CartRoute { path: [number, number][]; res: Resource; seed: number }

let cache: { key: GameState["buildings"]; routes: CartRoute[] } | null = null;

/** Road tiles touching a building's footprint. */
export function doorTiles(b: Building, isRoad: (x: number, y: number) => boolean) {
  const s = BUILDINGS[b.type].size, out: [number, number][] = [];
  for (let k = 0; k < s; k++)
    for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + s], [b.x - 1, b.y + k], [b.x + s, b.y + k]] as [number, number][])
      if (isRoad(x, y)) out.push([x, y]);
  return out;
}

/** Shortest road path from any of `from` to any of `to`, or to the farthest road reached when `to` is null (4-connected BFS). */
export function roadPath(from: [number, number][], to: [number, number][] | null, isRoad: (x: number, y: number) => boolean): [number, number][] | null {
  const n = MAP_SIZE, prev = new Int32Array(n * n).fill(-2), goal = new Set((to ?? []).map(([x, y]) => y * n + x));
  const q: number[] = [];
  /** Whether the search can still go on from tile `k`. */
  const grows = (k: number) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const x = k % n + dx, y = Math.floor(k / n) + dy;
    return isRoad(x, y) && prev[y * n + x] === -2;
  });
  for (const [x, y] of from) { const k = y * n + x; if (prev[k] === -2) { prev[k] = -1; q.push(k); } }
  for (let h = 0; h < q.length; h++) {
    const k = q[h];
    if (goal.has(k) || (!to && h === q.length - 1 && !grows(k))) {
      const path: [number, number][] = [];
      for (let c = k; c !== -1; c = prev[c]) path.push([c % n, Math.floor(c / n)]);
      return path.reverse();
    }
    const x = k % n, y = (k - x) / n;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = ny * n + nx;
      if (isRoad(nx, ny) && prev[j] === -2) { prev[j] = k; q.push(j); }
    }
  }
  return null;
}

/** The routes the carts run, recomputed only when the buildings change. */
export function cartRoutes(state: GameState, a: Analysis): CartRoute[] {
  if (cache?.key === state.buildings) return cache.routes;
  const roadIds = new Set(state.buildings.filter((b) => isWay(b.type) && b.level > 0).map((b) => b.id));
  const isRoad = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && roadIds.has(a.occupancy[y * MAP_SIZE + x]);
  const working = state.buildings.filter((b) => b.level >= 1 && a.reports.get(b.id)?.active && a.reports.get(b.id)?.connected);
  const stores = working.filter((b) => b.type === "warehouse" || b.type === "townhall");
  const routes: CartRoute[] = [];
  for (const p of working) {
    const made = (Object.keys(BUILDINGS[p.type].produces ?? {}) as Resource[]).find((r) => r !== "coins");
    if (!made || BUILDINGS[p.type].residents) continue;
    const users = working.filter((c) => c !== p && !BUILDINGS[c.type].residents && (BUILDINGS[c.type].consumes?.[made] ?? 0) > 0);
    const targets = users.length ? users : stores;
    const from = doorTiles(p, isRoad);
    if (!from.length) continue;
    let best: [number, number][] | null = null;
    for (const c of targets) {
      const path = roadPath(from, doorTiles(c, isRoad), isRoad);
      if (path && path.length >= 2 && (!best || path.length < best.length)) best = path;
    }
    if (best) routes.push({ path: best, res: made, seed: p.id });
  }
  routes.sort((x, y) => x.path.length - y.path.length);
  cache = { key: state.buildings, routes: routes.slice(0, MAX_CARTS) };
  return cache.routes;
}

/** How much faster a horse draws a cart than a man. */
const HORSE_PACE = 1.6;

/** Where a cart is at time `t`: tile coordinates (fractional), and whether it is laden. */
export function cartAt(r: CartRoute, t: number, horse = false) {
  const speed = CART_SPEED * (horse ? HORSE_PACE : 1);
  const len = r.path.length - 1;
  // Out and back, with a short stop at each end.
  const cycle = 2 * len / speed + 4;
  let u = ((t / 1000 + r.seed * 3.7) % cycle + cycle) % cycle;
  const legT = len / speed;
  let laden = true;
  if (u < 2) u = 0;
  else if (u < 2 + legT) u = (u - 2) * speed;
  else if (u < 4 + legT) u = len;
  else { laden = false; u = len - (u - 4 - legT) * speed; }
  const i = Math.min(len - 1, Math.floor(u)), f = u - i;
  const [x0, y0] = r.path[i], [x1, y1] = r.path[i + 1];
  return { x: x0 + (x1 - x0) * f + 0.5, y: y0 + (y1 - y0) * f + 0.5, laden, dx: x1 - x0, dy: y1 - y0 };
}

/** How each good rides in the cart; anything else goes in crates. */
export const LOADS: Partial<Record<Resource, string>> = {
  wood: "logs", planks: "logs", stone: "stone", iron: "stone", grain: "sacks", wool: "sacks", hops: "sacks", bread: "sacks", ale: "barrels", honey: "barrels", fish: "barrels", cheese: "barrels",
};

/** A little two-wheeled handcart, and its load on the way out. */
export function drawCart(ctx: Ctx, r: CartRoute, t: number, horse = false) {
  const c = cartAt(r, t, horse);
  const [px, py] = P(c.x, c.y);
  ctx.fillStyle = "rgba(20,30,20,0.2)";
  ctx.beginPath();
  ctx.ellipse(px, py + 1, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Coming back it faces the other way.
  const way = c.laden ? 1 : -1, dx = c.dx * way, dy = c.dy * way;
  drawSpriteAt(ctx, `cart_${dx > 0 ? "xp" : dx < 0 ? "xn" : dy > 0 ? "yp" : "yn"}`, px, py);
  if (c.laden) drawSpriteAt(ctx, `load_${LOADS[r.res] ?? "crates"}`, px, py - 5);
}
