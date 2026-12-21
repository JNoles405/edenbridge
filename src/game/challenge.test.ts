import { describe, expect, it } from "vitest";
import { CHALLENGE_PURSE, WEEK_MS, advance, challengeCurrent, challengeProgress, challengeTime, newChallengeTown, newGame, openChapter, weeklyChallenge } from "./index";

const T0 = Date.UTC(2026, 11, 21, 12);

describe("weekly challenge town", () => {
  it("is the same map and goal for everyone all week, and changes next week", () => {
    const a = weeklyChallenge(T0), b = weeklyChallenge(T0 + 2 * 24 * 3_600_000);
    expect(b).toEqual(a);
    const weeks = [0, 1, 2, 3, 4, 5].map((k) => weeklyChallenge(T0 + k * WEEK_MS));
    expect(new Set(weeks.map((w) => w.seed)).size).toBe(6);
    expect(new Set(weeks.map((w) => w.goal)).size).toBeGreaterThan(1);
  });

  it("starts with the purse, no guided goals or story, and is marked as a challenge", () => {
    const s = newChallengeTown(T0), plain = newGame(weeklyChallenge(T0).seed, T0, { island: weeklyChallenge(T0).island });
    expect(s.resources.coins - plain.resources.coins).toBe(CHALLENGE_PURSE.coins);
    expect(s.challenge?.week).toBe(weeklyChallenge(T0).week);
    expect(s.seed).toBe(weeklyChallenge(T0).seed);
    expect(openChapter(s)).toBeNull();
    expect(challengeCurrent(s, T0)).toBe(true);
    expect(challengeCurrent(s, T0 + WEEK_MS)).toBe(false);
    expect(challengeCurrent(newGame(1, T0), T0)).toBe(false);
  });

  it("records the time the goal is first met, once", () => {
    const s = newChallengeTown(T0);
    s.challenge = { ...s.challenge!, goal: "coins" };
    expect(challengeTime(advance(s, T0 + 1000))).toBeNull();
    s.resources.coins = 9000;
    const done = advance(s, T0 + 60_000);
    expect(challengeProgress(done)).toEqual([8000, 8000]);
    expect(challengeTime(done)).toBe(60_000);
    done.resources.coins = 0;
    expect(challengeTime(advance(done, T0 + 120_000))).toBe(60_000);
  });
});

describe("challenge town honours", () => {
  it("earns no achievements", () => {
    const s = newChallengeTown(T0);
    expect(advance(s, T0 + 5000).achievements ?? []).toEqual([]);
  });
});
