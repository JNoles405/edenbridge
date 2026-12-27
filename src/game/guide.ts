// The steward's "Show me": a good spot for a building the guide asks for.
// Scores every valid spot once, from one analysis (checkPlacement per spot would
// re-analyse thousands of times): touching a connected road, the terrain the
// building likes nearby, and close to the Town Hall. Pure: reads the state only.

import { BUILDINGS, MAP_SIZE, type BuildingType, isWay } from "./config";
import { gap } from "./fire";
import { onBank } from "./floods";
import { wheelSide } from "./river";
import { landOf, plotOf } from "./land";
import { wetPlots } from "./marsh";
import { analyze, type GameState } from "./sim";
import { terrainAt, terrainOf } from "./terrain";

/** How near a neighbour's home a thing they ask for must stand, in tiles (favours.ts). */
export const NEAR = 4;

export interface Suggestion { x: number; y: number; /** False when the spot has no road yet: the player must lay one. */ road: boolean }

/** The best free spot for a building; with `near`, one close to that home (favours.ts); with `plot`, one that counts as standing on that plot (explore.ts); with `fits`, one that suits (wishes.ts). */
export function suggestSpot(s: GameState, type: BuildingType, near?: number, plot?: number, fits?: (x: number, y: number) => boolean): Suggestion | null {
  const def = BUILDINGS[type];
  const terrain = terrainOf(s), a = analyze(s, terrain), n = def.size;
  if (a.townhallLevel < def.unlockAt || isWay(type)) return null;
  if (def.limit && s.buildings.filter((b) => b.type === type).length >= def.limit) return null;
  // Undrained marsh is owned, but nothing can stand on it.
  const wet = new Set(wetPlots(s)), own = new Set(landOf(s).filter((p) => !wet.has(p)));
  const road = new Uint8Array(MAP_SIZE * MAP_SIZE);
  for (const b of s.buildings) if (isWay(b.type) && b.level > 0 && a.reports.get(b.id)?.connected !== false) road[b.y * MAP_SIZE + b.x] = 1;
  // Which free tiles a new road can reach: none leads into a yard with houses all round it.
  const lane = new Uint8Array(MAP_SIZE * MAP_SIZE).fill(255), queue: number[] = [];
  if (def.needsRoad) {
    road.forEach((on, i) => { if (on) { lane[i] = 0; queue.push(i); } });
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q], x = i % MAP_SIZE, y = (i - x) / MAP_SIZE;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        const j = ny * MAP_SIZE + nx;
        if (nx < 0 || ny < 0 || nx >= MAP_SIZE || ny >= MAP_SIZE || lane[j] !== 255 || lane[i] > 250 || a.occupancy[j] || terrainAt(terrain, nx, ny) === "water" || !own.has(plotOf(nx, ny))) continue;
        lane[j] = lane[i] + 1;
        queue.push(j);
      }
    }
  }
  const hall = s.buildings.find((b) => b.type === "townhall")!;
  const home = near === undefined ? undefined : s.buildings.find((b) => b.id === near);
  let best: (Suggestion & { score: number }) | null = null;
  for (let y = 0; y + n <= MAP_SIZE; y++) for (let x = 0; x + n <= MAP_SIZE; x++) {
    let ok = plot === undefined || plotOf(x, y) === plot;
    for (let dy = 0; dy < n && ok; dy++) for (let dx = 0; dx < n && ok; dx++) {
      const tx = x + dx, ty = y + dy;
      if (terrainAt(terrain, tx, ty) !== "grass" || !own.has(plotOf(tx, ty)) || a.occupancy[ty * MAP_SIZE + tx]) ok = false;
    }
    if (!ok || (home && gap({ id: 0, type, level: 1, x, y }, home) >= NEAR)) continue;
    if (def.onWater && !onBank(s, { id: 0, type, level: 1, x, y })) continue;
    if (type === "watermill" && !wheelSide(terrain, x, y)) continue;
    let touches = false, away = 255;
    for (let i = 0; i < n && !touches; i++) {
      const edge = [[x + i, y - 1], [x + i, y + n], [x - 1, y + i], [x + n, y + i]];
      const on = edge.filter(([ex, ey]) => ex >= 0 && ey >= 0 && ex < MAP_SIZE && ey < MAP_SIZE).map(([ex, ey]) => ey * MAP_SIZE + ex);
      touches = on.some((e) => road[e] === 1);
      for (const e of on) away = Math.min(away, lane[e]);
    }
    let liked = 0;
    if (def.likes) for (let yy = y - 2; yy < y + n + 2; yy++) for (let xx = x - 2; xx < x + n + 2; xx++) if (terrainAt(terrain, xx, yy) === def.likes) liked++;
    const dist = Math.abs(x + n / 2 - (hall.x + 1.5)) + Math.abs(y + n / 2 - (hall.y + 1.5));
    // A road matters most for anything that needs one; then liked terrain; then nearness.
    const score = (def.needsRoad && touches ? 100 : touches ? 10 : 0) + Math.min(12, liked) * 3 - dist - (def.needsRoad && !touches ? (away === 255 ? 60 : 0) : 0);
    if ((!best || score > best.score) && (!fits || fits(x, y))) best = { x, y, road: touches || !def.needsRoad, score };
  }
  return best && { x: best.x, y: best.y, road: best.road };
}
