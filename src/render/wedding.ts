// A wedding day at the chapel: the couple under a flowered arch before the
// door, guests on the grass either side, and petals. The numbers match the
// models (chapel in scripts/props/edenbridge_city.py): the yard is the strip
// in front of the door. Purely visual.

import { BUILDINGS, chapelOf, type GameState } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { VILLAGERS, drawCharacter } from "./people";
import { drawSprite } from "./sprites";

type Obj = { depth: number; draw: () => void };
const GUESTS: [number, number][] = [[-0.82, 0.8], [-0.56, 0.86], [0.74, 0.62], [-0.3, 1.12], [-0.68, 1.14], [0.92, 0.72], [-0.92, 1.08]];
const PETALS = ["#f7b7cf", "#fff3f6", "#f4d06a"];

export function weddingDraws(ctx: Ctx, s: GameState, now: number, t: number, night: boolean, visible: (x: number, y: number) => boolean, lights: [number, number, number, number][]): Obj[] {
  const b = chapelOf(s), day = s.weds?.day;
  if (!b || !day || day.until <= now || b.construction) return [];
  const half = BUILDINGS.chapel.size / 2, cx = b.x + half, cy = b.y + half, x0 = cx + (b.level >= 4 ? 0.24 : 0.05), y0 = cy + 0.74;
  if (!visible(...P(cx, cy))) return [];
  if (night) lights.push([x0, y0, 24, 52]);
  const draw = () => {
    drawSprite(ctx, "wedding_arch", x0, y0);
    const n = day.grand ? GUESTS.length : 5;
    const cast = GUESTS.slice(0, n).map(([x, y], i) => ({ x: cx + x, y: cy + y, who: VILLAGERS[(i + b.id) % VILLAGERS.length], i }));
    const people = [
      ...cast.map((g) => ({ ...g, anim: hash(Math.floor(t / 2600), g.i) > 0.45 ? "cheer" as const : "idle" as const, dx: g.x < x0 ? 1 : -1, dy: g.y > cy + 1 ? -1 : 0 })),
      { x: x0 - 0.1, y: y0 + 0.1, who: VILLAGERS[Math.floor(hash(b.id, day.a.length) * 2)], i: 20, anim: "idle" as const, dx: 1, dy: 0 },
      { x: x0 + 0.12, y: y0 + 0.1, who: VILLAGERS[2 + Math.floor(hash(b.id, day.b.length) * 2)], i: 21, anim: "idle" as const, dx: -1, dy: 0 },
    ].sort((p, q) => p.x + p.y - q.x - q.y);
    for (const p of people) drawCharacter(ctx, p.who, p.anim, p.dx, p.dx ? 0 : p.dy, t + p.i * 510, ...P(p.x, p.y));
    // Petals drifting down round the arch.
    const [ax, ay] = P(x0, y0);
    ctx.save();
    for (let i = 0; i < 22; i++) {
      const u = (t / 3400 + hash(i, 7)) % 1, sway = Math.sin(t / 420 + i * 1.7) * 3;
      ctx.globalAlpha = 0.9 * Math.min(1, (1 - u) * 4);
      ctx.fillStyle = PETALS[i % 3];
      ctx.beginPath();
      ctx.ellipse(ax + (hash(i, 3) - 0.5) * 54 + sway, ay - 40 + u * 50 + (hash(i, 5) - 0.5) * 10, 1.5, 0.9, i + t / 500, 0, 7);
      ctx.fill();
    }
    ctx.restore();
  };
  return [{ depth: cx + cy + 0.01, draw }];
}
