import { describe, expect, it } from "vitest";
import { ASK_MS, BIRTH_YEARS, BOND_MAX, NAMES, TRADE_AGE, WED_DAY_MS, WED_FIRST_MS, YEAR_MS, advance, analyze, answerAsk, askOptions, askText, familyMult, familyRoom, insideOf, newGame, nextWeds, weddingMood, type GameState } from "./index";

const T0 = 1_700_000_000_000, HOUR = 3_600_000;
/** A town with homes and a chapel, plenty in store. */
function town(chapel = 1): GameState {
  const s = newGame(7, T0);
  let id = 900;
  for (let i = 0; i < 6; i++) s.buildings.push({ id: id++, type: "house", x: 2 + i * 2, y: 2, level: 3 } as never);
  if (chapel) s.buildings.push({ id: id++, type: "chapel", x: 30, y: 30, level: chapel, workers: 0 } as never);
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 1e5;
  return s;
}
const start = () => advance(advance(town(), T0 + 60_000), T0 + WED_FIRST_MS + 2 * 60_000 + HOUR);

describe("weddings", () => {
  it("sends nobody an invitation without a chapel", () => {
    const s = advance(town(0), T0 + 24 * HOUR);
    expect(s.weds).toBeUndefined();
    expect(nextWeds(s, s.time)).toBe(Infinity);
  });

  it("invites the town soon after the chapel opens", () => {
    const s = start();
    expect(s.weds?.ask?.kind).toBe("wedding");
    const c = s.weds!.ask!.couple;
    expect(c.a).not.toBe(c.b);
    expect(askText(s.weds!.ask!).text).toContain(c.a);
  });

  it("holds the wedding when answered, takes the price and lifts the mood for the day", () => {
    const s = start(), now = s.time, before = structuredClone(s);
    const r = answerAsk(s, 0, now);
    expect(s).toEqual(before);
    if (!r.ok) throw new Error(r.error);
    expect(r.state.resources.bread).toBe(s.resources.bread - askOptions(s.weds!.ask!)[0].cost!.bread!);
    expect(r.state.weds!.couples).toHaveLength(1);
    expect(weddingMood(r.state, now)).toBe(6);
    expect(weddingMood(advance(r.state, now + WED_DAY_MS + 1), now + WED_DAY_MS + 1)).toBe(0);
    expect(insideOf(r.state, analyze(r.state), r.state.buildings.find((b) => b.type === "chapel")!, now).map((p) => p.role)).toContain("Newly wed");
    expect(answerAsk(r.state, 0, now).ok).toBe(false);
  });

  it("refuses a gift the town cannot pay for, and a choice that is not there", () => {
    const s = start();
    s.resources.coins = 0;
    expect(answerAsk(s, 1, s.time).ok).toBe(false);
    expect(answerAsk(s, 9, s.time).ok).toBe(false);
    expect(answerAsk(s, 2, s.time).ok).toBe(true);
  });

  it("carries on by itself when nobody answers, and costs nothing", () => {
    const s = start(), t = s.weds!.ask!.until + 1;
    const n = advance(s, t);
    expect(n.weds!.couples).toHaveLength(1);
    expect(n.weds!.couples[0].bond).toBe(0);
    expect(t).toBeLessThanOrEqual(s.time + ASK_MS + 1);
  });

  it("brings children, who grow up and take the family trade", () => {
    let s = start();
    const seen = new Set<string>();
    for (let i = 0; i < 400 && !seen.has("trade"); i++) {
      const ask = s.weds?.ask;
      if (ask) {
        seen.add(ask.kind);
        if (ask.kind === "baby") expect(NAMES).toContain(ask.names![0]);
        const r = answerAsk(s, 0, s.time);
        if (!r.ok) throw new Error(r.error);
        s = r.state;
      }
      const t = s.time + 2 * HOUR;
      s = advance(s, t);
      for (const k of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[k] = 1e5;
    }
    expect(seen).toContain("baby");
    expect(seen).toContain("trade");
    const c = s.weds!.couples.find((x) => x.kids[0]?.trade)!;
    expect(c.kids[0].trade).toBe(c.trade);
    expect(c.bond).toBeLessThanOrEqual(BOND_MAX);
    expect(s.weds!.heirs![c.trade]).toBe(1);
    expect(s.time - c.at).toBeGreaterThanOrEqual((BIRTH_YEARS[0] + TRADE_AGE) * YEAR_MS);
    const types = ["farm", "woodcutter", "quarry", "sawmill", "bakery", "fishery", "weaver", "smithy"] as const;
    expect(Math.max(...types.map((t) => familyMult(s, t)))).toBeGreaterThan(1);
  }, 30_000);

  it("comes to the same families however the time is cut up", () => {
    const a = advance(start(), T0 + 40 * HOUR);
    let b = start();
    for (let t = T0 + 6 * HOUR; t <= T0 + 40 * HOUR; t += HOUR) b = advance(b, t);
    expect(b.weds!.couples.map((c) => [c.a, c.b, c.at])).toEqual(a.weds!.couples.map((c) => [c.a, c.b, c.at]));
  });

  it("follows more families with a bigger chapel", () => {
    expect([1, 3, 6, 10].map(familyRoom)).toEqual([2, 3, 4, 5]);
  });
});
