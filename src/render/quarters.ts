// Town districts on the map (game/quarters.ts): a Blender signpost in each, and
// the ground marked out while the player is laying them.

import { MAP_SIZE, QUARTERS, quartersOf, type Analysis, type GameState, type Quarter, type TerrainMap } from "@/game";
import { P, poly, type Ctx } from "./draw";
import { drawSprite } from "./sprites";

/** The open square nearest the front corner, where the sign can be read. */
export function signSpot(q: Quarter, a: Pick<Analysis, "occupancy">, terrain: TerrainMap): [number, number] | null {
  let best: [number, number] | null = null;
  for (let y = q.y0; y <= q.y1; y++) for (let x = q.x0; x <= q.x1; x++) {
    const n = y * MAP_SIZE + x;
    if (!a.occupancy[n] && terrain[n] === "grass" && (!best || x + y > best[0] + best[1])) best = [x, y];
  }
  return best;
}

export function markQuarters(ctx: Ctx, s: GameState) {
  for (const q of quartersOf(s)) {
    const c = QUARTERS[q.kind].rgb;
    poly(ctx, [P(q.x0, q.y0), P(q.x1 + 1, q.y0), P(q.x1 + 1, q.y1 + 1), P(q.x0, q.y1 + 1)], `rgba(${c},0.2)`, `rgba(${c},0.95)`, 2);
  }
}

export function quarterDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, visible: (x: number, y: number) => boolean) {
  return quartersOf(s).flatMap((q) => {
    const at = signSpot(q, a, terrain);
    if (!at || !visible(...P(at[0] + 0.5, at[1] + 0.5))) return [];
    return [{ depth: at[0] + at[1] + 1, draw: () => { drawSprite(ctx, QUARTERS[q.kind].sign, at[0] + 0.5, at[1] + 0.5); } }];
  });
}
