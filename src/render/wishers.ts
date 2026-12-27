// A thought over somebody's head who has a wish: a small cloud, gold once a
// promise to them can be kept. At most a few at a time, so the streets stay
// clear. Who wishes for what is worked out in game/wishes.ts.

import { dayfolkOf, wishMet, wishOf, type Analysis, type GameState, type Who } from "@/game";
import { P, type Ctx } from "./draw";
import { figures } from "./folk";

/** Thoughts shown at once, besides those of people who were promised something. */
export const THOUGHTS = 5;
type Mind = 0 | 1 | 2 | 3;
/** The clouds of the last frame, to be tapped. */
let shown: { who: Who; x: number; y: number; r: number }[] = [];
export const thoughtAt = (wx: number, wy: number, slack: number): Who | null =>
  shown.map((c) => ({ c, d: Math.hypot(c.x - wx, c.y - wy) })).filter((o) => o.d <= o.c.r + slack).sort((p, q) => p.d - q.d)[0]?.c.who ?? null;
export const noThoughts = () => { shown = []; };
/** What was last found, and when: looked at again every few seconds, or at once when a promise is made or kept. */
const FRESH_MS = 4000;
let minds = new Map<string, { mind: Mind; at: number }>(), town: { seed: number; wishes: GameState["wishes"] } | null = null;

const nameOf = (who: Who) => ("at" in who ? `${who.at}:${who.i}` : `r${who.road}`);
/** 0 nothing, 1 a wish, 2 promised, 3 promised and true. */
function mindOf(s: GameState, a: Analysis, who: Who, now: number): Mind {
  const w = wishOf(s, a, who, now), key = dayfolkOf(s, a, who, now)?.key, held = !!w && !!s.wishes?.held.some((x) => x.key === key);
  const mind: Mind = !w ? 0 : !held ? 1 : wishMet(s, a, w) !== null ? 3 : 2;
  return mind;
}

export function drawThoughts(ctx: Ctx, s: GameState, a: Analysis, now: number, t: number, skip: Who | null, z: number, visible: (sx: number, sy: number) => boolean) {
  if (town?.seed !== s.seed || town.wishes?.held.length !== s.wishes?.held.length || town.wishes?.done !== s.wishes?.done) { town = { seed: s.seed, wishes: s.wishes }; minds = new Map(); }
  shown = [];
  let left = THOUGHTS, asked = 0;
  for (const f of figures()) {
    const [x, y] = P(f.x, f.y), id = nameOf(f.who);
    if (!visible(x, y) || (skip && nameOf(skip) === nameOf(f.who))) continue;
    // Working out a wish takes a moment, so only a few faces are looked at in one frame.
    let had = minds.get(id);
    if ((!had || t - had.at > FRESH_MS) && asked++ < 2) minds.set(id, (had = { mind: mindOf(s, a, f.who, now), at: t }));
    const mind = had?.mind;
    if (!mind || (mind === 1 && left-- <= 0)) continue;
    const scale = Math.max(1, 1.7 / z), up = y - 25 + Math.sin(t / 600 + f.x) * 0.8;
    cloud(ctx, x, up, mind, scale);
    shown.push({ who: f.who, x, y: up - 4 * scale, r: 8 * scale });
  }
}

function cloud(ctx: Ctx, x: number, y: number, mind: Mind, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = mind === 3 ? "#ffd866" : "rgba(253,247,232,0.94)";
  ctx.strokeStyle = "rgba(59,42,26,0.55)";
  ctx.lineWidth = 0.7;
  const puffs: [number, number, number][] = [[-4, -4, 3.4], [0, -6, 4.2], [4.2, -4, 3.3], [0, -3, 3.6]];
  for (const pass of ["stroke", "fill"] as const) for (const [px, py, r] of [...puffs, [2, 2.4, 1.3], [3.4, 5, 0.8]] as [number, number, number][]) { ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx[pass](); }
  // A heart, the same as on their card.
  ctx.fillStyle = mind === 1 ? "#b9808c" : "#d0455f";
  ctx.beginPath();
  ctx.moveTo(0, -1.6);
  ctx.bezierCurveTo(-4.6, -4.8, -2.6, -8.4, 0, -6.4);
  ctx.bezierCurveTo(2.6, -8.4, 4.6, -4.8, 0, -1.6);
  ctx.fill();
  ctx.restore();
}
