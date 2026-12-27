// Drawing the Great Hall (scripts/props/edenbridge_hall.py) with whatever the
// mayor has put in it (game/hall.ts), in the same units as the other rooms.

import { HALL_BAYS, HALL_CELLS, spanOf, trophyIn, whereOf, type HallPiece, type Occupant } from "@/game";
import type { Ctx } from "./draw";
import { daylight } from "./daylight";
import { drawFx } from "./fx";
import { ROOM_H, ROOM_W, roomAt } from "./inside";
import { drawCharacter, wantCharacter, type Anim } from "./people";
import { drawSpriteAt, spriteSolid, wantSprite } from "./sprites";

const S = 1.3, CELL = 0.42, EDGE = 1.26, BAY = (2 * S) / HALL_BAYS, X = 32 * 2.85, Y = 16 * 2.85, Z = 39.2 * 2.85;

/** The floor under a piece, middle first. */
const middle = (p: HallPiece): [number, number] => { const [w, d] = spanOf(p); return [-EDGE + (p.at[0] + w / 2) * CELL, EDGE - (p.at[1] + d / 2) * CELL]; };
/** The foot of the wall in this bay. */
const bayAt = (wall: number, bay: number): [number, number] => (wall ? [-S + (bay + 0.5) * BAY, S] : [-S, S - (bay + 0.5) * BAY]);
export const hallKey = (p: HallPiece) => { const t = trophyIn(p.id); return t ? `trophy_${t}` : `hall_${p.id}_${whereOf(p.id) === "wall" ? (p.at[0] ? "a" : "b") : p.turn ? "b" : "a"}`; };

/** The cell under a point of the picture, not rounded, and off the floor when it is outside 0 to HALL_CELLS. */
export function cellUnder(px: number, py: number): [number, number] {
  const [ox, oy] = roomAt(0, 0), u = (px - ox) / X, v = (py - oy) / Y;
  return [((u + v) / 2 + EDGE) / CELL, (EDGE - (u - v) / 2) / CELL];
}
/** The wall and bay under a point: the nearest one, by the middle of what hangs there. */
export function bayUnder(px: number, py: number): [number, number] {
  let best: [number, number] = [0, 0], d = Infinity;
  for (const wall of [0, 1]) for (let b = 0; b < HALL_BAYS; b++) {
    const [x, y] = roomAt(...bayAt(wall, b), 0.55), q = Math.hypot(px - x, (py - y) * 0.7);
    if (q < d) { d = q; best = [wall, b]; }
  }
  return best;
}

/** Where a piece's picture stands on the canvas. */
function footOf(p: HallPiece): [number, number] {
  const trophy = trophyIn(p.id);
  if (whereOf(p.id) !== "wall") return roomAt(...middle(p), trophy ? 0.3 : 0);
  const [x, y] = bayAt(p.at[0], p.at[1]);
  return trophy ? roomAt(x + (p.at[0] ? 0 : 0.05), y - (p.at[0] ? 0.05 : 0), 0.66) : roomAt(x, y);
}
/** Whether the picture of a piece is under the finger, or near enough. */
function under(p: HallPiece, px: number, py: number) {
  const [x, y] = footOf(p), key = hallKey(p);
  return [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]].some(([a, b]) => spriteSolid(key, px + a - x, py + b - y) || (!!trophyIn(p.id) && whereOf(p.id) === "floor" && spriteSolid("hall_plinth_a", px + a - x, py + b - y - 0.3 * Z)));
}

/** Back to front: whatever is behind another in either direction is drawn first. */
function inOrder<T extends { at: [number, number]; size: [number, number] }>(list: T[]): T[] {
  const left = [...list].sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1]), out: T[] = [];
  const behind = (a: T, b: T) => (a.at[0] + a.size[0] <= b.at[0] && a.at[1] < b.at[1] + b.size[1]) || (a.at[1] + a.size[1] <= b.at[1] && a.at[0] < b.at[0] + b.size[0]);
  while (left.length) {
    const i = left.findIndex((b) => !left.some((a) => a !== b && behind(a, b)));
    out.push(left.splice(Math.max(0, i), 1)[0]);
  }
  return out;
}

/** The piece at this point of the picture, the front one first; a rug only where nothing stands. */
export function hitHall(out: HallPiece[], px: number, py: number): number {
  const stand = inOrder(out.map((p, i) => ({ i, at: p.at, size: spanOf(p) })).filter((q) => whereOf(out[q.i].id) === "floor"));
  for (const { i } of stand.reverse()) if (under(out[i], px, py)) return i;
  for (let i = 0; i < out.length; i++) if (whereOf(out[i].id) === "wall" && under(out[i], px, py)) return i;
  const [c, r] = cellUnder(px, py);
  return out.findIndex((p) => { const [w, d] = spanOf(p); return whereOf(p.id) === "rug" && c >= p.at[0] && c < p.at[0] + w && r >= p.at[1] && r < p.at[1] + d; });
}

const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"], ANIMS: Anim[] = ["idle", "cheer", "idle"];
export interface Guest { who: Occupant; at: [number, number]; figure: string }
/** People stand where nothing does, spread over the floor. */
export function guests(out: HallPiece[], people: Occupant[]): Guest[] {
  const taken = new Set<string>(), got: Guest[] = [];
  for (const p of out) if (whereOf(p.id) === "floor") { const [w, d] = spanOf(p); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) taken.add(`${p.at[0] + i},${p.at[1] + j}`); }
  for (const who of people.slice(0, 4)) {
    let best: [number, number] | null = null, far = -1;
    for (let j = 1; j < HALL_CELLS; j++) for (let i = 1; i < HALL_CELLS; i++) {
      if (taken.has(`${i},${j}`)) continue;
      const q = Math.min(3, ...got.map((g) => Math.hypot(g.at[0] - i, g.at[1] - j))) + ((who.look * 97 + i * 0.37 + j * 0.71) % 1);
      if (q > far) { far = q; best = [i, j]; }
    }
    if (!best) break;
    taken.add(best.join());
    got.push({ who, at: best, figure: FIGURES[(Math.floor(who.look * 6) + got.length) % 6] });
  }
  return got;
}

export interface HallScene { out: HallPiece[]; cast: Guest[]; /** The piece taken hold of. */ held?: number | null; /** Where it would go, while it is dragged. */ ghost?: { piece: HallPiece; fits: boolean } | null; /** Show the floor's cells and the walls' bays. */ grid?: boolean }

const cell = (ctx: Ctx, at: [number, number], size: [number, number], fill: string) => {
  const c = (i: number, j: number) => roomAt(-EDGE + i * CELL, EDGE - j * CELL, 0.012), [a, b] = at, [w, d] = size;
  ctx.fillStyle = fill;
  ctx.beginPath();
  [c(a, b), c(a + w, b), c(a + w, b + d), c(a, b + d)].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.fill();
};
const bay = (ctx: Ctx, wall: number, b: number, fill: string) => {
  const [x, y] = bayAt(wall, b), h = BAY / 2 - 0.04, c = (u: number, z: number) => roomAt(x + (wall ? u : 0), y + (wall ? 0 : u), z);
  ctx.fillStyle = fill;
  ctx.beginPath();
  [c(-h, 0.26), c(h, 0.26), c(h, 0.94), c(-h, 0.94)].forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.fill();
};

function place(ctx: Ctx, p: HallPiece, t: number) {
  const key = hallKey(p);
  if (whereOf(p.id) === "wall") {
    drawSpriteAt(ctx, key, ...footOf(p));
    if (p.id === "hearth") { const [x, y] = bayAt(p.at[0], p.at[1]), [fx, fy] = roomAt(x + (p.at[0] ? 0 : 0.13), y - (p.at[0] ? 0.13 : 0), 0.06); drawFx(ctx, "flame", fx, fy, 24, t, y); }
    return;
  }
  if (trophyIn(p.id)) drawSpriteAt(ctx, "hall_plinth_a", ...roomAt(...middle(p)));
  drawSpriteAt(ctx, key, ...footOf(p));
}

/** Draw the hall into a space ROOM_W by ROOM_H; false while its pictures are on their way. */
export function drawHall(ctx: Ctx, { out, cast, held, ghost, grid }: HallScene, t: number, now: number): boolean {
  const keys = ["room_great", ...out.map(hallKey), ...(ghost ? [hallKey(ghost.piece)] : []), ...(out.some((p) => trophyIn(p.id)) || (ghost && trophyIn(ghost.piece.id)) ? ["hall_plinth_a"] : [])];
  if (!keys.map(wantSprite)[0]) return false;
  const [ox, oy] = roomAt(0, 0), hold = held ?? -1;
  drawSpriteAt(ctx, "room_great", ox, oy);
  if (grid) {
    for (let i = 0; i < HALL_CELLS; i++) for (let j = 0; j < HALL_CELLS; j++) if ((i + j) % 2) cell(ctx, [i, j], [1, 1], "rgba(255,255,255,0.09)");
    if (ghost && whereOf(ghost.piece.id) === "wall") for (const w of [0, 1]) for (let b = 0; b < HALL_BAYS; b++) bay(ctx, w, b, "rgba(255,255,255,0.16)");
  }
  const lit = out[hold] && !ghost ? out[hold] : null;
  if (lit && whereOf(lit.id) === "wall") bay(ctx, lit.at[0], lit.at[1], "rgba(253,224,71,0.45)");
  out.forEach((p, i) => { if (whereOf(p.id) === "wall" && !(ghost && i === hold)) place(ctx, p, t); });
  out.forEach((p, i) => { if (whereOf(p.id) === "rug" && !(ghost && i === hold)) place(ctx, p, t); });
  if (lit && whereOf(lit.id) !== "wall") cell(ctx, lit.at, spanOf(lit), "rgba(253,224,71,0.45)");
  if (ghost) {
    const c = ghost.fits ? "rgba(74,222,128,0.5)" : "rgba(248,113,113,0.5)";
    if (whereOf(ghost.piece.id) === "wall") bay(ctx, ghost.piece.at[0], ghost.piece.at[1], c); else cell(ctx, ghost.piece.at, spanOf(ghost.piece), c);
  }
  type Thing = { at: [number, number]; size: [number, number]; draw: () => void };
  const things: Thing[] = out.flatMap((p, i) => (whereOf(p.id) === "floor" && !(ghost && i === hold) ? [{ at: p.at, size: spanOf(p), draw: () => place(ctx, p, t) }] : []));
  for (const g of cast) {
    if (!wantCharacter(g.figure)) continue;
    const [x, y] = roomAt(-EDGE + (g.at[0] + 0.5) * CELL, EDGE - (g.at[1] + 0.5) * CELL), side = g.who.look > 0.5;
    things.push({ at: g.at, size: [1, 1], draw: () => {
      ctx.save();
      ctx.translate(px(x), px(y));
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCharacter(ctx, g.figure, ANIMS[Math.floor(g.who.look * 3) % 3], side ? 1 : 0, side ? 0 : 1, t + g.who.look * 5000, 0, 0);
      ctx.restore();
    } });
  }
  for (const x of inOrder(things)) x.draw();
  if (ghost) { ctx.save(); ctx.globalAlpha = 0.85; place(ctx, ghost.piece, t); ctx.restore(); }
  // Evening comes in, and the fires and candles hold it off.
  const day = daylight(now), lights = out.flatMap((p) => {
    if (p.id === "hearth") { const [x, y] = bayAt(p.at[0], p.at[1]); return [{ at: roomAt(x, y, 0.2), r: 210 }]; }
    if (p.id === "candles" || p.id === "table" || p.id === "desk" || p.id === "t_lantern") return [{ at: roomAt(...middle(p), p.id === "candles" ? 0.6 : 0.3), r: p.id === "candles" ? 150 : 100 }];
    return [];
  });
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = day.strength * 0.8;
  ctx.fillStyle = day.tint;
  ctx.fillRect(0, 0, ROOM_W, ROOM_H);
  ctx.globalCompositeOperation = "soft-light";
  for (const l of lights) {
    const g = ctx.createRadialGradient(l.at[0], l.at[1], 2, l.at[0], l.at[1], l.r);
    g.addColorStop(0, "#ffd9a0");
    g.addColorStop(1, "rgba(255,190,110,0)");
    ctx.globalAlpha = 0.18 + day.lights * 0.5 + Math.sin(t / 130 + l.at[0]) * 0.04;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ROOM_W, ROOM_H);
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 1;
  drawSpriteAt(ctx, "room_great", ox, oy);
  ctx.restore();
  return true;
}
const px = (v: number) => Math.round(v * 2) / 2;
