// What this round put on the map: apprentices' masterpieces by their workshops.
// All of it Blender models (scripts/props/edenbridge_year.py). Where each one
// stands follows from the town: the nearest open grass, and nothing is stored.

import { BUILDINGS, MAP_SIZE, type Analysis, type GameState, type TerrainMap } from "@/game";
import { P, type Ctx } from "./draw";
import { drawSprite } from "./sprites";

type Obj = { depth: number; draw: () => void };
export type Spot = [number, number];

/**
 * The nearest tile of bare grass to a building, in front of it if there is one (behind it a roof would hide it),
 * that is not already spoken for.
 */
export function openBeside(s: GameState, a: Pick<Analysis, "occupancy">, terrain: TerrainMap, id: number, taken: Set<number>, reach = 9): Spot | null {
  const b = s.buildings.find((x) => x.id === id) ?? s.buildings.find((x) => x.type === "townhall");
  if (!b) return null;
  const n = BUILDINGS[b.type].size, cx = b.x + n / 2 - 0.5, cy = b.y + n / 2 - 0.5;
  const lies = new Set((s.finds?.out ?? []).map((o) => o.y * MAP_SIZE + o.x));
  let best: Spot | null = null, near = Infinity;
  for (let y = Math.max(1, b.y - reach); y < Math.min(MAP_SIZE - 1, b.y + n + reach); y++) for (let x = Math.max(1, b.x - reach); x < Math.min(MAP_SIZE - 1, b.x + n + reach); x++) {
    const i = y * MAP_SIZE + x;
    if (a.occupancy[i] || terrain[i] !== "grass" || taken.has(i) || lies.has(i)) continue;
    // Something tall on the tiles towards the viewer would hide it.
    const hid = [[1, 0], [0, 1], [1, 1]].filter(([p, q]) => { const o = a.occupancy[(y + q) * MAP_SIZE + x + p], k = o ? s.buildings.find((v) => v.id === o)?.type : undefined; return k && k !== "road"; }).length;
    const d = Math.hypot(x - cx, y - cy) + hid * 2 + (x + y < b.x + b.y + n - 1 ? 1.5 : 0);
    if (d < near) { near = d; best = [x, y]; }
  }
  if (best) taken.add(best[1] * MAP_SIZE + best[0]);
  return best;
}

let laid: { key: GameState["buildings"]; terrain: TerrainMap; what: string; spots: { key: string; x: number; y: number }[] } | null = null;
/** Everything that stands about for good. */
export function standing(s: GameState, a: Analysis, terrain: TerrainMap) {
  const done = s.learning?.done ?? [], what = done.map((d) => `${d.trade}${d.at}`).join();
  if (laid?.key === s.buildings && laid.terrain === terrain && laid.what === what) return laid.spots;
  const taken = new Set<number>(), spots: { key: string; x: number; y: number }[] = [];
  for (const d of done) { const at = openBeside(s, a, terrain, d.at, taken); if (at) spots.push({ key: `mp_${d.trade}`, x: at[0], y: at[1] }); }
  laid = { key: s.buildings, terrain, what, spots };
  return spots;
}

export function yearDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, visible: (x: number, y: number) => boolean) {
  const objs: Obj[] = [], lights: [number, number, number, number][] = [];
  for (const o of standing(s, a, terrain)) {
    if (!visible(...P(o.x + 0.5, o.y + 0.5))) continue;
    objs.push({ depth: o.x + o.y + 1, draw: () => drawSprite(ctx, o.key, o.x + 0.5, o.y + 0.5, 1.25) });
    if (o.key === "mp_crafts") lights.push([o.x + 0.5, o.y + 0.5, 16, 40]);
  }
  return { objs, lights };
}
