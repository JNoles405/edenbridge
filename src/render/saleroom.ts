// The saleroom: the lot on the floor of a panelled room, the bidders before it.
// Whoever has just called a bid cheers, with the price over their head. The room
// and the way people stand in it are the Great Hall's (hall.ts).

import type { BoostId, HallPiece, SaleLot } from "@/game";
import type { Ctx } from "./draw";
import { drawHall, type Guest } from "./hall";
import { roomAt } from "./inside";
import { label } from "./pastimes";
import { drawSpriteAt, spriteBox, wantSprite } from "./sprites";

const LOAD: Record<string, string> = { wood: "load_logs", planks: "load_logs", stone: "load_stone", cloth: "load_sacks", tools: "load_crates", glass: "load_crates" };
const CHARM: Record<BoostId, string> = { small: "boost_small", silver: "boost_silver", gold: "boost_gold", horn: "boost_horn", bell: "boost_bell" };
export const lotSprite = (l: SaleLot) => (l.kind === "rarity" ? `rare_${l.id}` : l.kind === "portrait" ? "hall_portrait_a" : l.kind === "load" ? LOAD[l.good] ?? "load_crates" : CHARM[l.id]);

const FIGURES = ["in_b", "in_a", "in_d", "in_c", "in_f", "in_e"];
const PLACES: [number, number][] = [[1, 5], [3, 4], [5, 2]];
/** What the room is dressed with: a rug under the lot, and light. */
const DRESS: HallPiece[] = [{ id: "candles", at: [0, 0] }];
export interface SaleScene { lot: SaleLot; bidders: { who: number; name: string; out: boolean }[]; /** Who called last, and what. */ call?: { who: number; text: string } }

/** False while its pictures are on their way. */
export function drawSale(ctx: Ctx, { lot, bidders, call }: SaleScene, t: number, now: number): boolean {
  const key = lotSprite(lot), here = wantSprite(key);
  const cast: Guest[] = bidders.flatMap((b, i) => (b.out ? [] : [{ at: PLACES[i], figure: FIGURES[b.who], who: { name: b.name, role: "", says: "", part: "work", look: call?.who === b.who ? 0.4 : 0.1 + 0.04 * i } as Guest["who"] }]));
  if (!drawHall(ctx, { out: DRESS, cast, grid: false }, t, now) || !here) return false;
  const box = spriteBox(key), [x, y] = roomAt(-0.12, 0.14);
  if (box) {
    // Every lot fills about the same space, whatever size it was made.
    const k = Math.min(150 / box.h, 170 / box.w, 2.4), glow = ctx.createRadialGradient(x, y - 50, 8, x, y - 50, 130);
    glow.addColorStop(0, "rgba(255,226,160,0.5)");
    glow.addColorStop(1, "rgba(255,226,160,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 130, y - 180, 260, 260);
    drawSpriteAt(ctx, key, x, y + (lot.kind === "portrait" ? 10 : 0), k);
  }
  bidders.forEach((b, i) => {
    if (b.out) return;
    const [c, r] = PLACES[i], [px, py] = roomAt(-1.26 + (c + 0.5) * 0.42, 1.26 - (r + 0.5) * 0.42);
    if (call?.who === b.who) label(ctx, call.text, px, py - 78 - 3 * Math.sin(t / 160), 19, "#ffe08a");
  });
  return true;
}
