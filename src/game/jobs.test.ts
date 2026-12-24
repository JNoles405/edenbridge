import { describe, expect, it } from "vitest";
import { BUILDINGS, GOALS, JOB_SLOTS, KEYSTONE_MAX, analyze, claimJob, jobMet, jobProgress, jobText, newGame, advance, swapJob, type GameState } from "./index";

const T0 = Date.UTC(2026, 6, 1);
function town(th: number, goal = GOALS.length): GameState {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.goal = goal;
  return s;
}
const go = (s: GameState, dt = 1000) => advance(s, s.time + dt);

describe("the steward's jobs", () => {
  it("open once the guided goals are done, or at Town Hall 4", () => {
    expect(go(town(2, 3)).jobs).toBeUndefined();
    expect(go(town(2)).jobs?.open).toHaveLength(3);
    expect(go(town(4, 3)).jobs?.open).toHaveLength(3);
  });

  it("always fill every slot, unmet when given, through sixty swaps at every size of town", () => {
    for (const th of [2, 5, 10]) {
      let s = go(town(th));
      for (let i = 0; i < 60; i++) {
        const a = analyze(s);
        expect(new Set(s.jobs!.open.map((j) => j!.kind)).size).toBe(3);
        for (const j of s.jobs!.open) {
          expect(jobMet(s, a, j!), JSON.stringify(j)).toBe(false);
          expect(jobProgress(s, a, j!)[1]).toBeGreaterThan(0);
          const t = jobText(s, a, j!);
          expect(t.title.length).toBeGreaterThan(5);
          expect(t.hint.length).toBeGreaterThan(10);
          if (j!.type) expect(BUILDINGS[j!.type].unlockAt).toBeLessThanOrEqual(th);
        }
        const r = swapJob(s, i % 3, s.time);
        if (!r.ok) throw new Error(r.error);
        s = r.state;
      }
    }
  });

  it("never run dry: a town with everything built still gets three", () => {
    const s = town(10);
    s.buildings = s.buildings.filter((b) => b.type === "townhall");
    s.land = [];
    s.research = { done: [] };
    const t = go(s);
    expect(t.jobs!.open.every(Boolean)).toBe(true);
  });

  it("pay once, and the next job comes at once; the tenth earns a keystone", () => {
    let s = go(town(3));
    for (let i = 0; i < 10; i++) {
      s = structuredClone(s);
      s.jobs!.open[0] = { kind: "orders", from: 0, want: 3 };
      expect(claimJob({ ...s, reputation: 2 }, 0, s.time)).toEqual({ ok: false, error: "Not done yet" });
      s.reputation = 3;
      const before = s.resources.coins, r = claimJob(s, 0, s.time);
      if (!r.ok) throw new Error(r.error);
      expect(r.state.resources.coins - before).toBeCloseTo(120);
      expect(jobMet(r.state, analyze(r.state), r.state.jobs!.open[0]!)).toBe(false);
      s = r.state;
    }
    expect(s.jobs!.done).toBe(10);
    expect(s.keystones).toBe(1);
    expect(KEYSTONE_MAX).toBeGreaterThan(1);
  });

  it("a building to raise that is pulled down gives way to another job", () => {
    const s = go(town(4));
    s.jobs!.open[1] = { kind: "raise", id: 9999, type: "bakery", from: 1, want: 2 };
    expect(go(s).jobs!.open[1]!.id).not.toBe(9999);
    expect(JOB_SLOTS).toHaveLength(3);
  });
});
