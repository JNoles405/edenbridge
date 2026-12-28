// Winter on the ice: the sledge run and the figures skated on the river, both
// played like the other hands-on games (pastimes.ts), and the townsfolk who
// skate on the river while it is frozen. Its pieces: scripts/props/edenbridge_ice.py.

import { MAP_SIZE, type GameState, type TerrainMap } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { VIEW_H, VIEW_W, clamp, dice, label, type Noise, type Play, type Thumb } from "./play";
import { drawCharacter } from "./people";
import { drawSpriteAt } from "./sprites";
import { terrainInfo } from "./terrainArt";

type Pop = { text: string; x: number; y: number; at: number; good: boolean };
const pops = (ctx: Ctx, list: Pop[], clock: number) => { for (const p of list) label(ctx, p.text, p.x, p.y - (clock - p.at) * 26, 18, p.good ? "#ffd54a" : "#ffffff"); };
function person(ctx: Ctx, who: string, anim: "idle" | "tend" | "cheer" | "fall", dx: number, dy: number, t: number, x: number, y: number, size: number, lean = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(lean);
  ctx.scale(size, size);
  drawCharacter(ctx, who, anim, dx, dy, t, 0, 0);
  ctx.restore();
}

// -------------------------------------------------------------- the sledge run

/** Where the rider sits on the screen, how wide a gate is to each side, and how long the hill is. */
export const RIDER_Y = 128, GATE = 34, HILL = 7400;
const ROW = 225, SIDE = 34, SPILLS = 3, AIR_S = 0.75;
export interface Thing { kind: "gate" | "tree" | "rock" | "ramp"; x: number; y: number; art: number; done?: "through" | "missed" }

export class Sledging implements Play {
  score = 0; over = false; heard: Noise[] = [];
  x = VIEW_W / 2; vx = 0; speed = 130; gone = 0; things: Thing[] = [];
  /** Gates taken one after another, seconds left in the air, and seconds left head first in the snow. */
  run = 0; air = 0; spill = 0; spills = 0;
  private safe = 0; private clock = 0; private pops: Pop[] = []; private track: { x: number; y: number }[] = [];
  constructor(seed: number) {
    const rnd = dice(seed);
    let at = VIEW_W / 2;
    for (let i = 0, y = 520; y < HILL - 260; i++, y += ROW) {
      // Each gate is within reach of the one before; every fifth is a ramp, with rocks to fly over, and
      // whoever has flown lands with no time to go far to the side.
      const was = at, ramp = i % 5 === 4;
      at = clamp(was + (rnd() * 2 - 1) * (i % 5 === 0 ? 22 : Math.min(125, 60 + i * 5)), 88, VIEW_W - 88);
      this.things.push({ kind: ramp ? "ramp" : "gate", x: at, y, art: i % 2 });
      if (ramp) for (const d of [-26, 0, 26]) this.things.push({ kind: "rock", x: at + d, y: y + 74 + Math.abs(d) * 0.3, art: Math.floor(rnd() * 3) });
      // Trees and rocks stand to the side of the straight way from one to the next.
      const many = i < 2 ? 0 : i < 9 ? 1 : 2;
      for (let n = 0; n < many; n++) {
        const k = 0.35 + rnd() * 0.3, way = was + (at - was) * k, x = SIDE + 12 + rnd() * (VIEW_W - 2 * SIDE - 24);
        if (Math.abs(x - way) > 52) this.things.push({ kind: rnd() < 0.6 ? "tree" : "rock", x, y: y - ROW + ROW * k, art: Math.floor(rnd() * 3) });
      }
    }
  }
  get left() { return `${"♥".repeat(SPILLS - this.spills)}${"♡".repeat(this.spills)} · ${Math.max(0, Math.round((HILL - this.gone) / 20))} m`; }
  get hint() { return this.clock < 4 ? "Slide your thumb to steer" : this.run >= 5 ? `${this.run} gates in a row` : ""; }
  private spillNow() {
    this.spill = 1.1;
    this.spills++;
    this.run = 0;
    this.heard.push("bad");
    this.pops.push({ text: "Head first!", x: this.x, y: RIDER_Y - 46, at: this.clock, good: false });
  }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.clock += dt;
    this.pops = this.pops.filter((p) => this.clock - p.at < 0.9);
    if (this.spill > 0) {
      this.spill -= dt;
      if (this.spill <= 0) { if (this.spills >= SPILLS) this.over = true; this.speed = 110; this.vx = 0; this.safe = 1.2; }
      return;
    }
    this.safe = Math.max(0, this.safe - dt);
    this.speed = Math.min(205 + 65 * (this.gone / HILL), this.speed + 60 * dt);
    const wants = this.air > 0 ? this.vx * 0.7 : thumb.lean ? -thumb.lean * 205 : thumb.down ? clamp((thumb.x - this.x) * 5, -215, 215) : 0;
    this.vx += (wants - this.vx) * Math.min(1, dt * 9);
    this.x = clamp(this.x + this.vx * dt, SIDE, VIEW_W - SIDE);
    const before = this.gone;
    this.gone += this.speed * dt;
    if (this.air > 0) { this.air -= dt; if (this.air <= 0) this.heard.push("thud"); }
    else if (!this.track.length || this.gone - this.track[this.track.length - 1].y > 7) this.track.push({ x: this.x, y: this.gone });
    this.track = this.track.filter((p) => p.y > this.gone - 150);
    for (const o of this.things) {
      const d = o.y - this.gone;
      if (o.y > before && o.y <= this.gone) {
        if (o.kind === "gate") {
          if (Math.abs(o.x - this.x) <= GATE) {
            const won = 10 + Math.min(5, this.run++);
            this.score += won;
            o.done = "through";
            this.heard.push("good");
            this.pops.push({ text: `+${won}`, x: this.x, y: RIDER_Y - 50, at: this.clock, good: true });
          } else { o.done = "missed"; this.run = 0; this.pops.push({ text: "Missed", x: o.x, y: RIDER_Y - 40, at: this.clock, good: false }); }
        } else if (o.kind === "ramp" && Math.abs(o.x - this.x) < 34 && this.air <= 0) {
          this.air = AIR_S;
          this.score += 15;
          this.heard.push("loose");
          this.pops.push({ text: "+15", x: this.x, y: RIDER_Y - 60, at: this.clock, good: true });
        }
      }
      if ((o.kind === "tree" || o.kind === "rock") && this.air <= 0 && !this.safe && Math.abs(d) < 10 && Math.abs(o.x - this.x) < 21) { this.spillNow(); break; }
    }
    if (this.gone >= HILL) this.over = true;
  }
  draw(ctx: Ctx, t: number) {
    const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    g.addColorStop(0, "#d5e3ec");
    g.addColorStop(1, "#f3f8fb");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const roll = (n: number, span: number) => (((n * span - this.gone) % span) + span) % span - 60;
    // Drifts and hollows, so that the hill can be seen to go by.
    for (let i = 0; i < 34; i++) {
      const y = roll(hash(i, 2), 560), w = 12 + hash(i, 4) * 26;
      ctx.fillStyle = i % 3 ? `rgba(132,164,188,${0.1 + 0.09 * hash(i, 3)})` : "rgba(255,255,255,0.7)";
      ctx.beginPath();
      ctx.ellipse(SIDE + hash(i, 1) * (VIEW_W - 2 * SIDE), y, w, 2.2 + hash(i, 5) * 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // The two lines the runners cut.
    ctx.lineCap = "round";
    for (const e of [-6, 6]) {
      ctx.strokeStyle = "rgba(110,146,174,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      this.track.forEach((p, i) => { const y = RIDER_Y + p.y - this.gone; if (i && p.y - this.track[i - 1].y < 16) ctx.lineTo(p.x + e, y); else ctx.moveTo(p.x + e, y); });
      ctx.stroke();
    }
    const draws: [number, () => void][] = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2, y = roll(i / 26 + hash(i, 8) * 0.02, 720), x = side ? VIEW_W - 2 - hash(i, 6) * 20 : 2 + hash(i, 6) * 20;
      draws.push([y, () => drawSpriteAt(ctx, i % 5 === 4 ? "snow_pile" : ["tree_a0", "tree_a1", "tree_a2"][i % 3], x, y, 1.15 + hash(i, 7) * 0.35, "snowy")]);
    }
    for (const o of this.things) {
      const y = RIDER_Y + o.y - this.gone;
      if (y < -70 || y > VIEW_H + 90) continue;
      if (o.kind === "gate") {
        if (!o.done) { ctx.fillStyle = "rgba(255,208,74,0.22)"; ctx.beginPath(); ctx.ellipse(o.x, y, GATE, 6, 0, 0, Math.PI * 2); ctx.fill(); }
        draws.push([y, () => { ctx.save(); if (o.done === "missed") ctx.globalAlpha = 0.45; for (const e of [-1, 1]) drawSpriteAt(ctx, o.art ? "gate_blue" : "gate_red", o.x + e * GATE, y, 0.85); ctx.restore(); }]);
      } else if (o.kind === "ramp") draws.push([y - 8, () => drawSpriteAt(ctx, "sled_ramp", o.x, y, 0.8)]);
      else draws.push([y, () => drawSpriteAt(ctx, o.kind === "tree" ? `tree_a${o.art}` : `game_rock_${o.art + 1}`, o.x, y, o.kind === "tree" ? 1.15 : 1, "snowy")]);
    }
    const end = RIDER_Y + HILL - this.gone;
    if (end < VIEW_H + 90) draws.push([end, () => drawSpriteAt(ctx, "sled_arch", VIEW_W / 2, end, 0.92)]);
    const up = this.air > 0 ? Math.sin((1 - this.air / AIR_S) * Math.PI) * 34 : 0;
    draws.push([RIDER_Y + 1, () => {
      ctx.fillStyle = "rgba(40,66,92,0.25)";
      ctx.beginPath();
      ctx.ellipse(this.x, RIDER_Y + 2, 19 - up * 0.2, 7 - up * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();
      if (this.spill > 0) { drawSpriteAt(ctx, "sled_spill", this.x, RIDER_Y, 0.95); return; }
      ctx.save();
      if (this.safe && Math.floor(this.clock * 9) % 2) ctx.globalAlpha = 0.5;
      drawSpriteAt(ctx, `sled_${clamp(2 + Math.round(this.vx / 80), 0, 4)}`, this.x, RIDER_Y - up + (up ? 0 : Math.sin(t / 60) * 0.7), 0.95);
      ctx.restore();
      // Snow thrown up behind on a hard turn.
      if (!up && Math.abs(this.vx) > 90) for (let k = 0; k < 6; k++) { const a = (t / 260 + k / 6) % 1; ctx.fillStyle = `rgba(255,255,255,${0.9 - a * 0.9})`; ctx.beginPath(); ctx.arc(this.x - Math.sign(this.vx) * (12 + a * 26), RIDER_Y - 4 - a * 20 - (k % 3) * 5, 2.4 + a * 2.4, 0, Math.PI * 2); ctx.fill(); }
    }]);
    draws.sort((a, b) => a[0] - b[0]);
    for (const [, d] of draws) d();
    pops(ctx, this.pops, this.clock);
  }
}

// ------------------------------------------------------- figures on the river

type Pt = { x: number; y: number };
const around = (n: number, r: (a: number) => number, turn = -Math.PI / 2): Pt[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return { x: Math.cos(a) * r(a), y: Math.sin(a) * r(a) }; });
/** What can be cut in the ice: the points in the order they are skated, 1 being the edge. */
export const FIGURES: { name: string; pts: Pt[] }[] = [
  { name: "A ring", pts: around(7, () => 0.85) },
  { name: "An eight", pts: Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.3; return { x: Math.sin(a) * 0.95, y: Math.sin(a * 2) * 0.62 }; }) },
  { name: "A heart", pts: [{ x: 0, y: 0.9 }, { x: 0.6, y: 0.4 }, { x: 0.92, y: -0.15 }, { x: 0.72, y: -0.68 }, { x: 0.28, y: -0.7 }, { x: 0, y: -0.3 }, { x: -0.28, y: -0.7 }, { x: -0.72, y: -0.68 }, { x: -0.92, y: -0.15 }, { x: -0.6, y: 0.4 }] },
  { name: "A star", pts: [0, 2, 4, 1, 3].map((i) => around(5, () => 0.95)[i]) },
  { name: "A fish", pts: [{ x: -0.95, y: 0.5 }, { x: -0.4, y: 0 }, { x: 0.2, y: -0.45 }, { x: 0.8, y: -0.3 }, { x: 0.98, y: 0.05 }, { x: 0.8, y: 0.35 }, { x: 0.2, y: 0.45 }, { x: -0.4, y: 0.05 }, { x: -0.95, y: -0.5 }] },
  { name: "A flower", pts: around(10, (a) => (Math.round(((a + Math.PI / 2) / (Math.PI * 2)) * 10) % 2 ? 0.45 : 0.95)) },
];
const MID = { x: VIEW_W / 2, y: 222 }, WIDE = { x: 142, y: 138 }, SKATE_S = 45, NEAR = 21, THIN = 19;
const toLine = (p: Pt, a: Pt, b: Pt) => { const dx = b.x - a.x, dy = b.y - a.y, k = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p.x - a.x - dx * k, p.y - a.y - dy * k); };

export class Skating implements Play {
  score = 0; over = false; heard: Noise[] = [];
  at = { x: MID.x, y: MID.y + 150 }; v = { x: 0, y: 0 };
  figure = 0; lamps: Pt[] = []; lit = 0; thin: Pt[] = []; figures = 0; wet = 0;
  clock = 0; private order: number[]; private heading = -Math.PI / 2; private cut: (Pt | null)[] = []; private done: { pts: Pt[]; at: number } | null = null; private pops: Pop[] = []; private rnd: () => number;
  constructor(seed: number) {
    this.rnd = dice(seed);
    // The ring first, to find your feet; then the others as they come.
    this.order = [0, ...[1, 2, 3, 4, 5].map((i) => [this.rnd(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i)];
    this.set();
  }
  private set() {
    this.figure = this.order[this.figures % this.order.length];
    const flip = this.rnd() < 0.5 ? -1 : 1, pts = FIGURES[this.figure].pts.map((p) => ({ x: MID.x + p.x * WIDE.x * flip, y: MID.y + p.y * WIDE.y }));
    // Begin at the lamp nearest to where you stand.
    const from = pts.reduce((b, p, i) => (Math.hypot(p.x - this.at.x, p.y - this.at.y) < Math.hypot(pts[b].x - this.at.x, pts[b].y - this.at.y) ? i : b), 0);
    this.lamps = pts.map((_, i) => pts[(from + i) % pts.length]);
    this.lit = 0;
    this.thin = [];
    for (let n = 0; n < 60 && this.thin.length < Math.min(3, this.figures); n++) {
      const p = { x: 40 + this.rnd() * (VIEW_W - 80), y: 96 + this.rnd() * 270 };
      if (Math.hypot(p.x - this.at.x, p.y - this.at.y) > 70 && this.thin.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > 70) && this.lamps.every((a, i) => toLine(p, a, this.lamps[(i + 1) % this.lamps.length]) > THIN + 17)) this.thin.push(p);
    }
  }
  /** Whether this lantern may be lit next. */
  private open(i: number) { return !this.lit || i === this.lit || (this.lit === 1 && i === this.lamps.length - 1); }
  get left() { return `${Math.max(0, Math.ceil(SKATE_S - this.clock))} s`; }
  get hint() { return this.clock < 5 && !this.score ? "Hold where you want to go" : this.figures === 1 && !this.lit ? "Keep off the thin ice" : ""; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    this.clock += dt;
    this.pops = this.pops.filter((p) => this.clock - p.at < 0.9);
    if (this.clock >= SKATE_S) { this.over = true; return; }
    if (this.wet > 0) { this.wet -= dt; return; }
    const speed = Math.hypot(this.v.x, this.v.y);
    if (thumb.lean) {
      // With the keys you skate on and lean into the turn.
      this.heading -= thumb.lean * 3.4 * dt;
      this.push(Math.cos(this.heading) * 165, Math.sin(this.heading) * 165, dt * 5);
    } else if (thumb.down && thumb.y > 0) {
      const dx = thumb.x - this.at.x, dy = thumb.y - this.at.y, d = Math.hypot(dx, dy), go = Math.min(205, d * 4);
      this.push(d ? (dx / d) * go : 0, d ? (dy / d) * go : 0, dt * 4.2);
    } else this.push(0, 0, dt * 0.7);
    if (speed > 12 && !thumb.lean) this.heading = Math.atan2(this.v.y, this.v.x);
    this.at.x = clamp(this.at.x + this.v.x * dt, 20, VIEW_W - 20);
    this.at.y = clamp(this.at.y + this.v.y * dt, 74, VIEW_H - 22);
    const last = this.cut[this.cut.length - 1];
    if (!last || Math.hypot(last.x - this.at.x, last.y - this.at.y) > 4) this.cut.push({ ...this.at });
    if (this.cut.length > 420) this.cut.shift();
    // Begin at any lantern, and go round either way: the order follows you until the second is lit.
    const here = this.lamps.findIndex((p, i) => this.open(i) && Math.hypot(p.x - this.at.x, p.y - this.at.y) < NEAR);
    if (here >= 0) {
      if (!this.lit) this.lamps = [...this.lamps.slice(here), ...this.lamps.slice(0, here)];
      else if (here > this.lit) this.lamps = [this.lamps[0], ...this.lamps.slice(1).reverse()];
      this.lit++;
      this.score += 5;
      this.heard.push("good");
      if (this.lit === this.lamps.length) {
        const won = 20 + Math.min(20, this.figures * 5);
        this.score += won;
        this.figures++;
        this.heard.push("bite");
        this.pops.push({ text: `${FIGURES[this.figure].name}! +${won}`, x: MID.x, y: MID.y, at: this.clock, good: true });
        this.done = { pts: this.lamps, at: this.clock };
        this.cut = [];
        this.set();
      }
    }
    const hole = this.thin.find((p) => Math.hypot(p.x - this.at.x, (p.y - this.at.y) * 1.5) < THIN);
    if (hole) {
      this.wet = 1.6;
      this.score = Math.max(0, this.score - 10);
      this.thin = this.thin.filter((p) => p !== hole);
      this.v = { x: 0, y: 0 };
      this.cut.push(null);
      this.heard.push("splash", "bad");
      this.pops.push({ text: "Wet feet! -10", x: hole.x, y: hole.y - 40, at: this.clock, good: false });
    }
  }
  private push(x: number, y: number, k: number) { const a = Math.min(1, k); this.v = { x: this.v.x + (x - this.v.x) * a, y: this.v.y + (y - this.v.y) * a }; }
  draw(ctx: Ctx, t: number) {
    // Snow on both banks, and the ice between them.
    ctx.fillStyle = "#e9f1f6";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const g = ctx.createLinearGradient(0, 50, 0, VIEW_H);
    g.addColorStop(0, "#a9d2e2");
    g.addColorStop(1, "#c9e6f0");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-5, 66);
    for (let x = 0; x <= VIEW_W + 20; x += 20) ctx.lineTo(x, 58 + Math.sin(x / 38) * 6);
    for (let x = VIEW_W + 20; x >= -20; x -= 20) ctx.lineTo(x, VIEW_H - 8 + Math.sin(x / 31) * 5);
    ctx.closePath();
    ctx.fill();
    ctx.lineCap = "round";
    for (let i = 0; i < 30; i++) {
      const x = hash(i, 1) * VIEW_W, y = 76 + hash(i, 2) * (VIEW_H - 100), l = 8 + hash(i, 3) * 26;
      ctx.strokeStyle = i % 3 ? "rgba(255,255,255,0.4)" : "rgba(92,146,172,0.28)";
      ctx.lineWidth = i % 3 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + l, y - l * 0.4);
      if (!(i % 3)) ctx.lineTo(x + l * 1.4, y - l * 0.1);
      ctx.stroke();
    }
    for (const [key, x, y, k] of [["tree_a0", 26, 44, 1.2], ["tree_a1", 66, 34, 1.05], ["snow_pile", 112, 48, 1.2], ["tree_a2", 262, 36, 1.1], ["tree_a0", 304, 46, 1.25], ["tree_a1", 342, 38, 1.1]] as const) drawSpriteAt(ctx, key, x, y, k, "snowy");
    for (const [who, x, dx, k] of [["villager_a", 158, 1, 0], ["villager_d", 186, 0, 400], ["villager_b", 214, 0, 900]] as const) person(ctx, who, this.done && this.clock - this.done.at < 1.6 ? "cheer" : "idle", dx, 1, t + k, x, 52, 1.25);

    const line = (pts: Pt[], shut: boolean) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); if (shut) ctx.closePath(); ctx.stroke(); };
    // The figure just finished shines once.
    if (this.done && this.clock - this.done.at < 1.2) { ctx.strokeStyle = `rgba(255,205,80,${0.9 - (this.clock - this.done.at) * 0.75})`; ctx.lineWidth = 7; line(this.done.pts, true); }
    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = "rgba(38,86,116,0.4)";
    ctx.lineWidth = 2;
    line(this.lamps, true);
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    this.cut.forEach((p, i) => { if (!p) return; if (i && this.cut[i - 1]) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); });
    ctx.stroke();

    const draws: [number, () => void][] = [];
    for (const p of this.thin) {
      ctx.fillStyle = "rgba(38,98,134,0.6)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, THIN + 2, (THIN + 2) / 1.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(240,250,255,0.75)";
      ctx.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) { const a = k * 1.26 + p.x; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * THIN * 1.25, p.y + (Math.sin(a) * THIN * 1.25) / 1.5); ctx.stroke(); }
      draws.push([p.y + 9, () => drawSpriteAt(ctx, "ice_sign", p.x + 16, p.y + 9, 0.6)]);
    }
    this.lamps.forEach((p, i) => {
      if (i >= this.lit && (this.lit ? this.open(i) : i === 0)) {
        const r = 15 + 4 * Math.sin(t / 160);
        for (const [w, c] of [[5, "rgba(20,44,66,0.5)"], [2.6, "#ffd54a"]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.62, 0, 0, Math.PI * 2); ctx.stroke(); }
      } else if (i < this.lit) { ctx.fillStyle = "rgba(255,214,110,0.4)"; ctx.beginPath(); ctx.ellipse(p.x, p.y, 17, 10, 0, 0, Math.PI * 2); ctx.fill(); }
      draws.push([p.y, () => drawSpriteAt(ctx, i < this.lit ? "ice_lamp_lit" : "ice_lamp", p.x, p.y, 0.72)]);
    });
    draws.push([this.at.y + 0.5, () => {
      const c = Math.cos(this.heading), s = Math.sin(this.heading), speed = Math.hypot(this.v.x, this.v.y);
      // On the ground x − y runs across the screen and x + y down it.
      person(ctx, "villager_c", this.wet > 0 ? "fall" : "idle", c + s, s - c, this.wet > 0 ? (1.6 - this.wet) * 1000 : t, this.at.x, this.at.y, 1.75, this.wet > 0 ? 0 : (c * speed) / 1100 + Math.sin(t / 210) * Math.min(1, speed / 150) * 0.07);
    }]);
    draws.sort((a, b) => a[0] - b[0]);
    for (const [, d] of draws) d();
    pops(ctx, this.pops, this.clock);
  }
}

// -------------------------------------------------- skaters on the town's river

const FOLK = ["villager_a", "villager_d", "villager_b", "villager_c", "villager_d", "farmer"];
/** Middles of the ice wide enough to turn on, away from bridges. */
const ponds = new WeakMap<TerrainMap, number[]>();
function wideIce(s: GameState, terrain: TerrainMap) {
  let list = ponds.get(terrain);
  if (!list) {
    const { depth } = terrainInfo(s.seed, terrain);
    list = [];
    for (let i = 0; i < terrain.length; i++) if (terrain[i] === "water" && depth[i] >= 2) list.push(i);
    list.sort((a, b) => hash(a, s.seed % 97) - hash(b, s.seed % 97));
    ponds.set(terrain, list);
  }
  return list;
}
export function skaterDraws(ctx: Ctx, s: GameState, terrain: TerrainMap, t: number, sun: number, busy: (x: number, y: number) => boolean, visible: (x: number, y: number) => boolean) {
  const out: { depth: number; draw: () => void }[] = [];
  if (sun < 0.35) return out;
  const spots: [number, number][] = [];
  for (const i of wideIce(s, terrain)) {
    const x = (i % MAP_SIZE) + 0.5, y = Math.floor(i / MAP_SIZE) + 0.5;
    if (busy(x, y) || spots.some(([a, b]) => Math.hypot(a - x, b - y) < 2.5)) continue;
    spots.push([x, y]);
    if (spots.length === FOLK.length) break;
  }
  spots.forEach(([x, y], n) => {
    // Round and round, a little unevenly, some one way and some the other.
    const way = n % 2 ? -1 : 1, a = way * (t / (1500 + n * 130) + 0.35 * Math.sin(t / 2600 + n)) + n * 2, r = 0.62 + 0.12 * Math.sin(t / 5200 + n), px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    const at = P(px, py);
    if (!visible(...at)) return;
    const dx = -Math.sin(a) * way, dy = Math.cos(a) * way;
    out.push({ depth: px + py, draw: () => person(ctx, FOLK[n], "idle", dx, dy, t + n * 370, at[0], at[1], 1, (dx - dy) * 0.09) });
  });
  return out;
}
