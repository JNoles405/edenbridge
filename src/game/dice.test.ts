import { describe, expect, it } from "vitest";
import { DICE_A_DAY, bidDice, callDice, chance, decide, diceLeft, diceOf, habitsOf, higher, lastBid, newGame, noted, regulars, shakeDice, sitDice, type DiceGame, type GameState, type Result } from "./index";

const NOW = 1_800_000_000_000;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
const town = (seed = 5): GameState => {
  const s = newGame(seed, NOW);
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  s.buildings.push({ id: 899, type: "tavern", x: 2, y: 8, level: 1 } as GameState["buildings"][number]);
  for (let i = 0; i < 6; i++) s.buildings.push({ id: 900 + i, type: "house", x: 2 + 3 * i, y: 2, level: 3 } as GameState["buildings"][number]);
  return s;
};
const all = (g: DiceGame) => g.cups.flat().length;

/** Play a game out. `reads`: 0 plays the odds alone, 1 also watches the notebook. */
function play(s: GameState, reads: boolean, rnd: () => number): { s: GameState; won: boolean } {
  s = ok(sitDice(s, NOW));
  for (let i = 0; i < 300; i++) {
    const g = s.dice!.live!;
    if (g.over) return { s, won: g.over === "won" };
    if (g.end) { s = ok(shakeDice(s, NOW)); continue; }
    expect(g.turn).toBe(0);
    const b = lastBid(g);
    if (b && reads) {
      const n = noted(s, g.foes[b.who - 1].key, b.habit), own = g.cups[0].filter((d) => d === b.face).length;
      const none = n && n.seen >= 3 ? n.none / n.seen : 0.4, rest = all(g) - g.cups[0].length - g.cups[b.who].length;
      const there = none * chance(rest, b.count - own) + (1 - none) * chance(rest, b.count - own - 1);
      // The best thing to say instead, leaning on what the last speaker seems to hold.
      let best = { p: -1, count: 0, face: 0 };
      for (let f = 1; f <= 6; f++) for (let c = 1; c <= all(g); c++) if (higher(b, c, f)) {
        const mine = g.cups[0].filter((d) => d === f).length, p = f === b.face ? none * chance(rest, c - mine) + (1 - none) * chance(rest, c - mine - 1) : chance(all(g) - g.cups[0].length, c - mine);
        if (p > best.p) best = { p, count: c, face: f };
        break;
      }
      s = 1 - there >= best.p * 0.9 ? ok(callDice(s, NOW)) : ok(bidDice(s, best.count, best.face, NOW));
      continue;
    }
    const d = decide(g.cups[0], all(g), b, 0.3, rnd);
    s = d ? ok(bidDice(s, d.count, d.face, NOW)) : ok(callDice(s, NOW));
  }
  throw new Error("the game never ends");
}

describe("dice at the tavern", () => {
  it("is fair by the odds, and better for somebody who keeps notes", () => {
    let seed = 1;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, won = [0, 0], N = 240;
    for (const reads of [0, 1]) for (let t = 0; t < 4; t++) {
      let s = town(11 + t);
      for (let i = 0; i < N / 4; i++) { const r = play(s, !!reads, rnd); s = r.s; won[reads] += r.won ? 1 : 0; }
    }
    expect(won[0] / N).toBeGreaterThan(0.22);
    expect(won[0] / N).toBeLessThan(0.5);
    expect(won[1] / N).toBeGreaterThan(0.55);
  });
  it("teaches each regular's habits", () => {
    let s = town(), seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 60; i++) s = play(s, false, rnd).s;
    for (const p of regulars(s, NOW)) {
      const h = habitsOf(s.seed, p.key), a = noted(s, p.key, h.none), b = noted(s, p.key, h.some);
      expect(h.none).not.toBe(h.some);
      if (a && b && a.seen > 12 && b.seen > 12) expect(a.none / a.seen).toBeGreaterThan(b.none / b.seen + 0.2);
    }
  });
  it("throws fair dice", () => {
    const s = town(), faces = [0, 0, 0, 0, 0, 0], most = Array<number>(10).fill(0), N = 3000;
    for (let i = 0; i < N; i++) {
      const g = ok(sitDice({ ...s, dice: { day: 0, plays: 0, played: i, won: 0, notes: {} } }, NOW)).dice!.live!, c = [0, 0, 0, 0, 0, 0];
      for (const d of g.cups.flat()) { faces[d - 1]++; c[d - 1]++; }
      most[Math.max(...c)]++;
    }
    for (const n of faces) expect(n / (9 * N)).toBeCloseTo(1 / 6, 1.7);
    // Five or more alike among nine happens once in twenty throws, not one in two.
    expect(most.slice(5).reduce((a, b) => a + b) / N).toBeLessThan(0.08);
  }, 20_000);
  it("knows a higher bid from a lower, and the odds", () => {
    expect(higher({ count: 2, face: 4 }, 2, 5)).toBe(true);
    expect(higher({ count: 2, face: 4 }, 2, 4)).toBe(false);
    expect(higher({ count: 2, face: 4 }, 3, 1)).toBe(true);
    expect(chance(6, 1)).toBeCloseTo(1 - (5 / 6) ** 6);
    expect(chance(3, 4)).toBe(0);
  });
  it("pays for three games a day, and goes on for nothing after", () => {
    let s = town(), seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < DICE_A_DAY; i++) { const was = s.resources.coins; s = play(s, false, rnd).s; expect(s.resources.coins).toBeGreaterThan(was); }
    expect(diceLeft(s, NOW)).toBe(0);
    const was = s.resources.coins;
    s = play(s, false, rnd).s;
    expect(s.resources.coins).toBe(was);
    expect(diceOf(s).played).toBe(4);
  });
  it("refuses what is not in the rules", () => {
    let s = town();
    expect(bidDice(s, 1, 1, NOW).ok).toBe(false);
    s = ok(sitDice(s, NOW));
    expect(sitDice(s, NOW).ok).toBe(false);
    expect(callDice(s, NOW).ok).toBe(false);
    expect(shakeDice(s, NOW).ok).toBe(false);
    for (const [c, f] of [[0, 3], [10, 3], [1, 7], [1.5, 2]]) expect(bidDice(s, c, f, NOW).ok).toBe(false);
  });
});
