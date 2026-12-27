import { describe, expect, it } from "vitest";
import {
  RARITY_IDS, SEASON_MS, analyze, bidSale, biddersOf, breakGround, leaveSale, lotWorth, lotsOf, mindAt, newGame, raritiesUp, saleCall, saleMood, saleOf, saleView, setForm, standRarity, type GameState,
} from "./index";

const T0 = 1_760_000_000_000;
function town(seed = 5, th = 10, coins = 1e7): GameState {
  const s = newGame(seed, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.resources.coins = coins;
  return s;
}
const ok = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error(JSON.stringify(r)); return (r as unknown as { state: GameState }).state; };
/** Bid until the lot is won; `bold` says when to jump. */
function win(s: GameState, lot: number, t: number, bold: (v: ReturnType<typeof saleView>) => boolean = () => false) {
  for (let n = 1; n < 100; n++) {
    const v = saleView(s, lot, 10, t), r = bidSale(s, lot, bold(v), t);
    s = ok(r);
    if (r.won) return { s, paid: r.paid!, bids: n };
  }
  throw new Error("the hammer never fell");
}

describe("the saleroom", () => {
  it("opens for a grown town, with three lots that change with the season", () => {
    expect(bidSale(town(5, 6), 0, false, T0).ok).toBe(false);
    const s = town(), a = lotsOf(s, T0);
    expect(a.map((l) => l.kind)).toEqual(["rarity", "load", "boost"]);
    expect(lotsOf(s, T0 + 1000)).toEqual(a);
    expect(new Set([0, 1, 2, 3].map((k) => JSON.stringify(lotsOf(s, T0 + k * SEASON_MS)))).size).toBe(4);
  });

  it("takes the coins only when the hammer falls, and nothing from a loser", () => {
    const s = town(), r = bidSale(s, 0, false, T0);
    expect(r.answer).toBeTruthy();
    const mid = ok(r), left = ok(leaveSale(mid, T0));
    expect(mid.resources.coins).toBe(1e7);
    expect(left.resources.coins).toBe(1e7);
    expect(saleOf(left, T0).gone[0]).toBe("lost");
    expect(bidSale(left, 0, false, T0).ok).toBe(false);
    const w = win(s, 0, T0);
    expect(w.s.resources.coins).toBe(1e7 - w.paid);
    expect(lotsOf(w.s, T0)[0]).toEqual(lotsOf(s, T0)[0]);
  });

  it("costs near its worth, and a face never lies", () => {
    const share: number[] = [], jump: number[] = [];
    for (let seed = 1; seed <= 150; seed++) {
      const s = town(seed), worth = lotWorth(s, lotsOf(s, T0)[0], 10, T0);
      share.push(win(s, 0, T0).paid / worth);
      jump.push(win(s, 0, T0, (v) => v.bidders.some((b) => mindAt(b, v.price, v.step) === "keen")).paid / worth);
      const v = saleView(s, 0, 10, T0), out = v.bidders.filter((b) => mindAt(b, v.price, v.step) === "out");
      for (const b of out) expect(b.limit).toBeLessThan(v.price + v.step);
    }
    const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
    console.log(`saleroom: plain bids pay ${mean(share).toFixed(2)} of the worth, bold while they are keen ${mean(jump).toFixed(2)}`);
    expect(mean(share)).toBeGreaterThan(0.85);
    expect(mean(share)).toBeLessThan(1.25);
    expect(mean(jump)).toBeLessThan(mean(share));
    expect(Math.min(...share)).toBeGreaterThan(0.39);
  });

  it("gives each rarity once, then a painter, and grows dearer", () => {
    let s = town(), t = T0, first = 0, last = 0, sum = 0;
    for (let k = 0; k < 12; k++, t += SEASON_MS) {
      s.resources.coins = 1e7;
      const w = win(s, 0, t);
      s = w.s; sum += w.paid;
      if (!k) first = w.paid;
      last = w.paid;
    }
    expect([...s.sale!.own].sort()).toEqual([...RARITY_IDS].sort());
    expect(last).toBeGreaterThan(first * 3);
    console.log(`saleroom: all twelve cost ${sum}, the first ${first}, the last ${last}`);
    for (let k = 0; k < 2; k++, t += SEASON_MS) {
      expect(lotsOf(s, t)[0].kind).toBe("portrait");
      s.resources.coins = 1e7;
      s = win(s, 0, t).s;
      expect(lotsOf(s, t)[0].kind).toBe("portrait");
    }
    expect(s.sale!.portraits).toBe(2);
  });

  it("puts a rarity on the next ornament, one of each, and it cheers people", () => {
    const s = win(town(), 0, T0).s, id = s.sale!.own[0], hall = s.buildings[0];
    breakGround(s, "ornament", hall.x + 6, hall.y, T0);
    expect(raritiesUp(s)).toEqual([id]);
    expect(saleMood(s)).toBe(0.5);
    expect(standRarity(s, id, T0).ok).toBe(false);
    breakGround(s, "ornament", hall.x + 7, hall.y, T0);
    const b = s.buildings.at(-1)!;
    expect(b.form).toBeUndefined();
    b.level = 1; delete b.construction;
    expect(setForm(s, b.id, `rare_${id}`, T0).ok).toBe(false);
    s.buildings = s.buildings.filter((x) => x.form !== `rare_${id}`);
    expect(ok(standRarity(s, id, T0)).sale!.fresh).toBe(id);
    expect(ok(setForm(s, b.id, `rare_${id}`, T0)).buildings.at(-1)!.form).toBe(`rare_${id}`);
  });

  it("forgets an unfinished lot when the season turns, and calls only a town that can pay", () => {
    const s = ok(bidSale(town(), 0, false, T0));
    expect(saleOf(s, T0 + SEASON_MS).live).toBeUndefined();
    expect(biddersOf(s, 0, 10, T0)).toHaveLength(3);
    expect(saleCall(town(5, 10, 100), 10, T0)).toBe(false);
    expect(saleCall(town(), analyze(town()).townhallLevel, T0)).toBe(true);
  });
});
