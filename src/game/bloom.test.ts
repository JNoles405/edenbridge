import { describe, expect, it } from "vitest";
import { CROPS, CROP_IDS, JUDGE_AFTER_MS, SEASON_MS, advance, analyze, bloomNow, enterShow, newGame, placeOfShow, resolveBloom, ribbonMood, seasonAt, seeShow, showNews, tendShow, tendingOf, type GameState } from "./index";

const T0 = 1_760_000_000_000;
function spring(seed = 7): { s: GameState; t: number } {
  const s = structuredClone(newGame(seed, T0));
  s.buildings.find((b) => b.type === "townhall")!.level = 3;
  let t = T0;
  while (seasonAt(s, t).season !== "spring") t = seasonAt(s, t).endsAt;
  return { s: advance(s, t + 1000), t: t + 1000 };
}
const must = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the flower and produce show", () => {
  it("is entered, tended three times and judged an hour into summer", () => {
    const { s: s0, t } = spring();
    expect(showNews(s0, analyze(s0), t)?.stage).toBe("enter");
    expect(enterShow(s0, "honey", t).ok).toBe(false);
    let s = must(enterShow(s0, "rose", t)), now = t;
    expect(enterShow(s, "rose", t).ok).toBe(false);
    expect(tendShow(s, 0, now).ok).toBe(false);
    const signs = new Set<string>();
    for (let i = 0; i < 3; i++) {
      now = s.bloom!.next;
      const x = tendingOf(s, s.bloom!)!;
      signs.add(x.sign);
      expect(x.ways.map((w) => w.w).sort()).toEqual([0, 1, 2]);
      s = must(tendShow(s, 0, now));
    }
    expect(signs.size).toBe(3);
    const judged = seasonAt(s, t).endsAt + JUDGE_AFTER_MS, coins = advance(s, judged - 1);
    expect(coins.bloom!.result).toBeUndefined();
    s = advance(s, judged + 1);
    expect(s.bloom!.result).toHaveLength(4);
    expect(placeOfShow(s.bloom!)).toBe(0);
    expect(ribbonMood(s, judged + 1)).toBe(2);
    expect(showNews(s, analyze(s), judged + 1)?.stage).toBe("result");
    s = must(seeShow(s, judged + 2));
    expect(showNews(s, analyze(s), judged + 2)).toBe(null);
    // A year on the ribbon comes down, and the show is open again.
    const next = s.bloom!.season + SEASON_MS * 4 + 1;
    expect(bloomNow(s, next)).toBe(null);
    expect(ribbonMood(s, next)).toBe(0);
    s = advance(s, next);
    expect(showNews(s, analyze(s), next)?.stage).toBe("enter");
  });
  it("is won by care, not by luck", () => {
    const wins = [0, 0, 0];
    for (let seed = 1; seed <= 300; seed++) [[0, 0, 0], [1, 1, 1], [2, 2, 2]].forEach((care, i) => {
      const s = structuredClone(newGame(seed, T0));
      s.bloom = { season: T0, crop: "rose", care, next: 0 };
      resolveBloom(s, T0 + SEASON_MS + JUDGE_AFTER_MS);
      if (placeOfShow(s.bloom) === 0) wins[i]++;
    });
    expect(wins[0]).toBe(300);
    expect(wins[1]).toBeGreaterThan(30);
    expect(wins[1]).toBeLessThan(180);
    expect(wins[2]).toBe(0);
  });
  it("has enough signs for a show without saying the same thing twice", () => {
    for (const c of CROP_IDS) { expect(CROPS[c].tends.length).toBeGreaterThan(3); for (const x of CROPS[c].tends) expect(new Set(x.ways).size).toBe(3); }
  });
});
