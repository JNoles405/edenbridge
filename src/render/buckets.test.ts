import { describe, expect, it } from "vitest";
import { BUILDINGS, CHAIN_REST_MS, advance, chainBlocker, fightFire, inbox, newScenarioTown, nextLevelCost, nextLevelTime, upgrade, upgradeCost, type GameState } from "@/game";
import { Buckets } from "./buckets";
import type { Thumb } from "./pastimes";

const T = 1_700_000_000_000, DT = 1 / 60, MIN = 60_000;
/** Plays with taps `late(n)` seconds from the beat, or none at all. */
function run(late: ((n: number) => number) | null) {
  const p = new Buckets({ id: 1, type: "bakery", level: 3 }), u: Thumb = { x: 0, y: 0, down: false, hit: false, up: false, lean: 0 };
  let t = 0, n = 0, off = late?.(0) ?? 0, was = 0;
  for (; !p.over && t < 60; t += DT) {
    // Tap once when the time to the beat passes what this tap is off by.
    const to = p.u >= 0.5 ? (p.u - 1) * p.beat : p.u * p.beat;
    u.hit = !!late && was < off && to >= off && to - was < 0.1;
    if (u.hit) off = late!(++n);
    was = to;
    p.step(DT, u);
    p.heard.length = 0;
  }
  return { score: p.score, t };
}
let seed = 7;
const dice = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe("the bucket chain", () => {
  it("is won by a steady hand, sometimes by a shaky one, never by nobody", () => {
    const best = run(() => 0);
    expect(best.score).toBe(100);
    expect(best.t).toBeGreaterThan(12);
    expect(best.t).toBeLessThan(32);
    const fair = Array.from({ length: 40 }, () => run(() => (dice() - 0.5) * 0.36).score).filter((x) => x === 100).length;
    expect(fair).toBeGreaterThan(34);
    const wild = Array.from({ length: 40 }, () => run(() => (dice() - 0.5) * 0.7).score).filter((x) => x === 100).length;
    expect(wild).toBeLessThan(30);
    const none = run(null);
    expect(none.score).toBeLessThan(15);
    expect(none.t).toBeLessThan(46);
  });
});

function burning(level = 3): { s: GameState; id: number } {
  const s = newScenarioTown("siege", T);
  delete s.challenge; delete s.raid;
  s.seasonEpoch = T;
  const b = s.buildings.find((x) => x.type === "bakery" || x.type === "woodcutter")!;
  b.level = level;
  b.fire = { since: T, endsAt: T + 20 * MIN, doused: false };
  s.buildings.find((x) => x.type === "townhall")!.level = 6;
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 1e5;
  return { s, id: b.id };
}
const at = (s: GameState, id: number) => s.buildings.find((b) => b.id === id)!;

describe("fighting a fire", () => {
  it("saves the level when the fire is put out", () => {
    const { s, id } = burning();
    expect(inbox(s)[0].id).toBe("fire");
    const r = fightFire(s, id, 100, T + MIN);
    if (!r.ok) throw new Error(r.error);
    const later = at(advance(r.state, T + 30 * MIN), id);
    expect(later.fire).toBeUndefined();
    expect(later.level).toBe(3);
    expect(r.state.chronicle!.at(-1)!.text).toContain("bucket chain");
  });
  it("a failed try holds it back once, and the chain must rest", () => {
    const { s, id } = burning(), a = fightFire(s, id, 60, T + MIN);
    if (!a.ok) throw new Error(a.error);
    expect(at(a.state, id).fire!.endsAt).toBe(T + 23 * MIN);
    expect(chainBlocker(a.state, id, T + 2 * MIN)).toContain("breath");
    const b = fightFire(a.state, id, 60, T + MIN + CHAIN_REST_MS);
    if (!b.ok) throw new Error(b.error);
    expect(at(b.state, id).fire!.endsAt).toBe(T + 23 * MIN);
    expect(fightFire(s, id, 101, T + MIN).ok).toBe(false);
  });
  it("what burned is repaired for less, back to the level it had", () => {
    const { s, id } = burning(), later = advance(s, T + 25 * MIN), b = at(later, id);
    expect([b.level, b.burned]).toEqual([2, 3]);
    const full = upgradeCost(b.type, 3), cost = nextLevelCost(later, b);
    expect(cost.wood ?? cost.coins).toBeLessThan((full.wood ?? full.coins)! * 0.42);
    const r = upgrade(later, id, T + 25 * MIN);
    if (!r.ok) throw new Error(r.error);
    const done = at(advance(r.state, T + 25 * MIN + nextLevelTime(later, b) * 1000 + 1), id);
    expect([done.level, done.burned]).toEqual([3, undefined]);
    expect(BUILDINGS[done.type].maxLevel).toBeGreaterThan(3);
  });
});
