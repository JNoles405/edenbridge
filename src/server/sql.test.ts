// The same two-player story told to the store in memory and to a real
// Postgres, and every answer compared: a query that Postgres refuses, or that
// answers differently, fails here and not in front of players.
//
// Postgres is PGlite (Postgres in WebAssembly). It is not a dependency of the
// game, so the test runs only where PGLITE names its folder:
//   PGLITE=/path/to/node_modules/@electric-sql/pglite npx vitest run src/server/sql.test.ts

import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { GUILD_WONDERS, AUCTION_MS, DAY_MS, newGame, newMade } from "../game";
import { memoryStore, saveCity, sqlStore, type CityStore, type Sql } from "./cities";
import { alertStory } from "./alertstory";
import { memoryDeskStore, sqlDeskStore } from "./desk";
import { deskStory } from "./deskstory";
import { tourStory } from "./tourstory";
import { isleStory } from "./islestory";
import { duelStory } from "./duelstory";
import { mazeStory } from "./mazestory";
import { selfMaking } from "./tables";
import { memoryAlertStore, sqlAlertStore } from "./alerts";
import { memorySocialStore, socialAction, sqlSocialStore, updateProfile, type SocialStore } from "./social";

const DIR = process.env.PGLITE;
const T0 = Date.UTC(2026, 0, 5, 12);
const H = 3_600_000;

interface Pg { exec(q: string): Promise<unknown>; query(q: string, p: unknown[]): Promise<{ rows: Record<string, unknown>[] }> }

/** `sql` as Neon's driver sends it: numbered parameters with no types, so Postgres has to work them out. */
const tag = (pg: Pg): Sql => async (strings, ...values) => (await pg.query(strings.reduce((q, s, i) => `${q}$${i}${s}`), values)).rows;

/** Rows made at the same instant may come in any order: compare them as sets. */
const loose = (v: unknown): unknown => Array.isArray(v) ? v.map(loose).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))
  : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, loose((v as Record<string, unknown>)[k])])) : v;

async function story(store: SocialStore, cities: CityStore) {
  const log: [string, unknown][] = [];
  const act = async (owner: string, now: number, body: Record<string, unknown>) => {
    const r = await socialAction(store, cities, owner, body, now);
    // Ids are given out in order by both stores; rows may come in any order.
    log.push([`${owner} ${JSON.stringify(body)}`, r]);
    return r as Record<string, unknown>;
  };
  for (const [i, o] of ["ann", "bea", "cy"].entries()) {
    const s = newGame(i + 1, T0);
    log.push([`save ${o}`, await saveCity(cities, o, { state: JSON.stringify(s), baseVersion: 0 }, T0)]);
    log.push([`stale save ${o}`, (await saveCity(cities, o, { state: JSON.stringify(s), baseVersion: 0 }, T0)).ok]);
    await updateProfile(store, o, s, `Town ${o}`, T0 + i);
  }
  let t = T0 + 1000;
  await act("ann", t, { action: "rename", name: "Annford" });
  await act("ann", t, { action: "towns" });
  await act("ann", t, { action: "visit", owner: "bea" });
  await act("ann", t, { action: "help", owner: "bea" });
  await act("ann", t, { action: "help", owner: "bea" });
  await act("bea", t, { action: "claimHelps" });
  await act("bea", t, { action: "claimHelps" });
  await act("ann", t, { action: "gift", owner: "bea", good: "bread", amount: 40 });
  await act("ann", t, { action: "gift", owner: "cy", good: "bread", amount: 40 });
  await act("bea", t, { action: "claimGifts" });
  await act("bea", t, { action: "claimGifts" });
  // Guild, project and war.
  await act("ann", t, { action: "createGuild", name: "The Oaks", tag: "oak" });
  await act("cy", t, { action: "createGuild", name: "the oaks", tag: "OA2" });
  await act("bea", t, { action: "joinGuild", id: 1 });
  await act("bea", t, { action: "guilds" });
  await act("bea", t, { action: "contribute", good: "coins", amount: 9000 });
  await act("ann", t, { action: "contribute", good: "tools", amount: 9000 });
  await act("bea", t, { action: "myGuild" });
  await act("cy", t, { action: "war" });
  await act("bea", t + 7 * DAY_MS, { action: "claimWar" });
  await act("bea", t + 7 * DAY_MS, { action: "claimWar" });
  await act("cy", t + 7 * DAY_MS, { action: "claimWar" });
  // The record outside the town.
  await act("ann", t, { action: "record", record: null });
  await act("ann", t, { action: "record", record: { stars: { daily: 2 }, today: { day: 9, stars: 2, run: 3 }, shelf: [{ m: { ...newMade(4), name: "Mill" }, stars: 1, mine: true, at: 5 }] } });
  await act("ann", t, { action: "record", record: { stars: { daily: 1 }, week: { week: 2, ms: 5000 } } });
  // A guild wonder, from the site to the thanks.
  let w = t;
  await act("cy", w, { action: "beginWonder", kind: "forge" });
  await act("ann", w, { action: "beginWonder", kind: "forge" });
  await act("bea", w, { action: "beginWonder", kind: "oak" });
  for (const stage of GUILD_WONDERS.forge.stages) {
    for (const [good, n] of stage.needs) {
      await act("ann", w, { action: "giveWonder", good, amount: n });
      await act("bea", w, { action: "giveWonder", good, amount: 90_000 });
      await act("bea", w, { action: "giveWonder", good, amount: 7 });
    }
    await act("ann", w, { action: "wonders" });
    await act("ann", w, { action: "waiting", since: 0 });
    w += 24 * H;
  }
  await act("ann", w, { action: "guilds" });
  await act("ann", w, { action: "myGuild" });
  await act("ann", w, { action: "waiting", since: 0 });
  await act("ann", w, { action: "claimWonders" });
  await act("ann", w, { action: "claimWonders" });
  await act("bea", w, { action: "beginWonder", kind: "oak" });
  await act("bea", w, { action: "wonders" });
  // Market.
  await act("ann", t, { action: "postOffer", give: "wood", giveAmount: 100, want: "stone", wantAmount: 50 });
  await act("ann", t, { action: "postOffer", give: "wood", giveAmount: 10, want: "coins", wantAmount: 5 });
  await act("bea", t, { action: "offers" });
  await act("ann", t, { action: "takeOffer", id: 1 });
  await act("bea", t, { action: "takeOffer", id: 1 });
  await act("cy", t, { action: "takeOffer", id: 1 });
  await act("ann", t, { action: "cancelOffer", id: 1 });
  await act("ann", t, { action: "cancelOffer", id: 2 });
  await act("ann", t, { action: "settle" });
  await act("ann", t, { action: "settle" });
  await act("ann", t, { action: "leaderboard" });
  // Caravans: the day's cap, the road, the arrival.
  for (let i = 0; i < 4; i++) await act("ann", t, { action: "convoy", owner: "bea", good: "planks", amount: 100 + i });
  await act("bea", t + 1000, { action: "convoys" });
  await act("bea", t + 1000, { action: "claimConvoys" });
  await act("bea", t + 13 * H, { action: "claimConvoys" });
  await act("bea", t + 13 * H, { action: "claimConvoys" });
  await act("cy", t, { action: "acceptInvite", inviter: "ann" });
  await act("cy", t, { action: "acceptInvite", inviter: "bea" });
  await act("ann", t, { action: "claimInvites" });
  const grown = newGame(3, T0);
  grown.buildings.find((b) => b.type === "townhall")!.level = 3;
  await updateProfile(store, "cy", grown, "Cyton", t);
  await act("ann", t, { action: "waiting", since: 0 });
  await act("ann", t, { action: "invites" });
  await act("ann", t, { action: "claimInvites" });
  // Auction: outbid, refund, win.
  await act("ann", t, { action: "postLot", good: "planks", amount: 100, minBid: 100 });
  await act("ann", t, { action: "postLot", good: "tools", amount: 10, minBid: 100 });
  await act("bea", t, { action: "bid", id: 1, amount: 99 });
  await act("bea", t, { action: "bid", id: 1, amount: 100 });
  await act("cy", t, { action: "bid", id: 1, amount: 101 });
  await act("cy", t, { action: "bid", id: 1, amount: 200 });
  await act("bea", t, { action: "lots" });
  await act("bea", t, { action: "settleAuctions" });
  t += AUCTION_MS + 1;
  for (const o of ["ann", "bea", "cy", "ann"]) await act(o, t, { action: "settleAuctions" });
  // Relief.
  await act("cy", t, { action: "plea", kind: "fire" });
  await act("cy", t, { action: "plea", kind: "flood" });
  await act("ann", t, { action: "pleas" });
  await act("ann", t, { action: "relieve", owner: "cy", good: "wood", amount: 50 });
  await act("ann", t, { action: "relieve", owner: "cy", good: "wood", amount: 50 });
  await act("cy", t, { action: "claimRelief" });
  // Phrases, requests and fairs (together.ts).
  await act("ann", t, { action: "say", phrase: "hello" });
  await act("cy", t, { action: "say", phrase: "hello" });
  await act("ann", t, { action: "say", phrase: "anything else" });
  for (let i = 0; i < 21; i++) await act("bea", t + i, { action: "say", phrase: "yes" });
  await act("ann", t, { action: "notes" });
  await act("bea", t, { action: "ask", good: "planks", amount: 40 });
  await act("bea", t, { action: "ask", good: "planks", amount: 40 });
  await act("ann", t, { action: "waiting", since: t - 1 });
  await act("ann", t, { action: "asks" });
  await act("ann", t, { action: "fillAsk", id: 1, amount: 30 });
  await act("bea", t, { action: "fillAsk", id: 1, amount: 30 });
  await act("cy", t, { action: "fillAsk", id: 1, amount: 30 });
  await act("cy", t, { action: "fillAsk", id: 1, amount: 30 });
  await act("bea", t, { action: "waiting", since: t });
  await act("bea", t, { action: "claimAsks" });
  await act("bea", t, { action: "claimAsks" });
  await act("bea", t, { action: "ask", good: "bread", amount: 5 });
  await act("bea", t + 5, { action: "closeAsk" });
  await act("bea", t + 6, { action: "ask", good: "stone", amount: 5 });
  await act("bea", t + 7, { action: "closeAsk" });
  await act("bea", t + 8, { action: "ask", good: "stone", amount: 5 });
  await act("bea", t + 9, { action: "asks" });
  await act("ann", t, { action: "holdFair", theme: "food", minutes: 15 });
  await act("ann", t, { action: "holdFair", theme: "food", minutes: 15 });
  await act("cy", t, { action: "holdFair", theme: "music", minutes: 60 });
  await act("bea", t, { action: "fairs" });
  await act("bea", t, { action: "sendStall", id: 1, kind: "pies", size: 3 });
  await act("bea", t, { action: "sendStall", id: 1, kind: "toys", size: 3 });
  await act("cy", t, { action: "sendStall", id: 1, kind: "minstrels", size: 1 });
  await act("ann", t, { action: "sendStall", id: 1, kind: "minstrels", size: 1 });
  await act("bea", t, { action: "fairs" });
  await act("ann", t, { action: "settleFairs" });
  await act("ann", t, { action: "waiting", since: 0 });
  t += 3 * H;
  await act("ann", t, { action: "waiting", since: 0 });
  await act("bea", t, { action: "sendStall", id: 1, kind: "toys", size: 3 });
  for (const o of ["ann", "bea", "cy", "ann", "bea"]) await act(o, t, { action: "settleFairs" });
  await act("bea", t, { action: "leaveGuild" });
  await act("bea", t, { action: "myGuild" });
  return log;
}

describe.skipIf(!DIR)("the social store on real Postgres", () => {
  it("answers every action as the store in memory does", async () => {
    const { PGlite } = await import(/* @vite-ignore */ pathToFileURL(`${DIR}/dist/index.js`).href) as { PGlite: new () => Pg };
    const pg = new PGlite();
    const want = await story(memorySocialStore(), memoryStore());
    const failed: string[] = [];
    const sql = selfMaking(tag(pg)); // no tables yet: the first queries make them
    const got = await story(sqlSocialStore(async (...a) => {
      try { return await sql(...a); } catch (e) { failed.push(`${(e as Error).message} in: ${a[0].join("?").replace(/\s+/g, " ").slice(0, 160)}`); return []; }
    }), sqlStore(sql));
    expect(failed).toEqual([]);
    // Alerts, on a database of their own.
    const cities = memoryStore(), fresh = selfMaking(tag(new PGlite()));
    expect(await alertStory(sqlAlertStore(fresh), sqlStore(fresh), sqlSocialStore(fresh))).toEqual(await alertStory(memoryAlertStore(cities), cities));
    // The maker's desk, and what it counts of the towns.
    expect(await deskStory(sqlDeskStore(selfMaking(tag(new PGlite()))))).toEqual(await deskStory(memoryDeskStore()));
    expect(await tourStory(sqlSocialStore(selfMaking(tag(new PGlite()))))).toEqual(await tourStory(memorySocialStore()));
    expect(await isleStory(sqlSocialStore(selfMaking(tag(new PGlite()))))).toEqual(await isleStory(memorySocialStore()));
    expect(await duelStory(sqlSocialStore(selfMaking(tag(new PGlite()))))).toEqual(await duelStory(memorySocialStore()));
    expect(await mazeStory(sqlSocialStore(selfMaking(tag(new PGlite()))))).toEqual(await mazeStory(memorySocialStore()));
    const seen = await sqlDeskStore(selfMaking(tag(pg))).read(T0 + 400 * DAY_MS);
    expect([seen.towns.all, seen.towns.month, seen.halls.reduce((n, h) => n + h[1], 0)]).toEqual([3, 0, 3]);
    for (const [i, w] of want.entries()) expect(loose(got[i]), w[0]).toEqual(loose(w));
  });
});
