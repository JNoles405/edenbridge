import { describe, expect, it } from "vitest";
import {
  BUILDINGS, CENTER, DAY_MS, FESTIVAL_MS, LOAN_PARTS, MISSED, NESTS, POT_REACH, advance, analyze, bankCalls, bankOf, clearFor, clearLoan, festivalLength, loanOffer, nestMost, newGame, potTax, putAway, takeLoan, takeOut, wineLength,
  type GameState, type Result,
} from "./index";

const T0 = Date.UTC(2026, 0, 5, 8);
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
function town(): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = 5;
  s.goal = 99;
  s.resources.coins = 50_000;
  for (let i = 0; i < 6; i++) s.buildings.push({ id: 600 + i, type: "road", level: 1, x: CENTER + 3, y: CENTER - 1 + i });
  s.buildings.push({ id: 500, type: "bank", level: 4, x: CENTER + 4, y: CENTER - 1, workers: 2 });
  return s;
}

describe("the bank", () => {
  it("lends, takes four payments a day apart, and is grateful", () => {
    const s = town(), a = analyze(s), o = loanOffer(s, a, "fair"), rep = s.reputation ?? 0;
    expect(a.reports.get(500)!.active).toBe(true);
    let n = ok(takeLoan(s, "fair", T0));
    expect(n.resources.coins).toBe(50_000 + o.coins);
    expect(o.part * LOAN_PARTS).toBeGreaterThan(o.coins);
    n = advance(n, T0 + DAY_MS + 1000);
    expect(bankOf(n).loan!.left).toBe(3);
    n = advance(n, T0 + 4 * DAY_MS + 1000);
    expect(bankOf(n)).toEqual({ cleared: 1 });
    expect(n.reputation).toBeGreaterThan(rep);
  });

  it("minds a missed payment, charges for it, and calls again", () => {
    const n = ok(takeLoan(town(), "fair", T0));
    n.resources.coins = 0;
    n.reputation = 10;
    // Nobody works and nobody lives here, so nothing comes in.
    n.buildings = n.buildings.filter((b) => b.type === "bank" || b.type === "road");
    const m = advance(n, T0 + DAY_MS + 1000), l = bankOf(m).loan!;
    expect(l).toMatchObject({ missed: 1, left: 4, due: T0 + DAY_MS + MISSED.again });
    expect(l.fee).toBeGreaterThan(0);
    // An achievement on the way may give a point back.
    expect(m.reputation).toBeLessThan(10);
    expect(bankCalls(m, l.due - 1000)).toBe("short");
  });

  it("asks less of a town that pays early, and never less than was lent", () => {
    const s = town(), n = ok(takeLoan(s, "grand", T0)), l = bankOf(n).loan!;
    expect(clearFor(l)).toBeLessThan(l.part * l.left);
    expect(clearFor(l)).toBeGreaterThan(l.coins);
    const c = ok(clearLoan(n, T0));
    expect(c.resources.coins).toBeLessThan(50_000);
    expect(bankOf(c).loan).toBeUndefined();
  });

  it("keeps savings, with interest at the end and none before", () => {
    const s = town(), most = nestMost(s, analyze(s));
    expect(putAway(s, "week", most * 2, T0)).toMatchObject({ ok: false });
    const n = ok(putAway(s, "week", 1000, T0));
    expect(ok(takeOut(n, T0)).resources.coins).toBe(50_000);
    const later = advance(n, T0 + 7 * DAY_MS), out = ok(takeOut(n, T0 + 7 * DAY_MS));
    expect(out.resources.coins - later.resources.coins).toBeCloseTo(1000 * (1 + NESTS.week.rate), 5);
    // Never both at once.
    expect(takeLoan(n, "small", T0)).toMatchObject({ ok: false });
  });

  it("needs a clerk, and a bigger bank for the grand loan", () => {
    const s = town();
    s.buildings.at(-1)!.workers = 0;
    expect(takeLoan(s, "small", T0)).toMatchObject({ ok: false });
    const t = town();
    t.buildings.at(-1)!.level = 3;
    expect(takeLoan(t, "grand", T0)).toMatchObject({ ok: false, error: "The bank must be level 4" });
  });
});

describe("the pottery and the vineyard", () => {
  it("makes the homes near a pottery pay more", () => {
    const s = town(), home = { id: 700, type: "house" as const, level: 1, x: CENTER + 4, y: CENTER + 2 }, far = analyze({ ...s, buildings: [...s.buildings, home] });
    const near = analyze({ ...s, resources: { ...s.resources, wood: 50, stone: 50 }, buildings: [...s.buildings, home, { id: 701, type: "pottery", level: 3, x: CENTER + 1, y: CENTER + 4, workers: 2 }] });
    expect(near.reports.get(700)!.plates).toBeCloseTo(potTax(3), 9);
    expect(near.reports.get(700)!.produces.coins! / far.reports.get(700)!.produces.coins!).toBeCloseTo(1 + potTax(3), 9);
    expect(BUILDINGS.pottery.blurb).toContain(`${POT_REACH} tiles`);
    expect(BUILDINGS.pottery.blurb).toContain(`${Math.round(potTax(1) * 100)}%`);
  });

  it("keeps a festival going with wine, while there is fruit and glass", () => {
    const s = town();
    s.buildings.push({ id: 702, type: "vineyard", level: 5, x: CENTER + 6, y: CENTER, workers: 2 });
    s.resources.fruit = s.resources.glass = 0;
    expect(festivalLength(s)).toBe(FESTIVAL_MS);
    s.resources.fruit = s.resources.glass = 50;
    expect(festivalLength(s)).toBe(Math.round(FESTIVAL_MS * (1 + wineLength(5))));
  });
});
