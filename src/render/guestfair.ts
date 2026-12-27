// A guest fair on the green (game/fairs.ts): the crier's post from the hour it
// is announced, and while it is open a stall for each town that came, with
// people before each. Blender models (scripts/props/edenbridge_fairs.py, and the
// festival's minstrels and puppets). Nothing is stored: where things stand
// follows from the town.

import { BUILDINGS, MAP_SIZE, festivalOn, type Analysis, type GameState, type StallId, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { festivalSpots } from "./festival";
import { VILLAGERS, drawCharacter } from "./people";
import { drawSprite } from "./sprites";

type Obj = { depth: number; draw: () => void };
const ART: Record<StallId, string> = { pies: "stall_pies", toys: "stall_toys", pots: "stall_pots", minstrels: "fest_minstrels", puppets: "fest_puppets" };
/** The post and ten stalls. */
const PLACES = 11;

let laid: { key: GameState["buildings"]; terrain: TerrainMap; spots: [number, number][] } | null = null;

/** Grass tiles near the Town Hall with open ground in front, two apart, clear of where a festival stands. */
export function fairSpots(s: GameState, a: Analysis, terrain: TerrainMap): [number, number][] {
  if (laid?.key === s.buildings && laid.terrain === terrain) return laid.spots;
  const hall = s.buildings.find((b) => b.type === "townhall"), spots: [number, number][] = [];
  if (hall) {
    const cx = hall.x + BUILDINGS.townhall.size / 2, cy = hall.y + BUILDINGS.townhall.size / 2;
    const roads = new Set(s.buildings.filter((b) => b.type === "road").map((b) => b.id));
    const at = (x: number, y: number) => (x < 1 || y < 1 || x >= MAP_SIZE - 1 || y >= MAP_SIZE - 1 ? -1 : a.occupancy[y * MAP_SIZE + x]);
    const grass = (x: number, y: number) => at(x, y) === 0 && terrain[y * MAP_SIZE + x] === "grass";
    const open = (x: number, y: number) => grass(x, y) || roads.has(at(x, y));
    // A house up to three squares in front would hide a stall.
    const seen = (x: number, y: number) => [1, 2, 3].every((k) => [[k, k], [k, k - 1], [k - 1, k]].every(([dx, dy]) => { const id = at(x + dx, y + dy); return id <= 0 || roads.has(id); }));
    const taken = festivalSpots(s, a, terrain).map((o) => [o.x, o.y] as [number, number]);
    const all: [number, number, number][] = [];
    for (let y = 1; y < MAP_SIZE - 1; y++) for (let x = 1; x < MAP_SIZE - 1; x++) if (grass(x, y)) all.push([x, y, Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + (open(x + 1, y) && open(x, y + 1) ? 0 : 6) + (seen(x, y) ? 0 : 5)]);
    all.sort((p, q) => p[2] - q[2]);
    for (const [x, y] of all) {
      if (spots.length >= PLACES) break;
      if ([...taken, ...spots].every(([u, v]) => Math.max(Math.abs(u - x), Math.abs(v - y)) >= 2)) spots.push([x, y]);
    }
  }
  laid = { key: s.buildings, terrain, spots };
  return spots;
}

/** People before a stall at (cx, cy): they stand there for a while, then others do. `i` tells one stall's crowd from another's. */
export function browsers(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, cx: number, cy: number, i: number, busy: number, t: number): Obj[] {
  const objs: Obj[] = [];
  for (let k = 0; k < busy; k++) {
    const turn = Math.floor(t / 14_000 + hash(i * 7 + k, 3)), h = hash(i * 31 + k, turn);
    if (h < 0.2) continue;
    const ang = 0.1 + ((k + 0.5) / busy) * (Math.PI / 2 - 0.2), r = 0.78 + h * 0.22, px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
    const tx = Math.floor(px), ty = Math.floor(py), id = a.occupancy[ty * MAP_SIZE + tx];
    if (terrain[ty * MAP_SIZE + tx] !== "grass" || (id && s.buildings.find((b) => b.id === id)?.type !== "road")) continue;
    const who = VILLAGERS[Math.floor(hash(i * 13 + k, turn + 5) * VILLAGERS.length)], [sx, sy] = P(px, py);
    objs.push({ depth: px + py + 0.02, draw: () => drawCharacter(ctx, who, h < 0.5 ? "tend" : "idle", cx - px, cy - py, t + h * 5000, sx, sy) });
  }
  return objs;
}

export function guestFairDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, now: number, t: number, villagers: boolean, visible: (x: number, y: number) => boolean) {
  const f = s.guestFair, objs: Obj[] = [], lights: [number, number, number, number][] = [];
  if (!f || now >= f.endsAt) return { objs, lights };
  const [post, ...rest] = fairSpots(s, a, terrain);
  if (post) objs.push({ depth: post[0] + post[1] + 1, draw: () => drawSprite(ctx, "fair_post", post[0] + 0.5, post[1] + 0.5) });
  if (now < f.opensAt) return { objs, lights };
  const busy = festivalOn(s, now) ? 2 : 4;
  f.stalls.slice(0, rest.length).forEach((x, i) => {
    const cx = rest[i][0] + 0.5, cy = rest[i][1] + 0.5;
    if (!visible(...P(cx, cy))) return;
    objs.push({ depth: cx + cy, draw: () => drawSprite(ctx, ART[x.kind], cx, cy) });
    lights.push([cx, cy, 14, 48]);
    if (villagers) objs.push(...browsers(ctx, s, a, terrain, cx, cy, i, busy, t));
  });
  return { objs, lights };
}
