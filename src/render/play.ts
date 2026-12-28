// What every hands-on game stands on: the size of its table, the one thumb, the
// dice and the lettering. Apart from pastimes.ts so that a game in a file of its
// own can use them without the two files waiting for each other.

import type { Ctx } from "./draw";

export const VIEW_W = 360, VIEW_H = 420;
/** One thumb: where it is, whether it is down, and whether it went down or up since the last step. Keys lean -1..1. */
export interface Thumb { x: number; y: number; down: boolean; hit: boolean; up: boolean; lean: number; /** The arrow keys held, as a way on the screen. */ keys?: { x: number; y: number } }
export type Noise = "splash" | "bite" | "good" | "bad" | "loose" | "thud";
export interface Play {
  score: number;
  over: boolean;
  /** One line of what to do now. */
  hint: string;
  /** How far along: casts, arrows or the way. */
  left: string;
  heard: Noise[];
  step(dt: number, thumb: Thumb): void;
  draw(ctx: Ctx, t: number): void;
}
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const dice = (seed: number) => { let n = seed >>> 0; return () => { n = (n + 0x6d2b79f5) >>> 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function label(ctx: Ctx, text: string, x: number, y: number, size: number, color = "#fff7e0") {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = size / 4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(12,18,30,0.75)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}
