import { describe, expect, it } from "vitest";
import { DAY_MS, GIFT_MAX, GUILD_PROJECT_GOAL, HELP_COINS, HELPS_PER_DAY, analyze, giveGoods, projectValue, receiveGifts, type PlayerGift, collectSales, guildTaxMult, newGame, postOffer, receiveHelp, refundOffer, takeOffer, type MarketOffer, type Postcard } from "../game";
import { memoryStore } from "./cities";
import { memorySocialStore, socialAction, updateProfile } from "./social";

const T0 = Date.UTC(2026, 0, 1);

async function world(n: number) {
  const store = memorySocialStore(), cities = memoryStore();
  for (let i = 1; i <= n; i++) {
    const s = newGame(i, T0);
    await cities.put(`u${i}`, s, 0, T0);
    await updateProfile(store, `u${i}`, s, `Town ${i}`, T0 + i);
  }
  return { store, cities, act: (owner: string, body: Record<string, unknown>, now = T0 + 1000) => socialAction(store, cities, owner, body, now) };
}

describe("social: server rules", () => {
  it("lists other towns and shows a visit without the stores", async () => {
    const { act } = await world(3);
    const r = await act("u1", { action: "towns" });
    expect(r.ok && (r.towns as { owner: string }[]).map((t) => t.owner)).toEqual(["u3", "u2"]);
    const v = await act("u1", { action: "visit", owner: "u2" });
    expect(v.ok).toBe(true);
    if (v.ok) {
      const town = v.town as Postcard & { name: string };
      expect(town.name).toBe("Town 2");
      expect(town.buildings.length).toBeGreaterThan(0);
      expect("resources" in town).toBe(false);
    }
    expect((await act("u1", { action: "visit", owner: "nobody" })).ok).toBe(false);
  });

  it("counts a help once per town per day, within the daily limits", async () => {
    const { act } = await world(HELPS_PER_DAY + 3);
    expect((await act("u1", { action: "help", owner: "u1" })).ok).toBe(false);
    expect((await act("u1", { action: "help", owner: "u2" })).ok).toBe(true);
    expect(await act("u1", { action: "help", owner: "u2" })).toEqual({ ok: false, error: "You already helped that town today" });
    for (let i = 3; i <= HELPS_PER_DAY + 1; i++) expect((await act("u1", { action: "help", owner: `u${i}` })).ok).toBe(true);
    expect((await act("u1", { action: "help", owner: `u${HELPS_PER_DAY + 2}` })).ok).toBe(false);
    // The next day the helper may help again.
    expect((await act("u1", { action: "help", owner: "u2" }, T0 + 86_400_000 + 1000)).ok).toBe(true);
    const claim = await act("u2", { action: "claimHelps" });
    expect(claim.ok && claim.helpers).toBe(2);
    const again = await act("u2", { action: "claimHelps" });
    expect(again.ok && again.helpers).toBe(0);
  });

  it("guilds: create, join, refuse duplicates and a second guild", async () => {
    const { act } = await world(3);
    expect((await act("u1", { action: "createGuild", name: "Ab", tag: "AB" })).ok).toBe(false);
    const g = await act("u1", { action: "createGuild", name: "River Folk", tag: "rf" });
    expect(g.ok && g.guild).toEqual({ id: 1, name: "River Folk", tag: "RF", members: 1 });
    expect((await act("u2", { action: "createGuild", name: "river folk", tag: "XX" })).ok).toBe(false);
    const j = await act("u2", { action: "joinGuild", id: 1 });
    expect(j.ok && (j.guild as { members: number }).members).toBe(2);
    expect((await act("u2", { action: "createGuild", name: "Other", tag: "OT" })).ok).toBe(false);
    expect((await act("u2", { action: "leaveGuild" })).ok).toBe(true);
    const mine = await act("u1", { action: "myGuild" });
    expect(mine.ok && (mine.guild as { members: number }).members).toBe(1);
  });

  it("market: an offer is taken by one buyer only, and settled once", async () => {
    const { act } = await world(3);
    expect((await act("u1", { action: "postOffer", give: "coins", giveAmount: 5, want: "wood", wantAmount: 5 })).ok).toBe(false);
    const p = await act("u1", { action: "postOffer", give: "wood", giveAmount: 100, want: "stone", wantAmount: 80 });
    expect(p.ok).toBe(true);
    const list = await act("u2", { action: "offers" });
    expect(list.ok && (list.offers as unknown[]).length).toBe(1);
    expect((await act("u1", { action: "takeOffer", id: 1 })).ok).toBe(false); // not your own
    expect((await act("u2", { action: "takeOffer", id: 1 })).ok).toBe(true);
    expect((await act("u3", { action: "takeOffer", id: 1 })).ok).toBe(false);
    expect((await act("u1", { action: "cancelOffer", id: 1 })).ok).toBe(false);
    const s = await act("u1", { action: "settle" });
    expect(s.ok && (s.sold as unknown[]).length).toBe(1);
    const s2 = await act("u1", { action: "settle" });
    expect(s2.ok && (s2.sold as unknown[]).length).toBe(0);
  });

  it("invites: one per new player, rewarded once", async () => {
    const { act, store } = await world(3);
    expect((await act("u2", { action: "acceptInvite", inviter: "u1" })).ok).toBe(true);
    expect((await act("u2", { action: "acceptInvite", inviter: "u3" })).ok).toBe(false);
    expect((await act("u3", { action: "acceptInvite", inviter: "u3" })).ok).toBe(false);
    const r = await act("u1", { action: "claimInvites" });
    expect(r.ok && r.friends).toEqual([]); // not until the friend's town has taken root
    const s = newGame(2, T0);
    s.buildings.find((b) => b.type === "townhall")!.level = 2;
    await updateProfile(store, "u2", s, "Town 2", T0 + 50);
    const w = await act("u1", { action: "waiting" });
    expect(w.ok && w.parcels).toBe(1);
    const r1 = await act("u1", { action: "claimInvites" });
    expect(r1.ok && r1.friends).toEqual(["Town 2"]);
    const r2 = await act("u1", { action: "claimInvites" });
    expect(r2.ok && r2.friends).toEqual([]);
    const list = await act("u1", { action: "invites" });
    expect(list.ok && list.invites).toEqual([{ owner: "u2", name: "Town 2", townhall: 2, thanked: true }]);
    // A town that is not new is introduced, and nobody is paid.
    await act("u1", { action: "createGuild", name: "River Folk", tag: "RF" });
    await updateProfile(store, "u3", s, "Town 3", T0 + 60);
    expect(await act("u3", { action: "acceptInvite", inviter: "u1" })).toEqual({ ok: true, name: "Town 1", gift: false, guild: { id: 1, name: "River Folk", tag: "RF" } });
    const r3 = await act("u1", { action: "claimInvites" });
    expect(r3.ok && r3.friends).toEqual([]);
    expect((await act("u1", { action: "nonsense" })).ok).toBe(false);
  });
});

describe("social: what it does to a city", () => {
  const offer: MarketOffer = { id: 1, seller: "u1", give: "wood", giveAmount: 100, want: "stone", wantAmount: 80 };

  it("posting holds the goods; withdrawing gives them back; a sale pays", () => {
    const s = newGame(1, T0);
    const posted = postOffer(s, offer, T0);
    expect(posted.ok).toBe(true);
    if (!posted.ok) return;
    expect(posted.state.resources.wood).toBeCloseTo(s.resources.wood - 100, 0);
    expect(s.resources.wood).toBe(newGame(1, T0).resources.wood); // input untouched
    const back = refundOffer(posted.state, offer, T0);
    expect(back.ok && back.state.resources.wood).toBeCloseTo(s.resources.wood, 0);
    const paid = collectSales(posted.state, [offer], T0);
    expect(paid.ok && paid.state.resources.stone).toBeCloseTo(s.resources.stone + 80, 0);
    expect(postOffer(s, { ...offer, giveAmount: 1_000 }, T0).ok).toBe(false);
  });

  it("taking an offer pays and receives; help pays out", () => {
    const s = newGame(1, T0);
    const t = takeOffer(s, offer, T0);
    expect(t.ok && t.state.resources.stone).toBeCloseTo(s.resources.stone - 80, 0);
    expect(t.ok && t.state.resources.wood).toBeCloseTo(s.resources.wood + 100, 0);
    const h = receiveHelp(s, 3, T0);
    expect(h.ok && h.state.resources.coins).toBeCloseTo(s.resources.coins + 3 * HELP_COINS * analyze(s).townhallLevel, 0);
  });

  it("a guild raises taxes a little per member, capped", () => {
    const s = newGame(1, T0);
    expect(guildTaxMult(s)).toBe(1);
    expect(guildTaxMult({ ...s, guild: { id: 1, name: "x", tag: "X", members: 6 } })).toBeCloseTo(1.1);
    expect(guildTaxMult({ ...s, guild: { id: 1, name: "x", tag: "X", members: 99 } })).toBeCloseTo(1.2);
  });
});

describe("social: ranks, gifts and guild projects", () => {
  it("ranks towns by residents", async () => {
    const { store, act } = await world(3);
    const p = (await store.profile("u2"))!;
    await store.putProfile({ ...p, residents: 999 });
    const r = await act("u1", { action: "leaderboard" });
    expect(r.ok && (r.top as { owner: string; rank: number }[])[0]).toMatchObject({ owner: "u2", rank: 1 });
  });

  it("sends one gift a day, refuses coins and big gifts, and delivers each gift once", async () => {
    const { act } = await world(2);
    expect(await act("u1", { action: "gift", owner: "u1", good: "bread", amount: 10 })).toMatchObject({ ok: false });
    expect(await act("u1", { action: "gift", owner: "u2", good: "coins", amount: 10 })).toEqual({ ok: false, error: "Unknown goods" });
    expect(await act("u1", { action: "gift", owner: "u2", good: "bread", amount: GIFT_MAX + 1 })).toMatchObject({ ok: false });
    expect(await act("u1", { action: "gift", owner: "u2", good: "bread", amount: 40 })).toEqual({ ok: true });
    expect(await act("u1", { action: "gift", owner: "u2", good: "wood", amount: 40 })).toEqual({ ok: false, error: "You have sent today's gift already" });
    expect(await act("u1", { action: "gift", owner: "u2", good: "wood", amount: 40 }, T0 + DAY_MS + 1)).toEqual({ ok: true });
    const got = await act("u2", { action: "claimGifts" });
    expect(got.ok && (got.gifts as PlayerGift[]).map((g) => [g.good, g.amount, g.senderName])).toEqual([["bread", 40, "Town 1"], ["wood", 40, "Town 1"]]);
    const again = await act("u2", { action: "claimGifts" });
    expect(again.ok && again.gifts).toEqual([]);
    // In the cities: the sender's goods leave, the receiver's arrive.
    const s1 = newGame(1, T0), s2 = newGame(2, T0);
    const sent = giveGoods(s1, "bread", 40, "Town 2", T0, GIFT_MAX);
    expect(sent.ok && sent.state.resources.bread).toBeCloseTo(s1.resources.bread - 40, 5);
    expect(giveGoods(s1, "bread", 1e6, "Town 2", T0, GIFT_MAX).ok).toBe(false);
    const recv = receiveGifts(s2, (got.ok ? got.gifts : []) as PlayerGift[], T0);
    expect(recv.ok && recv.state.resources.wood).toBeGreaterThan(s2.resources.wood);
  });

  it("fills the guild project at trade value and levels the guild up, which raises taxes", async () => {
    const { act } = await world(2);
    expect(await act("u1", { action: "contribute", good: "wood", amount: 10 })).toEqual({ ok: false, error: "Join a guild first" });
    const made = await act("u1", { action: "createGuild", name: "Oakmen", tag: "OAK" });
    expect(made.ok).toBe(true);
    const need = Math.ceil(GUILD_PROJECT_GOAL / projectValue("tools", 1));
    const r = await act("u1", { action: "contribute", good: "tools", amount: need + 1 });
    expect(r.ok && r.guild).toMatchObject({ level: 1 });
    const g = r.ok ? (r.guild as { progress: number }) : { progress: -1 };
    expect(g.progress).toBe(projectValue("tools", need + 1) - GUILD_PROJECT_GOAL);
    const mine = await act("u1", { action: "myGuild" });
    expect(mine.ok && mine.guild).toMatchObject({ level: 1, goal: GUILD_PROJECT_GOAL });
    const s = newGame(1, T0);
    s.guild = { id: 1, name: "Oakmen", tag: "OAK", members: 1, level: 1 };
    expect(guildTaxMult(s)).toBeCloseTo(1.03, 5);
  });
});
