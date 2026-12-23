// The rival lord's army, camped in sight of the town while he marches on it
// (game/warlord.ts): his pavilions and a trebuchet or two (Blender models,
// scripts/props/edenbridge_life.py) and his men pacing about. Nothing is stored:
// the camp stands on the nearest open ground outside the town.

import { MAP_SIZE, BUILDINGS, type Analysis, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawCharacter } from "./people";
import { drawSprite } from "./sprites";

type Obj = { depth: number; draw: () => void };
const MEN = ["hero_knight", "hero_barbarian", "hero_rogue"];
let laid: { key: GameState["buildings"]; terrain: TerrainMap; spot: { x: number; y: number } | null } | null = null;

/** The top corner of a 5x5 clearing for the camp: open grass, 3 tiles or more from any building, as near the Town Hall as that allows. */
export function campSpot(s: GameState, a: Analysis, terrain: TerrainMap) {
  if (laid?.key === s.buildings && laid.terrain === terrain) return laid.spot;
  const hall = s.buildings.find((b) => b.type === "townhall");
  let spot: { x: number; y: number } | null = null, best = Infinity;
  if (hall) {
    const cx = hall.x + BUILDINGS.townhall.size / 2, cy = hall.y + BUILDINGS.townhall.size / 2;
    for (let y = 1; y < MAP_SIZE - 6; y++) for (let x = 1; x < MAP_SIZE - 6; x++) {
      const d = Math.hypot(x + 2.5 - cx, y + 2.5 - cy);
      if (d >= best + 12 || d < 7) continue;
      let bad = 0, town = 0;
      for (let j = -2; j < 7; j++) for (let i = -2; i < 7; i++) {
        const k = (y + j) * MAP_SIZE + x + i, off = x + i < 0 || y + j < 0 || x + i >= MAP_SIZE || y + j >= MAP_SIZE;
        if (off) continue;
        if (a.occupancy[k]) town++;
        if (i >= 0 && j >= 0 && i < 5 && j < 5 && (a.occupancy[k] || terrain[k] !== "grass")) bad++;
      }
      const cost = d + bad * 2.5 + town * 1.2;
      if (cost < best) { best = cost; spot = { x, y }; }
    }
  }
  laid = { key: s.buildings, terrain, spot };
  return spot;
}

export function siegeDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, t: number, visible: (x: number, y: number) => boolean) {
  const objs: Obj[] = [], lights: [number, number, number, number][] = [];
  const spot = s.lord?.stage === "march" ? campSpot(s, a, terrain) : null;
  if (!spot) return { objs, lights };
  const { x, y } = spot, clear = (tx: number, ty: number) => { const k = Math.floor(ty) * MAP_SIZE + Math.floor(tx); return !a.occupancy[k] && terrain[k] === "grass"; };
  const put = (name: string, cx: number, cy: number, half: number) => {
    if (visible(...P(cx, cy))) objs.push({ depth: cx + cy + half, draw: () => drawSprite(ctx, name, cx, cy) });
  };
  put("siegecamp", x + 1.5, y + 1.5, 0.6);
  lights.push([x + 1.5, y + 2, 10, 90]);
  for (const [dx, dy] of [[4, 1], [1, 4]]) if (clear(x + dx, y + dy)) put("trebuchet", x + dx + 0.5, y + dy + 0.5, 0);
  // His men: some pace a short beat, some stand about.
  const men = Math.min(16, 6 + Math.round((s.lord!.strength ?? 0) / 25));
  for (let i = 0; i < men; i++) {
    const hx = x + 2.7 + hash(i, 61) * 2.2, hy = y + 0.4 + hash(i, 67) * 4.4, [mx, my] = i % 2 ? [hx, hy] : [x + 0.4 + hash(i, 61) * 2.4, y + 2.9 + hash(i, 67) * 2];
    if (!clear(mx, my) || [[4.5, 1.5], [1.5, 4.5]].some(([ex, ey]) => Math.hypot(mx - x - ex, my - y - ey) < 0.95)) continue;
    const beat = i % 3 === 0 ? 0.8 : 0, ph = t / 4000 + hash(i, 71) * 9, go = Math.sin(ph), px = mx + go * beat * 0.5, turn = Math.cos(ph) >= 0 ? 1 : -1;
    objs.push({ depth: px + my + 0.02, draw: () => { const [sx, sy] = P(px, my); drawCharacter(ctx, MEN[i % MEN.length], beat ? "walk" : "idle", beat ? turn : hash(i, 73) < 0.5 ? 1 : 0, beat ? 0 : 1, t + i * 700, sx, sy); } });
  }
  return { objs, lights };
}
