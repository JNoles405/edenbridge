// Walking a hedge maze (game/maze.ts): the hedges close by, and mist over the
// rest. Its pieces: scripts/props/edenbridge_maze.py.

import { MAZE_MOST_S, MAZE_N, MAZE_PACE, MAZE_START, gateTile, readMaze } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawCharacter } from "./people";
import { VIEW_H, VIEW_W, label, type Noise, type Play, type Thumb } from "./play";
import { drawSpriteAt } from "./sprites";

/** How big a tile is drawn, and its pieces, which are baked at 1.6. */
const S = 1.3, PIECE = S / 1.6, MID = { x: VIEW_W / 2, y: 222 }, BODY = 0.23, SEE = 206;
/** After this long the gardener calls out which way the gate is. */
const CALLS_AT = 60;

export class MazeRun implements Play {
  score = 0; over = false; heard: Noise[] = [];
  /** Found the way out, and in how many milliseconds. */
  out = false; ms = 0;
  x = (MAZE_START % MAZE_N) + 0.5; y = Math.floor(MAZE_START / MAZE_N) + 0.5; clock = 0;
  readonly hedge: boolean[]; readonly gate: ReturnType<typeof gateTile>;
  private been = new Map<number, number>(); private face = { x: 1, y: 0 }; private walks = false; private won = 0; private began = false;
  /** Which way it went last, and what it chose on this tile. */
  private axis: "x" | "y" = "x"; private turn: { tile: number; axis: "x" | "y" } | null = null;
  constructor(plan: string) { const p = readMaze(plan)!; this.hedge = p.hedge; this.gate = gateTile(p.gate); this.been.set(MAZE_START, 1); }
  get left() { return `${Math.floor(this.clock / 60)}:${String(Math.floor(this.clock % 60)).padStart(2, "0")}`; }
  get hint() { return this.clock < 5 ? "Hold where you want to walk" : this.clock < 9 ? "Your footprints show where you have been" : ""; }
  private shut(x: number, y: number) {
    const tx = Math.floor(x), ty = Math.floor(y);
    if (tx < 0 || ty < 0 || tx >= MAZE_N || ty >= MAZE_N) return ty * MAZE_N + tx !== this.gate.tile && !this.outside(x, y);
    return this.hedge[ty * MAZE_N + tx];
  }
  /** Past the gate, on the lawn straight ahead of it. */
  private outside(x: number, y: number) { const gx = (this.gate.tile % MAZE_N) + 0.5, gy = Math.floor(this.gate.tile / MAZE_N) + 0.5; return this.gate.dx ? (x - gx) * this.gate.dx > 0 && Math.abs(y - gy) < 0.5 : (y - gy) * this.gate.dy > 0 && Math.abs(x - gx) < 0.5; }
  private free(x: number, y: number) { for (const a of [-BODY, BODY]) for (const b of [-BODY, BODY]) if (this.shut(x + a, y + b)) return false; return true; }
  step(dt: number, thumb: Thumb) {
    if (this.over) return;
    if (this.won) { this.won += dt; this.x += this.gate.dx * MAZE_PACE * dt * 0.6; this.y += this.gate.dy * MAZE_PACE * dt * 0.6; if (this.won > 1.2) this.over = true; return; }
    let sx = 0, sy = 0;
    if (thumb.keys && (thumb.keys.x || thumb.keys.y)) { sx = thumb.keys.x * 2; sy = thumb.keys.y; } // two at once: straight along a hedge
    else if (thumb.down) { sx = thumb.x - MID.x; sy = thumb.y - (MID.y - 12); if (Math.hypot(sx, sy) < 14) sx = sy = 0; }
    this.walks = false;
    this.began ||= !!(sx || sy);
    // The clock waits for the first step.
    if (this.began) this.clock += dt;
    this.score = Math.floor(this.clock);
    if (sx || sy) {
      // Screen to ground, then along whichever way the hedges leave open.
      let gx = sx / 2 + sy, gy = sy - sx / 2;
      const n = Math.hypot(gx, gy), v = MAZE_PACE * dt;
      gx /= n; gy /= n;
      const was = { x: this.x, y: this.y };
      this.go(gx, gy, v);
      const mx = this.x - was.x, my = this.y - was.y;
      this.walks = Math.hypot(mx, my) > v * 0.2;
      if (this.walks) this.face = { x: mx, y: my };
      const t = Math.floor(this.y) * MAZE_N + Math.floor(this.x);
      if (this.walks && !this.hedge[t]) this.been.set(t, (this.been.get(t) ?? 0) + 1);
      if (Math.floor(this.x) + Math.floor(this.y) * MAZE_N === this.gate.tile || this.outside(this.x, this.y)) { this.out = true; this.ms = Math.round(this.clock * 1000); this.won = 0.01; this.heard.push("good"); }
    }
    if (this.clock >= MAZE_MOST_S) this.over = true;
  }
  /**
   * One stride towards (gx, gy). Straight there where there is room; between
   * hedges along one of the two ways, and held slantwise it takes a turning
   * as it comes to one instead of sliding past it.
   */
  private go(gx: number, gy: number, v: number) {
    if (this.free(this.x + gx * v, this.y + gy * v)) { this.x += gx * v; this.y += gy * v; this.axis = Math.abs(gx) > Math.abs(gy) ? "x" : "y"; return; }
    const tx = Math.floor(this.x), ty = Math.floor(this.y), sx = Math.sign(gx), sy = Math.sign(gy), cx = tx + 0.5 - this.x, cy = ty + 0.5 - this.y, big = Math.abs(gx) > Math.abs(gy) ? "x" : "y", other = big === "x" ? "y" : "x";
    const lean = Math.min(Math.abs(gx), Math.abs(gy)) / Math.max(Math.abs(gx), Math.abs(gy));
    const open = (a: "x" | "y") => (a === "x" ? !this.shut(tx + 0.5 + sx, ty + 0.5) : !this.shut(tx + 0.5, ty + 0.5 + sy));
    const can = (a: "x" | "y") => open(a) || (a === "x" ? cx * sx : cy * sy) > 0.01;
    const here = ty * MAZE_N + tx;
    if (this.turn?.tile !== here || !can(this.turn.axis) || (this.turn.axis === other && lean < 0.15)) {
      const both = lean > 0.4 && open("x") && open("y"), axis = both ? (this.axis === "x" ? "y" : "x") : open(big) ? big : lean > 0.15 && open(other) ? other : can(big) ? big : lean > 0.15 && can(other) ? other : null;
      this.turn = axis && { tile: here, axis };
    }
    if (!this.turn) return;
    const axis = this.axis = this.turn.axis;
    if (axis === "x") { if (this.free(this.x + sx * v, this.y)) this.x += sx * v; else this.y += Math.sign(cy) * Math.min(Math.abs(cy), v); }
    else if (this.free(this.x, this.y + sy * v)) this.y += sy * v; else this.x += Math.sign(cx) * Math.min(Math.abs(cx), v);
  }
  draw(ctx: Ctx, t: number) {
    const [ox, oy] = P(this.x, this.y), at = (x: number, y: number): [number, number] => { const [px, py] = P(x, y); return [MID.x + (px - ox) * S, MID.y + (py - oy) * S]; };
    ctx.fillStyle = "#6f9d49";
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const tile = (x: number, y: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) ctx.lineTo(...at(x + a, y + b)); ctx.fill(); };
    const near = (x: number, y: number) => { const [px, py] = at(x + 0.5, y + 0.5); return Math.abs(px - MID.x) < 236 && Math.abs(py - MID.y) < 236; };
    const list: { d: number; draw: () => void }[] = [];
    ctx.fillStyle = "#dcc79a";
    ctx.beginPath();
    ([[0, 0], [MAZE_N, 0], [MAZE_N, MAZE_N], [0, MAZE_N]] as const).forEach(([x, y]) => ctx.lineTo(...at(x, y)));
    ctx.fill();
    for (let k = 1; k < 4; k++) tile((this.gate.tile % MAZE_N) + this.gate.dx * k, Math.floor(this.gate.tile / MAZE_N) + this.gate.dy * k, "#dcc79a");
    for (let y = 0; y < MAZE_N; y++) for (let x = 0; x < MAZE_N; x++) {
      if (!near(x, y)) continue;
      const i = y * MAZE_N + x;
      if (this.hedge[i]) {
        // The hedge right in front of the walker is seen through.
        const dx = x + 0.5 - this.x, dy = y + 0.5 - this.y, over = Math.max(0, 1 - Math.hypot(dx - 0.6, dy - 0.6) / 1.15), key = `maze_hedge_${hash(x, y) < 0.16 ? 2 : (x * 3 + y) % 2}`;
        list.push({ d: x + y + 1, draw: () => { ctx.globalAlpha = 1 - Math.min(0.68, over * 1.7); drawSpriteAt(ctx, key, ...at(x + 0.5, y + 0.5), PIECE); ctx.globalAlpha = 1; } });
        continue;
      }
      for (let k = 0; k < 5; k++) { const [px, py] = at(x + hash(i, k), y + hash(i, k + 9)); ctx.fillStyle = k % 2 ? "rgba(120,96,54,0.28)" : "rgba(255,246,214,0.5)"; ctx.fillRect(px, py, 2.2, 1.3); }
      const been = this.been.get(i) ?? 0;
      if (been && i !== MAZE_START) for (const [a, b] of [[0.32, 0.4], [0.6, 0.58]]) { const [px, py] = at(x + a, y + b); ctx.fillStyle = "rgba(96,68,32,0.42)"; ctx.beginPath(); ctx.ellipse(px, py, 5, 2.4, -0.4, 0, Math.PI * 2); ctx.fill(); }
    }
    drawSpriteAt(ctx, "maze_heart", ...at((MAZE_START % MAZE_N) + 0.5, Math.floor(MAZE_START / MAZE_N) + 0.5), PIECE);
    const gx = (this.gate.tile % MAZE_N) + 0.5, gy = Math.floor(this.gate.tile / MAZE_N) + 0.5;
    list.push({ d: gx + gy + 0.02, draw: () => drawSpriteAt(ctx, this.gate.dx ? "maze_gate_y" : "maze_gate_x", ...at(gx, gy), PIECE) });
    list.push({ d: this.x + this.y, draw: () => {
      ctx.fillStyle = "rgba(30,40,20,0.28)"; ctx.beginPath(); ctx.ellipse(MID.x, MID.y, 12, 5.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(MID.x, MID.y); ctx.scale(1.5, 1.5);
      drawCharacter(ctx, "villager_a", this.won ? "cheer" : this.walks ? "walk" : "idle", Math.abs(this.face.x) >= Math.abs(this.face.y) ? Math.sign(this.face.x) : 0, Math.abs(this.face.x) >= Math.abs(this.face.y) ? 0 : Math.sign(this.face.y), t, 0, 0);
      ctx.restore();
    } });
    for (const o of list.sort((a, b) => a.d - b.d)) o.draw();
    // Mist: nobody sees over more than a few hedges.
    const g = ctx.createRadialGradient(MID.x, MID.y - 14, SEE * 0.5, MID.x, MID.y - 14, SEE);
    g.addColorStop(0, "rgba(214,226,214,0)"); g.addColorStop(0.62, "rgba(206,220,208,0.72)"); g.addColorStop(1, "rgba(198,213,202,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (this.clock > CALLS_AT && !this.won) {
      const [px, py] = at(gx, gy), a = Math.atan2(py - MID.y, px - MID.x), x = MID.x + Math.cos(a) * 146, y = MID.y - 10 + Math.sin(a) * 146;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = "#b8403a"; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-7, -10); ctx.lineTo(-2, 0); ctx.lineTo(-7, 10); ctx.fill(); ctx.restore();
      label(ctx, "\u201cThis way!\u201d", x, y + (y > MID.y ? -24 : 24), 14);
    }
    if (this.won) label(ctx, "Out!", MID.x, MID.y - 90 - this.won * 12, 30, "#ffd54a");
  }
}
