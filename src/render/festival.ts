// The festival you planned, set out on the open ground by the Town Hall: a food
// stall, the musicians and the game (Blender models, scripts/props/edenbridge_life.py),
// and townsfolk who gather as the square fills. Who stands where follows from the
// clock and the plan; nothing is stored.

import { BUILDINGS, FEST_FILL_MS, MAP_SIZE, festivalCrowd, festivalOn, type Analysis, type FestPart, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { VILLAGERS, drawCharacter } from "./people";
import { drawSprite } from "./sprites";

type Obj = { depth: number; draw: () => void };
type Spot = { part: FestPart; x: number; y: number };
/** People drawn when the square is full, in a town of any size. */
const CROWD_MAX = 36;
const WALK_IN_S = 5;

let laid: { key: GameState["buildings"]; terrain: TerrainMap; spots: Spot[] } | null = null;

/**
 * Three tiles on one open green near the Town Hall, each with grass or road in
 * front of it, at least three tiles apart so each has its own crowd. A crowded
 * town gets what room there is.
 */
export function festivalSpots(s: GameState, a: Analysis, terrain: TerrainMap): Spot[] {
  if (laid?.key === s.buildings && laid.terrain === terrain) return laid.spots;
  const roads = new Set(s.buildings.filter((b) => b.type === "road").map((b) => b.id));
  const hall = s.buildings.find((b) => b.type === "townhall");
  const spots: Spot[] = [];
  if (hall) {
    const cx = hall.x + BUILDINGS.townhall.size / 2, cy = hall.y + BUILDINGS.townhall.size / 2;
    const at = (x: number, y: number) => (x < 1 || y < 1 || x >= MAP_SIZE - 1 || y >= MAP_SIZE - 1 ? -1 : a.occupancy[y * MAP_SIZE + x]);
    const grass = (x: number, y: number) => at(x, y) === 0 && terrain[y * MAP_SIZE + x] === "grass";
    const open = (x: number, y: number) => grass(x, y) || roads.has(at(x, y));
    // How much of a square of ground round a tile is open.
    const room = (x: number, y: number, r: number) => { let n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (open(x + i, y + j)) n++; return n; };
    const all: { x: number; y: number; d: number; near: number }[] = [];
    for (let y = 1; y < MAP_SIZE - 1; y++) for (let x = 1; x < MAP_SIZE - 1; x++) {
      if (!grass(x, y)) continue;
      // The front (+x and +y, towards the viewer) matters most: that is where people stand.
      const tight = (9 - room(x, y, 1)) * 1.2 + (open(x + 1, y) && open(x, y + 1) ? 0 : 5);
      all.push({ x, y, d: Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + tight, near: tight });
    }
    // The games go on the widest green near the hall; the music and the food gather round them.
    const first = all.filter((v) => v.d < 24).sort((p, q) => p.d + (49 - room(p.x, p.y, 3)) * 0.45 - q.d - (49 - room(q.x, q.y, 3)) * 0.45)[0] ?? all[0];
    if (first) all.sort((p, q) => p.near + Math.hypot(p.x - first.x, p.y - first.y) - q.near - Math.hypot(q.x - first.x, q.y - first.y));
    for (const part of ["games", "music", "food"] as FestPart[]) {
      const c = part === "games" ? first : all.find((v) => spots.every((o) => Math.hypot(o.x - v.x, o.y - v.y) >= 3)) ?? all.find((v) => spots.every((o) => o.x !== v.x || o.y !== v.y));
      if (c) spots.push({ part, x: c.x, y: c.y });
    }
  }
  laid = { key: s.buildings, terrain, spots };
  return spots;
}

export function festivalDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, now: number, t: number, villagers: boolean, visible: (x: number, y: number) => boolean) {
  const f = festivalOn(s, now), out: Obj[] = [], lights: [number, number, number, number][] = [];
  if (!f) return { objs: out, lights };
  const spots = festivalSpots(s, a, terrain);
  for (const o of spots) {
    if (!visible(...P(o.x + 0.5, o.y + 0.5))) continue;
    out.push({ depth: o.x + o.y + 1, draw: () => drawSprite(ctx, `fest_${f.plan[o.part]}`, o.x + 0.5, o.y + 0.5) });
    lights.push([o.x + 0.5, o.y + 0.5, 14, 52]);
  }
  if (!villagers || !spots.length) return { objs: out, lights };
  const full = Math.min(CROWD_MAX, 6 + Math.round((a.residents + f.guests) / 8));
  const here = festivalCrowd(s, now) * full;
  for (let i = 0; i < here; i++) {
    const o = spots[i % spots.length], ring = f.plan[o.part] === "maypole", k = Math.floor(i / spots.length);
    const cx = o.x + 0.5, cy = o.y + 0.5, h = hash(i, 17), who = VILLAGERS[Math.floor(hash(i, 23) * VILLAGERS.length)];
    let x: number, y: number, dx: number, dy: number, anim: "walk" | "idle" | "tend";
    if (ring && k < 8) {
      // Dancers go round the maypole, alternate ones the other way in and out.
      const ang = (k / 8) * Math.PI * 2 + t / 2600, r = 0.78 + 0.1 * Math.sin(t / 420 + k * Math.PI);
      x = cx + Math.cos(ang) * r; y = cy + Math.sin(ang) * r;
      dx = -Math.sin(ang); dy = Math.cos(ang);
      anim = "walk";
    } else {
      // Everyone else stands in a loose half-ring on the near side, watching. Rows of five.
      const row = Math.floor(k / 5), ang = -0.35 + ((k % 5) + 0.5 * (row % 2) + (h - 0.5) * 0.35) / 4.6 * (Math.PI / 2 + 0.7);
      const r = (ring ? 1.25 : 0.82) + row * 0.32 + hash(i, 29) * 0.12;
      x = cx + Math.cos(ang) * r; y = cy + Math.sin(ang) * r;
      // Nobody stands inside a building or in the river.
      const tx = Math.floor(x), ty = Math.floor(y), id = a.occupancy[ty * MAP_SIZE + tx];
      if (terrain[ty * MAP_SIZE + tx] !== "grass" || (id && s.buildings.find((b) => b.id === id)?.type !== "road")) continue;
      dx = cx - x; dy = cy - y;
      anim = (t / 1000 + h * 9) % 9 < 3 ? "tend" : "idle";
      // Late comers walk the last steps in.
      const since = now - f.at - ((i / full - 0.15) / 0.85) * FEST_FILL_MS, back = i / full > 0.15 ? Math.max(0, 1 - since / 1000 / WALK_IN_S) : 0;
      if (back > 0) { x += Math.cos(ang) * back * 1.6; y += Math.sin(ang) * back * 1.6; anim = "walk"; }
    }
    const [sx, sy] = P(x, y);
    if (!visible(sx, sy)) continue;
    // A little hop, as people do when the band is good.
    const hop = anim === "walk" ? 0 : Math.max(0, Math.sin(t / 190 + h * 40)) * (hash(i, 31) < 0.4 ? 1.6 : 0);
    out.push({ depth: x + y + 0.02, draw: () => drawCharacter(ctx, who, anim, dx, dy, t + h * 5000, sx, sy - hop) });
  }
  return { objs: out, lights };
}
