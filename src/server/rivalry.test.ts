import { describe, expect, it } from "vitest";
import { AUCTION_MS, DAY_MS, MAX_OPEN_LOTS, RELIEF_MAX, WAR_PRIZES, WEEK_MS, analyze, auctionReturns, distress, newGame, nextBid, placeBid, putUpLot, receiveRelief, sendRelief, warPrize, weekOf, type GameState } from "../game";
import { memoryStore } from "./cities";
import { memorySocialStore, socialAction, updateProfile, type StoredLot } from "./social";

const T0 = Date.UTC(2026, 0, 5, 12);

async function world(n: number) {
  const store = memorySocialStore(), cities = memoryStore();
  for (let i = 1; i <= n; i++) {
    const s = newGame(i, T0);
    await cities.put(`u${i}`, s, 0, T0);
    await updateProfile(store, `u${i}`, s, `Town ${i}`, T0 + i);
  }
  return { store, act: (owner: string, body: Record<string, unknown>, now = T0 + 1000) => socialAction(store, cities, owner, body, now) };
}

describe("guild wars", () => {
  it("ranks guilds by the week's gifts and pays last week's top three once, to givers only", async () => {
    const { act } = await world(5);
    // Four guilds; u5 joins the winners after the week without giving.
    for (const [i, name] of [[1, "Alpha"], [2, "Bravo"], [3, "Charlie"], [4, "Delta"]] as const) expect((await act(`u${i}`, { action: "createGuild", name, tag: name.slice(0, 3).toUpperCase() })).ok).toBe(true);
    for (const [i, amount] of [[1, 300], [2, 200], [3, 100], [4, 50]] as const) expect((await act(`u${i}`, { action: "contribute", good: "stone", amount })).ok).toBe(true);
    const war = await act("u1", { action: "war" });
    expect(war.ok && (war.standings as { name: string }[]).map((x) => x.name)).toEqual(["Alpha", "Bravo", "Charlie", "Delta"]);
    expect((await act("u5", { action: "joinGuild", id: 1 })).ok).toBe(true);

    const next = T0 + WEEK_MS;
    expect(await act("u1", { action: "claimWar" }, next)).toMatchObject({ ok: true, place: 1, week: weekOf(T0) });
    expect(await act("u1", { action: "claimWar" }, next)).toMatchObject({ ok: true, place: 0 });
    expect(await act("u3", { action: "claimWar" }, next)).toMatchObject({ place: 3 });
    expect(await act("u4", { action: "claimWar" }, next)).toMatchObject({ place: 0 });
    expect(await act("u5", { action: "claimWar" }, next)).toMatchObject({ place: 0 });
  });

  it("a prize adds coins by Town Hall level and reputation, once a week", () => {
    const s = newGame(1, T0), th = analyze(s).townhallLevel;
    const r = warPrize(s, 1, 10, T0);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.resources.coins - s.resources.coins).toBeCloseTo(WAR_PRIZES[0].coins * th, 0);
    expect((r.state.reputation ?? 0) - (s.reputation ?? 0)).toBe(WAR_PRIZES[0].reputation);
    expect(warPrize(r.state, 1, 10, T0).ok).toBe(false);
    expect(warPrize(s, 4, 10, T0).ok).toBe(false);
  });
});

describe("the auction house", () => {
  it("takes bids that beat the last by 5%, returns beaten bids, and settles both sides when it ends", async () => {
    const { act } = await world(3);
    const posted = await act("u1", { action: "postLot", good: "wood", amount: 100, minBid: 50 });
    expect(posted.ok).toBe(true);
    const lot = (posted as unknown as { lot: StoredLot }).lot;
    expect((await act("u1", { action: "bid", id: lot.id, amount: 60 })).ok).toBe(false); // own lot
    expect((await act("u2", { action: "bid", id: lot.id, amount: 40 })).ok).toBe(false); // under the start
    expect((await act("u2", { action: "bid", id: lot.id, amount: 100 })).ok).toBe(true);
    expect(nextBid({ minBid: 50, highBid: 100 })).toBe(105);
    expect((await act("u3", { action: "bid", id: lot.id, amount: 104 })).ok).toBe(false);
    expect((await act("u3", { action: "bid", id: lot.id, amount: 105 })).ok).toBe(true);

    // While it runs, the beaten bid is already owed back; nothing else.
    expect(await act("u2", { action: "settleAuctions" })).toMatchObject({ won: [], refunds: 100 });
    const end = T0 + 1000 + AUCTION_MS;
    expect((await act("u2", { action: "bid", id: lot.id, amount: 200 }, end)).ok).toBe(false);
    const buyer = await act("u3", { action: "settleAuctions" }, end);
    expect(buyer.ok && (buyer.won as StoredLot[]).map((l) => l.amount)).toEqual([100]);
    const seller = await act("u1", { action: "settleAuctions" }, end);
    expect(seller.ok && (seller.sold as StoredLot[]).map((l) => l.highBid)).toEqual([105]);
    // Settled once only.
    expect(await act("u3", { action: "settleAuctions" }, end)).toMatchObject({ won: [], refunds: 0 });
    expect(await act("u1", { action: "settleAuctions" }, end)).toMatchObject({ sold: [], unsold: [] });
  });

  it("returns an unbid lot to its seller, and limits open lots", async () => {
    const { act } = await world(1);
    for (let i = 0; i < MAX_OPEN_LOTS; i++) expect((await act("u1", { action: "postLot", good: "stone", amount: 10, minBid: 5 })).ok).toBe(true);
    expect((await act("u1", { action: "postLot", good: "stone", amount: 10, minBid: 5 })).ok).toBe(false);
    expect((await act("u1", { action: "postLot", good: "coins", amount: 10, minBid: 5 })).ok).toBe(false);
    const r = await act("u1", { action: "settleAuctions" }, T0 + 1000 + AUCTION_MS);
    expect(r.ok && (r.unsold as StoredLot[]).length).toBe(MAX_OPEN_LOTS);
  });

  it("game side: goods and coins leave when listed or bid, and come back on settling", () => {
    const s = newGame(1, T0);
    const up = putUpLot(s, { good: "wood", amount: 50, minBid: 10 }, T0);
    expect(up.ok && up.state.resources.wood).toBeCloseTo(s.resources.wood - 50, 0);
    expect(putUpLot(s, { good: "wood", amount: 1e6, minBid: 10 }, T0).ok).toBe(false);
    const lot = { id: 1, seller: "x", good: "wood" as const, amount: 50, minBid: 10, endsAt: T0 + AUCTION_MS, highBid: 0, highBidder: null };
    const bid = placeBid(s, lot, 20, T0);
    expect(bid.ok && s.resources.coins - bid.state.resources.coins).toBeCloseTo(20, 0);
    expect(placeBid(s, lot, 5, T0).ok).toBe(false);
    expect(placeBid(s, { ...lot, endsAt: T0 }, 20, T0).ok).toBe(false);
    const back = auctionReturns(s, { won: [{ good: "stone", amount: 30 }], sold: [{ highBid: 70 }], unsold: [], refunds: 25 }, T0);
    expect(back.ok).toBe(true);
    if (back.ok) {
      expect(back.state.resources.stone - s.resources.stone).toBeCloseTo(30, 0);
      expect(back.state.resources.coins - s.resources.coins).toBeCloseTo(95, 0);
    }
    expect(auctionReturns(s, { won: [], sold: [], unsold: [], refunds: 0 }, T0).ok).toBe(false);
  });
});

describe("disaster relief", () => {
  it("only a town that called for help can be relieved, once a day per sender, and it collects once", async () => {
    const { act } = await world(3);
    expect((await act("u2", { action: "relieve", owner: "u1", good: "wood", amount: 50 })).ok).toBe(false);
    expect((await act("u1", { action: "plea", kind: "fire" })).ok).toBe(true);
    expect((await act("u1", { action: "plea", kind: "fire" })).ok).toBe(false);
    const list = await act("u2", { action: "pleas" });
    expect(list.ok && (list.pleas as { owner: string; name: string }[]).map((p) => p.name)).toEqual(["Town 1"]);
    expect((await act("u2", { action: "relieve", owner: "u1", good: "wood", amount: RELIEF_MAX + 1 })).ok).toBe(false);
    expect((await act("u2", { action: "relieve", owner: "u1", good: "wood", amount: 50 })).ok).toBe(true);
    expect((await act("u2", { action: "relieve", owner: "u1", good: "stone", amount: 50 })).ok).toBe(false);
    expect((await act("u3", { action: "relieve", owner: "u1", good: "stone", amount: 40 })).ok).toBe(true);
    const got = await act("u1", { action: "claimRelief" });
    expect(got.ok && (got.relief as { senderName: string; amount: number }[]).map((r) => `${r.senderName}:${r.amount}`)).toEqual(["Town 2:50", "Town 3:40"]);
    expect(await act("u1", { action: "claimRelief" })).toMatchObject({ relief: [] });
    // The plea lapses after a day.
    expect(await act("u2", { action: "pleas" }, T0 + 1000 + DAY_MS + 1)).toMatchObject({ pleas: [] });
  });

  it("game side: distress is a fire, a flood or a lost raid; relief moves goods and thanks the sender", () => {
    const s = newGame(1, T0);
    expect(distress(s, T0)).toBeNull();
    const burning: GameState = structuredClone(s);
    burning.buildings[1].fire = { startedAt: T0, endsAt: T0 + 60_000 } as never;
    expect(distress(burning, T0)?.kind).toBe("fire");
    const raided: GameState = structuredClone(s);
    raided.lastRaid = { at: T0, strength: 10, defence: 0, held: false };
    expect(distress(raided, T0 + 1000)?.kind).toBe("raid");
    expect(distress(raided, T0 + DAY_MS + 1)).toBeNull();

    const sent = sendRelief(s, "wood", 40, "Town 2", T0);
    expect(sent.ok).toBe(true);
    if (sent.ok) {
      expect(s.resources.wood - sent.state.resources.wood).toBeCloseTo(40, 0);
      expect((sent.state.reputation ?? 0) - (s.reputation ?? 0)).toBe(1);
    }
    expect(sendRelief(s, "wood", RELIEF_MAX + 1, "Town 2", T0).ok).toBe(false);
    const got = receiveRelief(s, [{ id: 1, sender: "u2", senderName: "Town 2", good: "stone", amount: 30 }], T0);
    expect(got.ok && got.state.resources.stone - s.resources.stone).toBeCloseTo(30, 0);
  });
});
