import { describe, expect, it } from "vitest";
import {
  BOUNTIES, BOUNTY_TERMS, KITS, ODDS_MOST, PERK_RANKS, STEWARD_MAX, TROPHIES, TROPHY_IDS, TROPHY_MOOD, WAGER_REPUTATION, advance, analyze, answerWager, bountyOdds, bountyOn, bountyPay, dayOf, hasTrophy, hearBounty, inbox, moodFactors, newGame,
  payMult, perkOffers, perkRank, perksToPick, pickPerk, questLog, questsWaiting, seasonAt, stewardLevel, stewardXp, storageMult, storyPerks, takeBounty, trophiesOf, trophyMood, wagerEnds, wagerProgress, xpForNext, type GameState,
} from "./index";

const T0 = 1_700_000_000_000, MIN = 60_000, DAY = 86_400_000;
const town = (hall = 6): GameState => {
  const s = structuredClone(newGame(T0, 7));
  s.buildings.find((b) => b.type === "townhall")!.level = hall;
  s.resources.coins = 50_000;
  const n = structuredClone(advance(s, T0 + 1000));
  n.resources.bread = n.resources.planks = 500; // more than a new town can store
  return n;
};
const ok = (r: ReturnType<typeof takeBounty>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the quest log", () => {
  it("lists every kind of quest once, each with its steps and what it pays", () => {
    const s = town(), log = questLog(s);
    expect(new Set(log.map((q) => q.id)).size).toBe(log.length);
    for (const g of ["story", "rival", "asked", "work", "week"]) expect(log.some((q) => q.group === g), g).toBe(true);
    for (const q of log) {
      expect(q.title && q.line, q.id).toBeTruthy();
      expect(Object.keys(q.pays).length > 0 || !!q.also || !!q.reputation, `${q.id} pays`).toBe(true);
      if (!q.ready && !q.open) expect(q.steps.some((x) => !x.done), `${q.id} has something left to do`).toBe(true);
    }
  });
  it("is empty in a challenge town", () => {
    const s = town();
    s.challenge = { week: 1 } as GameState["challenge"];
    expect(questLog(s)).toEqual([]);
    expect(questsWaiting(s, [], T0)).toBe(0);
  });
  it("keeps a story out of the notices until it can go on", () => {
    const s = town(6), log = questLog(s), story = log.find((q) => q.id.startsWith("story"))!, shown = inbox(s, analyze(s), [], s.time).some((i) => i.id === "story");
    expect(shown).toBe(story.ready || !!story.open);
  });
});

describe("the steward", () => {
  it("learns from what the town has done, and offers three perks a level", () => {
    const s = town(1);
    s.steward = undefined;
    expect(stewardLevel({ ...s, buildings: [] }).level).toBe(1);
    s.filled = 40;
    expect(stewardXp(s)).toBeGreaterThanOrEqual(400);
    const { level } = stewardLevel(s);
    expect(perksToPick(s)).toBe(level - 1);
    expect(perkOffers(s)).toHaveLength(3);
    const p = perkOffers(s)[0], n = ok(pickPerk(s, p, s.time));
    expect(perkRank(n, p)).toBe(1);
    expect(perksToPick(n)).toBe(level - 2);
    expect(s.steward).toBeUndefined();
    expect(pickPerk(town(1), p, T0 + 1000).ok).toBe(false);
  });
  it("can be taught to the top, and never past a perk's last rank", () => {
    let s = town(1);
    s.filled = 1e5;
    expect(stewardLevel(s)).toEqual({ level: STEWARD_MAX, into: 0, need: 0 });
    while (perksToPick(s) > 0) { const o = perkOffers(s); expect(o.length).toBeGreaterThan(0); s = ok(pickPerk(s, o[0], s.time)); }
    expect(s.steward).toHaveLength(STEWARD_MAX - 1);
    for (const p of s.steward!) expect(perkRank(s, p)).toBeLessThanOrEqual(PERK_RANKS);
  });
  it("puts its perks to work", () => {
    const s = town(), before = { pay: payMult(s), room: storageMult(s), tax: analyze(s).storage };
    s.steward = ["bargain", "cellars", "cellars", "fields", "door", "watch"];
    expect(payMult(s)).toBeCloseTo(before.pay * 1.02);
    expect(storageMult(s)).toBeCloseTo(before.room * 1.08);
    expect(analyze(s).storage).toBeGreaterThan(before.tax);
    expect(storyPerks(s).some((p) => p.kind === "output" && p.mult === 1.03)).toBe(true);
    expect(storyPerks(s).some((p) => p.kind === "defence" && p.perLevel === 5)).toBe(true);
    expect(moodFactors(s, analyze(s), 1, s.time).find((f) => f.label.includes("steward"))?.value).toBe(1);
  });
  it("asks more for each level", () => { for (let i = 2; i < STEWARD_MAX; i++) expect(xpForNext(i)).toBeGreaterThan(xpForNext(i - 1)); });
});

describe("bounties", () => {
  it("offers a job of each grade, and none comes back before the rest have been", () => {
    const s = town(), d = dayOf(s.time);
    BOUNTIES.forEach((of, g) => expect(new Set(of.map((_, i) => bountyOn(s, d + i, g).title)).size).toBe(of.length));
    for (const b of BOUNTIES.flat()) if (b.trophy) expect(TROPHIES[b.trophy].how).toContain(b.title);
  });
  it("takes what is sent, comes back, and pays or does not", () => {
    const s = town(), out = ok(takeBounty(s, 1, ["food", "rope"], s.time)), b = out.bounties!.out!;
    expect(out.resources.bread).toBeLessThan(s.resources.bread);
    expect(b.odds).toBeCloseTo(BOUNTY_TERMS[1].odds + 0.2);
    expect(takeBounty(out, 0, [], s.time).ok).toBe(false);
    expect(hearBounty(out, s.time + MIN).ok).toBe(false);
    const r = hearBounty(out, b.back), end = ok(r);
    expect(end.bounties!.out).toBeUndefined();
    expect(r.tale!.won ? end.bounties!.won[1] : end.bounties!.lost).toBe(1);
    expect(takeBounty(end, 1, [], end.time).ok, "each once a day").toBe(false);
    expect(takeBounty(end, 0, [], end.time).ok).toBe(true);
  });
  it("comes out as often as it says", () => {
    const s = town();
    for (const g of [0, 1, 2]) {
      let won = 0;
      for (let n = 0; n < 600; n++) {
        const t = structuredClone(s);
        t.bounties = { seq: n, day: 0, taken: [], out: { day: 5, grade: g, n, from: 0, back: 0, odds: BOUNTY_TERMS[g].odds, coins: 10 }, won: [0, 0, 0], lost: 0, trophies: [] };
        if (hearBounty(t, t.time).tale!.won) won++;
      }
      expect(Math.abs(won / 600 - BOUNTY_TERMS[g].odds)).toBeLessThan(0.07);
    }
  });
  it("is never certain, and pays more for the harder ones on the average", () => {
    const s = town();
    s.steward = ["company", "company", "company"];
    expect(bountyOdds(s, 0, KITS)).toBe(ODDS_MOST);
    const worth = [0, 1, 2].map((g) => bountyPay(g, 5).coins * BOUNTY_TERMS[g].odds);
    expect(worth[1]).toBeGreaterThan(worth[0]);
    expect(worth[2]).toBeGreaterThan(worth[1]);
  });
  it("needs soldiers for a guard", () => { expect(takeBounty(town(), 2, ["guards"], T0 + 1000).ok).toBe(false); });
});

describe("the trophy hall", () => {
  it("hangs what was won, and lifts the mood only while it stands", () => {
    const s = town();
    expect(trophiesOf(s)).toEqual([]);
    s.bounties = { seq: 1, day: 0, taken: [], won: [0, 1, 0], lost: 0, trophies: ["pike"] };
    s.racing = { year: 0, preps: [], runs: 1, wins: 1 } as unknown as GameState["racing"];
    expect(trophiesOf(s)).toEqual(["pike", "cup"]);
    expect(trophyMood(s)).toBe(0);
    s.buildings.push({ id: 900, type: "trophyhall", x: 0, y: 0, level: 1 } as GameState["buildings"][number]);
    expect(trophyMood(s)).toBe(2 * TROPHY_MOOD);
  });
  it("has a way to win every one", () => {
    const given = BOUNTIES.flat().map((b) => b.trophy).filter(Boolean);
    expect(TROPHY_IDS.filter((id) => !given.includes(id))).toEqual(["cup", "banner", "shield", "purse"]);
  });
});

describe("the wager", () => {
  it("comes once a season, and can be turned down for nothing", () => {
    const s = town();
    expect(s.wager?.state).toBe("offered");
    const no = ok(answerWager(s, false, s.time));
    expect(no.resources.coins).toBe(s.resources.coins);
    expect(advance(no, s.time + 5 * MIN).wager!.state).toBe("refused");
    const next = seasonAt(s, s.time).endsAt + MIN, again = advance(no, next);
    expect(again.wager!.state).toBe("offered");
    expect(again.wager!.kind).not.toBe(s.wager!.kind);
  });
  it("gives at least an hour and a quarter", () => {
    const s = town(), z = seasonAt(s, s.time);
    for (const left of [1, 30, 74, 76, 110]) expect(wagerEnds(s, z.endsAt - left * MIN) - (z.endsAt - left * MIN)).toBeGreaterThanOrEqual(75 * MIN);
  });
  it("is won the moment it is done", () => {
    const s = town();
    s.wager = { ...s.wager!, kind: "orders", add: 4 };
    const on = ok(answerWager(s, true, s.time));
    expect(wagerProgress(on, analyze(on), on.wager!)).toEqual([0, 4]);
    on.filled = (on.filled ?? 0) + 4;
    const end = advance(on, s.time + 1000);
    expect(end.wager!.state).toBe("won");
    expect(end.resources.coins).toBeGreaterThanOrEqual(on.resources.coins + s.wager.stake);
    expect((end.reputation ?? 0) - (on.reputation ?? 0)).toBe(WAGER_REPUTATION);
    expect(hasTrophy(end, "purse")).toBe(true);
    const later = advance(end, end.time + DAY);
    expect(later.wager!.state, "the letter waits to be read").toBe("won");
    expect(ok(answerWager(later, true, later.time)).wager!.read).toBe(true);
    expect(advance(ok(answerWager(later, true, later.time)), later.time + 3 * 60 * MIN).wager!.state).toBe("offered");
  });
  it("costs the stake when time runs out, and never more than there is", () => {
    const s = town();
    s.wager = { ...s.wager!, kind: "orders", add: 4 };
    const on = ok(answerWager(s, true, s.time));
    on.resources.coins = 5; on.buildings = on.buildings.filter((b) => b.type === "townhall");
    const end = advance(on, on.wager!.until + 1);
    expect(end.wager!.state).toBe("lost");
    expect(end.resources.coins).toBeGreaterThanOrEqual(0);
    s.resources.coins = 10;
    expect(answerWager(s, true, s.time).ok, "the stake must be covered").toBe(false);
  });
});
