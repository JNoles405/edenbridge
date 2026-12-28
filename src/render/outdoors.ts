// The hands-on games out of doors: a kite in spring, a swimming race in summer,
// apples in autumn, and at any time of the year a dog and six sheep. Played
// like the others (pastimes.ts). Pieces: scripts/props/edenbridge_outdoors.py.

import { hash, type Ctx } from "./draw";
import { drawCharacter } from "./people";
import { VIEW_H, VIEW_W, clamp, dice, label, type Noise, type Play, type Thumb } from "./play";
import { drawHeading } from "./horses";
import { drawSpriteAt } from "./sprites";

type Pop = { text: string; x: number; y: number; at: number; good: boolean };
const pops = (ctx: Ctx, list: Pop[], clock: number) => { for (const p of list) label(ctx, p.text, p.x, p.y - (clock - p.at) * 26, 18, p.good ? "#ffd54a" : "#ffffff"); };
const hearts = (lost: number) => "♥".repeat(3 - lost) + "♡".repeat(lost);
const fill = (ctx: Ctx, stops: [number, string][], y0 = 0, y1 = VIEW_H) => { const g = ctx.createLinearGradient(0, y0, 0, y1); for (const [a, c] of stops) g.addColorStop(a, c); ctx.fillStyle = g; ctx.fillRect(0, y0, VIEW_W, y1 - y0); };

// ------------------------------------------------------------------- the kite

export const KITE_X = 118, KITE_S = 58, SKY_TOP = 46, TREETOPS = 338;
export interface Aloft { kind: "bow" | "star" | "rook"; x: number; y: number; look: number; got?: boolean }

export class Kite implements Play {
  score = 0; over = false; heard: Noise[] = [];
  y = 190; vy = 0; at = 0; gone = 0; torn = 0; run = 0; sky: Aloft[] = []; bows = 0;
  private due = 260; private safe = 0; private pops: Pop[] = []; private rnd: () => number; private way = 190; private past: number[] = [];
  constructor(seed: number) { this.rnd = dice(seed); }
  get left() { return `${hearts(this.torn)} · ${Math.max(0, Math.ceil(KITE_S - this.at))} s`; }
  get hint() { return this.at < 5 ? "Hold to pull the line and climb. Let go to sink" : this.run >= 6 ? `${this.run} bows in a row` : ""; }
  speed() { return 118 + 62 * Math.min(1, this.at / KITE_S); }
  /** A string of bows along a curve, and a rook or two that are never on it. */
  private lay() {
    const from = this.way, to = clamp(from + (this.rnd() * 2 - 1) * 130, 84, 296), n = 3 + Math.floor(this.rnd() * 3), x0 = this.gone + VIEW_W + 20, look = Math.floor(this.rnd() * 3);
    for (let i = 0; i < n; i++) { const k = (i + 1) / n; this.sky.push({ kind: "bow", x: x0 + i * 46, y: from + (to - from) * (k * k * (3 - 2 * k)), look }); }
    if (this.at > 6 && this.rnd() < 0.42 + this.at / 150) {
      const i = Math.floor(this.rnd() * n), y = from + (to - from) * ((i + 1) / n), side = y > 190 ? -1 : 1;
      this.sky.push({ kind: "rook", x: x0 + i * 46 + 60, y: clamp(y + side * (74 + this.rnd() * 60), 70, 310), look: Math.floor(this.rnd() * 9) });
    }
    if (this.at > 9 && this.rnd() < 0.24) this.sky.push({ kind: "star", x: x0 + n * 46 + 40, y: clamp(to + (to > 190 ? -96 : 96), 70, 300), look: 0 });
    this.way = to;
    this.due = this.gone + n * 46 + 96 + this.rnd() * 40;
  }
  private tear(text: string) {
    if (this.safe > 0) return;
    this.torn++; this.run = 0; this.safe = 1.4;
    this.heard.push("bad");
    this.pops.push({ text, x: KITE_X + 20, y: this.y - 50, at: this.at, good: false });
    if (this.torn >= 3) this.over = true;
  }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.at += dt;
    this.safe = Math.max(0, this.safe - dt);
    this.pops = this.pops.filter((p) => this.at - p.at < 0.9);
    this.gone += this.speed() * dt;
    this.vy = clamp(this.vy + (thumb.down ? -430 : 330) * dt, -165, 150);
    this.y += this.vy * dt;
    if (this.y < SKY_TOP) { this.y = SKY_TOP; this.vy = Math.max(0, this.vy); }
    if (this.y > TREETOPS) { this.tear("In the trees!"); this.y = TREETOPS; this.vy = -165; }
    if (this.gone > this.due && this.at < KITE_S - 3) this.lay();
    this.past.unshift(this.y);
    this.past.length = Math.min(this.past.length, 90);
    for (const o of this.sky) {
      if (o.kind === "rook") o.x -= 46 * dt;
      const x = o.x - this.gone;
      if (o.got) continue;
      if (o.kind === "bow" && x < KITE_X - 34) { o.got = true; this.run = 0; continue; }
      const near = Math.hypot(x - KITE_X, o.y - this.y);
      if (o.kind === "rook") { if (near < 32) { o.got = true; this.tear("A rook!"); if (this.over) return; } }
      else if (near < 31) {
        o.got = true;
        const won = o.kind === "star" ? 15 : 3 + Math.min(3, Math.floor(this.run++ / 3));
        if (o.kind === "bow") this.bows++;
        this.score += won;
        this.heard.push("good");
        this.pops.push({ text: `+${won}`, x: KITE_X + 26, y: this.y - 34, at: this.at, good: true });
      }
    }
    this.sky = this.sky.filter((o) => o.x > this.gone - 60 && !(o.got && o.kind !== "rook" && o.x - this.gone > KITE_X - 34));
    if (this.at >= KITE_S) { this.score += (3 - this.torn) * 10; this.over = true; }
  }
  draw(ctx: Ctx, t: number) {
    fill(ctx, [[0, "#6fb4e4"], [0.65, "#bfe2f2"], [1, "#e8f3e4"]]);
    const roll = (n: number, k: number, span: number) => (((n - this.gone * k) % span) + span) % span - 80;
    for (let i = 0; i < 6; i++) {
      const x = roll(hash(i, 1) * 560, 0.18 + (i % 2) * 0.1, 560), y = 50 + hash(i, 2) * 190, r = 16 + hash(i, 3) * 14;
      ctx.fillStyle = "rgba(255,255,255,0.62)";
      ctx.beginPath();
      for (const [a, b, k] of [[-1.3, 0.2, 0.7], [0, 0, 1], [1.2, 0.2, 0.8], [0.4, -0.45, 0.8]]) { ctx.moveTo(x + a * r + r * k, y + b * r); ctx.ellipse(x + a * r, y + b * r, r * k * 1.15, r * k * 0.72, 0, 0, Math.PI * 2); }
      ctx.fill();
    }
    // The wind, to be seen.
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) { const x = roll(hash(i, 7) * 520, 1.5, 520), y = 40 + hash(i, 8) * 270, w = 26 + hash(i, 9) * 40; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 5, x + w, y); ctx.stroke(); }
    // The hill and the wood under it.
    ctx.fillStyle = "#86b257";
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W; x += 12) ctx.lineTo(x, 386 + Math.sin((x + this.gone * 0.6) / 70) * 7);
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.fill();
    for (let i = 0; i < 9; i++) { const x = roll(i * 58 + hash(i, 4) * 26, 0.8, 522); drawSpriteAt(ctx, i % 3 ? `broad_${i % 8}` : "orchard_spring", x, 418 + hash(i, 5) * 16, 1.25 + hash(i, 6) * 0.3); }
    // The one who holds the line, on a knoll in the corner.
    ctx.save(); ctx.translate(24, 410); ctx.scale(1.6, 1.6); drawCharacter(ctx, "villager_c", "tend", 1, -1, t, 0, 0); ctx.restore();
    const lean = this.vy / 150, y = this.y + Math.sin(t / 210) * 1.5;
    ctx.strokeStyle = "rgba(70,56,40,0.75)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(34, 384); ctx.quadraticCurveTo(66, (384 + y) / 2 + 44, KITE_X, y); ctx.stroke();
    // The tail grows by a bow for every three caught.
    const tail = 3 + Math.min(7, Math.floor(this.bows / 4)), tx = (i: number) => KITE_X - 8 - i * 11, ty = (i: number) => (this.past[Math.min(this.past.length - 1, i * 4)] ?? y) + 34 + i * 2 + Math.sin(t / 170 - i) * 4;
    ctx.beginPath(); ctx.moveTo(KITE_X, y + 30); for (let i = 0; i < tail; i++) ctx.lineTo(tx(i), ty(i)); ctx.stroke();
    for (let i = 0; i < tail; i++) drawSpriteAt(ctx, `kite_bow_${"rby"[i % 3]}`, tx(i), ty(i) + 7, 0.3);
    for (const o of this.sky) {
      const x = o.x - this.gone;
      if (o.got && o.kind !== "rook") continue;
      if (o.kind === "bow") drawSpriteAt(ctx, `kite_bow_${"rby"[o.look]}`, x, o.y + 12 + Math.sin(t / 260 + o.x) * 2, 0.62);
      else if (o.kind === "star") drawSpriteAt(ctx, "kite_star", x, o.y + 26 + Math.sin(t / 300) * 3, 0.9);
      else drawSpriteAt(ctx, `kite_rook_${Math.floor(t / 150 + o.look) % 2}`, x, o.y + 22, 0.72);
    }
    ctx.save();
    if (this.safe > 0 && Math.floor(this.at * 9) % 2) ctx.globalAlpha = 0.45;
    drawSpriteAt(ctx, `kite_${lean < -0.35 ? 0 : lean > 0.45 ? 2 : 1}`, KITE_X, y + 46, 0.95);
    ctx.restore();
    pops(ctx, this.pops, this.at);
  }
}

// ------------------------------------------------------------ the swimming race

/** Metres, seconds for one stroke, how near a tap must be, and where the swimmer is on the screen. */
export const RACE_M = 60, STROKE_S = 0.86, NEAT_S = 0.085, FAIR_S = 0.2, SWIM_X = 104;
const LANES = [128, 196, 264, 332], MINE = 2, M_PX = 31, DIVE_AFTER = 0.17, BREATH_S = 2.4;

export class Swimming implements Play {
  score = 0; over = false; heard: Noise[] = [];
  at = 0; way = 0; v = 0.8; /** Seconds since the arms last came round. */ turn = 0; under = false; logs: { m: number; done?: "under" | "hit" }[]; place = 0;
  rivals: { m: number; v: number; done: number }[];
  private held = 0; private breath = BREATH_S; private pressed = -1; private struck = false; private spent = false; private pops: Pop[] = []; private neat = 0; private finished = 0;
  constructor(seed: number) {
    const rnd = dice(seed);
    this.logs = [13, 25, 37, 48].map((m) => ({ m: m + rnd() * 5 }));
    this.rivals = [1.22, 1.38, 1.5].sort(() => rnd() - 0.5).map((v) => ({ m: 0, v: v + rnd() * 0.08, done: 0 }));
  }
  get left() { return `${Math.max(0, Math.ceil(RACE_M - this.way))} m · ${["1st", "2nd", "3rd", "4th"][this.rivals.filter((r) => r.m > this.way).length]}`; }
  get hint() {
    const log = this.logs.find((l) => !l.done && l.m > this.way && l.m - this.way < 4.5);
    return log ? (this.under ? "Stay down…" : "A log! Hold to dive") : this.at < 7 ? "Tap when the ring meets the circle" : "";
  }
  /** How far off the beat this moment is, in seconds. */
  off() { const k = this.turn % STROKE_S; return Math.min(k, STROKE_S - k); }
  private pop(text: string, good: boolean) { this.pops.push({ text, x: SWIM_X + 20, y: LANES[MINE] - 44, at: this.at, good }); }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.at += dt;
    this.pops = this.pops.filter((p) => this.at - p.at < 0.8);
    if (!this.under) this.turn += dt;
    if (thumb.hit) this.pressed = this.off();
    this.held = thumb.down ? this.held + dt : 0;
    // A short tap is a stroke; whoever keeps holding goes under.
    if (thumb.up && this.pressed >= 0) {
      if (!this.under && !this.spent) {
        const o = this.pressed, beat = Math.round((this.turn - o) / STROKE_S);
        if (o <= NEAT_S && !this.struck) { this.v += 0.66; this.neat++; this.score += 4; this.heard.push("splash"); this.pop(this.neat >= 3 ? `Neat ×${this.neat}` : "Neat!", true); }
        else if (o <= FAIR_S && !this.struck) { this.v += 0.44; this.neat = 0; this.score += 2; this.heard.push("splash"); }
        else { this.v *= 0.86; this.neat = 0; this.pop("Splutter", false); this.heard.push("thud"); }
        this.struck = beat >= 0;
        this.beat = beat;
      }
      this.pressed = -1;
    }
    if (this.struck && Math.round(this.turn / STROKE_S) !== this.beat && this.off() < STROKE_S * 0.45) this.struck = Math.round(this.turn / STROKE_S) === this.beat;
    const dive = thumb.down && this.held > DIVE_AFTER && !this.spent;
    if (dive !== this.under) { this.under = dive; if (dive) this.heard.push("splash"); else { this.turn = STROKE_S * 0.35; this.struck = false; } }
    if (this.under) { this.breath -= dt; if (this.breath <= 0) { this.spent = true; this.under = false; this.v *= 0.45; this.turn = 0; this.pop("Out of breath", false); this.heard.push("bad"); } }
    else this.breath = Math.min(BREATH_S, this.breath + dt * 1.6);
    if (!thumb.down) this.spent = false;
    this.v = Math.max(0.35, this.v - this.v * (this.under ? 0.3 : 0.5) * dt);
    this.way += Math.min(2.1, this.v) * dt;
    for (const l of this.logs) if (!l.done && Math.abs(l.m - this.way) < 0.75) {
      if (!this.under) { l.done = "hit"; this.v = 0.3; this.neat = 0; this.heard.push("bad"); this.pop("Bump!", false); }
    } else if (!l.done && this.way > l.m) { l.done = "under"; this.score += 8; this.heard.push("good"); this.pop("+8", true); }
    for (const r of this.rivals) { r.m += r.v * (1 + 0.12 * Math.sin(this.at * 1.3 + r.v * 40)) * dt; if (r.m >= RACE_M && !r.done) r.done = this.at; }
    if (this.way >= RACE_M && !this.finished) {
      this.finished = this.at;
      this.place = 1 + this.rivals.filter((r) => r.done).length;
      const won = [60, 35, 15, 0][this.place - 1];
      this.score += won;
      this.pop(["First!", "Second", "Third", "Home"][this.place - 1], this.place < 4);
      this.heard.push(this.place < 3 ? "good" : "thud");
    }
    if ((this.finished && this.at > this.finished + 1.2) || this.at > 62) this.over = true;
  }
  private beat = -1;
  draw(ctx: Ctx, t: number) {
    fill(ctx, [[0, "#4fa3c7"], [1, "#2f7fae"]]);
    const off = this.way * M_PX, X = (m: number) => SWIM_X + (m - this.way) * M_PX;
    ctx.lineCap = "round";
    for (let i = 0; i < 46; i++) {
      const x = (((hash(i, 1) * 460 - off * 1) % 460) + 460) % 460 - 50, y = 92 + hash(i, 2) * 320, w = 10 + hash(i, 3) * 26;
      ctx.strokeStyle = `rgba(230,248,255,${0.12 + 0.16 * hash(i, 4)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y + Math.sin(t / 500 + i) * 2); ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y + Math.sin(t / 500 + i) * 2); ctx.stroke();
    }
    // The far bank, with the town come out to watch.
    ctx.fillStyle = "#d9c48f"; ctx.fillRect(0, 74, VIEW_W, 14);
    ctx.fillStyle = "#7fae50"; ctx.fillRect(0, 0, VIEW_W, 76);
    for (let i = 0; i < 14; i++) {
      const x = (((i * 62 - off * 0.85) % 868) + 868) % 868 - 60;
      if (i % 3 === 0) drawSpriteAt(ctx, `broad_${i % 8}`, x, 34 + (i % 2) * 10, 1.1);
      else { ctx.save(); ctx.translate(x, 72); ctx.scale(1.15, 1.15); drawCharacter(ctx, ["villager_a", "villager_b", "villager_c", "villager_d"][i % 4], this.finished || hash(i, 6) < 0.5 ? "cheer" : "idle", 1, 1, t + i * 170, 0, 0); ctx.restore(); }
    }
    // Lanes, roped with floats.
    for (const y of [94, 162, 230, 298, 366]) for (let m = Math.floor(this.way) - 4; m < this.way + 9; m++) { ctx.fillStyle = m % 2 ? "#f3ead2" : "#d8584a"; ctx.beginPath(); ctx.arc(X(m), y + Math.sin(t / 420 + m) * 1.3, 2.6, 0, Math.PI * 2); ctx.fill(); }
    const end = X(RACE_M) + 26;
    if (end < VIEW_W + 60) for (const y of [150, 286]) drawSpriteAt(ctx, "swim_board", end, y + 52, 1);
    const log = (m: number, y: number, done?: string) => { const x = X(m); if (x > -40 && x < VIEW_W + 60) { ctx.save(); if (done === "hit") ctx.globalAlpha = 0.6; drawSpriteAt(ctx, "game_log", x, y + 6 + Math.sin(t / 380 + m) * 1.5, 1.05); ctx.restore(); } };
    const body = (c: string, x: number, y: number, pose: number, below: boolean, v: number) => {
      ctx.strokeStyle = "rgba(240,252,255,0.55)"; ctx.lineWidth = 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + 24, y); ctx.lineTo(x - 26 - v * 14, y + s * (9 + 2 * Math.sin(t / 110))); ctx.stroke(); }
      ctx.save();
      if (below) ctx.globalAlpha = 0.34;
      drawSpriteAt(ctx, `swim_${c}_${pose}`, x, y + (below ? 9 : Math.sin(t / 190) * 1.5), below ? 1 : 1.12);
      ctx.restore();
      if (below) for (let k = 0; k < 4; k++) { const a = (t / 700 + k / 4) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.8 - a * 0.8})`; ctx.beginPath(); ctx.arc(x + 14 - k * 9, y + 4 - a * 16, 1.5 + a * 3, 0, Math.PI * 2); ctx.stroke(); }
    };
    this.rivals.forEach((r, i) => {
      const lane = i < MINE ? i : i + 1, m = Math.min(r.m, RACE_M), x = X(m), near = this.logs.some((l) => Math.abs(l.m - r.m) < 1.3);
      for (const l of this.logs) log(l.m, LANES[lane]);
      if (x > -60 && x < VIEW_W + 60) body("bgy"[i], x, LANES[lane], [0, 1, 2, 1][Math.floor(this.at * 2.4 * r.v + i) % 4], near, r.v);
    });
    for (const l of this.logs) log(l.m, LANES[MINE], l.done);
    const y = LANES[MINE], k = (this.turn % STROKE_S) / STROKE_S;
    body("r", SWIM_X, y, [0, 1, 2, 1][Math.floor(this.turn / STROKE_S * 2) % 4], this.under, this.v);
    if (!this.finished && !this.under) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(SWIM_X, y - 2, 40, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = this.off() <= NEAT_S ? "#ffd54a" : "rgba(255,213,74,0.75)";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(SWIM_X, y - 2, 40 + (1 - k) * 46, 0, Math.PI * 2); ctx.stroke();
    }
    if (this.under || this.breath < BREATH_S) { ctx.fillStyle = "rgba(10,30,50,0.5)"; ctx.fillRect(SWIM_X - 32, y + 34, 64, 6); ctx.fillStyle = this.breath < 0.8 ? "#ff8a70" : "#bfeaff"; ctx.fillRect(SWIM_X - 31, y + 35, 62 * Math.max(0, this.breath / BREATH_S), 4); }
    pops(ctx, this.pops, this.at);
  }
}

// ------------------------------------------------------------- apples in autumn

export const PICK_S = 46, FULL = 10, CART_X = 318;
const BASKET_Y = 340;
export interface Windfall { kind: "red" | "gold" | "bad"; x: number; y: number; vy: number; wait: number; spin: number }

export class Apples implements Play {
  score = 0; over = false; heard: Noise[] = [];
  x = 180; at = 0; load = 0; worth = 0; apples: Windfall[] = []; carted = 0; private tip = 0;
  private due = 0.8; private pops: Pop[] = []; private rnd: () => number; private lost: { x: number; at: number; bad: boolean }[] = [];
  constructor(seed: number) { this.rnd = dice(seed); }
  get left() { return `${this.load}/${FULL} · ${Math.max(0, Math.ceil(PICK_S - this.at))} s`; }
  get hint() { return this.at < 4 ? "Slide the basket under the apples" : this.load >= FULL ? "Full! Tip it into the cart" : this.load >= 5 && this.carted === 0 ? "Tip it into the cart to score" : ""; }
  /** A full basket is heavy. */
  pace() { return 470 - 26 * this.load; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.at += dt;
    this.pops = this.pops.filter((p) => this.at - p.at < 0.9);
    this.lost = this.lost.filter((p) => this.at - p.at < 1.6);
    const most = this.pace(), v = thumb.lean ? -thumb.lean * most : thumb.down ? clamp((thumb.x - this.x) * 11, -most, most) : 0;
    this.x = clamp(this.x + v * dt, 34, CART_X);
    if (this.at > this.due && this.at < PICK_S - 1.6) {
      const k = this.rnd(), kind = k < 0.07 ? "gold" : k < 0.24 + this.at / 400 ? "bad" : "red";
      this.apples.push({ kind, x: 38 + this.rnd() * 236, y: 128 + this.rnd() * 26, vy: 0, wait: kind === "gold" ? 0.45 : 0.75, spin: this.rnd() * 6 });
      this.due = this.at + Math.max(0.42, 0.86 - this.at * 0.009) * (0.8 + this.rnd() * 0.4);
    }
    for (const a of this.apples) {
      if (a.wait > 0) { a.wait -= dt; continue; }
      const was = a.y;
      a.vy = Math.min(a.kind === "gold" ? 330 : 265, a.vy + 420 * dt);
      a.y += a.vy * dt;
      if (was < BASKET_Y - 30 && a.y >= BASKET_Y - 30 && Math.abs(a.x - this.x) < 38) {
        if (a.kind === "bad") { const n = Math.min(3, this.load); this.worth = this.load ? Math.round(this.worth * (1 - n / this.load)) : 0; this.load -= n; this.heard.push("bad"); this.pops.push({ text: n ? `Wormy! −${n}` : "Wormy!", x: this.x, y: BASKET_Y - 60, at: this.at, good: false }); a.y = 999; }
        else if (this.load < FULL) { this.load++; this.worth += a.kind === "gold" ? 6 : 2; this.heard.push("thud"); a.y = 999; if (a.kind === "gold") this.pops.push({ text: "Golden!", x: this.x, y: BASKET_Y - 60, at: this.at, good: true }); }
      }
      if (a.y > 372 && a.y < 900) { this.lost.push({ x: a.x, at: this.at, bad: a.kind === "bad" }); a.y = 999; }
    }
    this.apples = this.apples.filter((a) => a.y < 900);
    this.tip = this.x > CART_X - 14 && this.load ? this.tip + dt : 0;
    if (this.tip > 0.22) {
      // A full basket is worth the wait: a fifth more.
      const won = Math.round(this.worth * (this.load >= FULL ? 1.4 : 1));
      this.score += won; this.carted += this.load; this.load = this.worth = this.tip = 0;
      this.heard.push("good");
      this.pops.push({ text: `+${won}`, x: CART_X - 20, y: BASKET_Y - 70, at: this.at, good: true });
    }
    if (this.at >= PICK_S) this.over = true;
  }
  draw(ctx: Ctx, t: number) {
    fill(ctx, [[0, "#b9d9e6"], [0.55, "#e7e6c8"], [0.72, "#a9ab54"], [1, "#8a9444"]]);
    for (let i = 0; i < 9; i++) drawSpriteAt(ctx, `broad_${i % 8}`, i * 46 - 4, 262 + (i % 2) * 8, 0.8);
    for (let i = 0; i < 60; i++) { ctx.fillStyle = ["#c8702c", "#d99a35", "#a8522a", "#6f7f36"][i % 4]; ctx.beginPath(); ctx.ellipse(hash(i, 1) * VIEW_W, 300 + hash(i, 2) * 116, 3.4, 1.7, hash(i, 3) * 3, 0, Math.PI * 2); ctx.fill(); }
    drawSpriteAt(ctx, "apple_tree", 172, 338, 0.8);
    for (let i = 0; i < 7; i++) { const a = (t / 5200 + hash(i, 5)) % 1; ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = "#d28a34"; ctx.translate(hash(i, 6) * VIEW_W + Math.sin(a * 9 + i) * 16, 120 + a * 270); ctx.rotate(a * 8); ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    for (const p of this.lost) { ctx.save(); ctx.globalAlpha = Math.min(1, 1.6 - (this.at - p.at)); drawSpriteAt(ctx, p.bad ? "apple_bad" : "apple_red", p.x, 378, 0.42); ctx.restore(); }
    drawSpriteAt(ctx, `pick_cart_${this.carted === 0 ? 0 : this.carted < 18 ? 1 : 2}`, CART_X + 2, 398, 1);
    if (this.load >= 5) { const b = 3 * Math.sin(t / 160); ctx.fillStyle = "#ffd54a"; ctx.beginPath(); ctx.moveTo(CART_X - 8, 318 + b); ctx.lineTo(CART_X + 8, 318 + b); ctx.lineTo(CART_X, 330 + b); ctx.fill(); }
    for (const a of this.apples) {
      const shake = a.wait > 0 ? Math.sin(t / 32) * 2.4 * (1 - a.wait) : 0;
      ctx.save(); ctx.translate(a.x + shake, a.y); if (a.wait <= 0) ctx.rotate(Math.sin(a.y / 60 + a.spin) * 0.5); drawSpriteAt(ctx, `apple_${a.kind}`, 0, 12, 0.74); ctx.restore();
    }
    ctx.fillStyle = "rgba(40,40,20,0.25)"; ctx.beginPath(); ctx.ellipse(this.x, BASKET_Y + 20, 36, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.translate(this.x, BASKET_Y + 22); ctx.rotate(Math.min(0.9, this.tip * 5)); drawSpriteAt(ctx, `pick_basket_${this.load === 0 ? 0 : this.load < 4 ? 1 : this.load < 8 ? 2 : 3}`, 0, 0, 1.05); ctx.restore();
    pops(ctx, this.pops, this.at);
  }
}

// ----------------------------------------------------------- the sheepdog trial

export const TRIAL_S = 80, FLOCK = 6;
/** Pixels for one step on the ground, along the screen; half as many up it. */
const K = 43, PEN = 1.15;
export interface Spot { x: number; y: number }
/** Ground to screen and back. The ground is the town's own, seen from the same side. */
export const toView = (p: Spot): Spot => ({ x: VIEW_W / 2 + (p.x - p.y) * K, y: (p.x + p.y) * K / 2 });
export const toGround = (p: Spot): Spot => { const a = (p.x - VIEW_W / 2) / K, b = (p.y * 2) / K; return { x: (a + b) / 2, y: (b - a) / 2 }; };
const len = (x: number, y: number) => Math.hypot(x, y) || 1e-6;
interface Sheep extends Spot { vx: number; vy: number; past: number; home: boolean; dir: Spot; idle: number }

export class Trial implements Play {
  score = 0; over = false; heard: Noise[] = [];
  dog: Spot; sheep: Sheep[] = []; gates: { a: Spot; b: Spot }[] = []; pen: Spot; /** Which side of the pen is open. */ open: Spot; at = 0; end = 0;
  private dir: Spot = { x: 1, y: 0 }; private runs = false; private pops: Pop[] = [];
  constructor(seed: number) {
    const rnd = dice(seed), flip = rnd() < 0.5 ? 1 : -1, s = (x: number, y: number) => toGround({ x: VIEW_W / 2 + (x - VIEW_W / 2) * flip, y });
    const start = s(100, 330), one = s(238 + rnd() * 22, 312 + rnd() * 20), two = s(118 + rnd() * 20, 196 + rnd() * 20);
    this.pen = s(252, 122);
    // The side towards the second gate.
    const d = { x: two.x - this.pen.x, y: two.y - this.pen.y };
    this.open = Math.abs(d.x) > Math.abs(d.y) ? { x: Math.sign(d.x), y: 0 } : { x: 0, y: Math.sign(d.y) };
    let from = start;
    for (const [g, next] of [[one, two], [two, this.pen]] as const) {
      // Posts either side of the way in and the way out, halved.
      const a = { x: g.x - from.x, y: g.y - from.y }, b = { x: next.x - g.x, y: next.y - g.y }, u = { x: a.x / len(a.x, a.y) + b.x / len(b.x, b.y), y: a.y / len(a.x, a.y) + b.y / len(b.x, b.y) }, n = len(u.x, u.y), w = 1.05;
      this.gates.push({ a: { x: g.x - (u.y / n) * w, y: g.y + (u.x / n) * w }, b: { x: g.x + (u.y / n) * w, y: g.y - (u.x / n) * w } });
      from = g;
    }
    for (let i = 0; i < FLOCK; i++) this.sheep.push({ x: start.x + (rnd() - 0.5) * 1.3, y: start.y + (rnd() - 0.5) * 1.3, vx: 0, vy: 0, past: 0, home: false, dir: { x: rnd() < 0.5 ? 1 : -1, y: 0 }, idle: rnd() * 9 });
    this.dog = s(40, 392);
  }
  get in() { return this.sheep.filter((s) => s.home).length; }
  get left() { return `${this.in}/${FLOCK} in · ${Math.max(0, Math.ceil(TRIAL_S - this.at))} s`; }
  get hint() { return this.at < 6 ? "Sheep run from the dog. Get behind them" : this.at < 11 ? "Through both gates, then into the pen" : ""; }
  private inPen(p: Spot, by = 0) { return Math.abs(p.x - this.pen.x) < PEN - by && Math.abs(p.y - this.pen.y) < PEN - by; }
  /** Fences: the pen is entered and left by its open side only. */
  private go(was: Spot, to: Spot): Spot {
    if (this.inPen(was) === this.inPen(to)) return to;
    const out = this.inPen(was) ? to : was, across = this.open.x ? (out.x - this.pen.x) * this.open.x : (out.y - this.pen.y) * this.open.y;
    return across >= PEN - 0.02 ? to : was;
  }
  private field(p: Spot): Spot { const v = toView(p); return toGround({ x: clamp(v.x, 22, VIEW_W - 22), y: clamp(v.y, 66, VIEW_H - 14) }); }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.at += dt;
    this.pops = this.pops.filter((p) => this.at - p.at < 0.9);
    let to: Spot | null = null;
    if (thumb.down) to = toGround(thumb);
    else if (thumb.keys && (thumb.keys.x || thumb.keys.y)) { const v = toView(this.dog); to = toGround({ x: v.x + thumb.keys.x * 60, y: v.y + thumb.keys.y * 60 }); }
    this.runs = false;
    if (to) {
      const dx = to.x - this.dog.x, dy = to.y - this.dog.y, d = len(dx, dy);
      if (d > 0.12) {
        const s = Math.min(d / dt, 4.6 * Math.min(1, d / 0.7) + 0.4), next = this.field({ x: this.dog.x + (dx / d) * s * dt, y: this.dog.y + (dy / d) * s * dt });
        // The dog keeps out of the pen.
        if (!this.inPen(next, -0.12)) this.dog = next;
        this.dir = { x: dx / d, y: dy / d };
        this.runs = true;
      }
    }
    const flock = this.sheep.filter((s) => !s.home), n = Math.max(1, flock.length), mid = { x: flock.reduce((a, s) => a + s.x, 0) / n, y: flock.reduce((a, s) => a + s.y, 0) / n };
    for (const s of this.sheep) {
      const dx = s.x - this.dog.x, dy = s.y - this.dog.y, d = len(dx, dy), scared = s.home ? 0 : clamp((2.5 - d) / 1.7, 0, 1);
      let ax = (dx / d) * scared * 13, ay = (dy / d) * scared * 13;
      if (s.home) { ax = (this.pen.x - this.open.x * 0.45 - s.x) * 1.6; ay = (this.pen.y - this.open.y * 0.45 - s.y) * 1.6; }
      else if (scared > 0.05) { const cx = mid.x - s.x, cy = mid.y - s.y, c = len(cx, cy); if (c > 0.5) { ax += (cx / c) * 5.5 * scared; ay += (cy / c) * 5.5 * scared; } }
      for (const o of this.sheep) if (o !== s) { const ox = s.x - o.x, oy = s.y - o.y, e = len(ox, oy); if (e < 0.52) { ax += (ox / e) * (0.52 - e) * 34; ay += (oy / e) * (0.52 - e) * 34; } }
      s.vx = (s.vx + ax * dt) * Math.exp(-3.1 * dt); s.vy = (s.vy + ay * dt) * Math.exp(-3.1 * dt);
      const v = len(s.vx, s.vy), most = 2.5;
      if (v > most) { s.vx *= most / v; s.vy *= most / v; }
      if (v > 0.12) { s.dir = { x: s.vx / v, y: s.vy / v }; s.idle = 0; } else s.idle += dt;
      const was = { x: s.x, y: s.y }, next = this.field(this.go(was, { x: s.x + s.vx * dt, y: s.y + s.vy * dt }));
      if (next.x === was.x && next.y === was.y) { s.vx *= 0.5; s.vy *= 0.5; }
      s.x = next.x; s.y = next.y;
      if (s.home) continue;
      const g = this.gates[s.past], pop = (text: string) => { const p = toView(s); this.pops.push({ text, x: p.x, y: p.y - 34, at: this.at, good: true }); };
      if (g && crosses(was, next, g.a, g.b)) { s.past++; this.score += 5; this.heard.push("good"); pop("+5"); }
      if (this.inPen(s, 0.3)) { s.home = true; this.score += 12; this.heard.push("good"); pop("+12"); }
    }
    if (this.in === FLOCK && !this.end) { this.end = this.at; const won = Math.max(0, Math.round((TRIAL_S - this.at) / 2)); this.score += won; if (won) this.pops.push({ text: `All in! +${won}`, x: VIEW_W / 2, y: 210, at: this.at, good: true }); }
    if ((this.end && this.at > this.end + 1.3) || this.at >= TRIAL_S) this.over = true;
  }
  draw(ctx: Ctx, t: number) {
    fill(ctx, [[0, "#8fc05c"], [1, "#74a848"]]);
    for (let i = 0; i < 90; i++) {
      const x = hash(i, 1) * VIEW_W, y = 40 + hash(i, 2) * (VIEW_H - 40);
      ctx.strokeStyle = i % 3 ? "rgba(58,102,40,0.35)" : "rgba(210,232,150,0.5)"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x - 3, y - 4); ctx.moveTo(x, y); ctx.lineTo(x, y - 5); ctx.moveTo(x + 2, y); ctx.lineTo(x + 3, y - 4); ctx.stroke();
    }
    const list: { y: number; draw: () => void }[] = [];
    for (let i = 0; i < 9; i++) { const x = i * 46 - 4, y = 40 + hash(i, 3) * 10; list.push({ y, draw: () => drawSpriteAt(ctx, i % 4 === 1 ? "bush_1" : `broad_${i % 8}`, x, y, 1.05) }); }
    // Which gate comes next for most of them.
    const wants = [0, 1].map((g) => this.sheep.filter((s) => !s.home && s.past === g).length), next = wants[0] >= wants[1] && wants[0] ? 0 : wants[1] ? 1 : 2;
    this.gates.forEach((g, i) => {
      const a = toView(g.a), b = toView(g.b);
      if (i === next) { ctx.strokeStyle = "rgba(255,213,74,0.75)"; ctx.lineWidth = 5; ctx.setLineDash([7, 7]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]); }
      for (const p of [a, b]) list.push({ y: p.y, draw: () => drawSpriteAt(ctx, i ? "gate_blue" : "gate_red", p.x, p.y, 0.72) });
      label(ctx, `${i + 1}`, (a.x + b.x) / 2, (a.y + b.y) / 2, 15, "#ffffff");
    });
    const corner = (x: number, y: number) => toView({ x: this.pen.x + x * PEN, y: this.pen.y + y * PEN }), ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    ctx.fillStyle = next === 2 ? "rgba(236,206,120,0.6)" : "rgba(214,190,120,0.42)";
    ctx.beginPath(); ring.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.fill();
    for (const [x, y, way] of [[0, -1, "x"], [0, 1, "x"], [-1, 0, "y"], [1, 0, "y"]] as const) if (x !== this.open.x || y !== this.open.y) { const p = corner(x, y); list.push({ y: p.y, draw: () => drawSpriteAt(ctx, `fence_${way}`, p.x, p.y, (PEN * 2 * K) / 95) }); }
    const shade = (p: Spot, w: number) => { ctx.fillStyle = "rgba(30,50,20,0.22)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, w, w * 0.45, 0, 0, Math.PI * 2); ctx.fill(); };
    for (const s of this.sheep) {
      const p = toView(s), moving = s.idle < 0.05;
      list.push({ y: p.y, draw: () => { shade(p, 12); beast(ctx, `trial_sheep_${moving ? (Math.floor(t / 130 + s.x * 3) % 2 ? "a" : "b") : s.idle % 7 < 4 ? "s" : "u"}`, s.dir, p); } });
    }
    const d = toView(this.dog);
    list.push({ y: d.y, draw: () => { shade(d, 11); beast(ctx, `trial_dog_${this.runs ? (Math.floor(t / 95) % 2 ? "a" : "b") : "s"}`, this.dir, d); } });
    for (const o of list.sort((a, b) => a.y - b.y)) o.draw();
    pops(ctx, this.pops, this.at);
  }
}
function beast(ctx: Ctx, key: string, dir: Spot, p: Spot) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(0.62, 0.62); drawHeading(ctx, key, ...along(dir), 0, 0); ctx.restore(); }
/** The nearest of the four ways an animal can be drawn. */
const along = (d: Spot): [number, number] => (Math.abs(d.x) > Math.abs(d.y) ? [Math.sign(d.x), 0] : [0, Math.sign(d.y)]);
/** Whether the way from p to q passes between a and b. */
function crosses(p: Spot, q: Spot, a: Spot, b: Spot): boolean {
  const side = (o: Spot, u: Spot, v: Spot) => (u.x - o.x) * (v.y - o.y) - (u.y - o.y) * (v.x - o.x);
  return side(a, b, p) > 0 !== side(a, b, q) > 0 && side(p, q, a) > 0 !== side(p, q, b) > 0;
}
