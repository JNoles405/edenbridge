// The lantern market (game/lantern.ts): the stalls and their crowd in the town
// square on a market evening, and the close view where the evening is played.
// Blender models (scripts/props/edenbridge_lantern.py). Nothing is stored.

import { BELLS, GUESTS_A_BELL, LANTERN_TOWNHALL, RESOURCES, lanternTime, type Analysis, type GameState, type Guest, type Resource, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { browsers, fairSpots } from "./guestfair";
import { VILLAGERS, drawCharacter } from "./people";
import { drawSprite, drawSpriteAt } from "./sprites";

type Obj = { depth: number; draw: () => void };
const ORDER = ["lantern_pole", "lantern_cloth", "lantern_food", "lantern_craft"];

/** Where the pole and the stalls stand: the fair's ground, past the places a guest fair is using. */
export function lanternSpots(s: GameState, a: Analysis, terrain: TerrainMap, now: number): [number, number][] {
  if (a.townhallLevel < LANTERN_TOWNHALL || !lanternTime(s, now).open) return [];
  const taken = s.guestFair && now < s.guestFair.endsAt ? s.guestFair.stalls.length + 1 : 0;
  return fairSpots(s, a, terrain).slice(taken, taken + ORDER.length);
}

export function lanternDraws(ctx: Ctx, s: GameState, a: Analysis, terrain: TerrainMap, now: number, t: number, villagers: boolean, visible: (x: number, y: number) => boolean) {
  const objs: Obj[] = [], lights: [number, number, number, number][] = [];
  lanternSpots(s, a, terrain, now).forEach(([x, y], i) => {
    const cx = x + 0.5, cy = y + 0.5;
    if (!visible(...P(cx, cy))) return;
    objs.push({ depth: cx + cy, draw: () => drawSprite(ctx, ORDER[i], cx, cy) });
    lights.push([cx, cy, i ? 18 : 26, i ? 62 : 80]);
    if (villagers) objs.push(...browsers(ctx, s, a, terrain, cx, cy, i + 40, i ? 4 : 2, t));
  });
  return { objs, lights };
}

// ------------------------------------------------------------- the close view

export const SCENE_W = 360, SCENE_H = 268;
/** Seconds between two guests, and that each takes from first step to last. */
const EVERY = 1.25, STAY = 3.4;
export const BELL_S = EVERY * (GUESTS_A_BELL - 1) + STAY;
const CLOTH: Resource[] = ["wool", "cloth", "books"], CRAFT: Resource[] = ["wood", "stone", "planks", "iron", "tools", "glass", "fine"];
const stallOf = (r: Resource) => `lanternbig_${CLOTH.includes(r) ? "cloth" : CRAFT.includes(r) ? "craft" : "food"}`;
const AT = [0, 1, 2].map((i) => ({ x: 104 + i * 88, y: 122 + i * 44 }));
const SAYS = { dear: ["Too dear!", "How much?!", "Not at that price"], gone: ["None left?", "Sold out!"] };

function picture(ctx: Ctx, sheet: HTMLImageElement, r: Resource, x: number, y: number, size: number) {
  if (!sheet.complete || !sheet.naturalWidth) return;
  const c = sheet.naturalWidth / 6, i = RESOURCES.indexOf(r);
  ctx.drawImage(sheet, (i % 6) * c, Math.floor(i / 6) * c, c, c, x - size / 2, y - size / 2, size, size);
}

function bubble(ctx: Ctx, x: number, y: number, text: string, bad: boolean) {
  ctx.font = "700 12px system-ui, sans-serif";
  const w = ctx.measureText(text).width + 14, left = Math.max(4, Math.min(SCENE_W - w - 4, x - w / 2));
  ctx.fillStyle = bad ? "#f4dcd2" : "#fff4d6";
  ctx.beginPath();
  ctx.roundRect(left, y - 22, w, 20, 7);
  ctx.moveTo(x - 4, y - 3); ctx.lineTo(x + 4, y - 3); ctx.lineTo(x, y + 3);
  ctx.fill();
  ctx.fillStyle = bad ? "#8c2f22" : "#5a3a10";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, left + w / 2, y - 11.5);
}

/** One bell of the evening, `at` seconds in; `at` below nought shows the square before anybody comes. */
export function drawLanternScene(ctx: Ctx, sheet: HTMLImageElement, goods: Resource[], guests: Guest[], bell: number, at: number, t: number) {
  // The square: worn earth with a few stones in it.
  const g = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  g.addColorStop(0, "#7c7a5a");
  g.addColorStop(1, "#a48f69");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = hash(i, 4) < 0.5 ? "rgba(80,64,44,0.28)" : "rgba(214,196,160,0.3)";
    ctx.beginPath();
    ctx.ellipse(hash(i, 1) * SCENE_W, hash(i, 2) * SCENE_H, 2 + hash(i, 3) * 4, 1 + hash(i, 3) * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawSpriteAt(ctx, "lanternbig_pole", 262, 92, 1);
  const objs: Obj[] = AT.slice(0, goods.length).map((p, i) => ({ depth: p.y, draw: () => { drawSpriteAt(ctx, stallOf(goods[i]), p.x, p.y, 1); } }));
  const talk: (() => void)[] = [];
  guests.slice(0, GUESTS_A_BELL).forEach((o, k) => {
    const u = at - k * EVERY, who = VILLAGERS[Math.floor(hash(bell * 7 + k, 11) * VILLAGERS.length)], stall = AT[goods.indexOf(o.good)];
    if (u <= 0 || u >= STAY || !stall) return;
    // In from the near side, a word at the stall, and away again.
    const near = { x: stall.x - 46 - (k % 2) * 10, y: stall.y + 34 + (k % 2) * 5 }, far = { x: near.x - 190, y: near.y + 95 }, inn = Math.min(1, u / 1.2), out = Math.max(0, (u - 2.4) / 1);
    const w = inn < 1 ? 1 - inn : out, x = near.x + (far.x - near.x) * w, y = near.y + (far.y - near.y) * w, going = out > 0;
    objs.push({ depth: y, draw: () => { ctx.save(); ctx.translate(x, y); ctx.scale(2.1, 2.1); drawCharacter(ctx, who, inn < 1 || going ? "walk" : o.coins ? "tend" : "idle", 0, going ? 1 : -1, t + k * 311, 0, 0); ctx.restore(); if (going && o.coins) picture(ctx, sheet, o.good, x + 9, y - 34, 20); } });
    if (inn >= 1 && u < 2.8) talk.push(() => bubble(ctx, x, y - 66, o.coins ? (o.said === "bargain" ? `A bargain! +${o.coins}` : `+${o.coins}`) : SAYS[o.said as "dear" | "gone"][k % SAYS[o.said as "dear" | "gone"].length], !o.coins));
  });
  objs.sort((p, q) => p.depth - q.depth).forEach((o) => o.draw());
  // Night over all of it, and the light of the lanterns.
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = "#8088c4";
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);
  ctx.globalCompositeOperation = "lighter";
  for (const [x, y, r] of [...AT.map((p) => [p.x - 14, p.y - 20, 74]), [262, 40, 84]]) {
    const f = 0.36 + 0.03 * Math.sin(t / 340 + x), l = ctx.createRadialGradient(x, y, 4, x, y, r);
    l.addColorStop(0, `rgba(255,176,86,${f})`);
    l.addColorStop(1, "rgba(255,150,60,0)");
    ctx.fillStyle = l;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  AT.slice(0, goods.length).forEach((p, i) => picture(ctx, sheet, goods[i], p.x + 6, p.y - 88, 30));
  talk.forEach((f) => f());
}
export const bellName = (bell: number) => `Bell ${Math.min(BELLS, bell + 1)} of ${BELLS}`;
