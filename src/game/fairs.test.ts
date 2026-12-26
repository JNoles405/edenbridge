import { describe, expect, it } from "vitest";
import {
  FAIR_HOST_COINS, FAIR_MOOD, FAIR_MS, FAIR_PURSE, STALL_IDS, advance, announceFair, askLeft, askThanks, fairMood, fairOpen, fairReturns, neighbourStalls, newGame, sendStall, sendToAsk, stallCost, stallTakings,
  syncFair, walkFair, type GuestFair, type GameState,
} from "./index";

const T0 = Date.UTC(2026, 0, 5, 12), H = 3_600_000;
const fair: GuestFair = { id: 7, host: "a", theme: "food", opensAt: T0 + H, endsAt: T0 + H + FAIR_MS };
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
const town = () => ({ ...newGame(3, T0), resources: { ...newGame(3, T0).resources, coins: 5000, bread: 400, planks: 400 } });

describe("guest fairs", () => {
  it("are paid for when announced, lift the mood only while open, and always have two neighbours", () => {
    const s = ok(announceFair(town(), fair, T0));
    expect(s.resources.coins).toBeLessThan(5000);
    expect(s.guestFair?.stalls).toEqual(neighbourStalls(3, 7));
    expect(fairMood(s, T0 + H - 1)).toBe(0);
    expect(fairMood(s, T0 + H)).toBeGreaterThan(FAIR_MOOD);
    expect(fairOpen(s, fair.endsAt)).toBeNull();
    // Playing through it in one go or in steps comes to the same mood.
    const once = advance(s, T0 + 5 * H), steps = [1, 2, 3, 4, 5].reduce((x, h) => advance(x, T0 + h * H), s);
    expect(steps.contentment).toBeCloseTo(once.contentment ?? 0, 6);
  });
  it("gives the same state back when the server has nothing new", () => {
    const s = ok(announceFair(town(), fair, T0));
    expect(ok(syncFair(s, fair, [], T0))).toBe(s);
    expect(ok(syncFair(s, fair, [{ from: "Oak", kind: "toys" }], T0)).guestFair?.stalls).toHaveLength(3);
  });
  it("pay a guest more than the stall cost, whatever it sells, and the host for every stall", () => {
    for (const size of [1, 5, 10]) for (const kind of STALL_IDS) {
      const s = town(), c = stallCost(kind, size);
      expect(stallTakings("food", kind, size, 1), kind).toBeGreaterThan(c.good === "coins" ? c.amount : c.amount * 0.9);
      expect(stallTakings("food", kind, size, 8)).toBeGreaterThan(stallTakings("food", kind, size, 1));
      if (size === 1 && kind === "pies") expect(ok(sendStall(s, kind, "Oak", T0)).resources.bread).toBe(s.resources.bread - c.amount);
    }
    const s = ok(announceFair(town(), fair, T0)), end = fair.endsAt + 1, before = advance(s, end);
    const after = ok(fairReturns(s, { hosted: [{ fair, kinds: ["pies", "toys"] }], sent: [] }, end));
    expect(after.resources.coins - before.resources.coins).toBeGreaterThanOrEqual(4 * FAIR_HOST_COINS);
    expect(after.guestFair).toBeUndefined();
    expect((after.reputation ?? 0) - (before.reputation ?? 0)).toBe(3);
  });
  it("give one ribbon each, and only while open", () => {
    const s = town();
    expect(walkFair(s, fair, T0).ok).toBe(false);
    const w = ok(walkFair(s, fair, T0 + H));
    expect(w.fairWalks).toEqual({ count: 1, last: [7] });
    expect(w.resources.coins - advance(s, T0 + H).resources.coins).toBe(FAIR_PURSE);
    expect(walkFair(w, fair, T0 + H).ok).toBe(false);
  });
});

describe("requests", () => {
  it("cost the sender the goods and pay a little thanks, with a good word for the last load", () => {
    const s = town();
    const a = ok(sendToAsk(s, "planks", 40, "Oak", false, T0)), b = ok(sendToAsk(s, "planks", 40, "Oak", true, T0));
    expect(s.resources.planks - a.resources.planks).toBe(40);
    expect(a.resources.coins - s.resources.coins).toBe(askThanks("planks", 40));
    expect((b.reputation ?? 0) - (a.reputation ?? 0)).toBe(1);
    expect(sendToAsk(s, "planks", 401, "Oak", false, T0).ok).toBe(false);
    expect(sendToAsk(s, "coins", 5, "Oak", false, T0).ok).toBe(false);
    expect(askLeft({ amount: 40, filled: 50 })).toBe(0);
  });
});
