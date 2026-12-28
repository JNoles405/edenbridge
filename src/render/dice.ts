// The dice table (scripts/props/edenbridge_dice.py): the two regulars behind it,
// a cup before each, and your own dice nearest you.

import type { DiceGame, Regular } from "@/game";
import type { Ctx } from "./draw";
import { drawFx } from "./fx";
import { label } from "./pastimes";
import { drawCharacter, wantCharacter, type Anim } from "./people";
import { drawSpriteAt, wantSprite } from "./sprites";

/** A table with two others at it, or with one (game/duel.ts). You are always the first cup. */
export interface DiceScene extends Pick<DiceGame, "cups" | "said" | "end" | "over"> { foes: Regular[] }

export const DICE_W = 512, DICE_H = 322;
const CX = 256, CY = 196, UP = 0.72 * 39.2 * 5.4;
const SEATS = [[CX, CX - 142, CX + 142], [CX, CX]], CUPS: [number, number][][] = [[[CX, 262], [CX - 128, 176], [CX + 128, 176]], [[CX, 262], [CX - 84, 182]]];
const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"];
const KEYS = ["dice_table", "dice_cup", ...[1, 2, 3, 4, 5, 6].map((n) => `die_${n}`)];

/** `up`: how far the cups are lifted, 0 to 1. False while its pictures are on their way. */
export function drawDice(ctx: Ctx, g: DiceScene, up: number, t: number): boolean {
  if (!KEYS.map(wantSprite).every(Boolean)) return false;
  const alone = g.foes.length === 1 ? 1 : 0, SEAT = SEATS[alone], CUP = CUPS[alone], said = g.said.at(-1), room = ctx.createRadialGradient(CX, 110, 20, CX, 150, 330);
  room.addColorStop(0, "#5b3a22");
  room.addColorStop(0.6, "#2e1c12");
  room.addColorStop(1, "#140c08");
  ctx.fillStyle = room;
  ctx.fillRect(0, 0, DICE_W, DICE_H);
  // The regulars, whose boots nobody sees.
  let k = Math.floor((g.foes[0].key * 0.618) % 1 * 6);
  for (let i = 1; i <= g.foes.length; i++) {
    const f = g.foes[i - 1], fig = FIGURES[k], out = !g.cups[i].length, talks = said?.who === i && !g.end;
    k = (k + 1 + (f.key % 4)) % 6;
    if (wantCharacter(fig)) {
      const anim: Anim = g.over === "lost" && !out ? "cheer" : g.end ? (g.end.loser === i ? "idle" : "cheer") : talks ? "tend" : "idle";
      ctx.save();
      ctx.globalAlpha = out ? 0.45 : 1;
      ctx.translate(SEAT[i], 134);
      ctx.scale(2, 2);
      drawCharacter(ctx, fig, anim, i === 1 ? 1 : 0, i === 1 ? 0 : 1, t + f.key * 311, 0, 0);
      ctx.restore();
    }
    label(ctx, f.name, SEAT[i], 16, 17, talks ? "#ffe08a" : "#fff7e0");
  }
  drawSpriteAt(ctx, "dice_table", CX, CY + UP);
  drawFx(ctx, "flame", CX, CY - 32, 16, t);
  const glow = ctx.createRadialGradient(CX, CY - 40, 4, CX, CY - 20, 190);
  glow.addColorStop(0, `rgba(255,214,140,${0.3 + 0.03 * Math.sin(t / 130)})`);
  glow.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, DICE_W, DICE_H);
  for (const i of alone ? [1, 0] : [1, 2, 0]) {
    const [x, y] = CUP[i], mine = i === 0, dice = g.over ? [] : g.cups[i];
    if (mine || up > 0) dice.forEach((d, j) => {
      const px = x + (j - (dice.length - 1) / 2) * 46, py = y + (mine ? 14 : 8) + (j % 2) * 5, hit = g.end?.bid.face === d;
      if (hit && up > 0.5) { ctx.fillStyle = "rgba(255,224,110,0.55)"; ctx.beginPath(); ctx.ellipse(px, py - 2, 27, 15, 0, 0, Math.PI * 2); ctx.fill(); }
      drawSpriteAt(ctx, `die_${d}`, px, py, mine ? 0.72 : 0.66);
    });
    if (!mine && dice.length && up < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - up;
      drawSpriteAt(ctx, "dice_cup", x, y + 8 - up * 60, 0.72);
      ctx.restore();
    }
    // As many small dice as are under the cup, so that the count is always in sight.
    if (!mine && !up && dice.length) label(ctx, `${dice.length}`, x, y - 28, 20, "#ffe9b8");
  }
  return true;
}
