// The works of the town clock on the bench (game/clock.ts). The board, the pegs
// and the wheels are models: scripts/props/edenbridge_clock.py, a pixel here
// being a pixel there.

import { KEY_TEETH, TOOTH, fitProblem, spotOf, trainOf, type ClockBoard, type Fitted, type Train } from "@/game";
import type { Ctx } from "./draw";
import { VIEW_H, VIEW_W, label, type Noise, type Play, type Thumb } from "./play";
import { drawSpriteAt } from "./sprites";

/** The sprites are baked at twice their size (the board at once). */
const HALF = 0.5, SHELF_Y = 367, SMALL = 0.6, NEAR = 30, TAU = Math.PI * 2;

export class ClockWork implements Play {
  score = 0; over = false; heard: Noise[] = []; hint = ""; left = "";
  on: Fitted = [];
  train: Train;
  /** The wheel in hand, and one that was tapped and waits for a peg. */
  private held: { cog: number; from: number | null; x: number; y: number; moved: boolean } | null = null;
  chosen: number | null = null;
  private angle = 0; private won = 0; private says = 0; private shown: number | null = null;
  constructor(readonly board: ClockBoard) { this.train = trainOf(board, []); this.hint = "Drag wheels onto the pegs, from the grey one to the red one"; this.count(); }
  private count() { this.left = `${this.on.length} on`; }
  private slot(i: number) { return { x: (VIEW_W / this.board.cogs.length) * (i + 0.5), y: SHELF_Y }; }
  private say(text: string) { this.hint = text; this.says = 3.5; }
  private near(x: number, y: number, within: number): number | null {
    let best: number | null = null, d = within;
    this.board.pegs.forEach((p, i) => { const e = Math.hypot(p[0] - x, p[1] - y); if (e < d) { d = e; best = i; } });
    return best;
  }
  private turned() {
    this.train = trainOf(this.board, this.on);
    this.count();
    const { jam, runs, turns } = this.train;
    if (runs) { this.won = 0.001; this.held = null; this.hint = "It goes!"; this.heard.push("good"); }
    else if (jam) this.say("Two wheels push against each other: it is stuck");
    else if (turns[this.board.pegs.length + 1] === -1) this.say("The hand runs backwards: it wants one wheel more, or one fewer");
  }
  /** Put a wheel on a peg. */
  put(peg: number, cog: number): boolean {
    const why = fitProblem(this.board, this.on, peg, cog);
    if (why) { this.say(why); this.heard.push("bad"); return false; }
    this.on.push([peg, cog]);
    this.chosen = null;
    this.heard.push("thud");
    this.turned();
    return true;
  }
  take(cog: number) { this.on = this.on.filter(([, c]) => c !== cog); this.turned(); }
  clear() { if (this.won) return; this.on = []; this.chosen = null; this.turned(); }
  /** Show one wheel of the way it can be done that is not where it belongs yet. */
  help() {
    if (this.won) return;
    const { way, cogs } = this.board, next = way.find(([p, c]) => !this.on.some(([q, d]) => q === p && cogs[d] === cogs[c]));
    if (next) { this.shown = next[0]; this.say(`A wheel with ${cogs[next[1]]} teeth belongs on the peg that shines`); }
  }
  step(dt: number, u: Thumb) {
    if (this.over) return;
    if (!this.train.jam) this.angle += dt * (this.won ? 1.1 : 0.45);
    if (this.won) { this.won += dt; if (this.won > 2.6) { this.score = 1; this.over = true; } return; }
    if (this.says > 0 && (this.says -= dt) <= 0) { this.hint = this.train.jam ? "Take a wheel away" : ""; this.shown = null; }
    if (u.hit) {
      if (this.says <= 0) this.hint = "";
      const placed = this.on.find(([p, c]) => { const q = this.board.pegs[p]; return Math.hypot(q[0] - u.x, q[1] - u.y) < this.board.cogs[c] * TOOTH; });
      const w = VIEW_W / this.board.cogs.length, i = Math.floor(u.x / w), loose = u.y > 312 && this.board.cogs[i] && !this.on.some(([, c]) => c === i) ? i : null;
      if (placed) { this.held = { cog: placed[1], from: placed[0], x: u.x, y: u.y, moved: false }; this.take(placed[1]); this.chosen = null; }
      else if (loose !== null) this.held = { cog: loose, from: null, x: u.x, y: u.y, moved: false };
      else if (this.chosen !== null) { const p = this.near(u.x, u.y, NEAR); if (p !== null) this.put(p, this.chosen); else this.chosen = null; }
    }
    const h = this.held;
    if (!h) return;
    if (u.down) { h.moved ||= Math.hypot(u.x - h.x, u.y - h.y) > 6; h.x = u.x; h.y = u.y; }
    if (u.up || !u.down) {
      this.held = null;
      if (!h.moved && h.from === null) { this.chosen = this.chosen === h.cog ? null : h.cog; this.say(this.chosen === null ? "" : "Now tap a peg for it"); return; }
      // A tap on a wheel that is on takes it off.
      const p = h.moved ? this.near(h.x, this.lifted(h.y), NEAR) : null;
      if (p !== null) this.put(p, h.cog);
    }
  }
  /** A held wheel is drawn a little above the thumb, so that it can be seen. */
  private lifted(y: number) { return y - 14; }
  private cog(ctx: Ctx, key: string, x: number, y: number, turn: number, k = 1, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = "rgba(20,10,4,0.28)";
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(2.5 * k, 4 * k, (Number(key.slice(4)) || KEY_TEETH) * TOOTH * k, 0, TAU);
    ctx.fill();
    ctx.rotate(turn);
    drawSpriteAt(ctx, key, 0, 0, HALF * k);
    ctx.restore();
  }
  draw(ctx: Ctx, t: number) {
    const { board: b, train } = this, n = b.pegs.length, teeth = (i: number) => (i >= n ? KEY_TEETH : b.cogs[this.on.find(([p]) => p === i)![1]]);
    ctx.fillStyle = "#5e3c1f";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    drawSpriteAt(ctx, "clock_board", VIEW_W / 2, VIEW_H / 2 + 80, HALF * 2);
    for (const [i, p] of b.pegs.entries()) {
      if (this.shown === i) { ctx.fillStyle = `rgba(255,226,130,${0.45 + 0.3 * Math.sin(t / 160)})`; ctx.beginPath(); ctx.arc(p[0], p[1], 15, 0, TAU); ctx.fill(); }
      drawSpriteAt(ctx, "clock_peg", p[0], p[1], HALF);
    }
    // Every wheel that is turned takes its place from the one that turns it: a tooth in every gap.
    const rot = new Map<number, number>([[n, this.angle + (train.jam ? Math.sin(t / 25) * 0.025 : 0)]]);
    for (const [i, j] of train.pairs) {
      const p = spotOf(b, i), q = spotOf(b, j), a = Math.atan2(q[1] - p[1], q[0] - p[0]), si = TAU / teeth(i), sj = TAU / teeth(j);
      rot.set(j, a + Math.PI - sj * (0.5 - (a - rot.get(i)!) / si));
    }
    for (const [p, c] of this.on) this.cog(ctx, `cog_${b.cogs[c]}`, b.pegs[p][0], b.pegs[p][1], rot.get(p) ?? 0.13);
    this.cog(ctx, "cog_drive", b.key[0], b.key[1], rot.get(n)!);
    this.cog(ctx, "cog_hand", b.hand[0], b.hand[1], rot.get(n + 1) ?? -Math.PI / 2);
    // The shelf.
    b.cogs.forEach((c, i) => {
      if (this.on.some(([, d]) => d === i) || this.held?.cog === i) return;
      const s = this.slot(i), up = this.chosen === i ? 5 : 0;
      if (up) { ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(s.x, s.y - up, c * TOOTH * SMALL + 5, 0, TAU); ctx.stroke(); }
      this.cog(ctx, `cog_${c}`, s.x, s.y - up, 0, SMALL);
    });
    const h = this.held;
    if (h && (h.moved || h.from !== null)) {
      const y = this.lifted(h.y), p = this.near(h.x, y, NEAR);
      if (p !== null) {
        const why = fitProblem(b, this.on, p, h.cog);
        ctx.strokeStyle = why ? "#ff8a7a" : "#d9f7b0";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(b.pegs[p][0], b.pegs[p][1], b.cogs[h.cog] * TOOTH, 0, TAU);
        ctx.stroke();
      }
      this.cog(ctx, `cog_${b.cogs[h.cog]}`, h.x, y, 0, 1, 0.92);
    } else if (h) { const s = this.slot(h.cog); this.cog(ctx, `cog_${b.cogs[h.cog]}`, s.x, s.y - 3, 0, SMALL); }
    if (this.won) label(ctx, "The hand goes round", VIEW_W / 2, SHELF_Y, 20, "#ffe9a8");
  }
}
