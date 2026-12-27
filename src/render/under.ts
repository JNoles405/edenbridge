// Drawing the cutaway under the town (scripts/props/edenbridge_under.py). A place
// is one sprite, cut off flat at the front, W wide and H high in the rooms' units.
// Its roof and its right end show past the cut, so the deepest row is drawn first
// and every row from the left: the next place covers them.

import { UNDER_COLS, UNDER_ROWS, bedsRipe, cellBlocker, colOf, hash, hollow, isRock, oldRooms, rowOf, underOf, type Building, type GameState } from "@/game";
import { spriteKey } from "./buildings";
import { hash as roll, type Ctx } from "./draw";
import { drawCharacter, wantCharacter, type Anim } from "./people";
import { drawSpriteAt, spriteBox, wantSprite } from "./sprites";

const K = 2.85, X = 32 * K, Y = 16 * K, Z = 39.2 * K, H = 0.8;
export const UNDER_W = 680, UNDER_H = 736;
const OX = 288, OY = 234;
const at = (x: number, y: number, z: number): [number, number] => [OX + (x + y) * X, OY + (x - y) * Y - z * Z];
const midX = (c: number) => colOf(c) - UNDER_COLS / 2 + 0.5, floorZ = (c: number) => -H * (rowOf(c) + 1);
const foot = (c: number) => at(midX(c), 0, floorZ(c));
/** The middle of a place's opening, for its label. */
export const cellMiddle = (c: number) => at(midX(c), 0, floorZ(c) + H / 2);

/** The place under a point of the picture, or null. */
export function cellAt(px: number, py: number): number | null {
  const x = (px - OX) / X, z = (OY + x * Y - py) / Z, col = Math.floor(x + UNDER_COLS / 2), row = Math.floor(-z / H);
  return col >= 0 && col < UNDER_COLS && row >= 0 && row < UNDER_ROWS ? row * UNDER_COLS + col : null;
}
function front(ctx: Ctx, c: number, inset = 0) {
  const x = midX(c), z = floorZ(c), e = 0.5 - inset;
  ctx.beginPath();
  for (const [u, v] of [[-e, inset], [e, inset], [e, H - inset], [-e, H - inset]]) ctx.lineTo(...at(x + u, 0, z + v));
  ctx.closePath();
}
const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"];
const WORK: Record<string, Anim> = { larder: "tend", store: "tend", beds: "tend", stair: "idle", library: "idle", bath: "cheer", crystal: "cheer", hoard: "cheer", shrine: "idle" };

/** What stands in a dug place. */
export function roomKey(s: GameState, c: number, now: number): string {
  const u = underOf(s), cell = u.dug[c], old = oldRooms(s.seed).get(c);
  if (old) return `under_${old}`;
  if (cell.kind === "larder") return u.food.bread + u.food.fish > 0 ? "under_larder_full" : "under_larder";
  if (cell.kind === "beds") return bedsRipe(cell, now) ? "under_beds_ripe" : "under_beds";
  return cell.kind ? `under_${cell.kind}` : "under_room";
}

/** False while its pictures are on their way. */
export function drawUnder(ctx: Ctx, s: GameState, townhall: number, picked: number | null, t: number, now: number): boolean {
  const u = underOf(s), cells = Array.from({ length: UNDER_COLS * UNDER_ROWS }, (_, c) => c);
  const keyOf = (c: number) => (u.dug[c] ? roomKey(s, c, now) : u.dig?.cell === c ? "under_digging" : isRock(s.seed, c) ? "under_rock" : `under_earth_${rowOf(c) === 0 ? 0 : 1 + Math.floor(roll(c, 7) * 2)}`);
  const ready = [...new Set([...cells.map(keyOf), "under_turf", "under_street", "under_door", "under_ladder"])].map(wantSprite).every(Boolean);
  if (!ready) return false;

  for (let row = UNDER_ROWS - 1; row >= 0; row--) for (let col = 0; col < UNDER_COLS; col++) {
    const c = row * UNDER_COLS + col, dug = u.dug[c], dig = u.dig?.cell === c, [px, py] = foot(c);
    drawSpriteAt(ctx, keyOf(c), px, py);
    if (dug || dig) {
      if (dug && col > 0 && u.dug[c - 1]) drawSpriteAt(ctx, "under_door", px, py);
      if (dug && row > 0 && u.dug[c - UNDER_COLS]) drawSpriteAt(ctx, "under_ladder", px, py);
      // Somebody at work, or having a look.
      const kind = oldRooms(s.seed).get(c) ?? dug?.kind, who = FIGURES[Math.floor(hash(s.seed, c, 541) * 6)];
      if ((dig || kind) && wantCharacter(who)) {
        const [x, y] = at(midX(c) + (dig ? -0.08 : -0.2), 0.09, floorZ(c) + 0.075), look = hash(s.seed, c, 547) > 0.5;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(0.82, 0.82);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
        drawCharacter(ctx, who, dig ? "chop" : WORK[kind!] ?? "idle", dig || look ? 1 : 0, dig || look ? 0 : 1, t + c * 811, 0, 0);
        ctx.restore();
      }
      // Lamplight.
      const [lx, ly] = cellMiddle(c), g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 86);
      g.addColorStop(0, "#ffcf8a");
      g.addColorStop(1, "rgba(255,180,90,0)");
      ctx.save();
      front(ctx, c, 0.05);
      ctx.clip();
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = 0.6 + 0.06 * Math.sin(t / 170 + c);
      ctx.fillStyle = g;
      ctx.fillRect(lx - 90, ly - 90, 180, 180);
      ctx.restore();
    } else {
      const no = cellBlocker(s, c, townhall), deep = no?.startsWith("Needs"), near = !no || no.startsWith("The diggers");
      if (!near) { front(ctx, c, -0.004); ctx.fillStyle = deep ? "rgba(12,8,6,0.62)" : "rgba(12,8,6,0.36)"; ctx.fill(); }
      if (hollow(s, c)) {
        // It sounds hollow: rings where somebody is knocking.
        const [x, y] = cellMiddle(c);
        for (let i = 0; i < 3; i++) {
          const f = (t / 1800 + i / 3) % 1;
          ctx.strokeStyle = `rgba(255,214,120,${0.75 * (1 - f)})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.ellipse(x, y, 5 + 24 * f, 5 + 24 * f, 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
  }

  // The town on top: the Town Hall over its own cellar, and whatever has a stair.
  for (let col = 0; col < UNDER_COLS; col++) {
    const cell = u.dug[col], b: Building | undefined = col === 2 ? s.buildings.find((x) => x.type === "townhall") : cell?.to !== undefined ? s.buildings.find((x) => x.id === cell.to) : undefined;
    drawSpriteAt(ctx, b ? "under_street" : "under_turf", ...at(midX(col), 0, 0));
  }
  for (let col = 0; col < UNDER_COLS; col++) {
    const cell = u.dug[col], b: Building | undefined = col === 2 ? s.buildings.find((x) => x.type === "townhall") : cell?.to !== undefined ? s.buildings.find((x) => x.id === cell.to) : undefined;
    const key = b ? b.look ?? spriteKey(b) : null, p = at(midX(col), 0.72, 0.1);
    if (key) {
      const w = spriteBox(key)?.w;
      if (w) drawSpriteAt(ctx, key, ...p, Math.min(1.1, 118 / w));
    } else if (!b) for (const [i, dx, dy] of [[0, -0.22, 0.3], [1, 0.2, 0.12], [2, 0.05, -0.3]] as const) {
      const r = hash(s.seed, col, i, 557);
      drawSpriteAt(ctx, r < 0.62 ? `broad_${Math.floor(r * 11)}` : `bush_${Math.floor(r * 40) % 4}`, ...at(midX(col) + dx, 0.72 + dy, 0.1), 1.1);
    }
  }
  if (picked !== null) {
    front(ctx, picked, 0.012);
    ctx.lineWidth = 3.5;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ffd54a";
    ctx.stroke();
  }
  return true;
}
