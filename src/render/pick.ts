// Which building is under the pointer: the one whose picture is there, not the
// one that owns the tile of ground behind it. A tall roof covers what stands
// behind it, and the tile alone would answer with something nobody can see.

import { BUILDINGS, isWay, type Building } from "@/game";
import { levelLook, spriteKey } from "./buildings";
import { P } from "./draw";
import { spriteSolid } from "./sprites";

type Solid = (key: string, dx: number, dy: number) => boolean;

/** The front-most of the building on the tile and those whose picture covers this world point. */
export function buildingAt(buildings: Building[], tileId: number, px: number, py: number, solid: Solid = spriteSolid): number {
  const front = (b: Building) => b.x + b.y + 2 * BUILDINGS[b.type].size;
  let best: Building | null = null;
  for (const b of buildings) {
    const own = b.id === tileId;
    if (!own) {
      if (isWay(b.type) || b.level < 1 || (best && front(b) <= front(best) && !isWay(best.type))) continue;
      const s = BUILDINGS[b.type].size, [cx, cy] = P(b.x + s / 2, b.y + s / 2);
      if (Math.abs(px - cx) > 64 * s || cy - py > 260 || py - cy > 32 * s) continue;
      const key = b.look ?? spriteKey(b), k = levelLook(b).scale;
      if (!key || !solid(key, (px - cx) / k, (py - cy) / k)) continue;
    }
    if (!best || isWay(best.type) || (!isWay(b.type) && front(b) > front(best))) best = b;
  }
  return best?.id ?? 0;
}
