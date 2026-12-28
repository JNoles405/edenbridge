import { describe, expect, it } from "vitest";
import { DUEL_TABLES, HABITS, analyze, duelBid, duelCall, duelDice, duelPrize, duelView, newDuel, newGame, settleDuel, thereAre, type Duel, type DuelSeat } from "../game";
import { duelStory } from "./duelstory";
import { memorySocialStore } from "./social";

describe("dice between players", () => {
  it("ends every game with one cup left, and never shows the other's dice before the cups go up", () => {
    let k = 1;
    const roll = () => { k = (k * 48271) % 2147483647; return k / 2147483647; }, wins = [0, 0];
    for (let n = 0; n < 400; n++) {
      let d: Duel = newDuel((n % 2) as DuelSeat, roll), steps = 0;
      while (!d.over) {
        const seat = d.turn, v = duelView(d, seat), was = d.said.at(-1), shown = JSON.stringify({ ...v, last: undefined, mine: undefined });
        expect(v.myTurn).toBe(true);
        expect(duelView(d, (1 - seat) as DuelSeat).myTurn).toBe(false);
        expect(shown).not.toContain("cups");
        expect(v.theirs).toBe(d.cups[1 - seat].length);
        const call = !!was && (was.count >= duelDice(d) || roll() < 0.4), next = call ? duelCall(d, seat, roll) : duelBid(d, seat, (was?.count ?? 0) + 1, 1 + Math.floor(roll() * 6), 3);
        if (typeof next === "string") throw new Error(next);
        if (call) {
          const end = next.last!.end, true_ = thereAre(d.cups, was!.face) >= was!.count;
          expect(end.loser).toBe(true_ ? seat : was!.who);
          expect(duelDice(next)).toBe(next.over ? 0 : duelDice(d) - 1);
          expect(duelView(next, 1).last!.end.loser).toBe(1 - end.loser);
        }
        d = next;
        expect(++steps).toBeLessThan(60);
      }
      wins[d.over.won]++;
    }
    expect(Math.min(...wins)).toBeGreaterThan(130);
  });
  it("keeps to the turn and to the rules of the tavern", () => {
    const d = newDuel(0, () => 0.5);
    expect(duelBid(d, 1, 1, 1)).toBe("It is their turn");
    expect(duelCall(d, 0, () => 0)).toBe("Nobody has said anything yet");
    expect(duelBid(d, 0, 7, 1)).toBe("There are not that many dice");
    const a = duelBid(d, 0, 2, 3, HABITS.length) as Duel;
    expect(a.said[0].habit, "nothing anybody can do").toBeUndefined();
    expect(duelBid(a, 1, 2, 3)).toBe("Say more dice, or as many of a higher face");
    const s = newGame(1, 0), r = settleDuel(s, true, 0);
    expect(r.ok && r.state.resources.coins - s.resources.coins).toBe(duelPrize(analyze(s).townhallLevel, true));
    expect(r.ok && r.state.dice?.friends).toMatchObject({ played: 1, won: 1 });
  });
  it("is played table by table: asked, joined, told whose turn it is, paid once, and taken from whoever stays away", async () => {
    const { out, waits } = await duelStory(memorySocialStore());
    expect(out.slice(0, 10).map((r) => r.ok)).toEqual([false, true, false, true, false, true, false, false, false, false]);
    expect(out[1].tell?.to).toBe("bea");
    expect(waits[0]).toEqual([0, 1]);
    expect(waits[1], "whoever sat down begins").toEqual([0, 1]);
    expect(waits[2], "both have a prize to fetch").toEqual([1, 1]);
    expect(waits[3]).toEqual([0, 0]);
    const paid = out.filter((r) => r.won !== undefined);
    expect(paid.map((r) => r.won).slice(0, 2).sort()).toEqual([false, true]);
    expect(paid.length).toBe(3);
    expect(paid[2].won, "cy stayed away").toBe(false);
    expect(out.filter((r) => r.error?.startsWith("They have 2 days")).length).toBe(1);
    expect(out.filter((r) => r.error?.startsWith(`You have ${DUEL_TABLES} games`)).length).toBe(1);
    expect(out.at(-1)!.tables!.length).toBe(DUEL_TABLES - 1);
    // No reply holds dice that are not the reader's own to see.
    for (const r of out) for (const t of r.tables ?? []) if (t.view) expect(Object.keys(t.view)).not.toContain("cups");
  });
});

it("stops a script that claims prizes for ever", () => {
  let s = newGame(1_800_000_000_000, 7), n = 0;
  for (; n < 40; n++) { const r = settleDuel(s, true, 1_800_000_000_000); if (!r.ok) break; s = r.state; }
  expect(n).toBe(30);
  expect(settleDuel(s, true, 1_800_000_000_000 + 86_400_000).ok).toBe(true);
});
