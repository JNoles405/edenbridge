// The town band (game/band.ts): on its stage in the panel, and on the bandstand
// on the green while the town still hums with the last concert. The bandstand and
// the instruments are models (scripts/props/edenbridge_band.py); where each
// player stands matches the stage in them.

import { BAND_PARTS, bandOf, partsIn, standOf, type Band, type BandPart, type GameState } from "@/game";
import { P, type Ctx } from "./draw";
import { label } from "./pastimes";
import { drawCharacter, wantCharacter } from "./people";
import { drawSpriteAt, wantSprite } from "./sprites";

export const BAND_W = 480, BAND_H = 300;
/** Along the screen and towards the viewer, in tiles from the middle of the stage; back row first. */
const PLACE: Record<BandPart, [number, number]> = { bass: [-0.4, -0.3], drum: [0.06, -0.32], bells: [0.5, -0.24], lute: [-0.6, 0.1], flute: [-0.16, 0.28], fiddle: [0.32, 0.3] };
const ROW: BandPart[] = ["drum", "bass", "bells", "lute", "flute", "fiddle"];
const FLOOR = 0.238 * 39.2, ACROSS = 32 * Math.SQRT2, DOWN = 16 * Math.SQRT2;
const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"];
/** The instruments are made for a player 1 high and baked at 2.4: how much of that fits the townsfolk, and how far down it goes to reach their hands. */
const INSTRUMENT = 0.5, LOWER: Partial<Record<BandPart, number>> = { flute: 9, fiddle: 9, lute: 4 };
/** Everybody looks different: the figures in turn, from wherever the band starts. */
const figure = (b: Band, p: BandPart) => FIGURES[(BAND_PARTS.indexOf(p) + (b.players[partsIn(b)[0]]?.key ?? 0)) % 6];

function player(ctx: Ctx, b: Band, p: BandPart, x: number, y: number, scale: number, playing: boolean, beat: number, t: number) {
  const fig = figure(b, p), dip = playing ? Math.abs(Math.sin(beat * Math.PI)) * 0.9 : 0;
  if (!wantCharacter(fig)) return;
  ctx.save();
  ctx.translate(x, y - dip * scale);
  ctx.scale(scale, scale);
  drawCharacter(ctx, fig, "idle", PLACE[p][0] < 0 ? 1 : 0, PLACE[p][0] < 0 ? 0 : 1, t + BAND_PARTS.indexOf(p) * 900, 0, 0);
  ctx.restore();
  drawSpriteAt(ctx, `band_${p}`, x, y + ((LOWER[p] ?? 0) - dip * 0.6) * scale, scale * INSTRUMENT);
}

/** `bar`: which bar is being played, -1 for none. `beat`: how many beats in. False while its pictures are on their way. */
export function drawBand(ctx: Ctx, b: Band, plan: number[], bar: number, beat: number, t: number): boolean {
  const parts = partsIn(b);
  if (![wantSprite("bandstage"), ...parts.map((p) => wantSprite(`band_${p}`)), ...parts.map((p) => wantCharacter(figure(b, p)))].every(Boolean)) return false;
  const sky = ctx.createLinearGradient(0, 0, 0, BAND_H);
  sky.addColorStop(0, "#2c3f63");
  sky.addColorStop(0.55, "#c98a5e");
  sky.addColorStop(0.56, "#5f8a45");
  sky.addColorStop(1, "#3f6630");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, BAND_W, BAND_H);
  const k = 3.4, cx = BAND_W / 2, cy = 218;
  drawSpriteAt(ctx, "bandstage", cx, cy);
  for (const p of ROW) if (b.players[p]) {
    const x = cx + PLACE[p][0] * ACROSS * k, y = cy - FLOOR * k + PLACE[p][1] * DOWN * k, on = bar >= 0 && !!(plan[BAND_PARTS.indexOf(p)] & (1 << bar));
    ctx.fillStyle = on ? "rgba(255,226,130,0.5)" : "rgba(30,16,8,0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y, on ? 25 : 18, on ? 11 : 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = bar >= 0 && !on ? 0.72 : 1;
    player(ctx, b, p, x, y, 1.75, on, beat, on ? t : 0);
    ctx.globalAlpha = 1;
    // A note goes up from everybody who is playing.
    if (on) {
      const f = (beat / 2 + BAND_PARTS.indexOf(p) * 0.37) % 1;
      ctx.globalAlpha = Math.sin(f * Math.PI);
      label(ctx, BAND_PARTS.indexOf(p) % 2 ? "♪" : "♫", x + 20 + 5 * Math.sin(f * 6), y - 82 - f * 24, 18, "#ffe9a8");
      ctx.globalAlpha = 1;
    }
  }
  return true;
}

/** The band on the green, by day, while the last concert is still being talked about. */
export function bandDraws(ctx: Ctx, s: GameState, now: number, t: number, night: boolean, visible: (x: number, y: number) => boolean) {
  const at = standOf(s), b = bandOf(s);
  if (!at || at.construction || night || !b.on || b.on.until <= now) return [];
  const cx = at.x + 1, cy = at.y + 1;
  if (!visible(...P(cx, cy))) return [];
  return [{ depth: cx + cy + 0.01, draw: () => {
    const [x, y] = P(cx, cy, FLOOR);
    for (const p of ROW) if (b.players[p]) player(ctx, b, p, x + PLACE[p][0] * ACROSS, y + PLACE[p][1] * DOWN, 0.52, true, t / 460 + BAND_PARTS.indexOf(p) * 0.2, t);
  } }];
}
