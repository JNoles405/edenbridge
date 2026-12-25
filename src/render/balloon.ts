// The balloon over the town (game/balloon.ts): where it drifts, the way a ride
// takes, and where the things to spot are hidden. Models by Blender
// (scripts/props/edenbridge_year.py); only the shadow and the ring are drawn here.

import { BUILDINGS, MAP_SIZE, RIDE_MS, SPY_IDS, balloonField, hash, type Analysis, type GameState, type SpyId, type TerrainMap } from "@/game";
import { P, type Ctx } from "./draw";
import { drawSprite, drawSpriteAt } from "./sprites";

export interface Spy { id: SpyId; x: number; y: number }
/** A ride under way: when it began (the wall clock), what is hidden and what has been spotted. */
export interface Ride { start: number; spies: Spy[]; found: SpyId[] }

const LOOP_MS = 8 * 60_000, HIGH = 150;

function middle(s: GameState) {
  const all = s.buildings.filter((b) => b.type !== "road" && b.type !== "wall"), n = Math.max(1, all.length);
  const cx = all.reduce((k, b) => k + b.x + BUILDINGS[b.type].size / 2, 0) / n, cy = all.reduce((k, b) => k + b.y + BUILDINGS[b.type].size / 2, 0) / n;
  const wide = Math.sqrt(all.reduce((k, b) => k + (b.x - cx) ** 2 + (b.y - cy) ** 2, 0) / n);
  return { cx, cy, wide: Math.max(5, Math.min(13, wide * 1.15)) };
}
let kept: { key: GameState["buildings"]; at: ReturnType<typeof middle> } | null = null;
const middleOf = (s: GameState) => { if (kept?.key !== s.buildings) kept = { key: s.buildings, at: middle(s) }; return kept.at; };

/** Once round over the town, a figure of eight: k from 0 to 1. */
function wayOver(s: GameState, k: number): [number, number] {
  const { cx, cy, wide } = middleOf(s), a = k * Math.PI * 2;
  return [cx + wide * Math.sin(a), cy + wide * 0.8 * Math.sin(2 * a)];
}
const field = (s: GameState): [number, number] | null => { const b = balloonField(s); return b ? [b.x + BUILDINGS.balloon.size / 2, b.y + BUILDINGS.balloon.size / 2] : null; };
const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** Where a ride is over the ground, in tiles: up from the field, round, and back to it. */
export function rideAt(s: GameState, r: Ride, now: number): [number, number] {
  const k = Math.max(0, Math.min(1, (now - r.start) / RIDE_MS)), home = field(s), [x, y] = wayOver(s, k), up = ease(k / 0.08) * ease((1 - k) / 0.08);
  return home ? [home[0] + (x - home[0]) * up, home[1] + (y - home[1]) * up] : [x, y];
}

/** Hide one of each on open grass that the ride passes, no two close together. */
export function hideSpies(s: GameState, a: Pick<Analysis, "occupancy">, terrain: TerrainMap): Spy[] {
  const n = s.balloon?.rides ?? 0, way = Array.from({ length: 40 }, (_, i) => wayOver(s, i / 40)), out: Spy[] = [], open: { x: number; y: number; r: number }[] = [];
  const solid = (x: number, y: number) => { const id = a.occupancy[y * MAP_SIZE + x], t = id ? s.buildings.find((b) => b.id === id)?.type : undefined; return !!t && t !== "road"; };
  for (let y = 2; y < MAP_SIZE - 3; y++) for (let x = 2; x < MAP_SIZE - 3; x++) {
    if (a.occupancy[y * MAP_SIZE + x] || terrain[y * MAP_SIZE + x] !== "grass") continue;
    // Never behind a roof: it has to be possible to see it.
    if (solid(x + 1, y) || solid(x, y + 1) || solid(x + 1, y + 1) || solid(x + 2, y + 2)) continue;
    if (way.some(([p, q]) => Math.hypot(p - x, q - y) < 5)) open.push({ x, y, r: hash(s.seed, n, x, y) });
  }
  open.sort((p, q) => p.r - q.r);
  for (const id of SPY_IDS) {
    const at = open.find((o) => out.every((v) => Math.hypot(v.x - o.x, v.y - o.y) >= 5)) ?? open.find((o) => out.every((v) => v.x !== o.x || v.y !== o.y));
    if (at) out.push({ id, x: at.x, y: at.y });
  }
  return out;
}

/** What was tapped: the nearest thing not yet spotted, within a fingertip of (x, y) in map pixels. */
export function spyAt(r: Ride, x: number, y: number, reach: number): SpyId | null {
  let best: SpyId | null = null, near = reach;
  for (const v of r.spies) {
    if (r.found.includes(v.id)) continue;
    const [px, py] = P(v.x + 0.5, v.y + 0.5), d = Math.hypot(px - x, py - 12 - y);
    if (d < near) { near = d; best = v.id; }
  }
  return best;
}

function shade(ctx: Ctx, x: number, y: number, size: number, alpha: number) {
  const [px, py] = P(x, y);
  ctx.fillStyle = `rgba(20,30,40,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(px, py, size, size * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function balloonDraws(ctx: Ctx, s: GameState, now: number, t: number, dark: number, ride: Ride | null, hidden: boolean) {
  const objs: { depth: number; draw: () => void }[] = [];
  if (ride) {
    for (const v of ride.spies) objs.push({ depth: v.x + v.y + 1, draw: () => {
      drawSprite(ctx, `spy_${v.id}`, v.x + 0.5, v.y + 0.5, 1.15);
      if (!ride.found.includes(v.id)) return;
      const [px, py] = P(v.x + 0.5, v.y + 0.5);
      ctx.strokeStyle = "#ffd54a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py - 12, 24 + Math.sin(t / 200) * 2, 0, Math.PI * 2);
      ctx.stroke();
    } });
    const [x, y] = rideAt(s, ride, now);
    objs.push({ depth: -1, draw: () => shade(ctx, x + 2.5, y + 0.5, 30, 0.2) });
    return objs;
  }
  const home = field(s);
  if (!home || hidden) return objs;
  // By day it drifts; at dusk it comes home, and spends the night on its field.
  const up = 1 - ease(dark), [wx, wy] = wayOver(s, (now % LOOP_MS) / LOOP_MS), x = home[0] + (wx - home[0]) * up, y = home[1] + (wy - home[1]) * up;
  const high = HIGH * up + (up ? Math.sin(t / 1400) * 4 * up : 0);
  if (up > 0.02) objs.push({ depth: x + y, draw: () => shade(ctx, x, y, 22, 0.22 * up) });
  objs.push({ depth: up > 0.02 ? 1e6 : home[0] + home[1] + 0.6, draw: () => { const [px, py] = P(x, y); drawSpriteAt(ctx, "balloon", px, py - high, 1.15); } });
  return objs;
}
