// Tapping people: which figure is under a point on the map, and where a figure
// is now, so the camera can follow them. People are the workers of people.ts
// and the walkers of effects.ts; who they are is worked out in game/people.ts.

import { BUILDINGS, type BuildingType, type Who } from "@/game";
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

/** Whether somebody is out of doors within a step or so of a building. */
export function besideDoor(who: Who, b: { x: number; y: number; type: BuildingType }): boolean {
  const f = figures().find((x) => sameWho(x.who, who)), n = BUILDINGS[b.type].size;
  return !!f && Math.hypot(Math.max(b.x - f.x, 0, f.x - b.x - n), Math.max(b.y - f.y, 0, f.y - b.y - n)) < 1.3;
}
/** Somebody else within a few steps of the person followed, to overhear. */
export function neighbourOf(who: Who, reach = 3.2): Who | null {
  const all = figures(), me = all.find((f) => sameWho(f.who, who));
  if (!me) return null;
  const by = all.filter((f) => f !== me).map((f) => ({ f, d: Math.hypot(f.x - me.x, f.y - me.y) })).filter((o) => o.d <= reach).sort((a, b) => a.d - b.d);
  return by[0]?.f.who ?? null;
}
/** Somebody out of doors to walk with, other than the last. People on the streets come before people at their work. */
export function somebodyOut(last: Who | null): Who | null {
  const all = figures().filter((f) => !sameWho(f.who, last)), out = new Set(errandsOut().map((e) => `${e.b}:${e.i}`)), street = all.filter((f) => "road" in f.who || out.has(`${f.who.at}:${f.who.i}`)), list = street.length ? street : all;
  return list[Math.floor(Math.random() * list.length)]?.who ?? null;
}

/** What somebody says, over their head. `z` is the camera's zoom: the words stay one size on the screen. */
export function drawSaying(ctx: Ctx, who: Who, text: string, z: number) {
  const at = placeOf(who);
  if (!at) return;
  const px = 13, pad = 9, wide = 190;
  ctx.save();
  ctx.translate(at[0], at[1] - TALL - 6);
  ctx.scale(1 / z, 1 / z);
  ctx.font = `500 ${px}px system-ui, sans-serif`;
  const lines: string[] = [];
  for (const w of text.split(" ")) {
    const with_ = lines.length ? `${lines.at(-1)} ${w}` : w;
    if (lines.length && ctx.measureText(with_).width <= wide) lines[lines.length - 1] = with_; else lines.push(w);
  }
  const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2, h = lines.length * (px + 4) + pad * 1.4;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h - 8, w, h, 9);
  ctx.moveTo(-6, -8.5);
  ctx.lineTo(0, 0);
  ctx.lineTo(6, -8.5);
  ctx.fillStyle = "rgba(253,247,232,0.96)";
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 6;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#3b2a1a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  lines.forEach((l, i) => ctx.fillText(l, 0, -h - 8 + pad * 0.7 + (i + 0.5) * (px + 4)));
  ctx.restore();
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
