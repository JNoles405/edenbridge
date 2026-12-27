// The hands-on games (game/pastimes.ts has their prizes). Each is a small
// world stepped by time and one thumb, and drawn with the game's own sprites.
// Stepping knows nothing of the canvas, so the tests can play them.

import type { PastimeId } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawCharacter } from "./people";
import { drawSpriteAt } from "./sprites";

export const VIEW_W = 360, VIEW_H = 420;
/** One thumb: where it is, whether it is down, and whether it went down or up since the last step. Keys lean -1..1. */
export interface Thumb { x: number; y: number; down: boolean; hit: boolean; up: boolean; lean: number }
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
export const startPlay = (id: PastimeId, seed: number): Play => (id === "fish" ? new Fishing(seed) : id === "shoot" ? new Archery(seed) : id === "snow" ? new Snowballs(seed) : id === "cook" ? new Cooking(seed) : new Barge(seed));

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
function water(ctx: Ctx, t: number, drift: number) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, "#5fa3bd");
  g.addColorStop(1, "#34718f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const s = hash(i, 5), x = (((hash(i, 1) * 440 + drift * 2) % 440) + 440) % 440 - 40, y = (((hash(i, 2) * 460 + drift) % 460) + 460) % 460 - 20;
    ctx.strokeStyle = `rgba(225,244,250,${0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t / 900 + i))})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - 6 - s * 8, y);
    ctx.lineTo(x + 6 + s * 8, y);
    ctx.stroke();
  }
}

// ------------------------------------------------------------- the fishing line

interface Shadow { x: number; y: number; dir: number; size: 0 | 1 | 2; turn: number; gone: boolean }
const PIER = { x: 92, y: 128 }, HAND = { x: 120, y: 80 }, TIP = { x: 179, y: 36 }, DROP = { x: 176, y: 172 }, CAST = 240;
const CATCH = [10, 20, 35], FISH = [["find_perch"], ["find_trout"], ["find_salmon", "find_pike"]];
export const BITE_S = 0.95;

export class Fishing implements Play {
  score = 0; over = false; heard: Noise[] = [];
  casts = 3;
  phase: "ready" | "aim" | "fly" | "wait" | "bite" | "reel" | "show" = "ready";
  at = 0; reach = 0; float = { ...DROP }; fish: Shadow[] = [];
  /** The one that took an interest, where the green band is, where it is on the bar, and how nearly it is landed (0..1). */
  on: Shadow | null = null; band = 0.3; speed = 0; mark = 0.5; aim = 0.5; done = 0.35;
  private due = 0; private won = ""; private rnd: () => number; private clock = 0;
  constructor(seed: number) {
    this.rnd = dice(seed);
    for (const size of [0, 0, 1, 1, 2] as const) this.fish.push(this.spawn(size));
  }
  private spawn(size: 0 | 1 | 2): Shadow {
    return { x: 60 + this.rnd() * 250, y: [215, 285, 350][size] + this.rnd() * 45, dir: this.rnd() < 0.5 ? -1 : 1, size, turn: 1 + this.rnd() * 3, gone: false };
  }
  get left() { return `${this.casts} ${this.casts === 1 ? "cast" : "casts"} left`; }
  get hint() {
    return { ready: "Hold to swing the rod", aim: "Let go near a shadow", fly: "", wait: "Wait for it…", bite: "Now! Tap!", reel: "Hold and let go: keep the green on the fish", show: this.won || "It got away" }[this.phase];
  }
  /** Where the float would land. */
  spot(reach = this.reach) { return { x: DROP.x + reach * CAST * 0.36, y: DROP.y + reach * CAST * 0.93 }; }
  private go(phase: Fishing["phase"]) { this.phase = phase; this.at = 0; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.at += dt;
    this.clock += dt;
    for (const f of this.fish) {
      if (f === this.on && this.phase !== "ready" && this.phase !== "aim") continue;
      f.turn -= dt;
      f.x += f.dir * (f.gone ? 130 : 16 + 5 * f.size) * dt;
      if (!f.gone && (f.turn < 0 || f.x < 40 || f.x > 322)) { f.dir = f.x < 40 ? 1 : f.x > 322 ? -1 : -f.dir; f.turn = 2 + this.rnd() * 4; }
    }
    this.fish = this.fish.map((f) => (f.gone && (f.x < -40 || f.x > VIEW_W + 40) ? this.spawn(f.size) : f));
    if (this.phase === "ready") {
      if (thumb.hit) this.go("aim");
    } else if (this.phase === "aim") {
      // Out and back again while it is held.
      const u = (this.at / 1.5) % 2;
      this.reach = u < 1 ? u : 2 - u;
      if (!thumb.down) this.go("fly");
    } else if (this.phase === "fly") {
      this.float = this.spot();
      if (this.at > 0.45) {
        this.heard.push("splash");
        this.on = this.fish.filter((f) => !f.gone).sort((a, b) => Math.hypot(a.x - this.float.x, a.y - this.float.y) - Math.hypot(b.x - this.float.x, b.y - this.float.y))[0] ?? null;
        this.due = 0.7 + this.rnd() * 1.6;
        this.go("wait");
      }
    } else if (this.phase === "wait") {
      const f = this.on;
      if (!f) return;
      const dx = this.float.x - f.x, dy = this.float.y + 6 - f.y, d = Math.hypot(dx, dy);
      if (d > 5) { f.x += (dx / d) * 62 * dt; f.y += (dy / d) * 62 * dt; f.dir = dx < 0 ? -1 : 1; this.at = 0; }
      // Snatching at a nibble frightens it.
      if (thumb.hit) this.lose();
      else if (this.at > this.due) { this.heard.push("bite"); this.go("bite"); }
    } else if (this.phase === "bite") {
      if (thumb.hit) { this.band = 0.3; this.speed = 0; this.mark = this.aim = 0.45; this.done = 0.35; this.go("reel"); }
      else if (this.at > BITE_S) this.lose();
    } else if (this.phase === "reel") {
      const f = this.on!, wide = this.wide();
      this.speed = clamp(this.speed + (thumb.down ? 2.6 : -2.2) * dt, -0.95, 0.95);
      this.band += this.speed * dt;
      if (this.band < wide / 2 || this.band > 1 - wide / 2) { this.band = clamp(this.band, wide / 2, 1 - wide / 2); this.speed = 0; }
      this.due -= dt;
      if (this.due < 0) { this.aim = 0.1 + this.rnd() * 0.8; this.due = [1.5, 1.15, 0.85][f.size] * (0.7 + this.rnd() * 0.6); }
      this.mark += clamp(this.aim - this.mark, -1, 1) * [1.5, 2, 2.6][f.size] * dt;
      this.done += (Math.abs(this.mark - this.band) < wide / 2 ? [0.32, 0.26, 0.21][f.size] : -0.2) * dt;
      if (this.done >= 1) {
        this.score += CATCH[f.size];
        this.won = `${["A nice perch", "A fine trout", "What a fish"][f.size]}! +${CATCH[f.size]}`;
        this.heard.push("good");
        this.go("show");
      } else if (this.done <= 0) this.lose();
    } else if (this.at > 1.5) {
      if (this.on) { this.fish = this.fish.map((f) => (f === this.on && this.won ? this.spawn(f.size) : f)); this.on = null; }
      this.won = "";
      this.casts--;
      if (this.casts <= 0) this.over = true;
      else this.go("ready");
    }
  }
  /** How wide the green band is on the bar. */
  wide() { return [0.36, 0.31, 0.26][this.on?.size ?? 0]; }
  private lose() {
    if (this.on) { this.on.gone = true; this.on = null; }
    this.won = "";
    this.heard.push("bad");
    this.go("show");
  }
  draw(ctx: Ctx, t: number) {
    water(ctx, t, 0);
    // Shadows under the water.
    for (const f of this.fish) {
      if (this.phase === "show" && this.won && f === this.on) continue;
      const shake = this.phase === "reel" && f === this.on ? Math.sin(t / 45) * 4 : 0, L = [11, 16, 23][f.size], sway = Math.sin(t / 160 + f.turn) * 0.35;
      ctx.save();
      ctx.translate(f.x + shake, f.y);
      ctx.scale(f.dir, 1);
      ctx.rotate(0.12);
      ctx.fillStyle = `rgba(14,42,60,${f.gone ? 0.25 : 0.42})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, L, L * 0.34, 0, 0, Math.PI * 2);
      ctx.moveTo(-L * 0.75, 0);
      ctx.lineTo(-L * 1.5, -L * 0.4 + sway * L * 0.5);
      ctx.lineTo(-L * 1.5, L * 0.4 + sway * L * 0.5);
      ctx.fill();
      ctx.restore();
    }
    drawSpriteAt(ctx, "game_pier", PIER.x, PIER.y, 1);
    // The people are drawn for the town: here they stand nearer.
    ctx.save();
    ctx.translate(108, 104);
    ctx.scale(2, 2);
    drawCharacter(ctx, "villager_b", "idle", 1, 0, t, 0, 0);
    ctx.restore();
    const back = this.phase === "aim" ? this.reach * 0.25 : this.phase === "fly" ? -0.12 : this.phase === "reel" ? 0.06 * Math.sin(t / 70) : 0;
    ctx.save();
    ctx.translate(HAND.x, HAND.y);
    ctx.rotate(-back);
    drawSpriteAt(ctx, "game_rod", 0, 0, 1);
    ctx.restore();
    const tip = { x: HAND.x + (TIP.x - HAND.x) * Math.cos(back) + (TIP.y - HAND.y) * Math.sin(back), y: HAND.y - (TIP.x - HAND.x) * Math.sin(back) + (TIP.y - HAND.y) * Math.cos(back) };
    const line = (x: number, y: number, slack: number) => {
      ctx.strokeStyle = "rgba(245,245,235,0.75)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(tip.x, tip.y);
      ctx.quadraticCurveTo((tip.x + x) / 2, (tip.y + y) / 2 + slack, x, y);
      ctx.stroke();
    };
    if (this.phase === "ready") { line(TIP.x + 2, TIP.y + 60, 0); drawSpriteAt(ctx, "game_float", TIP.x + 2, TIP.y + 72, 0.8); }
    if (this.phase === "aim") {
      const s = this.spot();
      ctx.strokeStyle = "rgba(255,244,190,0.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(s.x, s.y, 17, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      line(TIP.x - 6, TIP.y + 24, 0);
    }
    if (this.phase === "fly") {
      const u = Math.min(1, this.at / 0.45), s = this.spot(), x = TIP.x + (s.x - TIP.x) * u, y = TIP.y + (s.y - TIP.y) * u - Math.sin(u * Math.PI) * 46;
      line(x, y, 10);
      drawSpriteAt(ctx, "game_float", x, y, 0.9);
    }
    if (this.phase === "wait" || this.phase === "bite" || this.phase === "reel") {
      const under = this.phase === "bite" ? 9 : this.phase === "reel" ? 6 : this.at > 0.25 && Math.sin(t / 90) > 0.82 ? 3 : 0, bob = Math.sin(t / 420) * 1.5, f = this.float;
      const age = (t / (this.phase === "wait" ? 1500 : 480)) % 1;
      ctx.strokeStyle = `rgba(235,248,252,${0.55 * (1 - age)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(f.x, f.y, 6 + age * 22, 3 + age * 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      line(f.x, f.y - 8 + under + bob, this.phase === "reel" ? 0 : 26);
      // What is under the water is not seen.
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VIEW_W, f.y + 3);
      ctx.clip();
      drawSpriteAt(ctx, "game_float", f.x, f.y + under + bob, 1);
      ctx.restore();
      if (this.phase === "bite") label(ctx, "!", f.x, f.y - 42, 34, "#ffd54a");
    }
    if (this.phase === "reel") {
      const X = 326, Y = 60, H = 290, wide = this.wide();
      ctx.fillStyle = "rgba(20,13,6,0.72)";
      ctx.beginPath();
      ctx.roundRect(X - 15, Y - 8, 44, H + 16, 12);
      ctx.fill();
      ctx.fillStyle = Math.abs(this.mark - this.band) < wide / 2 ? "#63c96b" : "#3f7f52";
      ctx.beginPath();
      ctx.roundRect(X - 9, Y + (1 - this.band - wide / 2) * H, 18, wide * H, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(X + 15, Y, 7, H);
      ctx.fillStyle = this.done < 0.25 ? "#ef6a5a" : "#ffc93c";
      ctx.fillRect(X + 15, Y + (1 - this.done) * H, 7, this.done * H);
      const y = Y + (1 - this.mark) * H;
      ctx.fillStyle = "#e9f6ff";
      ctx.beginPath();
      ctx.ellipse(X + 1, y, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.moveTo(X - 5, y);
      ctx.lineTo(X - 11, y - 5);
      ctx.lineTo(X - 11, y + 5);
      ctx.fill();
    }
    if (this.phase === "show" && this.won && this.on) {
      const u = Math.min(1, this.at / 0.35), pick = FISH[this.on.size];
      drawSpriteAt(ctx, pick[Math.round(this.score) % pick.length], 190, 262 - 40 * Math.sin((u * Math.PI) / 2), 2.4 * (0.4 + 0.6 * u));
    }
  }
}

// ------------------------------------------------------------- the archery range

/** The middle of the butt's face on the canvas, and its radius along the ground and upwards. */
const GOAL = { x: 186, y: 206, ux: 57.6, uy: 28.8, v: 70.6 }, ARROWS = 5, FLIGHT = 0.42;
export const ringOf = (r: number) => (r <= 0.2 ? 10 : r <= 0.4 ? 8 : r <= 0.6 ? 6 : r <= 0.8 ? 4 : r <= 1 ? 2 : 0);

export class Archery implements Play {
  score = 0; over = false; heard: Noise[] = [];
  arrows = ARROWS; wind = 0; u = 0; v = 0;
  /** Where the archer points before the sway, in the face's own measure (1 is its edge), and when the bow was drawn. */
  aim = { u: 0, v: 0 }; held = 0; drawn = false; fly: { u: number; v: number; at: number } | null = null; stuck: { u: number; v: number; got: number }[] = []; rest = 0;
  private from = { x: 0, y: 0, u: 0, v: 0 }; private clock = 0; private rnd: () => number;
  constructor(seed: number) { this.rnd = dice(seed); this.next(); }
  private next() {
    this.wind = Math.round((this.rnd() * 2 - 1) * 6) / 10;
    const a = this.rnd() * Math.PI * 2;
    this.aim = { u: 0.95 * Math.cos(a), v: 0.95 * Math.sin(a) };
    this.held = 0;
    this.drawn = false;
  }
  get left() { return `${this.arrows} ${this.arrows === 1 ? "arrow" : "arrows"} left`; }
  get hint() { return this.fly || this.rest > 0 ? "" : !this.drawn ? "Hold and drag to aim" : this.held > 4 ? "Your arms are shaking!" : "Let go to loose"; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.clock += dt;
    if (this.fly) {
      this.fly.at += dt;
      if (this.fly.at < FLIGHT) return;
      const { u, v } = this.fly, got = ringOf(Math.hypot(u, v));
      this.stuck.push({ u, v, got });
      this.score += got;
      this.heard.push(got ? "thud" : "bad");
      if (got === 10) this.heard.push("good");
      this.fly = null;
      this.rest = 0.9;
      return;
    }
    if (this.rest > 0) {
      this.rest -= dt;
      if (this.rest > 0) return;
      this.arrows--;
      if (this.arrows <= 0) { this.over = true; return; }
      this.next();
    }
    if (thumb.hit && !this.drawn) { this.drawn = true; this.held = 0; this.from = { x: thumb.x, y: thumb.y, u: this.aim.u, v: this.aim.v }; }
    // The bow never keeps still: least a second or so in, more as the arms tire.
    if (this.drawn) this.held += dt;
    const h = this.held, shake = !this.drawn ? 0.16 : h < 1.2 ? 0.3 - 0.16 * (h / 1.2) : h < 3.5 ? 0.14 : 0.14 + 0.12 * (h - 3.5);
    if (this.drawn) {
      // Across the canvas is along the face, whose ground line slopes: undo the slope for up and down.
      const dx = (thumb.x - this.from.x) / GOAL.ux, dy = (thumb.y - this.from.y - dx * GOAL.uy) / GOAL.v;
      this.aim = { u: clamp(this.from.u + dx, -1.7, 1.7), v: clamp(this.from.v - dy, -1.5, 1.9) };
    }
    this.u = this.aim.u + shake * (Math.sin(this.clock * 2.3) + 0.35 * Math.sin(this.clock * 7.1));
    this.v = this.aim.v + shake * (Math.cos(this.clock * 1.7) + 0.35 * Math.cos(this.clock * 5.9));
    if (this.drawn && !thumb.down) { this.fly = { u: this.u + this.wind, v: this.v, at: 0 }; this.heard.push("loose"); }
  }
  draw(ctx: Ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#7fae52");
    g.addColorStop(1, "#5f9040");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Mown strips running from the archer to the butt.
    for (let k = -4; k < 9; k += 2) {
      ctx.fillStyle = "rgba(255,255,220,0.055)";
      ctx.beginPath();
      for (const [x, y] of [[k, -9], [k + 1, -9], [k + 1, 12], [k, 12]] as const) { const [px, py] = P(x, y); ctx.lineTo(186 + px * 1.3, 300 + py * 1.3); }
      ctx.fill();
    }
    const trees: [string, number, number, number][] = [["broad_2", 40, 62, 1], ["broad_5", 104, 44, 1.1], ["bush_1", 142, 66, 1], ["broad_0", 214, 48, 1.05], ["broad_3", 282, 70, 1.1], ["bush_2", 316, 100, 1], ["broad_6", 344, 86, 1.05], ["bush_0", 18, 104, 1]];
    for (const [key, x, y, k] of trees) drawSpriteAt(ctx, key, x, y, k);
    drawSpriteAt(ctx, "game_butt", GOAL.x, GOAL.y + 99.2, 1);
    const on = (u: number, v: number): [number, number] => [GOAL.x + u * GOAL.ux, GOAL.y + u * GOAL.uy - v * GOAL.v];
    for (const s of this.stuck) if (s.got) drawSpriteAt(ctx, "game_shaft", ...on(s.u, s.v), 1);
    drawSpriteAt(ctx, "bush_3", 330, 398, 1.2);
    if (this.fly) {
      const k = Math.min(1, this.fly.at / FLIGHT), [x, y] = on(this.fly.u, this.fly.v), far = 1 - k;
      drawSpriteAt(ctx, "game_shaft", x - 190 * far, y + 110 * far - Math.sin(k * Math.PI) * 26, 1 + far * 0.8);
    }
    const last = this.stuck.at(-1);
    if (this.rest > 0 && last) { const [x, y] = on(clamp(last.u, -1.3, 1.3), clamp(last.v, -1, 1.3)); label(ctx, last.got ? `+${last.got}` : "Miss", x, y - 24 - (0.9 - this.rest) * 20, 24, last.got === 10 ? "#ffd54a" : "#fff7e0"); }
    if (!this.fly && this.rest <= 0) {
      const [x, y] = on(this.u, this.v), r = this.drawn ? 15 : 19;
      ctx.lineWidth = 2.5;
      for (const [c, o] of [["rgba(20,13,6,0.6)", 1], ["#fff7d6", 0]] as const) {
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.arc(x + o, y + o, r, 0, Math.PI * 2);
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + o + a * r * 0.45, y + o + b * r * 0.45); ctx.lineTo(x + o + a * r * 1.4, y + o + b * r * 1.4); }
        ctx.stroke();
      }
    }
    // The wind: which way along the butt, and how hard.
    const n = Math.round(Math.abs(this.wind) * 10), side = Math.sign(this.wind);
    ctx.fillStyle = "rgba(20,13,6,0.72)";
    ctx.beginPath();
    ctx.roundRect(12, 12, 112, 36, 10);
    ctx.fill();
    ctx.save();
    ctx.translate(36, 30);
    ctx.rotate(Math.atan2(0.5, 1) + (side < 0 ? Math.PI : 0));
    ctx.strokeStyle = n ? "#bfe6ff" : "rgba(255,255,255,0.3)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, 0);
    ctx.lineTo(10, 0);
    ctx.moveTo(4, -6);
    ctx.lineTo(10, 0);
    ctx.lineTo(4, 6);
    ctx.stroke();
    ctx.restore();
    ctx.font = "600 13px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f3f0e4";
    ctx.fillText(n ? `Wind ${n}` : "No wind", 58, 31);
  }
}

// ------------------------------------------------------------- the barge

interface Drift { x: number; y: number; kind: "rock" | "log" | "crate"; look: number; hit?: boolean }
const LANES = [-1.6, -0.8, 0, 0.8, 1.6], RUN_S = 40, EDGE = 1.75, SIZE = 1.3;
/** Where the barge is on the canvas: the middle of the river there. */
const HELM = { x: 104, y: 164 };

export class Barge implements Play {
  score = 0; over = false; heard: Noise[] = [];
  y = 0; hull = 3; gone = 0; at = 0; things: Drift[] = []; crates = 0;
  private want = 0; private due = 5; private free = 2; private shake = 0; private pops: { text: string; at: number }[] = []; private rnd: () => number;
  constructor(seed: number) { this.rnd = dice(seed); }
  get left() { return `${"♥".repeat(this.hull)}${"♡".repeat(3 - this.hull)} · ${Math.max(0, Math.ceil(RUN_S - this.at))} s`; }
  get hint() { return this.at < 3 ? "Slide your thumb across the river" : ""; }
  speed() { return 2.3 + 1.9 * Math.min(1, this.at / RUN_S); }
  private row() {
    // One way through always lies within two lanes of the last, and stays clear.
    const near = LANES.map((_, i) => i).filter((i) => Math.abs(i - this.free) <= 2 && i !== this.free);
    this.free = near[Math.floor(this.rnd() * near.length)];
    const others = LANES.map((_, i) => i).filter((i) => i !== this.free).sort(() => this.rnd() - 0.5), many = this.at < 6 ? 1 : this.rnd() < 0.35 + this.at / 80 ? 2 : 1, x = this.gone + 9;
    for (const lane of others.slice(0, many)) {
      // A log is as long as two lanes: only where it leaves the way clear.
      const log = this.rnd() < 0.3 && Math.abs(lane - this.free) >= 2;
      this.things.push({ x: x + this.rnd() * 0.25, y: LANES[lane], kind: log ? "log" : "rock", look: 1 + Math.floor(this.rnd() * 3) });
    }
    if (this.rnd() < 0.72) this.things.push({ x: x + 0.2, y: LANES[this.free], kind: "crate", look: 0 });
  }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.at += dt;
    this.shake = Math.max(0, this.shake - dt);
    this.gone += this.speed() * dt;
    if (this.at < RUN_S - 2.4 && this.gone > this.due) { this.row(); this.due = this.gone + 4.1 + this.at / 24 + this.rnd() * 0.7; }
    if (thumb.lean) this.want = clamp(this.y + thumb.lean * 1.2, -EDGE, EDGE);
    else if (thumb.down) {
      // Across the river on the canvas runs down and to the left.
      const dx = thumb.x - HELM.x, dy = thumb.y - HELM.y, ax = -32 * SIZE, ay = 16 * SIZE;
      // However far along the river the thumb is: take the river's own slope out first.
      this.want = clamp((dy - dx / 2) / (ay - ax / 2), -EDGE, EDGE);
    }
    this.y += clamp((this.want - this.y) * 7, -3.6, 3.6) * dt;
    for (const d of this.things) {
      if (d.hit) continue;
      const ahead = d.x - this.gone, half = d.kind === "log" ? 0.5 : d.kind === "rock" ? 0.34 : 0.45, deep = d.kind === "log" ? 0.12 : 0.28;
      if (Math.abs(ahead) > 0.78 + deep || Math.abs(d.y - this.y) > 0.2 + half) continue;
      d.hit = true;
      if (d.kind === "crate") { this.crates++; this.score += 5; this.heard.push("good"); this.pops.push({ text: "+5", at: this.at }); }
      else { this.hull--; this.shake = 0.45; this.heard.push("bad"); this.pops.push({ text: "Crunch!", at: this.at }); }
    }
    this.things = this.things.filter((d) => d.x > this.gone - 5 && !(d.hit && d.kind === "crate"));
    this.pops = this.pops.filter((p) => this.at - p.at < 0.9);
    if (this.hull <= 0) this.over = true;
    else if (this.at >= RUN_S) { this.score += this.hull * 10; this.over = true; }
  }
  draw(ctx: Ctx, t: number) {
    const jolt = this.shake > 0 ? Math.sin(t / 18) * 5 * this.shake : 0;
    ctx.save();
    ctx.translate(jolt, 0);
    const at = (x: number, y: number): [number, number] => { const [px, py] = P(x, y); return [HELM.x + px * SIZE, HELM.y + py * SIZE]; };
    water(ctx, t, -this.gone * 16 * SIZE);
    // The banks, winding a little, with a strip of sand.
    const bank = (x: number, side: number) => side * (2.35 + 0.16 * Math.sin((x + this.gone) * 0.9 + side) + 0.08 * Math.sin((x + this.gone) * 2.3));
    for (const side of [-1, 1]) for (const [grow, fill] of [[0, "#d9c48f"], [0.22, "#6f9d49"]] as const) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let x = -6; x <= 14; x += 0.5) ctx.lineTo(...at(x, bank(x, side) + side * grow));
      ctx.lineTo(...at(14, side * 16));
      ctx.lineTo(...at(-6, side * 16));
      ctx.fill();
    }
    const list: { d: number; draw: () => void }[] = [];
    // Trees on the banks go by with the river.
    for (let k = Math.floor(this.gone) - 6; k < this.gone + 13; k++) for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
      const h = hash(k * 7 + j, side + 3);
      if (h > 0.6) continue;
      const x = k - this.gone + hash(k, j + 11), y = side * (3.1 + j * 1.9 + hash(k, side * 5 + j) * 1.3), key = h < 0.16 ? `bush_${Math.floor(h * 100) % 4}` : `broad_${Math.floor(h * 1000) % 8}`;
      list.push({ d: x + y, draw: () => drawSpriteAt(ctx, key, ...at(x, y), SIZE * 0.85) });
    }
    for (const o of this.things) {
      const x = o.x - this.gone, [px, py] = at(x, o.y), bob = o.kind === "rock" ? 0 : Math.sin(t / 380 + o.x) * 1.6;
      list.push({ d: x + o.y, draw: () => drawSpriteAt(ctx, o.kind === "rock" ? `game_rock_${o.look}` : `game_${o.kind}`, px, py + bob, SIZE * 0.92) });
    }
    list.push({ d: this.y + 0.3, draw: () => {
      const [x, y] = at(0, this.y);
      ctx.strokeStyle = "rgba(235,248,252,0.6)";
      ctx.lineWidth = 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(...at(1.1, this.y)); ctx.lineTo(...at(-2.6, this.y + s * (0.95 + 0.06 * Math.sin(t / 120)))); ctx.stroke(); }
      drawSpriteAt(ctx, `packet_${Math.min(3, Math.floor(this.crates / 3))}_xp`, x, y + Math.sin(t / 300) * 1.2, SIZE);
    } });
    for (const o of list.sort((a, b) => a.d - b.d)) o.draw();
    for (const p of this.pops) { const [x, y] = at(0, this.y); label(ctx, p.text, x + 20, y - 52 - (this.at - p.at) * 34, 20, p.text[0] === "+" ? "#ffd54a" : "#ff9c8a"); }
    ctx.restore();
  }
}

// ---------------------------------------------------------- the snowball fight

/** Where each of the children stands behind their own wall, and where the thrower does. */
export const SNOW_KIDS = [{ x: 132, y: 116 }, { x: 214, y: 157 }, { x: 296, y: 198 }], YOU = { x: 92, y: 334 }, KID_MID = 32;
const FIGHT_S = 45, LIVES = 3, BALL_S = 0.42, WIND_S = 0.28, KID_WHO = ["villager_b", "villager_d", "villager_a"];
/** How long before the ball leaves a child's hand you see it held up, and how long it is in the air. */
const WARN_S = 0.55, LOB_S = 0.7;
interface Kid { up: boolean; at: number; stay: number; hit: number; threw: boolean }
interface Ball { x0: number; y0: number; x: number; y: number; at: number; mine: boolean; far: boolean }

export class Snowballs implements Play {
  score = 0; over = false; heard: Noise[] = [];
  clock = 0; lives = LIVES; kids: Kid[] = SNOW_KIDS.map((_, i) => ({ up: false, at: 0, stay: 0.7 + i * 0.9, hit: 0, threw: false })); balls: Ball[] = [];
  /** Standing up to throw: how long, and where it will go. */
  up = false; held = 0; aim = { x: 214, y: 130 };
  private from = { x: 0, y: 0, ax: 0, ay: 0 }; private hurt = 0; private pops: { text: string; x: number; y: number; at: number; good: boolean }[] = []; private rnd: () => number;
  constructor(seed: number) { this.rnd = dice(seed); }
  get left() { return `${"♥".repeat(this.lives)}${"♡".repeat(LIVES - this.lives)} · ${Math.max(0, Math.ceil(FIGHT_S - this.clock))} s`; }
  get hint() { return this.clock < 6 && !this.up ? "Hold and drag to aim" : this.up && this.score === 0 ? "Let go to throw, and duck" : ""; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.clock += dt;
    this.hurt = Math.max(0, this.hurt - dt);
    const quick = Math.min(1, this.clock / FIGHT_S);
    for (const [i, k] of this.kids.entries()) {
      k.at += dt;
      k.hit = Math.max(0, k.hit - dt);
      if (k.at < k.stay) {
        // Late in their turn they throw, and then look to see where it went.
        if (k.up && !k.threw && k.at > k.stay - 0.35) { k.threw = true; this.balls.push({ x0: SNOW_KIDS[i].x, y0: SNOW_KIDS[i].y - 30, x: YOU.x, y: YOU.y - 24, at: 0, mine: false, far: false }); this.heard.push("loose"); }
        continue;
      }
      // Never all three at once, and only one until you have found your arm.
      const others = this.kids.filter((o) => o !== k && o.up).length, most = this.clock < 14 ? 1 : 2;
      if (!k.up && others >= most) { k.stay = k.at + 0.3 + this.rnd() * 0.5; continue; }
      k.up = !k.up;
      k.at = 0;
      k.threw = false;
      k.stay = k.up ? 2.1 - 0.7 * quick + this.rnd() * 0.4 : 0.7 + this.rnd() * 1.5 - 0.4 * quick;
    }
    if (thumb.hit && !this.up) { this.up = true; this.held = 0; this.from = { x: thumb.x, y: thumb.y, ax: this.aim.x, ay: this.aim.y }; }
    if (this.up) {
      this.held += dt;
      if (thumb.lean) { this.from.ax += thumb.lean * -190 * dt; this.from.ay += thumb.lean * -95 * dt; }
      this.aim = { x: clamp(this.from.ax + (thumb.x - this.from.x) * 1.35, 60, 345), y: clamp(this.from.ay + (thumb.y - this.from.y) * 1.35, 40, 260) };
      if (!thumb.down) {
        this.up = false;
        // Let go too soon and it only drops over the wall.
        const far = this.held >= WIND_S;
        this.balls.push({ x0: YOU.x + 8, y0: YOU.y - 34, x: far ? this.aim.x : YOU.x + 60, y: far ? this.aim.y : YOU.y - 40, at: 0, mine: true, far });
        this.heard.push("loose");
      }
    }
    for (const b of this.balls) {
      b.at += dt;
      if (b.at < (b.mine ? BALL_S : LOB_S)) continue;
      if (b.mine) {
        const i = this.kids.findIndex((k, n) => b.far && k.up && !k.hit && Math.hypot(b.x - SNOW_KIDS[n].x, b.y - (SNOW_KIDS[n].y - KID_MID)) < 25), k = this.kids[i];
        if (k) {
          this.score += 10;
          this.heard.push("good");
          this.pops.push({ text: "+10", x: SNOW_KIDS[i].x, y: SNOW_KIDS[i].y - 70, at: this.clock, good: true });
          k.hit = 0.5; k.at = 0; k.stay = 0.5; k.threw = true;
        } else { this.heard.push("bad"); this.pops.push({ text: b.far ? "Miss" : "Hold longer", x: b.x, y: b.y - 14, at: this.clock, good: false }); }
      } else if (this.up) {
        this.lives--;
        this.hurt = 0.6;
        this.up = false;
        this.heard.push("bad");
        this.pops.push({ text: "Splat!", x: YOU.x + 8, y: YOU.y - 74, at: this.clock, good: false });
        if (this.lives <= 0) this.over = true;
      } else this.heard.push("thud");
    }
    this.balls = this.balls.filter((b) => b.at < (b.mine ? BALL_S : LOB_S));
    this.pops = this.pops.filter((p) => this.clock - p.at < 0.8);
    if (this.clock >= FIGHT_S) this.over = true;
  }
  draw(ctx: Ctx, t: number) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#dfeaf0");
    g.addColorStop(1, "#c3d5df");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Trodden snow between the walls.
    for (let i = 0; i < 26; i++) {
      ctx.fillStyle = `rgba(120,150,172,${0.1 + 0.1 * hash(i, 3)})`;
      ctx.beginPath();
      ctx.ellipse(70 + hash(i, 1) * 250, 190 + hash(i, 2) * 170, 6 + hash(i, 4) * 12, 2.4 + hash(i, 4) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const trees: [string, number, number, number][] = [["tree_a0", 30, 74, 1.3], ["tree_a1", 74, 58, 1.2], ["tree_a0", 206, 62, 1.25], ["tree_a1", 252, 84, 1.3], ["tree_a0", 330, 108, 1.4], ["bush_1", 178, 84, 1.1]];
    for (const [key, x, y, k] of trees) drawSpriteAt(ctx, key, x, y, k, "snowy");
    const child = (who: string, anim: "idle" | "tend" | "cheer" | "fall", dx: number, dy: number, at: number, x: number, y: number, size: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(size, size);
      drawCharacter(ctx, who, anim, dx, dy, at, 0, 0);
      ctx.restore();
    };
    this.kids.forEach((k, i) => {
      const { x, y } = SNOW_KIDS[i], rise = k.up ? Math.min(1, k.at / 0.14) : Math.max(0, 1 - k.at / 0.14);
      ctx.save();
      // Behind the wall: nothing shows below its top.
      ctx.beginPath();
      ctx.rect(x - 40, 0, 80, y + 2);
      ctx.clip();
      if (rise > 0.02) child(KID_WHO[i], k.hit ? "fall" : "idle", 0, 1, k.hit ? (0.5 - k.hit) * 1000 : t + i * 300, x, y - 8 + (1 - rise) * 46, 2);
      ctx.restore();
      // A ball held high is the warning.
      if (k.up && !k.threw && k.at > k.stay - 0.35 - WARN_S) drawSpriteAt(ctx, "snow_ball", x + 15, y - 54 - 5 * Math.sin(t / 60), 1);
      drawSpriteAt(ctx, "snow_wall", x - 7, y + 18, 1.35);
    });
    drawSpriteAt(ctx, "snow_wall", YOU.x + 28, YOU.y - 16, 1.7);
    drawSpriteAt(ctx, "snow_pile", YOU.x - 44, YOU.y + 14, 1.5);
    child("villager_c", this.hurt ? "fall" : this.up ? "idle" : "tend", 0, -1, this.hurt ? (0.6 - this.hurt) * 1000 : t, YOU.x, YOU.y + (this.up ? 0 : 10), this.up || this.hurt ? 2.3 : 1.9);
    if (this.up) {
      drawSpriteAt(ctx, "snow_ball", YOU.x + 16, YOU.y - 50, 1.1);
      const ready = this.held >= WIND_S, r = ready ? 14 : 14 + (WIND_S - this.held) * 60;
      for (const [w, c] of [[5, "rgba(20,34,52,0.55)"], [2.4, ready ? "#ffd54a" : "#ffffff"]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.arc(this.aim.x, this.aim.y, r, 0, Math.PI * 2);
        ctx.moveTo(this.aim.x - 4, this.aim.y); ctx.lineTo(this.aim.x + 4, this.aim.y);
        ctx.moveTo(this.aim.x, this.aim.y - 4); ctx.lineTo(this.aim.x, this.aim.y + 4);
        ctx.stroke();
      }
    }
    for (const b of this.balls) { const k = b.at / (b.mine ? BALL_S : LOB_S); drawSpriteAt(ctx, "snow_ball", b.x0 + (b.x - b.x0) * k, b.y0 + (b.y - b.y0) * k - Math.sin(k * Math.PI) * (b.mine ? 34 : 56), 1.1); }
    for (const p of this.pops) label(ctx, p.text, p.x, p.y - (this.clock - p.at) * 26, 20, p.good ? "#ffd54a" : "#ffffff");
  }
}

// ------------------------------------------------------------- the cook's bench

export const LARDER_KEYS = ["carrot", "onion", "fish", "cheese", "egg", "mushroom", "loaf", "herbs", "pumpkin"] as const;
const COOK_S = 45, POT = { x: 288, y: 156 }, NEEDLE = { x: 34, y: 118, w: 168 };
/** Where each of the nine trays stands. */
export const TRAYS = LARDER_KEYS.map((_, i) => ({ x: 66 + (i % 3) * 114, y: 226 + Math.floor(i / 3) * 62 }));

export class Cooking implements Play {
  score = 0; over = false; heard: Noise[] = [];
  clock = 0; dishes = 0; /** What the dish wants, how much of it is in, and which tray holds what. */ wants: number[] = []; got = 0; trays = LARDER_KEYS.map((_, i) => i);
  phase: "fill" | "stir" | "rest" = "fill"; at = 0; needle = 0; /** The middle of the green on the bar, and how wide. */ green = 0.5; wide = 0.24;
  private stun = 0; private cursor = -1; private lean = 0; private px = 0; private py = 0; private flying: { key: number; x: number; y: number; at: number }[] = []; private pops: { text: string; x: number; y: number; at: number; good: boolean }[] = []; private rnd: () => number;
  constructor(seed: number) { this.rnd = dice(seed); this.next(); }
  private next() {
    const many = Math.min(5, 3 + Math.floor(this.dishes / 3)), pick = LARDER_KEYS.map((_, i) => i).sort(() => this.rnd() - 0.5);
    this.wants = pick.slice(0, many);
    this.got = 0;
    // After the second dish somebody keeps tidying the bench.
    if (this.dishes >= 2) for (let n = 0; n < 3; n++) { const a = Math.floor(this.rnd() * 9), b = Math.floor(this.rnd() * 9); [this.trays[a], this.trays[b]] = [this.trays[b], this.trays[a]]; }
    this.phase = "fill";
    this.at = 0;
  }
  get left() { return `${this.dishes} ${this.dishes === 1 ? "dish" : "dishes"} · ${Math.max(0, Math.ceil(COOK_S - this.clock))} s`; }
  get hint() { return this.phase === "stir" ? "Tap when the marker is in the green" : this.dishes === 0 && this.phase === "fill" ? "Tap what the card asks for, in order" : ""; }
  private pop(text: string, x: number, y: number, good: boolean) { this.pops.push({ text, x, y, at: this.clock, good }); }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.clock += dt;
    this.at += dt;
    this.stun = Math.max(0, this.stun - dt);
    for (const f of this.flying) f.at += dt;
    this.flying = this.flying.filter((f) => f.at < 0.3);
    this.pops = this.pops.filter((p) => this.clock - p.at < 0.8);
    // Keys walk from tray to tray; a thumb goes straight to one.
    if (thumb.lean && thumb.lean !== this.lean) this.cursor = this.cursor < 0 ? 0 : (this.cursor - thumb.lean + 9) % 9;
    this.lean = thumb.lean;
    if (thumb.x !== this.px || thumb.y !== this.py) { this.px = thumb.x; this.py = thumb.y; if (thumb.hit) this.cursor = -1; }
    if (this.phase === "fill" && thumb.hit && !this.stun) {
      const i = this.cursor >= 0 ? this.cursor : TRAYS.findIndex((t) => Math.abs(thumb.x - t.x) < 56 && Math.abs(thumb.y - (t.y - 8)) < 31);
      if (i >= 0) {
        const { x, y } = TRAYS[i];
        if (this.trays[i] === this.wants[this.got]) {
          this.score += 2;
          this.got++;
          this.flying.push({ key: this.trays[i], x, y, at: 0 });
          this.heard.push("splash");
          if (this.got === this.wants.length) { this.phase = "stir"; this.at = 0; this.wide = Math.max(0.15, 0.26 - this.dishes * 0.01); this.green = 0.4 + this.rnd() * 0.45; }
        } else { this.score = Math.max(0, this.score - 3); this.stun = 0.5; this.heard.push("bad"); this.pop("-3", x, y - 26, false); }
      }
    } else if (this.phase === "stir") {
      // There and back, a little faster with every dish.
      const u = (this.at * (0.95 + Math.min(0.5, this.dishes * 0.05))) % 2;
      this.needle = u < 1 ? u : 2 - u;
      if (thumb.hit && this.at > 0.12) {
        const off = Math.abs(this.needle - this.green), won = off < this.wide / 6 ? 12 : off < this.wide / 2 ? 9 : off < this.wide ? 3 : 0;
        this.score += won;
        this.pop(won === 12 ? "Perfect! +12" : won === 9 ? "Good! +9" : won ? "Edible +3" : "Burnt", POT.x - 6, POT.y - 100, won >= 9);
        this.heard.push(won >= 9 ? "good" : "bad");
        this.dishes++;
        this.phase = "rest";
        this.at = 0;
      }
    } else if (this.phase === "rest" && this.at > 0.4) this.next();
    if (this.clock >= COOK_S) this.over = true;
  }
  draw(ctx: Ctx, t: number) {
    const wall = ctx.createLinearGradient(0, 0, 0, 190), floor = ctx.createLinearGradient(0, 172, 0, VIEW_H);
    wall.addColorStop(0, "#8d6a4a"); wall.addColorStop(1, "#a9825c");
    floor.addColorStop(0, "#7a5a3e"); floor.addColorStop(1, "#5d432e");
    ctx.fillStyle = wall; ctx.fillRect(0, 0, VIEW_W, 172);
    ctx.fillStyle = floor; ctx.fillRect(0, 172, VIEW_W, VIEW_H - 172);
    const glow = ctx.createRadialGradient(POT.x, POT.y - 10, 10, POT.x, POT.y - 10, 150);
    glow.addColorStop(0, `rgba(255,176,80,${0.42 + 0.06 * Math.sin(t / 130)})`); glow.addColorStop(1, "rgba(255,176,80,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, VIEW_W, 330);
    drawSpriteAt(ctx, "cook_pot", POT.x, POT.y, 1);
    for (let i = 0; i < 4; i++) {
      const k = ((t / 1900 + i / 4) % 1);
      ctx.fillStyle = `rgba(255,250,240,${0.26 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(POT.x + Math.sin(i * 2 + t / 700) * 10, POT.y - 78 - k * 50, 6 + k * 13, 0, Math.PI * 2); ctx.fill();
    }
    // The card: what goes in, in what order.
    ctx.fillStyle = "rgba(20,13,6,0.72)";
    ctx.beginPath(); ctx.roundRect(12, 12, 212, 62, 12); ctx.fill();
    this.wants.forEach((w, i) => {
      const x = 118 + (i - (this.wants.length - 1) / 2) * 40, here = i === this.got && this.phase === "fill";
      if (here) { ctx.fillStyle = "rgba(255,213,74,0.28)"; ctx.strokeStyle = "#ffd54a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - 19, 19, 38, 48, 9); ctx.fill(); ctx.stroke(); }
      ctx.globalAlpha = i < this.got ? 0.28 : 1;
      drawSpriteAt(ctx, `cook_${LARDER_KEYS[w]}`, x, 54, 0.62);
      ctx.globalAlpha = 1;
    });
    if (this.phase === "stir") {
      const { x, y, w } = NEEDLE;
      ctx.fillStyle = "rgba(20,13,6,0.72)"; ctx.beginPath(); ctx.roundRect(x - 12, y - 16, w + 24, 32, 12); ctx.fill();
      ctx.fillStyle = "#b9573c"; ctx.beginPath(); ctx.roundRect(x, y - 7, w, 14, 7); ctx.fill();
      for (const [k, c] of [[this.wide * 2, "#d8a23e"], [this.wide, "#63c96b"], [this.wide / 3, "#b6f0a4"]] as const) { const a = Math.max(0, this.green - k / 2), b = Math.min(1, this.green + k / 2); ctx.fillStyle = c; ctx.fillRect(x + a * w, y - 7, (b - a) * w, 14); }
      ctx.fillStyle = "#fff7e0"; ctx.strokeStyle = "rgba(20,13,6,0.85)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x + this.needle * w - 4, y - 13, 8, 26, 4); ctx.fill(); ctx.stroke();
    }
    this.trays.forEach((k, i) => {
      const { x, y } = TRAYS[i], jolt = this.stun && this.stun > 0.25 ? Math.sin(t / 16) * 3 : 0;
      drawSpriteAt(ctx, "cook_tray", x + jolt, y + 6, 1);
      drawSpriteAt(ctx, `cook_${LARDER_KEYS[k]}`, x + jolt, y + 2, 1);
      if (this.cursor === i) { ctx.strokeStyle = "#ffd54a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(x - 54, y - 38, 108, 60, 12); ctx.stroke(); }
    });
    for (const f of this.flying) { const k = f.at / 0.3; drawSpriteAt(ctx, `cook_${LARDER_KEYS[f.key]}`, f.x + (POT.x - f.x) * k, f.y + (POT.y - 58 - f.y) * k - Math.sin(k * Math.PI) * 40, 1 - 0.3 * k); }
    for (const p of this.pops) label(ctx, p.text, p.x, p.y - (this.clock - p.at) * 24, 19, p.good ? "#ffd54a" : "#ff9c8a");
  }
}
