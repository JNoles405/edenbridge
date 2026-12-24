// A play at the theatre: the players on the stage, and people on the benches.
// The numbers match the models (theatre in scripts/props/edenbridge_trades.py):
// the stage is at the back of the plot, facing the benches. Purely visual.

import { BUILDINGS, PLAYS, seatsOf, showOn, theatreOf, type GameState } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { VILLAGERS, drawCharacter } from "./people";

type Obj = { depth: number; draw: () => void };
/** The stage floor, in model units up, and how far it is behind the middle of the plot. */
const STAGE_Z = 0.26 * 39.2, STAGE_Y = 0.62;
/** Bench rows in front of the middle, and the two halves of each. */
const ROWS = [0.42, 0.8, 1.18], SIDES = [-0.62, 0.62];
const PLACES = ROWS.flatMap((y) => SIDES.flatMap((x) => [-0.27, 0, 0.27].map((d) => [x + d, y] as [number, number])));
/** A player stands and speaks this long, then crosses the stage. */
const SCENE = 5200;

/** Where player `i` is on the stage (each keeps to a part of it, clear of the curtains): x and y from the middle of the plot, and which way they are walking. */
export function playerAt(i: number, id: number, t: number) {
  const u = t / SCENE + i * 0.37, n = Math.floor(u), f = u - n, x = (k: number) => -0.5 + i * 0.36 + (hash(id * 7 + i, k) - 0.5) * 0.4, y = -STAGE_Y + [0.12, -0.2, 0.1][i % 3];
  const a = x(n), b = x(n + 1), go = f > 0.7 ? (f - 0.7) / 0.3 : 0;
  return { x: a + (b - a) * go, y, dir: go > 0 && Math.abs(b - a) > 0.05 ? Math.sign(b - a) : 0, bow: hash(id + i, n + 90) > 0.72 };
}

export function stageDraws(ctx: Ctx, s: GameState, now: number, t: number, night: boolean, visible: (x: number, y: number) => boolean, lights: [number, number, number, number][]): Obj[] {
  const b = theatreOf(s), show = showOn(s, now);
  if (!b || !show || b.construction) return [];
  const half = BUILDINGS.theatre.size / 2, cx = b.x + half, cy = b.y + half;
  if (!visible(...P(cx, cy))) return [];
  if (night) for (const x of [-0.7, 0.7]) lights.push([cx + x, cy - STAGE_Y + 0.3, 20, 46]);
  const draw = () => {
    const cast = PLAYS[show.play].cast.map((who, i) => ({ who, ...playerAt(i, b.id, t) })).sort((p, q) => p.x + p.y - q.x - q.y);
    cast.forEach((p, i) => {
      const [px, py] = P(cx + p.x, cy + p.y, STAGE_Z);
      drawCharacter(ctx, p.who, p.dir ? "walk" : p.bow ? "cheer" : "idle", p.dir, p.dir ? 0 : 1, t + i * 640, px, py);
    });
    const n = Math.ceil(PLACES.length * Math.min(1, show.guests / seatsOf(b.level)));
    const taken = PLACES.map((p, k) => ({ p, k, r: hash(b.id, k + 300) })).sort((p, q) => p.r - q.r).slice(0, n).sort((p, q) => p.p[0] + p.p[1] - q.p[0] - q.p[1]);
    for (const { p: [x, y], k } of taken) {
      // Now and then a row claps.
      const claps = hash(Math.floor(t / 3000), k) > 0.86;
      drawCharacter(ctx, VILLAGERS[Math.floor(hash(k, b.id) * VILLAGERS.length)], claps ? "cheer" : "idle", 0, -1, t + k * 370, ...P(cx + x, cy + y));
    }
  };
  return [{ depth: cx + cy + 0.01, draw }];
}
