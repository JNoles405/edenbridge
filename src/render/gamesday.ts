// The two games of the games day that are not archery (game/gamesday.ts): the
// rope and the river. Each is worked by one thumb, like the other hands-on games
// (pastimes.ts), and ends with a mark: 0 to 100, over 50 won.

import type { EventId } from "@/game";
import { hash, type Ctx } from "./draw";
import { VIEW_H, VIEW_W, clamp, dice, label, type Noise, type Play, type Thumb } from "./pastimes";
import { drawCharacter, wantCharacter, type Anim } from "./people";
import { drawSpriteAt } from "./sprites";

/** The scale of the rooms, where people are 0.46 high (inside.ts). x runs to the lower right, y to the upper right. */
const X = 32 * 2.85, Y = 16 * 2.85, Z = 39.2 * 2.85;
const FIGURES = ["in_a", "in_b", "in_c", "in_d", "in_e", "in_f"];
const grass = (ctx: Ctx) => {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, "#86b557");
  g.addColorStop(1, "#649644");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
};
/** The bar to stop the marker on: `green` its middle, `w` how wide, `at` the marker, all 0 to 1. */
function gauge(ctx: Ctx, at: number, green: number, w: number, flash: number, good: boolean) {
  const x = 40, y = VIEW_H - 38, long = VIEW_W - 80;
  ctx.fillStyle = "rgba(20,13,6,0.78)";
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, long + 16, 34, 12); ctx.fill();
  ctx.fillStyle = flash > 0 ? (good ? "rgba(74,222,128,0.4)" : "rgba(248,113,113,0.4)") : "rgba(255,255,255,0.12)";
  ctx.beginPath(); ctx.roundRect(x, y, long, 18, 7); ctx.fill();
  ctx.fillStyle = "#4ade80";
  ctx.beginPath(); ctx.roundRect(x + long * clamp(green - w / 2, 0, 1), y, long * (Math.min(1, green + w / 2) - Math.max(0, green - w / 2)), 18, 6); ctx.fill();
  ctx.fillStyle = "#fff7d6";
  ctx.beginPath(); ctx.roundRect(x + long * at - 3, y - 5, 6, 28, 3); ctx.fill();
}
const cap = (s: string) => (s.length > 13 ? `${s.slice(0, 12)}…` : s);

// ------------------------------------------------------------------ the rope
export const TUG_S = 32;
const HEAVE = 0.085;
export class Tug implements Play {
  score = 50; over = false; heard: Noise[] = [];
  /** Where the ribbon is: 1 is over our line, -1 over theirs. */
  at = 0; clock = 0; mark = 0; green = 0.6;
  private way = 1; private rest = 0; private flash = 0; private good = false; private heave = 0; private done = 0; private rnd: () => number;
  constructor(seed: number, private us: number, private them: number, private rival: string) { this.rnd = dice(seed); this.green = 0.35 + this.rnd() * 0.4; }
  get wide() { return 0.17 + 0.17 * this.us; }
  get left() { return `${Math.max(0, Math.ceil(TUG_S - this.clock))} s`; }
  get hint() { return this.done ? "" : this.clock < 4 ? "Tap in the green: heave!" : this.at < -0.55 ? "Dig in! They nearly have it!" : this.at > 0.55 ? "One more! Heave!" : ""; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    if (this.done) { this.done += dt; if (this.done > 1.6) this.over = true; return; }
    this.clock += dt;
    this.rest = Math.max(0, this.rest - dt);
    this.flash = Math.max(0, this.flash - dt);
    this.heave = Math.max(0, this.heave - dt * 2.2);
    this.mark += this.way * dt * (0.95 + 0.012 * this.clock);
    if (this.mark > 1) { this.mark = 1; this.way = -1; }
    if (this.mark < 0) { this.mark = 0; this.way = 1; }
    // They pull all the time, in waves.
    this.at -= dt * (0.035 + 0.1 * this.them) * (1 + 0.5 * Math.sin(this.clock * 1.3));
    if (thumb.hit && !this.rest) {
      const off = Math.abs(this.mark - this.green) / (this.wide / 2);
      this.good = off <= 1;
      this.flash = this.rest = 0.3;
      if (this.good) { this.at += (HEAVE + 0.04 * (1 - off)) * (0.6 + 0.8 * this.us); this.heave = 1; this.heard.push("thud"); this.green = 0.2 + this.rnd() * 0.6; } else { this.at -= 0.04; this.heard.push("bad"); }
    }
    this.at = clamp(this.at, -1, 1);
    this.score = clamp(Math.round(50 + 50 * this.at), 0, 100);
    if (Math.abs(this.at) >= 1 || this.clock >= TUG_S) { this.done = 0.01; if (this.score === 50) this.score = 51; this.heard.push(this.score > 50 ? "good" : "bad"); }
  }
  draw(ctx: Ctx, t: number) {
    grass(ctx);
    const q = (x: number, y: number, z = 0): [number, number] => [180 + (x + y) * X, 218 + (x - y) * Y - z * Z];
    for (const [key, x, y, k] of [["broad_2", 30, 70, 1.1], ["broad_5", 92, 44, 1.15], ["bush_1", 140, 62, 1], ["broad_0", 250, 52, 1.1], ["broad_3", 320, 84, 1.2], ["bush_2", 206, 56, 1]] as const) drawSpriteAt(ctx, key, x, y, k);
    drawSpriteAt(ctx, "game_t_bunting", ...q(0.1, 1.15));
    const folk = (i: number, x: number, y: number, anim: Anim, fx: number, fy: number, lean = 0) => {
      const who = FIGURES[i % 6], [px, py] = q(x, y);
      if (!wantCharacter(who)) return;
      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.rotate(lean);
      drawCharacter(ctx, who, anim, fx, fy, t + i * 377, 0, 0);
      ctx.restore();
    };
    for (let i = 0; i < 6; i++) folk(i, -1.35 + i * 0.52, 0.86 + 0.1 * (i % 2), (this.done ? (this.score > 50) : this.at > -0.1) && i % 3 !== 1 ? "cheer" : "idle", 0, 1);
    const slide = this.at * 0.5, tired = this.done ? 0 : 1;
    drawSpriteAt(ctx, "game_t_pit", ...q(0, 0));
    drawSpriteAt(ctx, "game_t_pole_blue", ...q(-0.62, 0.42));
    drawSpriteAt(ctx, "game_t_pole_red", ...q(0.62, 0.42));
    // Theirs, far to near, then the rope over them, then ours: each leans away from the pit.
    for (let i = 2; i >= 0; i--) folk(3 + i, -0.62 - i * 0.34 + slide, 0.07, this.done && this.score <= 50 ? "cheer" : "tend", 1, 0, -tired * (0.2 + 0.05 * Math.sin(t / 260 + i)));
    drawSpriteAt(ctx, "game_t_rope", ...q(slide, 0));
    for (let i = 0; i < 3; i++) folk(i, 0.62 + i * 0.34 + slide, -0.07, this.done && this.score > 50 ? "cheer" : "tend", -1, 0, tired * (0.16 + 0.22 * this.heave + 0.03 * Math.sin(t / 220 + i)));
    drawSpriteAt(ctx, "game_t_bale", ...q(-0.2, -0.95));
    drawSpriteAt(ctx, "game_t_bale", ...q(0.5, -1.1));
    label(ctx, cap(this.rival), 74, 108, 15, "#bcd8ff");
    label(ctx, "Us", 312, 300, 17, "#ffc3bd");
    if (this.done) label(ctx, this.score > 50 ? "Over the line!" : "They have it", 180, 150, 26, this.score > 50 ? "#ffd54a" : "#fff7e0");
    else gauge(ctx, this.mark, this.green, this.wide, this.flash, this.good);
  }
}

// ----------------------------------------------------------------- the river
/** The length of the course, in the drawing's units, and where the green is on the bar. */
const COURSE = 16, CATCH = 0.72;
/** What the other boat makes of the course in a second, before its skill. */
const PACE = 0.023;
export class Rowing implements Play {
  score = 50; over = false; heard: Noise[] = [];
  ours = 0; theirs = 0; pull = 0; pulling = false; clock = 0;
  private v = 0; private flash = 0; private good = false; private rest = 0; private done = 0; private oar = 0;
  constructor(private seed: number, private us: number, private them: number, private rival: string) {}
  get wide() { return 0.2 + 0.1 * this.us; }
  get left() { return `${Math.round(Math.min(1, this.ours) * 100)}%`; }
  get hint() { return this.done ? "" : this.clock < 6 ? "Hold to pull, let go in the green" : this.ours > 0.8 ? "The finish! Pull!" : ""; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    if (this.done) { this.done += dt; this.ours += this.v * dt * 0.6; this.theirs += dt * 0.012; if (this.done > 1.7) this.over = true; return; }
    this.clock += dt;
    this.flash = Math.max(0, this.flash - dt);
    this.rest = Math.max(0, this.rest - dt);
    if (thumb.down && !this.rest && !this.pulling) { this.pulling = true; this.pull = 0; }
    if (this.pulling) {
      this.pull = Math.min(1, this.pull + dt * 1.7);
      const late = this.pull >= 1;
      if (!thumb.down || late) {
        const off = Math.abs(this.pull - CATCH) / (this.wide / 2);
        this.good = !late && off <= 1;
        // A catch in the green sends her on; too soon is half a stroke, too late catches a crab.
        this.v = late ? this.v * 0.6 : this.v + (this.good ? 0.0235 + 0.004 * (1 - off) : 0.0105 * Math.min(1, this.pull / CATCH)) * (0.75 + 0.5 * this.us);
        this.heard.push(this.good ? "splash" : late ? "bad" : "thud");
        this.pulling = false;
        this.flash = 0.3;
        this.rest = late ? 0.55 : 0.2;
      }
    }
    this.oar = this.pulling ? 1 : 0;
    this.v *= Math.exp(-dt * 0.95);
    this.ours += this.v * dt;
    this.theirs += dt * (PACE + 0.018 * this.them) * (1 + 0.22 * Math.sin(this.clock * 0.55 + this.seed % 7)) * Math.min(1, this.clock / 1.5);
    const lead = this.ours - this.theirs;
    this.score = clamp(Math.round(50 + 260 * lead), 0, 100);
    if (this.ours >= 1 || this.theirs >= 1) {
      const won = this.ours >= this.theirs;
      this.score = won ? Math.max(51, this.score) : Math.min(50, this.score);
      this.done = 0.01;
      this.heard.push(won ? "good" : "bad");
    }
  }
  draw(ctx: Ctx, t: number) {
    const at = this.ours * COURSE;
    const q = (x: number, y: number, z = 0): [number, number] => [132 + (x + y - at) * X, 268 + (x - y + at) * Y - z * Z];
    grass(ctx);
    // The river between its banks, with its light moving down it.
    const far = -1.35, near = 1.4, a = at - 5, b = at + 6;
    const band = (x0: number, x1: number, fill: string | CanvasGradient) => { ctx.fillStyle = fill; ctx.beginPath(); for (const [x, y] of [[x0, a], [x0, b], [x1, b], [x1, a]] as const) ctx.lineTo(...q(x, y)); ctx.fill(); };
    band(far - 0.08, near + 0.08, "#c9b27c");
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#63a8c2");
    g.addColorStop(1, "#37758f");
    band(far, near, g);
    ctx.lineCap = "round";
    ctx.lineWidth = 1.5;
    for (let i = Math.floor(a * 5); i < b * 5; i++) {
      const x = far + 0.12 + hash(i, 3) * (near - far - 0.24), y = i / 5 + Math.sin(t / 1400 + i) * 0.05, [px, py] = q(x, y), w = 8 + hash(i, 5) * 9;
      ctx.strokeStyle = `rgba(228,246,250,${0.14 + 0.16 * (0.5 + 0.5 * Math.sin(t / 800 + i))})`;
      ctx.beginPath(); ctx.moveTo(px - w, py + w / 2); ctx.lineTo(px + w, py - w / 2); ctx.stroke();
    }
    // The far bank: trees, and whoever came to shout.
    for (let i = Math.ceil(b); i >= Math.floor(a); i--) {
      const r = hash(i, 11);
      if (i % 3) drawSpriteAt(ctx, r < 0.7 ? `broad_${Math.floor(r * 10)}` : `bush_${Math.floor(r * 10) % 4}`, ...q(far - 0.75 - r * 0.5, i + 0.3), 1.1);
      const who = FIGURES[((i % 6) + 6) % 6];
      if ((i % 3 === 0 || i > COURSE - 3) && i <= COURSE + 1 && wantCharacter(who)) { ctx.save(); ctx.translate(...q(far - 0.3, i)); drawCharacter(ctx, who, "cheer", 1, 0, t + i * 613, 0, 0); ctx.restore(); }
    }
    for (let i = Math.ceil(b); i >= Math.floor(a); i--) if (i > 0 && i < COURSE) { const [x, y] = q(0.02, i); drawSpriteAt(ctx, "game_t_buoy", x, y + Math.sin(t / 500 + i) * 1.6); }
    const fin = q(0, COURSE), boat = (key: string, x: number, y: number, pulled: boolean, k: number) => {
      const [px, py] = q(x, y);
      // Her wake.
      ctx.strokeStyle = "rgba(240,250,252,0.45)";
      ctx.lineWidth = 2;
      for (const e of [-1, 1]) { ctx.beginPath(); ctx.moveTo(...q(x + e * 0.12, y - 0.7)); ctx.lineTo(...q(x + e * 0.3, y - 1.4)); ctx.stroke(); }
      drawSpriteAt(ctx, `${key}_${pulled ? 1 : 0}`, px, py + Math.sin(t / 420 + k) * 1.4);
    };
    const under = Math.max(this.ours, this.theirs) * COURSE < COURSE - 0.4;
    if (under) drawSpriteAt(ctx, "game_t_finish", ...fin);
    boat("game_t_blue", -0.62, this.theirs * COURSE, !this.done && Math.sin(this.clock * 5.2) > 0, 2);
    boat("game_t_red", 0.68, at, !!this.oar, 0);
    if (!under) drawSpriteAt(ctx, "game_t_finish", ...fin);
    for (let i = Math.ceil(b); i >= Math.floor(a); i--) if (i % 2 === 0) drawSpriteAt(ctx, `bush_${((i % 4) + 4) % 4}`, ...q(near + 0.35 + 0.3 * hash(i, 17), i), 1);
    // How far along both boats are.
    ctx.fillStyle = "rgba(20,13,6,0.75)";
    ctx.beginPath(); ctx.roundRect(12, 10, VIEW_W - 24, 40, 10); ctx.fill();
    for (const [i, [name, d, c]] of ([[cap(this.rival), this.theirs, "#6ea0e8"], ["Us", this.ours, "#ee6a60"]] as const).entries()) {
      const y = 21 + i * 17;
      ctx.font = "600 11px system-ui, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#f5efe0"; ctx.fillText(name, 22, y);
      ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.beginPath(); ctx.roundRect(112, y - 4, VIEW_W - 138, 8, 4); ctx.fill();
      ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(112, y - 4, Math.max(8, (VIEW_W - 138) * Math.min(1, d)), 8, 4); ctx.fill();
    }
    if (this.done) label(ctx, this.score > 50 ? "First over the line!" : "Beaten to it", 180, 150, 26, this.score > 50 ? "#ffd54a" : "#fff7e0");
    else gauge(ctx, this.pull, CATCH, this.wide, this.flash, this.good);
  }
}

export const startEvent = (id: Exclude<EventId, "bow">, seed: number, us: number, them: number, rival: string): Play => (id === "tug" ? new Tug(seed, us, them, rival) : new Rowing(seed, us, them, rival));
