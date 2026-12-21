// Carts on the roads: the supply chains made visible. Each working producer
// sends a cart along the roads to the nearest building that uses what it makes
// (a woodcutter to the sawmill, a farm to the bakery), or to the warehouse or
// Town Hall if nothing does. The cart goes out laden and comes back empty.
// Purely visual: it reads the state and never changes it.

import { BUILDINGS, MAP_SIZE, RESOURCE_META, type Analysis, type Building, type GameState, type Resource } from "@/game";
import { P, box, line, type Ctx } from "./draw";

/** Tiles a second. */
const CART_SPEED = 0.9;
/** At most this many carts on the roads at once. */
const MAX_CARTS = 14;

export interface CartRoute { path: [number, number][]; res: Resource; seed: number }

let cache: { key: GameState["buildings"]; routes: CartRoute[] } | null = null;

/** Road tiles touching a building's footprint. */
function doorTiles(b: Building, isRoad: (x: number, y: number) => boolean) {
  const s = BUILDINGS[b.type].size, out: [number, number][] = [];
  for (let k = 0; k < s; k++)
    for (const [x, y] of [[b.x + k, b.y - 1], [b.x + k, b.y + s], [b.x - 1, b.y + k], [b.x + s, b.y + k]] as [number, number][])
      if (isRoad(x, y)) out.push([x, y]);
  return out;
}

/** Shortest road path from any of `from` to any of `to` (4-connected BFS). */
function roadPath(from: [number, number][], to: [number, number][], isRoad: (x: number, y: number) => boolean): [number, number][] | null {
  const n = MAP_SIZE, prev = new Int32Array(n * n).fill(-2), goal = new Set(to.map(([x, y]) => y * n + x));
  const q: number[] = [];
  for (const [x, y] of from) { const k = y * n + x; if (prev[k] === -2) { prev[k] = -1; q.push(k); } }
  for (let h = 0; h < q.length; h++) {
    const k = q[h];
    if (goal.has(k)) {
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
  const roadIds = new Set(state.buildings.filter((b) => b.type === "road" && b.level > 0).map((b) => b.id));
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

/** Where a cart is at time `t`: tile coordinates (fractional), and whether it is laden. */
export function cartAt(r: CartRoute, t: number) {
  const len = r.path.length - 1;
  // Out and back, with a short stop at each end.
  const cycle = 2 * len / CART_SPEED + 4;
  let u = ((t / 1000 + r.seed * 3.7) % cycle + cycle) % cycle;
  const legT = len / CART_SPEED;
  let laden = true;
  if (u < 2) u = 0;
  else if (u < 2 + legT) u = (u - 2) * CART_SPEED;
  else if (u < 4 + legT) u = len;
  else { laden = false; u = len - (u - 4 - legT) * CART_SPEED; }
  const i = Math.min(len - 1, Math.floor(u)), f = u - i;
  const [x0, y0] = r.path[i], [x1, y1] = r.path[i + 1];
  return { x: x0 + (x1 - x0) * f + 0.5, y: y0 + (y1 - y0) * f + 0.5, laden, dx: x1 - x0, dy: y1 - y0 };
}

/** A little two-wheeled handcart, its load in the colour of the goods. */
export function drawCart(ctx: Ctx, r: CartRoute, t: number) {
  const c = cartAt(r, t);
  const alongX = c.dx !== 0;
  const hw = alongX ? 0.2 : 0.12, hd = alongX ? 0.12 : 0.2;
  const x0 = c.x - hw, x1 = c.x + hw, y0 = c.y - hd, y1 = c.y + hd;
  box(ctx, x0, y0, x1, y1, 4, "#7a5230", 3);
  if (c.laden) box(ctx, x0 + 0.03, y0 + 0.03, x1 - 0.03, y1 - 0.03, 4, RESOURCE_META[r.res].color, 7);
  // Wheels on the near side, and a handle trailing behind.
  for (const k of [-1, 1]) {
    const [wx, wy] = alongX ? P(c.x + k * 0.1, y1, 3) : P(x1, c.y + k * 0.1, 3);
    ctx.fillStyle = "#3b2a1c";
    ctx.beginPath();
    ctx.ellipse(wx, wy, 2.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const back = alongX ? P(c.x - Math.sign(c.dx) * (hw + 0.18), c.y, 6) : P(c.x, c.y - Math.sign(c.dy) * (hd + 0.18), 6);
  const edge = alongX ? P(c.x - Math.sign(c.dx) * hw, c.y, 6) : P(c.x, c.y - Math.sign(c.dy) * hd, 6);
  line(ctx, edge, back, "#5a3d24", 1.4);
}
