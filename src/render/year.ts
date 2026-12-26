// What this round put on the map: apprentices' masterpieces by their workshops.
// All of it Blender models (scripts/props/edenbridge_year.py). Where each one
// stands follows from the town: the nearest open grass, and nothing is stored.

import { feastOn, scenarioOf, BUILDINGS, CROP_IDS, MAP_SIZE, bloomNow, cropAt, festivalOn, showStands, type Analysis, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { festivalSpots } from "./festival";
import { landThings } from "./lands";
import { scene } from "./seasonArt";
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
    const hid = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [3, 3]].filter(([p, q]) => { const o = x + p < MAP_SIZE && y + q < MAP_SIZE && a.occupancy[(y + q) * MAP_SIZE + x + p], k = o ? s.buildings.find((v) => v.id === o)?.type : undefined; return k && k !== "road"; }).length;
    const d = Math.hypot(x - cx, y - cy) + hid * 2.5 + (x + y < b.x + b.y + n - 1 ? 1.5 : 0);
    if (d < near) { near = d; best = [x, y]; }
  }
  if (best) taken.add(best[1] * MAP_SIZE + best[0]);
  return best;
}

let laid: { key: GameState["buildings"]; terrain: TerrainMap; what: string; spots: { key: string; x: number; y: number }[] } | null = null;
/** Everything that stands about for good. */
export function standing(s: GameState, a: Analysis, terrain: TerrainMap) {
  const done = s.learning?.done ?? [], b = s.bloom && !s.bloom.result ? s.bloom : null, what = `${done.map((d) => `${d.trade}${d.at}`).join()}/${b ? b.crop + b.care.length : ""}/${s.capsule && !s.capsule.openedAt}`;
  if (laid?.key === s.buildings && laid.terrain === terrain && laid.what === what) return laid.spots;
  const taken = new Set<number>(), spots: { key: string; x: number; y: number }[] = [];
  for (const d of done) { const at = openBeside(s, a, terrain, d.at, taken); if (at) spots.push({ key: `mp_${d.trade}`, x: at[0], y: at[1] }); }
  // What the town is growing for the show, by the farm, the hives or the hall.
  if (b) { const home = cropAt(s, a, b.crop), at = home && openBeside(s, a, terrain, home.id, taken); if (at) spots.push({ key: `grow_${b.crop}_${Math.min(3, 1 + b.care.length)}`, x: at[0], y: at[1] }); }
  if (s.capsule && !s.capsule.openedAt) { const at = openBeside(s, a, terrain, s.buildings.find((x) => x.type === "townhall")?.id ?? 0, taken); if (at) spots.push({ key: "capsule_stone", x: at[0], y: at[1] }); }
  laid = { key: s.buildings, terrain, what, spots };
  return spots;
}

let gate: { key: GameState["buildings"]; terrain: TerrainMap; at: Spot | null } | null = null;
/** The tables on the green all summer, or none while a festival has it. */
function tables(s: GameState, a: Analysis, terrain: TerrainMap, now: number) {
  if (!showStands(s, now) || festivalOn(s, now)) return [];
  const spots = festivalSpots(s, a, terrain);
  // The arch of flowers stands beside the first table.
  if (gate?.key !== s.buildings || gate.terrain !== terrain) {
    const by = spots[0], near = (dx: number, dy: number) => !!by && !a.occupancy[(by.y + dy) * MAP_SIZE + by.x + dx] && terrain[(by.y + dy) * MAP_SIZE + by.x + dx] === "grass" && !spots.some((o) => o.x === by.x + dx && o.y === by.y + dy);
    const d = [[-1, 0], [0, -1], [1, 0], [0, 1], [-1, -1], [1, 1]].find(([dx, dy]) => near(dx, dy));
    gate = { key: s.buildings, terrain, at: d ? [by.x + d[0], by.y + d[1]] : null };
  }
  return [...spots.map((o, i) => ({ key: `show_${CROP_IDS[i]}`, x: o.x, y: o.y })), ...(gate.at ? [{ key: "show_arch", x: gate.at[0], y: gate.at[1] }] : [])];
}
/** Where to look for the show: the tables, or what is growing. */
export function bloomSpot(s: GameState, a: Analysis, terrain: TerrainMap, now: number): Spot | null {
  const b = bloomNow(s, now), on = tables(s, a, terrain, now), at = on.find((o) => o.key === `show_${b?.crop}`) ?? on[0] ?? standing(s, a, terrain).find((o) => o.key.startsWith("grow_"));
  return at ? [at.x, at.y] : null;
}

let feastLaid: { key: GameState["buildings"]; terrain: TerrainMap; spots: Spot[]; main: Spot | null } | null = null;
/** Where the feast of the year stands: its middle near the Town Hall, and the rest beside the roads, a few tiles apart. */
export function feastSpots(s: GameState, a: Analysis, terrain: TerrainMap) {
  if (feastLaid?.key === s.buildings && feastLaid.terrain === terrain) return feastLaid;
  const taken = new Set([...standing(s, a, terrain), ...festivalSpots(s, a, terrain)].map((o) => o.y * MAP_SIZE + o.x)), hall = s.buildings.find((b) => b.type === "townhall");
  const main = hall ? openBeside(s, a, terrain, hall.id, taken) : null, spots: Spot[] = [], roads = new Set(s.buildings.filter((b) => b.type === "road").map((b) => b.id));
  const at = (x: number, y: number) => a.occupancy[y * MAP_SIZE + x], all: [number, number, number][] = [];
  for (let y = 1; y < MAP_SIZE - 1; y++) for (let x = 1; x < MAP_SIZE - 1; x++) {
    const i = y * MAP_SIZE + x;
    if (at(x, y) || terrain[i] !== "grass" || taken.has(i) || !hall) continue;
    // Beside a road, and not behind a roof.
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => roads.has(at(x + p, y + q)))) continue;
    if ([[1, 0], [0, 1], [1, 1]].some(([p, q]) => at(x + p, y + q) && !roads.has(at(x + p, y + q)))) continue;
    all.push([x, y, Math.hypot(x - hall.x - 1, y - hall.y - 1) + hash(x, y) * 3]);
  }
  for (const [x, y] of all.sort((p, q) => p[2] - q[2])) {
    if (spots.length >= 16) break;
    if ([...spots, ...(main ? [main] : [])].every((o) => Math.hypot(o[0] - x, o[1] - y) >= 3.2)) spots.push([x, y]);
  }
  return (feastLaid = { key: s.buildings, terrain, spots, main });
}
function feastThings(s: GameState, a: Analysis, terrain: TerrainMap, now: number) {
  const f = s.challenge || scenarioOf(s) ? null : feastOn(now);
  if (!f) return [];
  const { main, spots } = feastSpots(s, a, terrain), lies = new Set((s.finds?.out ?? []).map((o) => o.y * MAP_SIZE + o.x));
  return [...(main ? [{ key: `fe_${f.id}_main`, x: main[0], y: main[1] }] : []), ...spots.filter(([x, y]) => !lies.has(y * MAP_SIZE + x)).map(([x, y], i) => ({ key: `fe_${f.id}_${i % 2 ? "b" : "a"}`, x, y }))];
}
/** What shines after dark: height in pixels, and how far. */
const SHINES: Record<string, [number, number]> = { mp_crafts: [16, 40], fe_midsummer_main: [16, 120], fe_lantern_main: [30, 90], fe_lantern_a: [26, 52], fe_lantern_b: [30, 46], fe_moon_main: [36, 60], ll_deepwood: [12, 54], ll_fen: [26, 74], ll_fen_a: [18, 46] };

export function yearDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, now: number, visible: (x: number, y: number) => boolean) {
  const snow = scene.season === "winter";
  const objs: Obj[] = [], lights: [number, number, number, number][] = [];
  for (const o of [...standing(s, a, terrain), ...tables(s, a, terrain, now), ...feastThings(s, a, terrain, now), ...landThings(s, a, terrain)]) {
    if (!visible(...P(o.x + 0.5, o.y + 0.5))) continue;
    objs.push({ depth: o.x + o.y + 1, draw: () => drawSprite(ctx, o.key, o.x + 0.5, o.y + 0.5, 1.25, snow && o.key.startsWith("ll_") ? "roofsnow" : undefined) });
    const l = SHINES[o.key];
    if (l) lights.push([o.x + 0.5, o.y + 0.5, ...l]);
  }
  return { objs, lights };
}
