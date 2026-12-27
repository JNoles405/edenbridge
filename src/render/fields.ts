// What stands in a farm's field (game/fields.ts): bare earth, sprouts, green
// crops, and the harvest. A farm nobody has taken in hand grows wheat, over and
// over, for the eye alone.

import { FIELD_GROW_MS, crowsOn, cropOf, grownAt, type Building, type FieldCrop, type GameState } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawHeading } from "./horses";
import { drawSprite, drawSpriteAt } from "./sprites";

export interface Crop { crop: FieldCrop; grown: number; guard?: "scarecrow" | "dog"; crows: boolean }

export function cropLook(s: GameState, b: Building, now: number, winter: boolean): Crop {
  const f = b.field;
  if (f) return { crop: cropOf(f), grown: grownAt(s, f, now), guard: f.guard, crows: crowsOn(s, f, now) };
  const k = (now / FIELD_GROW_MS + hash(b.id, 71)) % 1;
  return { crop: "wheat", grown: winter ? 0.2 : k, crows: false };
}

/** The model for a row, or null while the earth is bare. */
export function rowKey(c: Crop, short: boolean): string | null {
  const size = short ? "short" : "long", stage = c.grown < 0.1 ? -1 : c.grown < 0.35 ? 0 : c.grown < 0.75 ? 1 : 2;
  return stage < 0 ? null : c.crop === "wheat" && stage === 2 ? `wheat_${size}` : `crop_${c.crop}_${stage}_${size}`;
}

/** The scarecrow, the crows, and the dog that sees them off. (x, y) is the farm's top corner. */
export function fieldLife(ctx: Ctx, c: Crop, id: number, x: number, y: number, t: number, winter: boolean) {
  if (c.guard === "scarecrow") drawSprite(ctx, "field_scarecrow", x + 1.05, y + 1.72, 1, winter ? "snowy" : undefined);
  if (c.guard === "dog") {
    // Up and down the front of the field, with a rest at each end.
    const p = (t / 6500 + hash(id, 3)) % 2, k = p < 1 ? p : 2 - p, at = Math.min(1, Math.max(0, k * 1.5 - 0.25)), rests = at <= 0 || at >= 1;
    const [px, py] = P(x + 0.4 + at * 2.1, y + 2.88);
    ctx.fillStyle = "rgba(20,30,20,0.2)";
    ctx.beginPath();
    ctx.ellipse(px, py + 0.5, 6.5, 2.7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawHeading(ctx, `pet_dog_collie_${rests ? "s" : Math.floor(t / 170) % 2 ? "a" : "b"}`, p < 1 ? 1 : -1, 0, px, py);
  } else if (c.crows) {
    for (let i = 0; i < (c.guard ? 1 : 4); i++) {
      const slot = Math.floor(t / 5200 + hash(id, i)), f = (t / 5200 + hash(id, i)) % 1;
      const at = (n: number): [number, number] => [x + 0.4 + hash(n, id + i) * 2.1, y + 1.45 + hash(id + i, n) * 1.3];
      const [ax, ay] = at(slot), [bx, by] = at(slot + 1), fly = Math.max(0, (f - 0.82) / 0.18);
      const wx = ax + (bx - ax) * fly, wy = ay + (by - ay) * fly, up = Math.sin(fly * Math.PI) * 14, peck = fly === 0 && Math.sin(t / 260 + i * 2) > 0.6 ? 1 : 0;
      const [px, py] = P(wx, wy, up);
      drawSpriteAt(ctx, fly > 0 && Math.floor(t / 110) % 2 ? "crow_b" : "crow_a", px, py + peck);
    }
  }
}
