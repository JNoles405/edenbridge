// Drawing a room seen from the inside (scripts/props/edenbridge_rooms.py), with
// its people. A room is up to three sprites: the shell, then `_front` and
// `_front2`, furniture that stands in front of some of the people. Places are
// in the model's own units and axes (x to the lower right, y to the upper
// right), so they can be read straight off the model script.

import { TROPHY_IDS, type Occupant, type RoomId, type RoomPart, type TrophyId } from "@/game";
import { drawCharacter, wantCharacter, type Anim } from "./people";
import type { Ctx } from "./draw";
import { daylight } from "./daylight";
import { drawFx } from "./fx";
import { drawSpriteAt, wantSprite } from "./sprites";

/** The scale the rooms and their people are baked at ("k" in models.json). */
const K = 2.85;
const X = 32 * K, Y = 16 * K, Z = 39.2 * K;
export const ROOM_W = 512, ROOM_H = 396;
/** The floor's middle, from the top left of the picture. */
const OX = 256, OY = 250;
export const roomAt = (x: number, y: number, z = 0): [number, number] => [OX + (x + y) * X, OY + (x - y) * Y - z * Z];

const at = roomAt;

/** x, y, way they face (x, y), what they do, how many front layers are behind them, and who the place is for. */
type Spot = [number, number, number, number, Anim, 0 | 1 | 2, RoomPart];
interface Light { x: number; y: number; z: number; r: number; flame?: number }
interface Room { spots: Spot[]; lights: Light[] }

const ROOMS: Record<RoomId, Room> = {
  tavern: {
    spots: [
      [-0.55, 0.84, 0, -1, "cheer", 0, "work"], [0.05, 0.84, 0, -1, "tend", 0, "work"], [0.62, 0.72, 0, 1, "tend", 0, "work"], [0.12, -0.08, -1, 0, "idle", 1, "work"],
      [-0.45, -0.7, 0, 1, "cheer", 1, "guest"], [0.28, -0.55, 1, 0, "idle", 0, "guest"], [-0.8, -0.35, 1, 0, "cheer", 0, "guest"], [0.95, -0.55, -1, 0, "cheer", 1, "guest"], [-0.35, 0.3, 0, 1, "idle", 1, "guest"],
    ],
    lights: [{ x: -1.17, y: 0.1, z: 0.06, r: 230, flame: 32 }, { x: 0.28, y: 0.58, z: 0.4, r: 90 }, { x: -0.45, y: -0.33, z: 0.35, r: 80 }, { x: 0.6, y: -0.53, z: 0.35, r: 80 }],
  },
  smithy: {
    spots: [[0, 0.3, 0, -1, "chop", 0, "work"], [-0.8, 0.6, 0, 1, "tend", 0, "work"], [-0.72, -0.2, -1, 0, "tend", 0, "work"], [0.95, 0.42, 0, 1, "tend", 0, "work"]],
    lights: [{ x: -0.45, y: 1.05, z: 0.36, r: 250, flame: 30 }],
  },
  bakery: {
    spots: [
      [0.05, 0.28, 0, -1, "tend", 0, "work"], [-0.1, -0.58, 0, -1, "idle", 1, "work"], [-0.42, 0.38, 0, 1, "tend", 0, "work"], [0.95, 0.55, 0, 1, "tend", 0, "work"],
      [-0.35, -1.14, 0, 1, "idle", 2, "guest"], [0.25, -1.14, 0, 1, "cheer", 2, "guest"],
    ],
    lights: [{ x: -0.35, y: 0.7, z: 0.33, r: 220, flame: 13 }],
  },
  home: {
    spots: [
      [-0.8, 0.35, -1, 0, "tend", 0, "work"], [0.25, -0.02, 0, -1, "idle", 0, "work"], [0.72, -0.35, -1, 0, "cheer", 1, "work"],
      [0.36, -1.05, 1, 0, "tend", 1, "child"], [-0.22, -0.35, 1, 0, "idle", 0, "child"], [0.25, -0.72, 0, 1, "cheer", 1, "child"], [0.35, 0.72, 0, -1, "idle", 0, "child"],
      [-0.72, -0.72, -1, 0, "tend", 0, "elder"],
    ],
    lights: [{ x: -1.17, y: 0.35, z: 0.06, r: 230, flame: 24 }, { x: 0.25, y: -0.24, z: 0.35, r: 90 }],
  },
  school: {
    spots: [
      [0.4, 0.9, 0, -1, "tend", 0, "work"], [-0.4, 0.8, 0, -1, "idle", 0, "work"], [0.95, 0.85, 0, 1, "tend", 0, "work"], [-0.95, 0.5, 1, 0, "idle", 0, "work"],
      [-0.75, -0.33, 0, 1, "idle", 1, "child"], [0.57, -0.33, 0, 1, "cheer", 1, "child"], [-0.09, -0.95, 0, 1, "idle", 2, "child"], [-0.09, -0.33, 0, 1, "tend", 1, "child"], [-0.75, -0.95, 0, 1, "cheer", 2, "child"], [0.57, -0.95, 0, 1, "idle", 2, "child"],
    ],
    lights: [{ x: 0.42, y: 0.62, z: 0.4, r: 170 }],
  },
  chapel: {
    spots: [
      [0, 0.48, 0, -1, "tend", 0, "work"], [-0.16, 0.12, 1, 0, "idle", 0, "head"], [0.16, 0.12, -1, 0, "idle", 0, "head"],
      [-0.68, -0.13, 0, 1, "idle", 0, "guest"], [0.72, -0.13, 0, 1, "cheer", 0, "guest"], [0.5, -0.73, 0, 1, "idle", 1, "guest"], [-0.55, -0.73, 0, 1, "cheer", 1, "guest"],
    ],
    lights: [{ x: -0.24, y: 0.96, z: 0.4, r: 120 }, { x: 0.24, y: 0.96, z: 0.4, r: 120 }, { x: 0, y: 0.9, z: 0.5, r: 200 }],
  },
  townhall: {
    spots: [
      [0, 0.62, 0, -1, "idle", 0, "head"], [0.46, -0.2, 1, 0, "tend", 0, "work"], [-0.95, -0.1, 1, 0, "idle", 0, "work"], [-0.95, -0.6, 1, 0, "cheer", 0, "work"],
      [0, -0.55, 0, 1, "cheer", 1, "guest"], [0.12, -0.95, 0, 1, "idle", 1, "guest"],
    ],
    lights: [{ x: -0.62, y: -0.55, z: 0.36, r: 110 }, { x: -0.62, y: -0.15, z: 0.36, r: 110 }, { x: 0.88, y: 0.04, z: 0.36, r: 110 }],
  },
  trophyhall: {
    spots: [[0.55, -0.05, -1, 0, "idle", 0, "guest"], [-0.35, -0.85, 1, 0, "cheer", 0, "guest"], [0.55, -0.95, 0, 1, "idle", 0, "guest"]],
    lights: [{ x: -1.17, y: 0.05, z: 0.06, r: 230, flame: 26 }, { x: 0.15, y: -0.42, z: 0.4, r: 150 }],
  },
};
const LAYERS: Partial<Record<RoomId, 0 | 2>> = { bakery: 2, school: 2, chapel: 2, trophyhall: 0 };

/** Where each trophy goes in the trophy hall: its middle on a wall, its foot on a plinth, the bell's crown under its beam. And how big it is to tap. */
const TROPHY_AT: Record<TrophyId, { at: [number, number, number]; mid: number; r: number }> = {
  boar: { at: [-0.92, 1.25, 0.68], mid: 0, r: 24 }, antlers: { at: [-0.3, 1.25, 0.68], mid: 0.1, r: 26 }, pike: { at: [0.34, 1.25, 0.68], mid: 0, r: 30 }, shield: { at: [0.98, 1.25, 0.68], mid: 0, r: 24 },
  club: { at: [-1.25, 0.72, 0.66], mid: 0, r: 26 }, banner: { at: [-1.25, -0.62, 0.66], mid: 0, r: 26 },
  crown: { at: [-0.55, 0.2, 0.3], mid: 0.08, r: 20 }, cup: { at: [0.05, 0.45, 0.3], mid: 0.12, r: 20 }, lantern: { at: [-0.75, -0.55, 0.3], mid: 0.12, r: 20 }, purse: { at: [0.75, 0.5, 0.3], mid: 0.08, r: 20 },
  skull: { at: [0.15, -0.42, 0.11], mid: 0.18, r: 34 }, bell: { at: [0.98, -0.5, 0.6], mid: -0.18, r: 24 },
};
/** The trophy at this point of the picture. */
export function hitTrophy(have: TrophyId[], px: number, py: number): TrophyId | null {
  let best: TrophyId | null = null, d = 1;
  for (const id of TROPHY_IDS) {
    const t = TROPHY_AT[id], [x, y] = at(t.at[0], t.at[1], t.at[2] + t.mid), q = Math.hypot(px - x, py - y) / t.r;
    if (have.includes(id) && q < d) { d = q; best = id; }
  }
  return best;
}

const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"];
export interface Placed { who: Occupant; spot: Spot; figure: string }

/** Give everyone a place: one meant for them if there is one, else any still free. Nobody stands where there is no place left, and no two look alike while there are other figures. */
export function seat(room: RoomId, people: Occupant[]): Placed[] {
  const free = [...ROOMS[room].spots], out: Placed[] = [], later: Occupant[] = [], used = new Map<string, number>();
  const put = (who: Occupant, i: number) => {
    const least = Math.min(...FIGURES.map((f) => used.get(f) ?? 0)), pool = FIGURES.filter((f) => (used.get(f) ?? 0) === least);
    const figure = pool[Math.min(pool.length - 1, Math.floor(who.look * pool.length))];
    used.set(figure, (used.get(figure) ?? 0) + 1);
    out.push({ who, spot: free.splice(i, 1)[0], figure });
  };
  for (const p of people) { const i = free.findIndex((s) => s[6] === p.part); if (i >= 0) put(p, i); else later.push(p); }
  for (const p of later) if (free.length) put(p, 0);
  return out.sort((a, b) => (a.spot[0] - a.spot[1]) - (b.spot[0] - b.spot[1]));
}

/** Two of a family can share a name. */
export const idOf = (p: Occupant) => `${p.name}|${p.role}`;

const SMALL = 0.7, TALL = 0.46;

/** Who is at this point of the picture, the nearest to the front first. */
export function hitRoom(cast: Placed[], px: number, py: number) {
  for (let i = cast.length - 1; i >= 0; i--) {
    const { who, spot } = cast[i], [x, y] = at(spot[0], spot[1]), h = TALL * Z * (who.small ? SMALL : 1);
    if (Math.abs(px - x) < 18 && py < y + 8 && py > y - h - 8) return cast[i];
  }
  return null;
}

/** Draw the room into a space ROOM_W by ROOM_H. `t` in ms drives the people; `now` the time of day. */
export function drawRoom(ctx: Ctx, room: RoomId, cast: Placed[], picked: string | null, t: number, now: number, trophies: TrophyId[] = []) {
  const { lights } = ROOMS[room], layers = LAYERS[room] ?? 1, base = `room_${room}`;
  const keys = [base, ...(layers ? [`${base}_front`] : []), ...(layers === 2 ? [`${base}_front2`] : [])];
  const held = trophies.map((id) => ({ id, key: `trophy_${id}`, d: TROPHY_AT[id].at[0] - TROPHY_AT[id].at[1] })).filter((x) => wantSprite(x.key)).sort((a, b) => a.d - b.d);
  /** The trophies that stand behind this depth and are not drawn yet. */
  const upTo = (d: number) => { while (held.length && held[0].d <= d) { const x = held.shift()!, [px, py] = at(...TROPHY_AT[x.id].at); drawSpriteAt(ctx, x.key, px, py); } };
  if (!keys.map(wantSprite).every(Boolean)) return false;
  const [ox, oy] = at(0, 0);
  drawSpriteAt(ctx, base, ox, oy);
  for (const l of lights) if (l.flame) { const [x, y] = at(l.x, l.y, l.z); drawFx(ctx, "flame", x, y, l.flame, t, l.y); }
  for (let layer = 0; layer <= layers; layer++) {
    if (layer) drawSpriteAt(ctx, keys[layer], ox, oy);
    for (const { who, spot: [x, y, fx, fy, anim, l], figure } of cast) {
      if (l !== layer || !wantCharacter(figure)) continue;
      upTo(x - y);
      const [px, py] = at(x, y);
      ctx.save();
      ctx.translate(px, py);
      if (who.small) ctx.scale(SMALL, SMALL);
      ctx.fillStyle = idOf(who) === picked ? "rgba(253,224,71,0.45)" : "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawCharacter(ctx, figure, anim, fx, -fy, t + who.look * 5000, 0, 0);
      ctx.restore();
    }
  }
  upTo(Infinity);
  // Sparks off the anvil as the hammer lands.
  if (room === "smithy" && cast.some((c) => c.spot[4] === "chop")) {
    const smith = cast.find((c) => c.spot[4] === "chop")!, beat = (((t + smith.who.look * 5000) / 1000) * 9) % 8 - 5, [x, y] = at(0, 0.02, 0.32);
    if (beat > 0 && beat < 2.4) for (let i = 0; i < 9; i++) {
      const a = -Math.PI * (0.1 + 0.8 * ((i * 0.618) % 1)), d = beat * (7 + (i % 3) * 4);
      ctx.fillStyle = `rgba(255,${190 + (i % 3) * 20},90,${1 - beat / 2.4})`;
      ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d + beat * beat * 2.5, 1.8, 1.8);
    }
  }
  const day = daylight(now);
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = day.strength * 0.85;
  ctx.fillStyle = day.tint;
  ctx.fillRect(0, 0, ROOM_W, ROOM_H);
  ctx.globalCompositeOperation = "soft-light";
  for (const l of lights) {
    const [x, y] = at(l.x, l.y, l.z), g = ctx.createRadialGradient(x, y, 2, x, y, l.r);
    g.addColorStop(0, "#ffd9a0");
    g.addColorStop(1, "rgba(255,190,110,0)");
    ctx.globalAlpha = (l.flame ? 0.45 : 0.15) + day.lights * 0.5 + Math.sin(t / 130 + l.x * 9) * 0.04;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ROOM_W, ROOM_H);
  }
  // The light spilled past the walls: keep only what the room covers.
  ctx.globalCompositeOperation = "destination-in";
  ctx.globalAlpha = 1;
  drawSpriteAt(ctx, base, ox, oy);
  ctx.restore();
  return true;
}
