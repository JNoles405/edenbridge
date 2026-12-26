import { describe, expect, it } from "vitest";
import { CHORE_IDS, CHORE_LEVELS, ROUND_MS, STEWARD_PERK_IDS, advance, analyze, awayNews, choreRoom, choresOf, jobsAt, newGame, setChore, setChoreRules, type Chore, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 5, 12), H = 3_600_000;
/** A well-stocked town whose steward has this many perks, so is at least one level above. */
function town(perks: number): GameState {
  const s = newGame(11, T0);
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 400;
  s.resources.coins = 50_000;
  s.steward = Array.from({ length: perks }, (_, i) => STEWARD_PERK_IDS[i % STEWARD_PERK_IDS.length]);
  return s;
}
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
const on = (s: GameState, ...c: Chore[]) => c.reduce((x, id) => ok(setChore(x, id, true, T0)), s);

describe("the steward's chores", () => {
  it("come one by one with the steward's levels", () => {
    expect(choreRoom(town(0))).toBe(0);
    expect(setChore(town(0), "orders", true, T0).ok).toBe(false);
    expect(choreRoom(town(CHORE_LEVELS[1] - 1))).toBe(2);
    const s = on(town(CHORE_LEVELS[1] - 1), "crews", "orders");
    expect(setChore(s, "caravans", true, T0).ok).toBe(false);
    expect(on(town(CHORE_LEVELS[6] - 1), ...CHORE_IDS).chores?.on).toEqual(CHORE_IDS);
  });
  it("fill crews that are short, but never a place the player emptied", () => {
    const s = town(3);
    for (const type of ["woodcutter", "quarry", "farm"] as const) s.buildings.push({ id: s.nextId++, type, level: 2, x: 2 + s.nextId * 3 % 30, y: 2 });
    const jobs = s.buildings.filter((b) => jobsAt(b.type, b.level) > 1);
    expect(jobs.length).toBeGreaterThan(1);
    jobs.forEach((b, i) => { b.workers = i ? 0 : 1; });
    const n = on(s, "crews"), of = (id: number) => n.buildings.find((b) => b.id === id)!.workers;
    expect(of(jobs[0].id)).toBe(Math.min(jobsAt(jobs[0].type, jobs[0].level), 1 + analyze(s).idle));
    for (const b of jobs.slice(1)) expect(of(b.id)).toBe(0);
  });
  it("leave in the stores what the rules say", () => {
    const wants = { wood: 100 }, s = advance(town(3), T0 + 1);
    s.orders = [{ readyAt: 0, order: { wants, coins: 200, reputation: 1, expiresAt: T0 + 9 * H } as never }];
    const cap = analyze(s).storage, just = ok(setChoreRules(s, 0.4, 500, T0 + 1));
    just.resources.wood = 0.4 * cap + 99;
    expect(choresOf(ok(setChore(just, "orders", true, T0 + 1))).count).toBe(0);
    just.resources.wood = 0.4 * cap + 101;
    const done = ok(setChore(just, "orders", true, T0 + 1));
    expect(done.chores?.count).toBe(1);
    expect(done.resources.coins).toBeGreaterThanOrEqual(50_200);
  });
  it("are done while the player is away, the same in one go as in steps", () => {
    const s = on(town(CHORE_LEVELS[6] - 1), ...CHORE_IDS), end = T0 + 8 * H;
    const once = advance(s, end), steps = Array.from({ length: 16 }, (_, i) => T0 + (i + 1) * ROUND_MS).reduce((x, t) => advance(x, t), s);
    expect(once.chores!.count).toBeGreaterThan(0);
    expect(once.research).toEqual(steps.research);
    expect(once.buildings.map((b) => b.workers)).toEqual(steps.buildings.map((b) => b.workers));
    expect(awayNews(s, once).some((n) => n.text.includes("steward"))).toBe(once.chores!.count > s.chores!.count);
    expect(once.time).toBe(end);
  });
});
