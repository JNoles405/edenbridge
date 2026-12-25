// The bucket chain: five people from the well to a burning building, and full
// buckets going from hand to hand. Tap as each one meets the next pair of
// hands. Stepping knows nothing of the canvas, so the tests can play it.

import type { Building } from "@/game";
import { fireFx, spriteKey } from "./buildings";
import { P, type Ctx } from "./draw";
import { VIEW_H, VIEW_W, type Noise, type Play, type Thumb } from "./pastimes";
import { VILLAGERS, drawCharacter } from "./people";
import { drawSpriteAt } from "./sprites";

const PEOPLE = 5, LIMIT = 45, START = 58;
/** Seconds from hand to hand, at first and once they are in the swing of it. */
const SLOW = 0.92, QUICK = 0.68;
/** How near the beat a tap must be, in seconds. */
export const CLEAN = 0.09, CLOSE = 0.19;
/** What one full bucket takes off the fire, and what the fire gains in a second. */
const BUCKET = 5.6, GROWS = 2.5;

export class Buckets implements Play {
  over = false; heard: Noise[] = [];
  /** The fire, 0 (out) to 100 (lost). */
  heat = START;
  /** Water in the bucket each pair of hands has just passed on; how far it is on its way (0..1); clean passes in a row. */
  water: number[] = Array(PEOPLE).fill(0); u = 0; row = 0;
  private clock = 0; private tapped = false; private early = false; private said = { text: "", good: true, at: -9 }; private thrown = { water: 0, at: -9 };
  constructor(private at: Pick<Building, "id" | "type" | "level" | "form">) {}
  get beat() { return Math.max(QUICK, SLOW - this.clock * 0.009); }
  get score() { return this.heat <= 0 ? 100 : Math.max(0, Math.min(99, Math.round(100 - this.heat))); }
  get left() { return `${Math.max(0, Math.ceil(LIMIT - this.clock))} s`; }
  get hint() { return this.clock < 6 ? "Tap when the ring meets the circle" : ""; }
  private pass(good: number) {
    this.water = this.water.map((w) => w * (good === 2 ? 1 : good ? 0.92 : 0.55));
    this.row = good ? this.row + 1 : 0;
    this.said = { text: good === 2 ? "Clean!" : good ? "Good" : "Spilled!", good: good > 0, at: this.clock };
    this.heard.push(good === 2 ? "good" : good ? "thud" : "bad");
  }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.clock += dt;
    this.heat += GROWS * dt;
    const s = this.beat;
    if (thumb.hit) {
      // Before the hands meet it counts for the beat to come, after it for the one just gone; one tap a beat.
      const ahead = this.u >= 0.5, off = (ahead ? 1 - this.u : this.u) * s, done = ahead ? this.early : this.tapped;
      if (!done) {
        if (ahead) this.early = true; else this.tapped = true;
        this.pass(off <= CLEAN ? 2 : off <= CLOSE ? 1 : 0);
      }
    }
    const was = this.u;
    this.u += dt / s;
    // Half a beat past with no tap: nobody took it.
    if (was < 0.5 && this.u >= 0.5 && !this.tapped && this.water.some((w) => w > 0)) this.pass(0);
    if (this.u >= 1) {
      this.u -= 1;
      this.tapped = this.early;
      this.early = false;
      const last = this.water[PEOPLE - 1];
      if (last) { this.heat -= last * BUCKET; this.thrown = { water: last, at: this.clock }; this.heard.push("splash"); }
      this.water = [1, ...this.water.slice(0, -1)];
    }
    if (this.heat <= 0) { this.heat = 0; this.over = true; }
    else if (this.heat >= 100 || this.clock >= LIMIT) { this.heat = Math.min(100, this.heat); this.over = true; }
  }
  draw(ctx: Ctx, t: number) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#5c7f42");
    g.addColorStop(1, "#47682f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // The street they stand in, running up to the building.
    const K = 1.55, on = (x: number, y: number): [number, number] => { const [px, py] = P(x, y); return [196 + px * K, 232 + py * K]; };
    ctx.fillStyle = "#b39a74";
    ctx.beginPath();
    for (const [x, y] of [[-0.7, 9], [0.75, 9], [0.75, -5], [-0.7, -5]] as const) ctx.lineTo(...on(x, y));
    ctx.fill();
    for (const [key, x, y, k] of [["broad_2", 36, 96, 1.5], ["broad_5", 96, 66, 1.6], ["bush_1", 150, 78, 1.4], ["bush_2", 338, 300, 1.5], ["broad_0", 350, 392, 1.6], ["bush_3", 210, 404, 1.4]] as const) drawSpriteAt(ctx, key, x, y, k);
    const [bx, by] = [286, 142], key = spriteKey(this.at as Building);
    if (key) drawSpriteAt(ctx, key, bx, by, 1.5);
    const k = this.heat / 100;
    if (this.heat > 0) {
      const pts: [number, number][] = [[-22, -44], [16, -38], [-2, -66], [30, -56]].map(([x, y]) => [x, y] as [number, number]);
      ctx.save();
      ctx.translate(bx, by);
      ctx.scale(0.8 + k * 1.1, 0.8 + k * 1.1);
      fireFx(ctx, pts.slice(0, 1 + Math.ceil(k * 3)).map(([x, y]) => [x / (0.8 + k * 1.1), y / (0.8 + k * 1.1)]), t, false, 0.4);
      ctx.restore();
    }
    drawSpriteAt(ctx, "well", ...on(-0.1, 3.55), 1.45);
    const hand = (i: number) => on(0, 2.3 - i * 1.02);
    // Everyone but the last hands on; the last one throws.
    for (let i = PEOPLE - 1; i >= 0; i--) {
      const [px, py] = hand(i), lean = i < PEOPLE - 1 && this.water[i] ? Math.sin(this.u * Math.PI) * 3 : 0;
      ctx.save();
      ctx.translate(px + lean, py - lean / 2);
      ctx.scale(1.7, 1.7);
      drawCharacter(ctx, VILLAGERS[(this.at.id + i) % VILLAGERS.length], i === PEOPLE - 1 ? "chop" : "idle", i % 2 && i < PEOPLE - 1 ? 1 : 0, i % 2 && i < PEOPLE - 1 ? 0 : -1, i === PEOPLE - 1 ? (this.u * 8000) / 9 : t + i * 300, 0, 0);
      ctx.restore();
    }
    this.water.forEach((w, i) => {
      if (!w || i === PEOPLE - 1) return;
      const [ax, ay] = hand(i), [cx, cy] = hand(i + 1), x = ax + (cx - ax) * this.u, y = ay + (cy - ay) * this.u - 17 - Math.sin(this.u * Math.PI) * 9;
      drawSpriteAt(ctx, w > 0.3 ? "game_bucket_full" : "game_bucket", x + 9, y + 8, 0.95);
    });
    // The last bucket flies at the fire.
    const since = this.clock - this.thrown.at;
    if (since < 0.45) {
      const [hx, hy] = hand(PEOPLE - 1), f = since / 0.45;
      ctx.fillStyle = `rgba(150,205,235,${0.9 * (1 - f * 0.6)})`;
      for (let i = 0; i < 4 + this.thrown.water * 12; i++) {
        const a = ((i * 37) % 20) / 20 - 0.5, q = Math.min(1, f * (1 + ((i * 13) % 7) / 14));
        ctx.beginPath();
        ctx.arc(hx + (bx - hx) * q + a * 34 * q, hy - 22 + (by - 40 - hy + 22) * q - Math.sin(q * Math.PI) * 26 + a * 12, 3.4 - f * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The fire's strength.
    ctx.fillStyle = "rgba(10,18,32,0.75)";
    ctx.beginPath(); ctx.roundRect(12, 12, 150, 30, 9); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath(); ctx.roundRect(52, 22, 100, 10, 5); ctx.fill();
    ctx.fillStyle = k > 0.8 ? "#ef4444" : "#f59e0b";
    ctx.beginPath(); ctx.roundRect(52, 22, Math.max(2, 100 * k), 10, 5); ctx.fill();
    text(ctx, "Fire", 31, 28, 13, "#fff");
    // The beat: the ring closes on the circle as the bucket meets the hands.
    const [mx, my] = [VIEW_W - 74, 344], near = this.u < 0.5 ? this.u : 1 - this.u, lit = near * this.beat < CLOSE;
    ctx.fillStyle = "rgba(10,18,32,0.55)";
    ctx.beginPath(); ctx.arc(mx, my, 58, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = lit ? "#a7f3d0" : "#fde9b8";
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(125,211,252,0.95)";
    ctx.beginPath(); ctx.arc(mx, my, 24 + (this.u < 0.12 ? this.u * 40 : (1 - this.u) * 34), 0, Math.PI * 2); ctx.stroke();
    text(ctx, this.row > 2 ? `×${this.row}` : "Tap", mx, my, 15, "#fff7e0");
    const ago = this.clock - this.said.at;
    if (ago < 0.6) text(ctx, this.said.text, mx, my - 74 - ago * 14, 19, this.said.good ? "#a7f3d0" : "#fecaca");
  }
}

function text(ctx: Ctx, s: string, x: number, y: number, size: number, color: string) {
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "rgba(10,18,32,0.8)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
