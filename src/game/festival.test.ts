import { describe, expect, it } from "vitest";
import {
  FEST, FEST_PARTS, FESTIVAL_BONUS, FESTIVAL_MS, PLAIN_FESTIVAL, RESOURCES, SEASONS, SEASON_MS, advance, analyze, festMood, festivalBonus, festivalCost, festivalCrowd, festivalGuests,
  festivalMood, holdFestival, moodFactors, newGame, suggestFestival, type FestPlan, type GameState,
} from "./index";

const T0 = 1_750_000_000_000, MIN = 60_000;
const rich = (): GameState => { const s = newGame(7, T0); s.seasonEpoch = T0; for (const r of RESOURCES) s.resources[r] = 5000; return s; };
const ok = (r: ReturnType<typeof holdFestival>) => { if (!r.ok) throw new Error(r.error); return r.state; };
const FEAST: FestPlan = { food: "harvest", music: "minstrels", games: "archery" };

describe("festivals you plan", () => {
  it("every season has one favourite of each part", () => {
    for (const p of FEST_PARTS) expect(Object.values(FEST[p]).map((c) => c.season).sort()).toEqual([...SEASONS].sort());
  });

  it("the plain one is worth what festivals always were, before the season has its say", () => {
    const s = rich(), autumn = T0 + 2 * SEASON_MS + MIN;
    expect(festivalBonus(s, PLAIN_FESTIVAL, autumn)).toBe(FESTIVAL_BONUS);
    const a = analyze(s);
    expect(festivalCost(a)).toEqual({ coins: 100 + 5 * a.residents, bread: 2 * a.residents });
  });

  it("pays for the plan, lifts the mood for two hours, then counts the guests' coins", () => {
    const s = rich(), a = analyze(s), t = T0 + 2 * SEASON_MS + MIN, then = advance(s, t);
    const on = ok(holdFestival(then, t, FEAST));
    expect(on.resources.fruit).toBe(then.resources.fruit - a.residents);
    expect(on.festival!.bonus).toBe(8 + 12 + 7 + 7);
    expect(moodFactors(on, analyze(on), 1, t)).toContainEqual({ label: "Festival", value: 34 });
    expect(holdFestival(on, t, FEAST).ok).toBe(false);
    const almost = advance(on, t + FESTIVAL_MS - 1), over = advance(on, t + FESTIVAL_MS);
    expect(almost.festival).toBeDefined();
    expect(over.festival).toBeUndefined();
    expect(festivalMood(over, t + FESTIVAL_MS)).toBe(0);
    expect(over.lastFestival).toMatchObject({ guests: on.festival!.guests, coins: on.festival!.guests * 4, reputation: 6 });
    expect((over.reputation ?? 0) - (almost.reputation ?? 0)).toBe(6);
    // The same again is enjoyed half as much.
    expect(festMood(over, "food", "harvest", t)).toBe(6);
    // One long absence comes to the same as watching it.
    expect(advance(on, t + 3 * FESTIVAL_MS).lastFestival).toEqual(over.lastFestival);
  });

  it("the square fills over a quarter of an hour and thins out at the end", () => {
    const on = ok(holdFestival(rich(), T0, FEAST));
    const at = (m: number) => festivalCrowd(on, T0 + m * MIN);
    expect(at(0)).toBeCloseTo(0.15);
    expect(at(7.5)).toBeGreaterThan(at(1));
    expect(at(15)).toBe(1);
    expect(at(119)).toBeLessThan(0.5);
    expect(at(121)).toBe(0);
  });

  it("a festival nobody planned still gives the ordinary bonus", () => {
    const s = rich();
    s.festivalUntil = T0 + 1000;
    expect(festivalMood(s, T0)).toBe(FESTIVAL_BONUS);
    expect(festivalCrowd(s, T0)).toBe(0);
  });

  it("no plan pays for itself in coins, and nonsense is refused", () => {
    const s = rich(), a = analyze(s);
    for (const food of Object.keys(FEST.food)) for (const music of Object.keys(FEST.music)) for (const games of Object.keys(FEST.games)) {
      const plan = { food, music, games } as FestPlan;
      expect(festivalGuests(s, a, festivalBonus(s, plan, T0)) * 4).toBeLessThan(festivalCost(a, plan).coins!);
    }
    expect(holdFestival(s, T0, { ...FEAST, food: "toString" as never }).ok).toBe(false);
    expect(holdFestival({ ...s, resources: { ...s.resources, fruit: 0 } }, T0, FEAST)).toEqual({ ok: false, error: "Not enough goods for this festival" });
    expect(suggestFestival({ ...s, resources: { ...s.resources, fruit: 0, ale: 0, fish: 0 } }, a, T0).food).toBe("bread");
  });
});
