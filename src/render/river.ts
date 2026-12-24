// Bridges over the river and the barges that pass under them. Both are drawn
// with the ground, barges first: everything that stands up on land is drawn
// later, and a bridge's deck has to cover a barge going under it. The pictures
// are Blender models (scripts/props/edenbridge_life.py). Nothing is stored:
// where a barge is follows from the landings and the clock.

import { BUILDINGS, LANDING_RADIUS, packetLanding, HAULED, MAP_SIZE, gap, spanAlongX, terrainAt, type Analysis, type Building, type GameState, type Resource, type TerrainMap } from "@/game";
import { LOADS } from "./carts";
import { P, type Ctx } from "./draw";
import { drawHeading } from "./horses";
import { riverLine } from "./life";
import type { ShipView } from "./ships";
import { drawSprite, drawSpriteAt } from "./sprites";

/** The river's middle at any y, evened out over three rows so nothing jerks at its steps. Null off the river. */
export function riverMid(terrain: TerrainMap, y: number): number | null {
  const line = riverLine(terrain), at = (k: number) => line[Math.max(0, Math.min(MAP_SIZE - 1, k))];
  const soft = (k: number) => {
    const near = [at(k - 1), at(k), at(k + 1)].filter((v): v is number => v !== null);
    return near.length ? near.reduce((a, b) => a + b, 0) / near.length : null;
  };
  const k = Math.floor(y - 0.5), f = y - 0.5 - k, a = soft(k), b = soft(k + 1);
  return a === null || b === null ? a ?? b : a * (1 - f) + b * f;
}

/** Bridge tiles, each turned to carry its road on; the span over a passing ship stands open. */
export function drawBridges(ctx: Ctx, spans: { x: number; y: number }[], ways: Set<number>, terrain: TerrainMap, ship: ShipView | null, winter: boolean, visible: (x: number, y: number) => boolean) {
  const way = (x: number, y: number) => ways.has(y * MAP_SIZE + x);
  const land = (x: number, y: number) => { const t = terrainAt(terrain, x, y); return t !== undefined && t !== "water"; };
  for (const { x, y } of [...spans].sort((a, b) => a.x + a.y - b.x - b.y)) {
    if (!visible(...P(x + 0.5, y + 0.5))) continue;
    const open = ship && !ship.moored && Math.abs(ship.y - y - 0.5) < 2.4 && Math.abs(ship.x - x - 0.5) < 0.95;
    drawSprite(ctx, `bridge${open ? "_up" : ""}_${spanAlongX(way, land, x, y) ? "x" : "y"}`, x + 0.5, y + 0.5, 1, winter && !open ? "roofsnow" : undefined);
  }
}

const SPEED = 0.42, STOP = 7; // tiles a second, and seconds tied up at each end

interface Run { from: number; to: number; side: number; back: number; load: string; seed: number }
let cache: { key: GameState["buildings"]; terrain: TerrainMap; runs: Run[] } | null = null;

/** One barge for each two landings next along the river (up to three), laden with what is made nearby. */
function bargeRuns(s: GameState, a: Analysis, terrain: TerrainMap): Run[] {
  if (cache?.key === s.buildings && cache.terrain === terrain) return cache.runs;
  const half = BUILDINGS.landing.size / 2;
  const stops = s.buildings.filter((b) => b.type === "landing" && a.reports.get(b.id)?.active && a.reports.get(b.id)!.staffed > 0).sort((p, q) => p.y - q.y);
  const side = (b: Building) => Math.sign(b.x + half - (riverMid(terrain, b.y + half) ?? b.x));
  const runs: Run[] = [];
  for (let i = 0; i + 1 < stops.length && runs.length < 3; i++) {
    const [p, q] = [stops[i], stops[i + 1]];
    if (q.y - p.y < 3) continue;
    const near = s.buildings.find((b) => HAULED.includes(b.type) && a.reports.get(b.id)?.active && (gap(b, p) < LANDING_RADIUS || gap(b, q) < LANDING_RADIUS));
    const made = near && (Object.keys(BUILDINGS[near.type].produces ?? {}) as Resource[]).find((r) => r !== "coins");
    runs.push({ from: p.y + half, to: q.y + half, side: side(p), back: side(q), load: (made && LOADS[made]) ?? "crates", seed: p.id });
  }
  cache = { key: s.buildings, terrain, runs };
  return runs;
}

/** Where a barge is `t` ms in: it ties up at one landing, goes down to the other, and comes back light. */
export function bargeAt(r: Pick<Run, "from" | "to" | "side" | "back" | "seed">, terrain: TerrainMap, t: number) {
  const leg = (r.to - r.from) / SPEED, u = (t / 1000 + r.seed * 11) % (2 * (leg + STOP));
  const down = u < leg + STOP, k = Math.max(0, Math.min(1, ((down ? u : u - leg - STOP) - STOP) / leg));
  const e = k * k * (3 - 2 * k), y = down ? r.from + (r.to - r.from) * e : r.to - (r.to - r.from) * e;
  const mid = riverMid(terrain, y);
  if (mid === null) return null;
  // It keeps to its own side of the river under way, and lies in to the landing at each end.
  const lie = (d: number) => Math.max(0, 1 - d / 2.5), a = lie(y - r.from), b = lie(r.to - y), lane = down ? -0.45 : 0.45;
  return { x: mid + lane * (1 - a) * (1 - b) + 0.75 * (r.side * a + r.back * b), y, down, moving: k > 0 && k < 1 };
}

/** Time the packet barge takes to sail out of sight, or in. */
const PACKET_SAIL = 40_000;
export interface PacketView { x: number; y: number; way: 1 | -1; moored: boolean; alpha: number; sprite: string; /** The bank its landing is on. */ side: number }

/** The packet barge (game/packet.ts), or null while it is away: tied up at its landing, off down the river, or coming home up it. */
export function packetAt(s: GameState, a: Analysis, terrain: TerrainMap, now: number): PacketView | null {
  const p = s.packet, at = p && packetLanding(s, a);
  if (!p || !at) return null;
  const rows = riverLine(terrain).flatMap((x, y) => (x === null ? [] : [y])), end = rows[rows.length - 1];
  const half = BUILDINGS.landing.size / 2, berth = Math.min(end - 1, at.y + half), full = p.crates.filter((c) => c.full).length;
  const mid = riverMid(terrain, berth);
  if (mid === null || end - berth < 1) return null;
  let y = berth, moored = true, way: 1 | -1 = 1, alpha = 1;
  if (now > p.leavesAt && now < p.backAt) {
    const out = (now - p.leavesAt) / PACKET_SAIL, back = (p.backAt - now) / PACKET_SAIL;
    if (out >= 1 && back >= 1) return null;
    const u = Math.min(out, back);
    y = berth + (end - berth) * u * u;
    moored = false;
    way = out < 1 ? 1 : -1;
    alpha = Math.min(1, (1 - u) * 10);
  }
  // It lies in to the landing's bank, and sails in the middle of the river.
  const near = Math.max(0, 1 - (y - berth) / 2.5), side = Math.sign(at.x + half - (riverMid(terrain, at.y + half) ?? at.x));
  return { x: (riverMid(terrain, y) ?? mid) + side * 0.75 * near, y, way, moored, alpha, side, sprite: now >= p.backAt || way < 0 ? (full ? "packet_home" : "packet_0") : `packet_${full}` };
}

export function drawPacket(ctx: Ctx, v: PacketView, t: number, frozen: boolean) {
  const [px, py] = P(v.x, v.y), bob = frozen ? 0 : Math.sin(t / 800) * (v.moored ? 0.5 : 0.9);
  ctx.save();
  ctx.globalAlpha *= v.alpha;
  if (!v.moored) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 1.2;
    for (const w of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(...P(v.x + w * 0.24, v.y + v.way * 0.7));
      ctx.quadraticCurveTo(...P(v.x + w * 0.36, v.y - v.way * 0.7), ...P(v.x + w * (0.62 + 0.06 * Math.sin(t / 300)), v.y - v.way * 2));
      ctx.stroke();
    }
  }
  drawHeading(ctx, v.sprite, 0, v.way, px, py + bob);
  ctx.restore();
}

export function drawBarges(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, t: number, visible: (x: number, y: number) => boolean, packet: PacketView | null = null) {
  for (const r of bargeRuns(s, a, terrain)) {
    const b = bargeAt(r, terrain, t);
    if (!b) continue;
    // Working barges keep out of the packet's way, on the far side of it, and lie outside it at the wharf.
    if (packet) { const near = Math.max(0, 1 - Math.abs(b.y - packet.y) / 3); b.x += (packet.moored ? -packet.side : b.x > packet.x + 0.05 ? 1 : -1) * 0.75 * near * near * (3 - 2 * near); }
    const [px, py] = P(b.x, b.y);
    if (!visible(px, py)) continue;
    const bob = Math.sin(t / 700 + r.seed) * 0.6, way = b.down ? 1 : -1;
    if (b.moving) {
      ctx.strokeStyle = "rgba(255,255,255,0.38)";
      ctx.lineWidth = 1.1;
      for (const w of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(...P(b.x + w * 0.2, b.y + way * 0.5));
        ctx.quadraticCurveTo(...P(b.x + w * 0.3, b.y - way * 0.5), ...P(b.x + w * (0.5 + 0.05 * Math.sin(t / 300)), b.y - way * 1.5));
        ctx.stroke();
      }
    }
    drawHeading(ctx, "barge", 0, way, px, py + bob);
    // The hold is forward of the cabin; it goes down full and comes back empty.
    if (b.down) for (const o of [-0.02, 0.3]) {
      const [lx, ly] = P(b.x, b.y + o);
      drawSpriteAt(ctx, `load_${r.load}`, lx, ly + bob - 4, 0.8);
    }
  }
}
