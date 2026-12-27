import { describe, expect, it } from "vitest";
import { ARCS, ARC_IDS, BUILDINGS, CENTER, LETTERS_AT_ONCE, LETTER_FIRST_MS, LETTER_GAP_MS, LETTER_MOOD, LETTER_SKILL, advance, answerLetter, endOf, letterMood, letterMult, letterText, lettersHere, newGame, type GameState, type Result, type Way } from "./index";

const T0 = Date.UTC(2026, 0, 5, 8), HOUR = 3_600_000;
const ok = <R extends Result>(r: R) => { if (!r.ok) throw new Error(r.error); return r as R & { ok: true; state: GameState }; };
function town(seed = 7): GameState {
  const s = newGame(seed, T0);
  s.buildings[0].level = 3;
  s.goal = 99;
  s.resources.coins = 100_000;
  s.resources.bread = s.resources.planks = 5_000;
  for (let i = 0; i < 4; i++) s.buildings.push({ id: 500 + i, type: "house", level: 3, x: CENTER - 6 + i * 2, y: CENTER + 6 });
  return advance(advance(s, T0 + 1000), T0 + 2000 + LETTER_FIRST_MS);
}

describe("letters home", () => {
  it("comes from somebody who lived in the town, and waits to be answered", () => {
    const s = town(), here = lettersHere(s, s.time);
    expect(here).toHaveLength(1);
    expect(here[0].surname).toBeTruthy();
    expect(lettersHere(advance(s, s.time + 40 * HOUR), s.time + 40 * HOUR).map((p) => p.name)).toContain(here[0].name);
    expect(advance(s, s.time + 90 * HOUR).post!.away.length).toBe(LETTERS_AT_ONCE);
  });

  it("carries on from the answer, and ends the way it was answered", () => {
    for (const way of ["home", "on", "help"] as Way[]) {
      let s = town();
      const arc = lettersHere(s, s.time)[0].arc, n = ARCS[arc].letters.length;
      for (let k = 0; k < n; k++) {
        s = ok(answerLetter(s, arc, way, s.time)).state;
        expect(lettersHere(s, s.time).some((p) => p.arc === arc)).toBe(false);
        s = advance(s, s.time + LETTER_GAP_MS[1] + 1000);
        const p = lettersHere(s, s.time).find((x) => x.arc === arc)!;
        if (k < n - 1) expect(letterText(p).opening).toBe(ARCS[arc].letters[k].replies.find((r) => r.way === way)!.then);
        else expect(letterText(p).text).toBe(ARCS[arc].ends[way]);
      }
      const r = ok(answerLetter(s, arc, "on", s.time));
      expect(r.ending!.way).toBe(way);
      expect(r.state.resources.coins).toBeGreaterThan(s.resources.coins);
      expect(letterMult(r.state, ARCS[arc].skill.types[0])).toBeCloseTo(way === "home" ? 1 + LETTER_SKILL : 1, 9);
      expect(letterMood(r.state)).toBe(way === "help" ? LETTER_MOOD : 0);
    }
  });

  it("lets the last word decide when every way was tried", () => {
    expect(endOf(["home", "on", "help"])).toBe("help");
    expect(endOf(["help", "home", "home"])).toBe("home");
    expect(endOf(["on", "on", "help"])).toBe("on");
  });

  it("has every word it needs", () => {
    for (const id of ARC_IDS) {
      const a = ARCS[id];
      expect(a.letters).toHaveLength(3);
      a.letters.forEach((l, k) => {
        expect(l.replies.map((r) => r.way)).toEqual(["home", "on", "help"]);
        for (const r of l.replies) { expect(r.say.length, r.say).toBeLessThanOrEqual(46); expect(!!r.then, `${id} ${k} ${r.way}`).toBe(k < 2); }
      });
      for (const t of a.skill.types) expect(BUILDINGS[t]).toBeTruthy();
    }
  });

  it("has nobody leave a hamlet or a scenario", () => {
    const s = newGame(7, T0);
    expect(advance(s, T0 + 30 * HOUR).post).toBeUndefined();
  });
});

describe("the pace of the letters", () => {
  it("tells no story twice in the first ten days, however fast the answers come", () => {
    let s = town();
    const t0 = s.time;
    for (let h = 0; h < 240; h++) {
      s = advance(s, t0 + h * HOUR);
      for (const p of lettersHere(s, s.time)) s = ok(answerLetter(s, p.arc, "home", s.time)).state;
    }
    const told = s.post!.done.map((d) => d.arc);
    expect(new Set(told).size).toBe(told.length);
    expect(told.length).toBeGreaterThanOrEqual(4);
  });
});
