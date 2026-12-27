import { describe, expect, it } from "vitest";
import { Rowing, Tug } from "./gamesday";
import type { Play, Thumb } from "./pastimes";

const DT = 1 / 60;
/** Plays to the end; `hand` works the thumb each step. */
function run(p: Play, hand: (t: number) => boolean) {
  const u: Thumb = { x: 0, y: 0, down: false, hit: false, up: false, lean: 0 };
  let t = 0;
  for (; !p.over && t < 200; t += DT) { const d = hand(t); u.hit = d && !u.down; u.up = !d && u.down; u.down = d; p.step(DT, u); }
  expect(p.over).toBe(true);
  return { mark: p.score, t };
}
/** Taps when it sees the marker near the green, and gets it right this often. */
const tugger = (p: Tug, skill: number) => { let last = -1, n = 0; return (t: number) => { const near = Math.abs(p.mark - p.green) < p.wide * 0.35; if (near && t - last > 0.4) { last = t; n = (n * 7919 + 13) % 1000; return n / 1000 < skill; } return false; }; };
const rower = (p: Rowing, skill: number) => { let n = 1, stop = 0.72; return () => { if (!p.pulling) { n = (n * 7919 + 13) % 1000; stop = n / 1000 < skill ? 0.72 : 0.4; return true; } return p.pull < stop; }; };

const wins = (make: (seed: number) => Play, hand: (p: Play) => (t: number) => boolean) => { let w = 0, long = 0; for (let k = 1; k <= 40; k++) { const p = make(k * 97), r = run(p, hand(p)); if (r.mark > 50) w++; long = Math.max(long, r.t); } return { w, long }; };

describe("the games day, played", () => {
  it("is lost by standing still, and ends in good time", () => {
    for (const p of [new Tug(1, 0.5, 0.5, "Ashford"), new Rowing(1, 0.5, 0.5, "Ashford")]) { const r = run(p, () => false); expect(r.mark).toBeLessThanOrEqual(50); expect(r.t).toBeLessThan(60); }
  });
  it("is won by a sure hand, and by a middling one only with a good team", () => {
    const row: string[] = [];
    for (const [name, make, hand] of [
      ["tug", (us: number) => (k: number) => new Tug(k, us, 0.5, "x"), (sk: number) => (p: Play) => tugger(p as Tug, sk)],
      ["row", (us: number) => (k: number) => new Rowing(k, us, 0.5, "x"), (sk: number) => (p: Play) => rower(p as Rowing, sk)],
    ] as const) {
      const sure = wins(make(0.5), hand(1)), mid = wins(make(0.4), hand(0.65)), team = wins(make(0.9), hand(0.65));
      row.push(`${name}: sure ${sure.w}/40, middling ${mid.w}/40, middling with a trained team ${team.w}/40, longest ${sure.long.toFixed(0)} s`);
      console.log(row.at(-1));
      expect(sure.w).toBeGreaterThan(34);
      expect(team.w).toBeGreaterThan(mid.w);
    }
    console.log(row.join("\n"));
  });
});
