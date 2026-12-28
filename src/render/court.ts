// The mayor's court: the thing they quarrel over on a table in the middle of the
// panelled hall, and the two of them either side of it. The room and the way
// people stand in it are the Great Hall's (hall.ts).

import type { HallPiece } from "@/game";
import type { Ctx } from "./draw";
import { drawHall, type Guest } from "./hall";
import { roomAt } from "./inside";
import { label } from "./pastimes";
import { drawSpriteAt, wantSprite } from "./sprites";

const DRESS: HallPiece[] = [{ id: "throne", at: [2, 0] }, { id: "candles", at: [0, 0] }, { id: "candles", at: [0, 2] }, { id: "rug_long", at: [1, 2] }];
export interface CourtScene { thing: string; a: string; b: string; /** Who is talking. */ says: "a" | "b" | null; /** 0 to 1, the same for the same person. */ look: [number, number] }
const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"], PLACES: [number, number][] = [[1, 4], [4, 1]];

/** False while its pictures are on their way. */
export function drawCourt(ctx: Ctx, { thing, a, b, says, look }: CourtScene, t: number, now: number): boolean {
  const here = [wantSprite("court_table"), wantSprite(thing)].every(Boolean), i = Math.floor(look[0] * 6), j = Math.floor(look[1] * 5), figures = [FIGURES[i], FIGURES[(i + 1 + j) % 6]];
  const cast: Guest[] = [a, b].map((name, k) => ({ at: PLACES[k], figure: figures[k], who: { name, role: "", says: "", part: "work", look: says === (k ? "b" : "a") ? 0.4 : 0.1 + 0.04 * k } as Guest["who"] }));
  if (!drawHall(ctx, { out: DRESS, cast, grid: false }, t, now) || !here) return false;
  const [x, y] = roomAt(0, 0), [tx, ty] = roomAt(0, 0, 0.42);
  drawSpriteAt(ctx, "court_table", x, y);
  drawSpriteAt(ctx, thing, tx, ty);
  [a, b].forEach((name, k) => {
    const [c, r] = PLACES[k], [px, py] = roomAt(-1.26 + (c + 0.5) * 0.42, 1.26 - (r + 0.5) * 0.42), on = says === (k ? "b" : "a");
    label(ctx, name, px, py - 80 - (on ? 3 * Math.abs(Math.sin(t / 180)) : 0), on ? 19 : 16, on ? "#ffe08a" : "#fff7e0");
  });
  return true;
}
