import { describe, expect, it } from "vitest";
import { CASES_A_DAY, COURT_LOOKS, DAY_MS, LOOKS_OPEN, MATTERS, caseNow, casesLeft, courtMood, courtWord, factsOf, lookInto, lookName, lookText, newGame, partings, ruleCase, tellOf, truthOf, type GameState, type Result, type Verdict } from "./index";

const NOW = 1_800_000_000_000;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
const town = (seed = 5): GameState => {
  const s = newGame(seed, NOW);
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  for (let i = 0; i < 6; i++) s.buildings.push({ id: 900 + i, type: "house", x: 2 + 3 * i, y: 2, level: 3 } as GameState["buildings"][number]);
  return s;
};

/** Reads like a careful player: matches what is seen against the signs, and judges by the points that differ. */
function judge(c: NonNullable<ReturnType<typeof caseNow>>): Verdict {
  let a = true, b = true;
  for (const i of c.looked) {
    const seen = lookText(c, i), way = factsOf(c)[i].ways.findIndex((w) => w.slice(1).some((x) => x.replaceAll("{a}", c.a.name).replaceAll("{b}", c.b.name) === seen));
    if (c.saysA[i] !== way) a = false;
    if (c.saysB[i] !== way) b = false;
  }
  return a ? "a" : b ? "b" : "both";
}

describe("the mayor's court", () => {
  it("can always be judged rightly by looking where the stories part", () => {
    const seen = new Set<Verdict>(), matters = new Set<number>();
    for (let seed = 1; seed <= 6; seed++) {
      let s = town(seed);
      for (let n = 0; n < 16; n++) {
        const now = NOW + Math.floor(n / CASES_A_DAY) * DAY_MS;
        const c = caseNow(s, now)!, split = partings(c);
        expect(split.length).toBeGreaterThanOrEqual(2);
        expect(split.length).toBeLessThanOrEqual(COURT_LOOKS);
        expect(new Set([c.a, c.b, ...c.friends].map((p) => p.name)).size).toBe(4);
        for (const i of split) s = ok(lookInto(s, i, now));
        const v = judge(s.court!.live!), r = ruleCase(s, v, now);
        seen.add(truthOf(c));
        matters.add(c.matter);
        expect(r.ok && r.ruled!.right).toBe(true);
        s = ok(r);
      }
      expect(s.court!.right).toBe(16);
      expect(courtMood(s)).toBe(4);
    }
    expect(seen.size).toBe(3);
    expect(matters.size).toBe(MATTERS.length);
  });
  it("leaves no blank in what anybody says", () => {
    const s = town();
    for (let n = 0; n < 60; n++) {
      const c = caseNow({ ...s, court: { day: 0, done: 0, heard: n, right: 0, run: 0, last: [], people: [] } }, NOW)!;
      for (const t of [...tellOf(c, "a"), ...tellOf(c, "b"), ...Array.from({ length: LOOKS_OPEN }, (_, i) => lookText(c, i) + lookName(c, i))]) { expect(t).not.toMatch(/[{}]|undefined/); expect(t.length).toBeGreaterThan(8); }
    }
  });
  it("allows three looks and three cases a day, and keeps the same quarrel once begun", () => {
    let s = town();
    const c = caseNow(s, NOW)!;
    for (const i of [0, 3, 4]) s = ok(lookInto(s, i, NOW));
    expect(lookInto(s, 1, NOW).ok).toBe(false);
    expect(caseNow(s, NOW + 5 * DAY_MS)).toMatchObject({ a: c.a, b: c.b, matter: c.matter });
    for (let i = 0; i < 3; i++) s = ok(ruleCase(s, "a", NOW));
    expect(casesLeft(s, NOW)).toBe(0);
    expect(ruleCase(s, "a", NOW).ok).toBe(false);
    expect(caseNow(s, NOW + DAY_MS)).not.toBeNull();
  });
  it("is remembered by both of them", () => {
    const s = town(), c = caseNow(s, NOW)!, wrong: Verdict = truthOf(c) === "a" ? "b" : "a", after = ok(ruleCase(s, wrong, NOW));
    const word = (p: typeof c.a) => courtWord(after, p.key, `${p.name} ${p.surname}`);
    expect(word(c.a)).not.toBeNull();
    expect(word(c.b)).not.toBeNull();
    if (truthOf(c) !== "both") expect(word(c[truthOf(c) as "a" | "b"])!.sour).toBe(true);
    expect(courtWord(after, c.a.key, "Somebody Else")).toBeNull();
  });
});
