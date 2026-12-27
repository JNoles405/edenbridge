// What the seasons leave lying about for somebody to pick up (game/finds.ts),
// and the animals of the park in their pens (game/animals.ts). Blender models
// (scripts/props/edenbridge_ages.py); only the glint over a find is drawn here.

import { ANIMAL_IDS, FIND_IDS, type AnimalId, type Building, type GameState, MAP_SIZE, BUILDINGS, TREASURE_IDS, walkAskOf } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawSprite } from "./sprites";

type Obj = { depth: number; draw: () => void };
type Spot = [number, number];

export const AGE_SPRITES = [
  ...FIND_IDS.map((f) => `find_${f}`),
  ...TREASURE_IDS.map((id) => `treasure_${id}`), "map_piece", "dug_hole",
  ...ANIMAL_IDS.flatMap((a) => [`pen_${a}`, ...["a", "s"].flatMap((p) => ["xp", "yp"].map((d) => `zoo_${a}_${p}_${d}`))]),
];

/** The find under a tap, in world pixels. `slack` widens it for a finger. */
export function findAt(s: GameState, wx: number, wy: number, slack: number): number | null {
  let best: number | null = null, near = Infinity;
  for (const o of s.finds?.out ?? []) {
    const [px, py] = P(o.x + 0.5, o.y + 0.5), dx = Math.abs(wx - px), dy = Math.abs(wy - (py - 8));
    if (dx > 17 + slack || dy > 17 + slack || dx + dy >= near) continue;
    near = dx + dy;
    best = o.n;
  }
  return best;
}

/** Whether a tap is on the thing somebody lost (walk.ts). */
export function lostAt(s: GameState, wx: number, wy: number, slack: number): number | null {
  const k = walkAskOf(s);
  if (k?.kind !== "lost") return null;
  const [px, py] = P(k.x + 0.5, k.y + 0.5);
  return Math.abs(wx - px) <= 16 + slack && Math.abs(wy - (py - 9)) <= 16 + slack ? k.y * MAP_SIZE + k.x : null;
}
/** It lies there with a glint now and then and no ring: it is for looking for. */
export function lostDraws(ctx: Ctx, s: GameState, t: number): Obj[] {
  const k = walkAskOf(s);
  if (k?.kind !== "lost") return [];
  return [{ depth: k.x + k.y + 1, draw: () => {
    drawSprite(ctx, `lost_${k.id}`, k.x + 0.5, k.y + 0.5);
    const u = (t / 3400) % 1, [px, py] = P(k.x + 0.5, k.y + 0.5);
    if (u < 0.24) glint(ctx, px + 6, py - 18, Math.sin((u / 0.24) * Math.PI));
  } }];
}

/** The holes dug in the wrong places while a map is being followed (treasure.ts). */
export function holeDraws(ctx: Ctx, s: GameState): Obj[] {
  return (s.treasure?.map?.holes ?? []).map(([x, y]) => ({ depth: x + y + 0.9, draw: () => drawSprite(ctx, "dug_hole", x + 0.5, y + 0.5) }));
}

/** The door a message is for: its plot outlined in gold and a pointer over it, on top of everything, since a town has many houses alike. */
export function drawErrand(ctx: Ctx, s: GameState, t: number) {
  const k = walkAskOf(s), b = k?.kind === "word" ? s.buildings.find((x) => x.id === k.to) : undefined;
  if (!b) return;
  const n = BUILDINGS[b.type].size, beat = 0.5 + 0.5 * Math.sin(t / 380), [mx, my] = P(b.x + n / 2, b.y + n / 2), up = my - 34 - n * 14 + Math.sin(t / 260) * 2.5;
  ctx.strokeStyle = `rgba(255,216,102,${0.55 + 0.4 * beat})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ([[0, 0], [n, 0], [n, n], [0, n]] as const).forEach(([x, y], i) => { const [px, py] = P(b.x + x, b.y + y); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "#ffd866";
  ctx.strokeStyle = "rgba(60,36,12,0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(mx - 7, up - 9);
  ctx.lineTo(mx + 7, up - 9);
  ctx.lineTo(mx, up);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

/** A small four-pointed glint, `k` from 0 to 1. */
function glint(ctx: Ctx, x: number, y: number, k: number) {
  const r = 5.5 * k;
  ctx.fillStyle = `rgba(255,250,215,${0.95 * k})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.24 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.fill();
}

export function findDraws(ctx: Ctx, s: GameState, t: number, visible: (x: number, y: number) => boolean): Obj[] {
  return (s.finds?.out ?? []).filter((o) => visible(...P(o.x + 0.5, o.y + 0.5))).map((o) => ({
    depth: o.x + o.y + 1,
    draw: () => {
      const [px, py] = P(o.x + 0.5, o.y + 0.5), beat = 0.5 + 0.5 * Math.sin(t / 520 + o.n);
      // A pale ring on the ground, so that it is not taken for more grass.
      ctx.strokeStyle = `rgba(255,244,190,${0.25 + 0.4 * beat})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py, 17 + beat * 2, 8.5 + beat, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawSprite(ctx, `find_${o.id}`, o.x + 0.5, o.y + 0.5);
      const u = (t / 2600 + hash(o.n, 3)) % 1;
      if (u < 0.3) glint(ctx, px - 9 + 18 * hash(o.n, Math.floor(t / 2600 + hash(o.n, 3))), py - 20, Math.sin((u / 0.3) * Math.PI));
    },
  }));
}

/** Where the two of a kind stand, from the middle of their pen: clear of each other and of what is built there (edenbridge_ages.py). */
const STAND: Record<AnimalId, [Spot, Spot]> = {
  bear: [[-0.3, 0.36], [0.34, -0.02]],
  lynx: [[-0.27, 0.3], [0.3, 0.32]],
  beaver: [[0.2, 0.06], [-0.4, 0.44]],
  owl: [[-0.22, 0.2], [0.26, -0.2]],
  heron: [[-0.2, 0.26], [0.24, -0.04]],
  ibex: [[-0.28, 0.4], [0.34, 0.14]],
};
/** Pen `i`, from the middle of the park: the front row first, where they are seen best. */
const pen = (i: number): Spot => [(i % 3 - 1) * 1.27, i < 3 ? 1.2 : -1.2];

/** The homes that have been built and whoever lives in them. They change their pose now and then, and never leave their place. */
export function parkDraws(ctx: Ctx, b: Building, s: GameState, t: number, winter: boolean): Obj[] {
  const cx = b.x + 2, cy = b.y + 2, homes = (s.park?.homes ?? []).map((id, i) => ({ id, i, at: pen(i) }));
  return homes.sort((p, q) => p.at[0] + p.at[1] - q.at[0] - q.at[1]).map(({ id, i, at }, k) => ({
    // All of it stands inside the park's own footprint, so it goes right after the park.
    depth: b.x + b.y + 4 + 0.001 * (k + 1),
    draw: () => {
      const x = cx + at[0], y = cy + at[1], n = s.park?.found[id] ?? 0;
      const live = () => STAND[id].map((p, j) => ({ p, j })).slice(0, n).sort((p, q) => p.p[0] + p.p[1] - q.p[0] - q.p[1]).forEach(({ p, j }) => {
        const slot = Math.floor(t / (6000 + 2300 * j + 700 * i) + hash(b.id, i * 2 + j) * 9);
        drawSprite(ctx, `zoo_${id}_${hash(slot, i * 7 + j) < 0.55 ? "a" : "s"}_${j ? "yp" : "xp"}`, x + p[0], y + p[1]);
      });
      const home = () => drawSprite(ctx, `pen_${id}`, x, y, 1, winter ? "roofsnow" : undefined);
      // The owls sit inside their cage: its bars pass in front of them.
      if (id === "owl") { live(); home(); } else { home(); live(); }
    },
  }));
}
