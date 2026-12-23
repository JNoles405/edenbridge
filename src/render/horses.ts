// Horses: pulling carts, ridden about the roads, and in the midsummer race.
// The pictures are Blender models (scripts/props/edenbridge_places.py), baked
// heading +x and -y; the other two headings are those, mirrored. Purely
// visual: everything is worked out from the clock and the state.

import { isWay, MAP_SIZE, RACE_SHOW_MS, raceProgress, type Analysis, type GameState, type RaceResult } from "@/game";
import { doorTiles, roadPath } from "./carts";
import { P, hash, poly, type Ctx } from "./draw";
import { drawCharacter, VILLAGERS } from "./people";
import { drawSpriteAt } from "./sprites";

type Obj = { depth: number; draw: () => void };

/** Draw a baked heading: `key` without its _xp / _yn ending. */
export function drawHeading(ctx: Ctx, key: string, dx: number, dy: number, px: number, py: number) {
  const flip = dx < 0 || dy > 0;
  ctx.save();
  ctx.translate(px, py);
  if (flip) ctx.scale(-1, 1);
  drawSpriteAt(ctx, `${key}_${dx > 0 || dy > 0 ? "xp" : "yn"}`, 0, 0);
  ctx.restore();
}

/** A horse on the move, `kind` "horse" or "rider_<silk>". `beat` is the time between gallop frames. */
export function drawHorse(ctx: Ctx, kind: string, x: number, y: number, dx: number, dy: number, t: number, beat: number) {
  const [px, py] = P(x, y), up = Math.floor(t / beat) % 2;
  ctx.fillStyle = "rgba(20,30,20,0.22)";
  ctx.beginPath();
  ctx.ellipse(px, py + 1, 11, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawHeading(ctx, `${kind}_${up ? "a" : "b"}`, dx, dy, px, py - (up ? 1 : 0));
}

const cache = new Map<string, { key: GameState["buildings"]; rides: [number, number][][] }>();

/** One way per working stables (or tavern): from its door to the farthest road it can reach. */
function rides(s: GameState, a: Analysis, type: "stables" | "tavern" = "stables") {
  const had = cache.get(type);
  if (had?.key === s.buildings) return had.rides;
  const roadIds = new Set(s.buildings.filter((b) => isWay(b.type) && b.level > 0).map((b) => b.id));
  const isRoad = (x: number, y: number) => x >= 0 && y >= 0 && x < MAP_SIZE && y < MAP_SIZE && roadIds.has(a.occupancy[y * MAP_SIZE + x]);
  const out: [number, number][][] = [];
  for (const b of s.buildings) {
    if (b.type !== type || !a.reports.get(b.id)?.active) continue;
    const path = roadPath(doorTiles(b, isRoad), null, isRoad);
    if (path && path.length > 3) out.push(path);
  }
  cache.set(type, { key: s.buildings, rides: out });
  return out;
}

/** A place on a there-and-back ride, `d` tiles from the start, keeping to the right of the road. */
function along(path: [number, number][], d: number, side: number) {
  const len = path.length - 1;
  let u = ((d % (2 * len)) + 2 * len) % (2 * len);
  const back = u > len;
  if (back) u = 2 * len - u;
  const i = Math.min(len - 1, Math.floor(u)), f = u - i, [x0, y0] = path[i], [x1, y1] = path[i + 1];
  const way = back ? -1 : 1, dx = (x1 - x0) * way, dy = (y1 - y0) * way;
  return { x: x0 + (x1 - x0) * f + 0.5 - dy * side, y: y0 + (y1 - y0) * f + 0.5 + dx * side, dx, dy };
}

/** The jockey's colours: gold for the town, the rest for its three neighbours. */
export function silkOf(r: RaceResult, name: string) {
  const rivals = r.runners.filter((x) => !x.ours).map((x) => x.name).sort();
  const i = rivals.indexOf(name);
  return i < 0 ? "gold" : ["red", "blue", "green"][i % 3];
}

/** Riders on the roads: one from each stables by day, and the whole field just after the race. */
export function riderDraws(ctx: Ctx, s: GameState, a: Analysis, now: number, t: number, night: boolean, visible: (x: number, y: number) => boolean): Obj[] {
  const all = rides(s, a), out: Obj[] = [];
  if (!all.length) return out;
  const put = (kind: string, p: ReturnType<typeof along>, beat: number) => {
    if (visible(...P(p.x, p.y))) out.push({ depth: p.x + p.y + 0.04, draw: () => drawHorse(ctx, kind, p.x, p.y, p.dx, p.dy, t, beat) });
  };
  const race = s.lastRace;
  if (race && now >= race.at && now < race.at + RACE_SHOW_MS) {
    const path = all.reduce((x, y) => (y.length > x.length ? y : x));
    race.runners.forEach((r, i) => put(`rider_${silkOf(race, r.name)}`, along(path, (t / 1000) * 3.4 - i * 0.75, i % 2 ? 0.2 : -0.12), 130));
    return out;
  }
  if (!night && a.horses > 0) all.slice(0, 3).forEach((path, i) => put(`rider_${["green", "blue", "red"][i]}`, along(path, (t / 1000) * 1.5 + i * 7, 0.2), 190));
  // The town's own riders on patrol.
  if (!night) for (let i = 0; i < Math.min(3, Math.ceil((s.army?.ready.horse ?? 0) / 2)); i++) put("lancer", along(all[0], (t / 1000) * 1.2 + 14 + i * 0.95, -0.15), 210);
  return out;
}

/** Hired heroes walking the town, each with a golden ring at their feet. */
export function heroDraws(ctx: Ctx, s: GameState, a: Analysis, now: number, t: number, visible: (x: number, y: number) => boolean): Obj[] {
  const here = (s.heroes ?? []).filter((h) => h.until > now);
  if (!here.length) return [];
  const [path] = rides(s, a, "tavern"), out: Obj[] = [];
  if (!path) return out;
  here.forEach((h, i) => {
    const p = along(path, (t / 1000) * 0.55 + i * 3.3, 0.24), [px, py] = P(p.x, p.y);
    if (!visible(px, py)) return;
    out.push({ depth: p.x + p.y + 0.05, draw: () => {
      const beat = 0.75 + 0.25 * Math.sin(t / 400 + i);
      ctx.fillStyle = `rgba(255,196,60,${0.35 * beat})`;
      ctx.strokeStyle = `rgba(255,236,150,${beat})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py, 11, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // A head taller than the townsfolk.
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1.3, 1.3);
      drawCharacter(ctx, `hero_${h.id}`, "walk", p.dx, p.dy, t, 0, 0);
      ctx.restore();
    } });
  });
  return out;
}

const COURSE = 16;

/**
 * The race as a picture, for the stables panel: the camera runs beside the
 * field. `u` is how far through the show it is, 0..1.
 */
export function drawRace(ctx: Ctx, w: number, h: number, r: RaceResult, u: number, t: number) {
  const at = raceProgress(r, u).map((p) => p * COURSE);
  // Lanes in a fixed order, so a horse never jumps across the track.
  const order = [...r.runners].sort((a, b) => (a.name < b.name ? -1 : 1));
  const lead = Math.max(...at), tail = Math.min(...at);
  const cam = P((lead * 2 + tail) / 3, 0.7);
  const zoom = Math.min(2, h / 125);
  ctx.save();
  ctx.fillStyle = "#7fb04c";
  ctx.fillRect(0, 0, w, h);
  ctx.translate(w / 2, h / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam[0], -cam[1] + 6);
  const near = (x: number, pad = 0) => Math.abs(P(x, 1)[0] - cam[0]) < w / zoom / 2 + 70 + pad;
  const strip = (x0: number, x1: number, y0: number, y1: number, c: string) => poly(ctx, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], c);
  for (let x = -8; x < COURSE + 12; x += 2) strip(x, x + 1, -6, 9, "#79a947");
  strip(-8, COURSE + 12, -0.15, 2.55, "#c9a56b");
  strip(-8, COURSE + 12, 0, 2.4, "#d8b67c");
  // The finish: a chequered band across the sand.
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) strip(COURSE + j * 0.2, COURSE + (j + 1) * 0.2, i * 0.2, (i + 1) * 0.2, (i + j) % 2 ? "#ffffff" : "#2b2b2b");
  strip(-0.05, 0.05, 0, 2.4, "#ffffff");
  const objs: Obj[] = [];
  const sprite = (key: string, x: number, y: number) => objs.push({ depth: x + y, draw: () => { const [px, py] = P(x, y); drawSpriteAt(ctx, key, px, py); } });
  for (let x = -8; x < COURSE + 12; x++) {
    if (!near(x)) continue;
    sprite("fence_x", x + 0.5, -0.35);
    sprite("fence_x", x + 0.5, 2.75);
    if (hash(x, 3) > 0.35) objs.push({ depth: x - 0.9, draw: () => { drawCharacter(ctx, VILLAGERS[Math.floor(hash(x, 5) * 4)], "idle", 0, 1, t + x * 210, ...P(x + hash(x, 7), -0.9 - hash(x, 9) * 0.6)); } });
    if (x % 5 === 0) sprite(`tree_${x % 2 ? "b" : "a"}${((x % 4) + 4) % 4}`, x, -2.6);
  }
  sprite("banner", COURSE, -0.8);
  order.forEach((o, lane) => {
    const x = at[r.runners.indexOf(o)], y = 0.3 + lane * 0.6;
    objs.push({ depth: x + y, draw: () => drawHorse(ctx, `rider_${silkOf(r, o.name)}`, x, y, 1, 0, u >= 1 ? 0 : t + lane * 47, 120) });
  });
  objs.sort((a, b) => a.depth - b.depth);
  for (const o of objs) o.draw();
  ctx.restore();
}
