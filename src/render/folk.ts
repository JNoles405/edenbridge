// Tapping people: which figure is under a point on the map, and where a figure
// is now, so the camera can follow them. People are the workers of people.ts
// and the walkers of effects.ts; who they are is worked out in game/people.ts.

import type { Who } from "@/game";
import { P, type Ctx } from "./draw";
import { walkerPos, walkers } from "./effects";
import { errandsOut } from "./errands";
import { workersOut } from "./people";

/** Height of a figure in world pixels, feet to hat. */
const TALL = 20;

export function figures(): { who: Who; x: number; y: number }[] {
  return [
    ...[...workersOut(), ...errandsOut()].map(({ b, i, x, y }) => ({ who: { at: b, i }, x, y })),
    ...walkers.map((w) => ({ who: { road: w.n }, ...walkerPos(w) })),
  ];
}

export const sameWho = (a: Who | null, b: Who | null) => a === b || (!!a && !!b && ("at" in a ? "at" in b && a.at === b.at && a.i === b.i : "road" in b && a.road === b.road));

/** The person drawn at world pixel (wx, wy), if any; `slack` widens the target for fingers. `hidden` says whether something tall stands in front of a spot. */
export function personAt(wx: number, wy: number, slack: number, hidden: (x: number, y: number) => boolean): Who | null {
  let best: Who | null = null, near = Infinity;
  for (const f of figures()) {
    const [px, py] = P(f.x, f.y), dx = Math.abs(wx - px), dy = wy - py;
    if (dx > 6 + slack || dy > 3 + slack || dy < -TALL - slack || hidden(f.x, f.y)) continue;
    const d = dx + Math.abs(dy + TALL / 2) * 0.5;
    if (d < near) { near = d; best = f.who; }
  }
  return best;
}

/** Where they are on the map (world pixels at their feet), or null while they are indoors or gone. */
export function placeOf(who: Who): [number, number] | null {
  const f = figures().find((x) => sameWho(x.who, who));
  return f ? P(f.x, f.y) : null;
}

/** A gold ring at the feet of the person being followed, and a pointer over their head. */
export function drawFollowed(ctx: Ctx, who: Who, t: number) {
  const at = placeOf(who);
  if (!at) return;
  const [x, y] = at, up = y - TALL - 9 + Math.sin(t / 260) * 1.6;
  ctx.strokeStyle = "rgba(255,216,102,0.95)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x, y, 9, 4.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffd866";
  ctx.beginPath();
  ctx.moveTo(x - 4, up - 5);
  ctx.lineTo(x + 4, up - 5);
  ctx.lineTo(x, up);
  ctx.fill();
}
