// Draws a town crest (game/crest.ts) on a canvas: the town's own badge, the
// world map and guild lists all use this, so a crest looks the same everywhere.

import { CHARGES, TINCTURES, type Crest } from "../game/crest";

type Ctx = CanvasRenderingContext2D;

/** The shield's outline, centred on (x, y), `h` tall. */
function outline(ctx: Ctx, shape: number, x: number, y: number, h: number) {
  const w = h * 0.84, t = y - h / 2, l = x - w / 2, r = x + w / 2, b = y + h / 2;
  ctx.beginPath();
  if (shape === 1) { // round
    ctx.moveTo(l, t);
    ctx.lineTo(r, t);
    ctx.lineTo(r, y);
    ctx.arc(x, y, w / 2, 0, Math.PI);
    ctx.closePath();
  } else if (shape === 2) { // kite
    ctx.moveTo(l, t + h * 0.08);
    ctx.quadraticCurveTo(x, t - h * 0.08, r, t + h * 0.08);
    ctx.quadraticCurveTo(r, y + h * 0.1, x, b);
    ctx.quadraticCurveTo(l, y + h * 0.1, l, t + h * 0.08);
  } else if (shape === 3) { // banner
    ctx.moveTo(l, t);
    ctx.lineTo(r, t);
    ctx.lineTo(r, b);
    ctx.lineTo(x, b - h * 0.2);
    ctx.lineTo(l, b);
    ctx.closePath();
  } else { // heater
    ctx.moveTo(l, t);
    ctx.lineTo(r, t);
    ctx.lineTo(r, y - h * 0.05);
    ctx.quadraticCurveTo(r, y + h * 0.35, x, b);
    ctx.quadraticCurveTo(l, y + h * 0.35, l, y - h * 0.05);
    ctx.closePath();
  }
}

export function drawCrest(ctx: Ctx, c: Crest, x: number, y: number, h: number) {
  const w = h * 0.84, t = y - h / 2, l = x - w / 2;
  ctx.save();
  outline(ctx, c.shape, x, y, h);
  ctx.fillStyle = TINCTURES[c.field].hex;
  ctx.fill();
  ctx.clip();
  // The division: the second tincture over part of the field.
  ctx.fillStyle = TINCTURES[c.second].hex;
  ctx.beginPath();
  if (c.division === 1) ctx.rect(x, t, w, h);
  else if (c.division === 2) ctx.rect(l, y, w, h);
  else if (c.division === 3) { ctx.moveTo(l, t); ctx.lineTo(l + w, t + h); ctx.lineTo(l, t + h); ctx.closePath(); }
  else if (c.division === 4) { ctx.moveTo(l, t + h); ctx.lineTo(x, y - h * 0.1); ctx.lineTo(l + w, t + h); ctx.lineTo(l + w, t + h * 1.2); ctx.lineTo(l, t + h * 1.2); ctx.closePath(); }
  else if (c.division === 5) { ctx.rect(x, t, w / 2, h / 2); ctx.rect(l, y, w / 2, h / 2); }
  if (c.division) ctx.fill();
  // The charge, on a roundel of its tincture so any emoji reads on any field.
  const glyph = CHARGES[c.charge];
  if (glyph) {
    ctx.fillStyle = TINCTURES[c.tint].hex;
    ctx.beginPath();
    ctx.arc(x, y - h * 0.04, h * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `${Math.round(h * 0.34)}px system-ui, "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(glyph, x, y - h * 0.02);
  }
  ctx.restore();
  // Rim.
  outline(ctx, c.shape, x, y, h);
  ctx.strokeStyle = "rgba(20,14,8,0.85)";
  ctx.lineWidth = Math.max(1, h * 0.05);
  ctx.stroke();
}
