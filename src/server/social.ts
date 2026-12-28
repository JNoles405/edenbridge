// Social features on the server (docs/SERVER_PLAN.md, phase 3): visits,
// helping neighbours, guilds, the player market and invite links. Pure apart
// from the store it is given, like cities.ts, so every rule is tested without
// a database. One route (src/app/api/social/route.ts) sends each action here.
//
// What a city gains or pays is applied by the player's own game (the commands
// in src/game/social.ts); the server keeps the shared record and makes sure
// each thing happens once: an offer is taken by one buyer, a help counted once
// a day, an invite rewarded once.

import { INVITE_TOWNHALL, AUCTION_MS, MAX_OPEN_LOTS, PLEA_MS, RELIEF_MAX, WAR_PRIZES, lotProblem, nextBid, weekOf, type AuctionLot, type DistressKind, cleanRecord, joinRecords, type PlayRecord } from "../game";
import { CONVOYS_PER_DAY, convoyHours, convoyProblem, type Convoy, parseCrest, BUILDINGS, GIFT_MAX, GUILD_MAX_LEVEL, GUILD_PROJECT_GOAL, MAX_OFFER, projectValue, RESOURCES, GUILD_MAX_MEMBERS, HELPS_PER_DAY, analyze, offerProblem, postcardOf, titleOf, DAY_MS, type GameState, type MarketOffer, type Resource } from "../game";
import type { CityStore, Sql } from "./cities";
import { isleAction, memoryIsles, sqlIsles, type IsleStore } from "./isle";
import { duelAction, duelsWaiting, memoryDuels, sqlDuels, type DuelStore } from "./duel";
import { mazeAction, memoryMazes, sqlMazes, type MazeStore } from "./maze";
import { memoryTour, sqlTour, tourAction, type TourStore } from "./tour";
import { finishedOf, memoryWonders, sqlWonders, wonderAction, type WonderStore } from "./guildwonders";
import { memoryTogether, sqlTogether, togetherAction, type TogetherStore } from "./together";

export interface Profile {
  owner: string;
  name: string;
  title: string;
  residents: number;
  townhall: number;
  guildId: number | null;
  updatedAt: number;
  /** The town crest's code (game/crest.ts), checked; null for a town that never designed one. */
  crest?: string | null;
}

export interface Guild { id: number; name: string; tag: string; createdBy: string; createdAt: number; level: number; progress: number }
export interface StoredGift { id: number; sender: string; recipient: string; good: Resource; amount: number; day: number; claimed: boolean }
export interface Help { helper: string; target: string; day: number; claimed: boolean }
export interface StoredOffer extends MarketOffer { createdAt: number; taker: string | null; takenAt: number | null; settled: boolean; cancelled: boolean }
export interface Invite { inviter: string; invitee: string; at: number; rewarded: boolean }
export interface WarGift { owner: string; guildId: number; week: number; value: number }
export interface Standing { guildId: number; name: string; tag: string; score: number }
export interface StoredLot extends AuctionLot { buyerSettled: boolean; sellerSettled: boolean }
export interface Plea { owner: string; kind: DistressKind; at: number; until: number }
export interface StoredRelief { id: number; sender: string; recipient: string; good: Resource; amount: number; day: number; claimed: boolean }

/** Where the shared records live. Each method is one statement in Postgres. */
export interface SocialStore extends TogetherStore, WonderStore, TourStore, IsleStore, MazeStore, DuelStore {
  putProfile(p: Profile): Promise<void>;
  /** The player's record outside any town (game/record.ts), or null. */
  record(owner: string): Promise<PlayRecord | null>;
  putRecord(owner: string, r: PlayRecord): Promise<void>;
  profile(owner: string): Promise<Profile | null>;
  /** Recently active towns, newest first, not counting `except`. */
  towns(except: string, limit: number): Promise<Profile[]>;

  /** Record a help; false if this helper already helped this town today. */
  addHelp(h: Help): Promise<boolean>;
  helpsGiven(helper: string, day: number): Promise<number>;
  helpsReceived(target: string, day: number): Promise<number>;
  /** Whom this player helped today. */
  helpedToday(helper: string, day: number): Promise<string[]>;
  /** Mark every unclaimed help to `target` claimed; returns how many. */
  claimHelps(target: string): Promise<number>;

  createGuild(g: Omit<Guild, "id" | "level" | "progress">): Promise<Guild | null>;
  /** Add to a guild's project; a full project raises the level (at most `maxLevel`) and carries the rest over. */
  contribute(id: number, value: number, goal: number, maxLevel: number): Promise<Guild | null>;
  /** Towns with the most residents. */
  top(limit: number): Promise<Profile[]>;
  /** Record a gift; false if this sender already gave one today. */
  addGift(g: Omit<StoredGift, "id" | "claimed">): Promise<boolean>;
  /** Mark the recipient's unclaimed gifts claimed and return them. */
  claimGifts(recipient: string): Promise<StoredGift[]>; // null: the name is taken
  /** Record a caravan; false if the sender has sent CONVOYS_PER_DAY today already. */
  addConvoy(c: Omit<Convoy, "id" | "claimed"> & { day: number }, perDay: number): Promise<Convoy | null>;
  /** Caravans to or from a player still on the road, or arrived and unclaimed. */
  convoysOf(owner: string, now: number): Promise<Convoy[]>;
  /** Every caravan on the road now (for the world map), newest first. */
  convoysOnRoad(now: number, limit: number): Promise<Convoy[]>;
  /** Mark a player's arrived caravans claimed and return them. */
  claimConvoys(recipient: string, now: number): Promise<Convoy[]>;
  guild(id: number): Promise<Guild | null>;
  guilds(limit: number): Promise<(Guild & { members: number })[]>;
  members(guildId: number): Promise<Profile[]>;
  setGuild(owner: string, guildId: number | null): Promise<void>;

  addOffer(o: Omit<StoredOffer, "id">): Promise<StoredOffer>;
  openOffers(except: string, limit: number): Promise<StoredOffer[]>;
  myOffers(seller: string): Promise<StoredOffer[]>;
  /** Take an open offer: succeeds for exactly one buyer. */
  take(id: number, taker: string, at: number): Promise<StoredOffer | null>;
  /** Withdraw an untaken offer of one's own. */
  cancel(id: number, seller: string): Promise<StoredOffer | null>;
  /** The seller's taken, unsettled offers, now marked settled. */
  settle(seller: string): Promise<StoredOffer[]>;

  /** Record an invite; false if this player was already invited by someone. */
  addInvite(i: Invite): Promise<boolean>;
  /** Mark the inviter's unrewarded invites rewarded, for friends whose hall has reached `hall`; returns the friends. */
  rewardInvites(inviter: string, hall: number): Promise<string[]>;
  /** Everybody this player invited, newest first. */
  invitesOf(inviter: string, limit: number): Promise<Invite[]>;

  /** Count goods given to a guild project towards that week's guild war. */
  addWarGift(g: WarGift): Promise<void>;
  /** Guilds by war score in a week, highest first. */
  standings(week: number, limit: number): Promise<Standing[]>;
  /** The guild this player gave to in a week, or null if they gave nothing. */
  warGuildOf(owner: string, week: number): Promise<number | null>;
  /** Record a prize claim; false if already claimed for that week. */
  claimWar(owner: string, week: number): Promise<boolean>;

  addLot(l: Omit<StoredLot, "id">): Promise<StoredLot>;
  openLots(now: number, limit: number): Promise<StoredLot[]>;
  /** A seller's lots not yet settled. */
  myLots(seller: string): Promise<StoredLot[]>;
  /** Raise the high bid if `amount` beats it and the lot is open; the bid it beat is owed back. Succeeds for one bidder at a time. */
  bid(id: number, bidder: string, amount: number, now: number): Promise<StoredLot | null>;
  /** What `owner` is owed from ended lots and outbid bids, now marked settled. */
  settleAuctions(owner: string, now: number): Promise<{ won: StoredLot[]; sold: StoredLot[]; unsold: StoredLot[]; refunds: number }>;

  putPlea(p: Plea): Promise<void>;
  pleas(except: string, now: number, limit: number): Promise<Plea[]>;
  plea(owner: string, now: number): Promise<Plea | null>;
  /** Record relief; false if this sender already relieved this town today. */
  addRelief(r: Omit<StoredRelief, "id" | "claimed">): Promise<boolean>;
  claimRelief(recipient: string): Promise<StoredRelief[]>;
}

export const MAX_OPEN_OFFERS = 5;
/** Actions taken in one request. */
export const MANY_MAX = 24;

/** The public face of a town, from its save. */
export function profileOf(owner: string, s: GameState, name: string | null, now: number): Profile {
  const a = analyze(s);
  return {
    owner, name: (name ?? s.name ?? "").trim().slice(0, 32) || `Edenbridge ${owner.slice(-4)}`, title: titleOf(s).name,
    residents: a.residents, townhall: a.townhallLevel, guildId: s.guild?.id ?? null, updatedAt: now,
    crest: parseCrest(s.crest) ? s.crest! : null,
  };
}

export type SocialResponse = { ok: true; [k: string]: unknown } | { ok: false; error: string };
const no = (error: string): SocialResponse => ({ ok: false, error });

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const int = (v: unknown) => (Number.isInteger(v) ? (v as number) : NaN);

/**
 * Run one social action for the signed-in `owner`. `body.action` picks it.
 * Never throws on bad input.
 */
export async function socialAction(store: SocialStore, cities: CityStore, owner: string, body: Record<string, unknown>, now: number): Promise<SocialResponse> {
  const day = Math.floor(now / DAY_MS);
  switch (body.action) {
    case "many": {
      // Several at once, so opening a panel is one request and not twenty.
      const list = Array.isArray(body.list) ? body.list.slice(0, MANY_MAX) : [];
      const replies = await Promise.all(list.map((b) => (b && typeof b === "object" && b.action !== "many" ? socialAction(store, cities, owner, b as Record<string, unknown>, now) : no("Unknown action"))));
      return { ok: true, replies };
    }

    case "record": {
      // Stars, prizes and made scenarios: what this browser has, joined with what the account has.
      const had = await store.record(owner), all = joinRecords(cleanRecord(had), cleanRecord(body.record));
      if (JSON.stringify(all) !== JSON.stringify(cleanRecord(had))) await store.putRecord(owner, all);
      return { ok: true, record: all };
    }

    case "rename": {
      const name = str(body.name, 32);
      if (name.length < 3) return no("A town name needs 3 to 32 letters");
      const me = await store.profile(owner);
      if (!me) return no("Save your city first");
      await store.putProfile({ ...me, name });
      return { ok: true };
    }

    case "towns":
      return { ok: true, towns: await store.towns(owner, 500), helped: await store.helpedToday(owner, day) };

    case "visit": {
      const target = str(body.owner, 64);
      if (!target) return no("Which town?");
      const city = await cities.get(target);
      if (!city) return no("That town has no city yet");
      const p = await store.profile(target);
      return { ok: true, town: { ...postcardOf(city.state), name: p?.name ?? "A town", owner: target, helped: (await store.helpedToday(owner, day)).includes(target) } };
    }

    case "help": {
      const target = str(body.owner, 64);
      if (!target || target === owner) return no("Help another player's town");
      if (!(await store.profile(target))) return no("No such town");
      if ((await store.helpsGiven(owner, day)) >= HELPS_PER_DAY) return no(`You can help ${HELPS_PER_DAY} towns a day`);
      if ((await store.helpsReceived(target, day)) >= HELPS_PER_DAY) return no("That town has had all the help it can take today");
      if (!(await store.addHelp({ helper: owner, target, day, claimed: false }))) return no("You already helped that town today");
      return { ok: true };
    }

    case "claimHelps":
      return { ok: true, helpers: await store.claimHelps(owner) };

    case "guilds":
      return { ok: true, guilds: await store.guilds(50), wonders: await store.allWonders(150) };

    case "createGuild": {
      const name = str(body.name, 24), tag = str(body.tag, 4).toUpperCase();
      if (name.length < 3) return no("A guild name needs 3 to 24 letters");
      if (!/^[A-Z0-9]{2,4}$/.test(tag)) return no("A tag is 2 to 4 letters or digits");
      const me = await store.profile(owner);
      if (!me) return no("Save your city first");
      if (me.guildId) return no("Leave your guild first");
      const g = await store.createGuild({ name, tag, createdBy: owner, createdAt: now });
      if (!g) return no("That name is taken");
      await store.setGuild(owner, g.id);
      return { ok: true, guild: { id: g.id, name: g.name, tag: g.tag, members: 1 } };
    }

    case "joinGuild": {
      const id = int(body.id);
      const g = Number.isNaN(id) ? null : await store.guild(id);
      if (!g) return no("No such guild");
      const me = await store.profile(owner);
      if (!me) return no("Save your city first");
      if (me.guildId === id) return no("You are already a member");
      if (me.guildId) return no("Leave your guild first");
      const members = await store.members(id);
      if (members.length >= GUILD_MAX_MEMBERS) return no(`A guild has at most ${GUILD_MAX_MEMBERS} members`);
      await store.setGuild(owner, id);
      return { ok: true, guild: { id, name: g.name, tag: g.tag, members: members.length + 1 } };
    }

    case "leaveGuild":
      await store.setGuild(owner, null);
      return { ok: true };

    case "myGuild": {
      const me = await store.profile(owner);
      const g = me?.guildId ? await store.guild(me.guildId) : null;
      if (!g) return { ok: true, guild: null };
      const members = await store.members(g.id);
      return { ok: true, guild: { id: g.id, name: g.name, tag: g.tag, members: members.length, level: g.level, progress: g.progress, goal: GUILD_PROJECT_GOAL, wonders: finishedOf(await store.wonders(g.id), now) }, members };
    }

    case "offers":
      return { ok: true, offers: await store.openOffers(owner, 50), mine: await store.myOffers(owner) };

    case "postOffer": {
      const o = { give: body.give as Resource, giveAmount: int(body.giveAmount), want: body.want as Resource, wantAmount: int(body.wantAmount) };
      const why = offerProblem(o);
      if (why) return no(why);
      const open = (await store.myOffers(owner)).filter((x) => !x.taker && !x.cancelled);
      if (open.length >= MAX_OPEN_OFFERS) return no(`At most ${MAX_OPEN_OFFERS} open offers`);
      const offer = await store.addOffer({ ...o, seller: owner, createdAt: now, taker: null, takenAt: null, settled: false, cancelled: false });
      return { ok: true, offer };
    }

    case "takeOffer": {
      const id = int(body.id);
      if (Number.isNaN(id)) return no("Which offer?");
      const o = await store.take(id, owner, now);
      return o ? { ok: true, offer: o } : no("Someone else took it, or it was withdrawn");
    }

    case "cancelOffer": {
      const id = int(body.id);
      const o = Number.isNaN(id) ? null : await store.cancel(id, owner);
      return o ? { ok: true, offer: o } : no("That offer was already taken");
    }

    case "settle":
      return { ok: true, sold: await store.settle(owner) };

    case "leaderboard": {
      const top = await store.top(50);
      return { ok: true, top: top.map((p, i) => ({ rank: i + 1, owner: p.owner, name: p.name, title: p.title, residents: p.residents, townhall: p.townhall })) };
    }

    case "gift": {
      const to = str(body.owner, 64), good = body.good, amount = int(body.amount);
      if (!to || to === owner) return no("Send gifts to another player's town");
      if (!(RESOURCES as readonly string[]).includes(good as string) || good === "coins") return no("Unknown goods");
      if (!(amount >= 1 && amount <= GIFT_MAX)) return no(`Between 1 and ${GIFT_MAX}`);
      if (!(await store.profile(to))) return no("No such town");
      if (!(await store.addGift({ sender: owner, recipient: to, good: good as Resource, amount, day }))) return no("You have sent today's gift already");
      return { ok: true };
    }

    case "convoy": {
      const to = str(body.owner, 64), good = body.good, amount = int(body.amount);
      if (!to || to === owner) return no("Send caravans to another player's town");
      const why = convoyProblem(good, amount);
      if (why) return no(why);
      if (!(await store.profile(to))) return no("No such town");
      const hours = convoyHours(owner, to);
      const c = await store.addConvoy({ sender: owner, recipient: to, good: good as Resource, amount, sentAt: now, arriveAt: now + hours * 3_600_000, day }, CONVOYS_PER_DAY);
      return c ? { ok: true, convoy: c, hours } : no(`${CONVOYS_PER_DAY} caravans a day: the drivers are all out`);
    }

    case "convoys": {
      const mine = await store.convoysOf(owner, now), road = await store.convoysOnRoad(now, 200);
      const names = new Map<string, string>();
      for (const c of mine) for (const o of [c.sender, c.recipient]) if (!names.has(o)) names.set(o, (await store.profile(o))?.name ?? "a town");
      return { ok: true, mine: mine.map((c) => ({ ...c, senderName: names.get(c.sender), recipientName: names.get(c.recipient) })),
        road: road.map(({ id, sender, recipient, sentAt, arriveAt, good }) => ({ id, sender, recipient, sentAt, arriveAt, good })) };
    }

    case "claimConvoys": {
      const got = await store.claimConvoys(owner, now);
      const names = new Map<string, string>();
      for (const c of got) if (!names.has(c.sender)) names.set(c.sender, (await store.profile(c.sender))?.name ?? "a friend");
      return { ok: true, convoys: got.map((c) => ({ id: c.id, sender: c.sender, senderName: names.get(c.sender), good: c.good, amount: c.amount })) };
    }

    case "claimGifts": {
      const gifts = await store.claimGifts(owner);
      const names = new Map<string, string>();
      for (const g of gifts) if (!names.has(g.sender)) names.set(g.sender, (await store.profile(g.sender))?.name ?? "a friend");
      return { ok: true, gifts: gifts.map((g) => ({ id: g.id, sender: g.sender, senderName: names.get(g.sender), good: g.good, amount: g.amount })) };
    }

    case "contribute": {
      const good = body.good, amount = int(body.amount);
      if (!(RESOURCES as readonly string[]).includes(good as string)) return no("Unknown goods");
      if (!(amount >= 1 && amount <= MAX_OFFER)) return no(`Between 1 and ${MAX_OFFER}`);
      const me = await store.profile(owner);
      if (!me?.guildId) return no("Join a guild first");
      const value = projectValue(good as Resource, amount);
      const g = await store.contribute(me.guildId, value, GUILD_PROJECT_GOAL, GUILD_MAX_LEVEL);
      if (g) await store.addWarGift({ owner, guildId: me.guildId, week: weekOf(now), value });
      return g ? { ok: true, guild: { id: g.id, name: g.name, tag: g.tag, level: g.level, progress: g.progress } } : no("No such guild");
    }

    case "acceptInvite": {
      const inviter = str(body.inviter, 64);
      if (!inviter || inviter === owner) return no("Not a friend's invite");
      const host = await store.profile(inviter);
      if (!host) return no("That invite is not valid");
      // A town that was here already is introduced, but it is not a new friend: no gifts on either side.
      const me = await store.profile(owner), fresh = !me || me.townhall < INVITE_TOWNHALL;
      if (!(await store.addInvite({ inviter, invitee: owner, at: now, rewarded: !fresh }))) return no("You have already accepted an invite");
      const g = host.guildId && host.guildId !== me?.guildId ? await store.guild(host.guildId) : null;
      return { ok: true, name: host.name, gift: fresh, guild: g && { id: g.id, name: g.name, tag: g.tag } };
    }

    case "claimInvites":
      return { ok: true, friends: await Promise.all((await store.rewardInvites(owner, INVITE_TOWNHALL)).map(async (o) => (await store.profile(o))?.name ?? "A new town")) };

    case "invites":
      return { ok: true, invites: await Promise.all((await store.invitesOf(owner, 30)).map(async (i) => { const p = await store.profile(i.invitee); return { owner: i.invitee, name: p?.name ?? "A new town", townhall: p?.townhall ?? 1, thanked: i.rewarded }; })) };

    case "war": {
      const week = weekOf(now);
      return { ok: true, week, standings: await store.standings(week, 20), last: (await store.standings(week - 1, 3)) };
    }

    case "claimWar": {
      // Last week's prize, for a member who gave to one of its top three guilds.
      const week = weekOf(now) - 1;
      const guild = await store.warGuildOf(owner, week);
      if (guild === null) return { ok: true, place: 0 };
      const place = (await store.standings(week, WAR_PRIZES.length)).findIndex((x) => x.guildId === guild) + 1;
      if (!place) return { ok: true, place: 0 };
      if (!(await store.claimWar(owner, week))) return { ok: true, place: 0 };
      return { ok: true, place, week };
    }

    case "lots":
      return { ok: true, lots: await store.openLots(now, 50), mine: await store.myLots(owner) };

    case "postLot": {
      const l = { good: body.good as Resource, amount: int(body.amount), minBid: int(body.minBid) };
      const why = lotProblem(l);
      if (why) return no(why);
      if (!(await store.profile(owner))) return no("Save your city first");
      if ((await store.myLots(owner)).filter((x) => x.endsAt > now).length >= MAX_OPEN_LOTS) return no(`At most ${MAX_OPEN_LOTS} lots at once`);
      const lot = await store.addLot({ ...l, seller: owner, endsAt: now + AUCTION_MS, highBid: 0, highBidder: null, buyerSettled: false, sellerSettled: false });
      return { ok: true, lot };
    }

    case "bid": {
      const id = int(body.id), amount = int(body.amount);
      if (Number.isNaN(id) || Number.isNaN(amount)) return no("Which lot, and how much?");
      const lot = await store.bid(id, owner, amount, now);
      return lot ? { ok: true, lot } : no("Someone bid higher, or the auction has ended");
    }

    case "settleAuctions": {
      const r = await store.settleAuctions(owner, now);
      return { ok: true, ...r };
    }

    case "plea": {
      const kind = body.kind;
      if (kind !== "fire" && kind !== "flood" && kind !== "raid") return no("What has happened?");
      if (!(await store.profile(owner))) return no("Save your city first");
      if (await store.plea(owner, now)) return no("Your call for help still stands");
      await store.putPlea({ owner, kind, at: now, until: now + PLEA_MS });
      return { ok: true };
    }

    case "pleas": {
      const list = await store.pleas(owner, now, 30);
      const named = await Promise.all(list.map(async (p) => ({ ...p, name: (await store.profile(p.owner))?.name ?? "A town" })));
      return { ok: true, pleas: named };
    }

    case "relieve": {
      const to = str(body.owner, 64), good = body.good, amount = int(body.amount);
      if (!to || to === owner) return no("Send relief to another town");
      if (!(RESOURCES as readonly string[]).includes(good as string) || good === "coins") return no("Unknown goods");
      if (!(amount >= 1 && amount <= RELIEF_MAX)) return no(`Between 1 and ${RELIEF_MAX}`);
      if (!(await store.plea(to, now))) return no("That town has not called for help");
      if (!(await store.addRelief({ sender: owner, recipient: to, good: good as Resource, amount, day }))) return no("You have relieved that town today");
      return { ok: true };
    }

    case "claimRelief": {
      const list = await store.claimRelief(owner);
      const names = new Map<string, string>();
      for (const r of list) if (!names.has(r.sender)) names.set(r.sender, (await store.profile(r.sender))?.name ?? "a neighbour");
      return { ok: true, relief: list.map((r) => ({ id: r.id, sender: r.sender, senderName: names.get(r.sender), good: r.good, amount: r.amount })) };
    }

    case "waiting": {
      const r = await togetherAction(store, store, owner, body, now);
      return r?.ok ? { ...r, dice: await duelsWaiting(store, owner) } : r ?? no("Unknown action");
    }
    default:
      // Guild phrases, requests and fairs.
      return (await togetherAction(store, store, owner, body, now))
        ?? (await wonderAction(store, store, owner, body, now, (guildId, value) => store.addWarGift({ owner, guildId, week: weekOf(now), value })))
        ?? (await tourAction(store, store, owner, body, now)) ?? (await isleAction(store, store, owner, body, now)) ?? (await mazeAction(store, store, owner, body, now)) ?? (await duelAction(store, store, owner, body, now)) ?? no("Unknown action");
  }
}

/** Keep the public profile in step with each cloud save. */
export async function updateProfile(store: SocialStore, owner: string, s: GameState, name: string | null, now: number) {
  const before = await store.profile(owner);
  await store.putProfile({ ...profileOf(owner, s, name ?? before?.name ?? null, now), guildId: before?.guildId ?? null });
}

/** A store in memory: for tests and local development only. */
export function memorySocialStore(): SocialStore {
  const profiles = new Map<string, Profile>(), guilds: Guild[] = [], helps: Help[] = [], offers: StoredOffer[] = [], invites: Invite[] = [], gifts: StoredGift[] = [];
  const records = new Map<string, PlayRecord>();
  const warGifts: WarGift[] = [], warClaims = new Set<string>(), lots: StoredLot[] = [], refunds: { bidder: string; amount: number; claimed: boolean }[] = [];
  const pleas = new Map<string, Plea>(), reliefs: StoredRelief[] = [];
  const convoys: (Convoy & { day: number })[] = [];
  const copy = <T>(v: T) => structuredClone(v);
  const wonders = memoryWonders();
  const together = memoryTogether({
    parcels: (o, now) => gifts.filter((g) => g.recipient === o && !g.claimed).length + reliefs.filter((r) => r.recipient === o && !r.claimed).length
      + convoys.filter((c) => c.recipient === o && !c.claimed && c.arriveAt <= now).length + helps.filter((h) => h.target === o && !h.claimed).length
      + invites.filter((i) => i.inviter === o && !i.rewarded && (profiles.get(i.invitee)?.townhall ?? 0) >= INVITE_TOWNHALL).length + wonders.due(o, now),
    sales: (o, now) => offers.filter((x) => x.seller === o && x.taker && !x.settled).length + refunds.filter((r) => r.bidder === o && !r.claimed).length
      + lots.filter((l) => l.endsAt <= now && ((l.highBidder === o && !l.buyerSettled) || (l.seller === o && !l.sellerSettled))).length,
  });
  return {
    ...together,
    ...wonders.store,
    ...memoryTour(),
    ...memoryIsles(),
    ...memoryMazes(),
    ...memoryDuels(),
    async putProfile(p) { profiles.set(p.owner, copy(p)); },
    async record(owner) { return copy(records.get(owner) ?? null); },
    async putRecord(owner, r) { records.set(owner, copy(r)); },
    async profile(o) { return copy(profiles.get(o) ?? null); },
    async towns(except, limit) { return copy([...profiles.values()].filter((p) => p.owner !== except).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit)); },
    async addHelp(h) {
      if (helps.some((x) => x.helper === h.helper && x.target === h.target && x.day === h.day)) return false;
      helps.push(copy(h));
      return true;
    },
    async helpsGiven(helper, day) { return helps.filter((h) => h.helper === helper && h.day === day).length; },
    async helpedToday(helper, day) { return helps.filter((h) => h.helper === helper && h.day === day).map((h) => h.target); },
    async helpsReceived(target, day) { return helps.filter((h) => h.target === target && h.day === day).length; },
    async claimHelps(target) {
      const due = helps.filter((h) => h.target === target && !h.claimed);
      for (const h of due) h.claimed = true;
      return due.length;
    },
    async createGuild(g) {
      if (guilds.some((x) => x.name.toLowerCase() === g.name.toLowerCase())) return null;
      const row = { ...g, id: guilds.length + 1, level: 0, progress: 0 };
      guilds.push(row);
      return copy(row);
    },
    async guild(id) { return copy(guilds.find((g) => g.id === id) ?? null); },
    async contribute(id, value, goal, maxLevel) {
      const g = guilds.find((x) => x.id === id);
      if (!g) return null;
      g.progress += value;
      while (g.progress >= goal && g.level < maxLevel) { g.progress -= goal; g.level++; }
      if (g.level >= maxLevel) g.progress = Math.min(g.progress, goal);
      return copy(g);
    },
    async top(limit) { return copy([...profiles.values()].sort((a, b) => b.residents - a.residents || b.townhall - a.townhall || (a.owner < b.owner ? -1 : 1)).slice(0, limit)); },
    async addGift(g) {
      if (gifts.some((x) => x.sender === g.sender && x.day === g.day)) return false;
      gifts.push({ ...copy(g), id: gifts.length + 1, claimed: false });
      return true;
    },
    async addConvoy(c, perDay) {
      if (convoys.filter((x) => x.sender === c.sender && x.day === c.day).length >= perDay) return null;
      const row = { ...copy(c), id: convoys.length + 1, claimed: false };
      convoys.push(row);
      const { day: _day, ...out } = row;
      void _day;
      return copy(out);
    },
    async convoysOf(owner, now) {
      return copy(convoys.filter((c) => (c.sender === owner || c.recipient === owner) && (c.arriveAt > now || (c.recipient === owner && !c.claimed)))
        .map(({ day: _d, ...c }) => (void _d, c)));
    },
    async convoysOnRoad(now, limit) {
      return copy(convoys.filter((c) => c.sentAt <= now && c.arriveAt > now).sort((a, b) => b.sentAt - a.sentAt).slice(0, limit).map(({ day: _d, ...c }) => (void _d, c)));
    },
    async claimConvoys(recipient, now) {
      const due = convoys.filter((c) => c.recipient === recipient && !c.claimed && c.arriveAt <= now);
      for (const c of due) c.claimed = true;
      return copy(due.map(({ day: _d, ...c }) => (void _d, c)));
    },
    async claimGifts(recipient) {
      const due = gifts.filter((g) => g.recipient === recipient && !g.claimed);
      for (const g of due) g.claimed = true;
      return copy(due);
    },
    async guilds(limit) { return copy(guilds.slice(0, limit).map((g) => ({ ...g, members: [...profiles.values()].filter((p) => p.guildId === g.id).length }))); },
    async members(id) { return copy([...profiles.values()].filter((p) => p.guildId === id)); },
    async setGuild(owner, id) { const p = profiles.get(owner); if (p) p.guildId = id; },
    async addOffer(o) { const row = { ...o, id: offers.length + 1 }; offers.push(row); return copy(row); },
    async openOffers(except, limit) { return copy(offers.filter((o) => o.seller !== except && !o.taker && !o.cancelled).slice(-limit).reverse()); },
    async myOffers(seller) { return copy(offers.filter((o) => o.seller === seller)); },
    async take(id, taker, at) {
      const o = offers.find((x) => x.id === id);
      if (!o || o.taker || o.cancelled || o.seller === taker) return null;
      o.taker = taker;
      o.takenAt = at;
      return copy(o);
    },
    async cancel(id, seller) {
      const o = offers.find((x) => x.id === id);
      if (!o || o.seller !== seller || o.taker || o.cancelled) return null;
      o.cancelled = true;
      return copy(o);
    },
    async settle(seller) {
      const due = offers.filter((o) => o.seller === seller && o.taker && !o.settled);
      for (const o of due) o.settled = true;
      return copy(due);
    },
    async addInvite(i) {
      if (invites.some((x) => x.invitee === i.invitee)) return false;
      invites.push(copy(i));
      return true;
    },
    async rewardInvites(inviter, hall) {
      const due = invites.filter((i) => i.inviter === inviter && !i.rewarded && (profiles.get(i.invitee)?.townhall ?? 0) >= hall);
      for (const i of due) i.rewarded = true;
      return due.map((i) => i.invitee);
    },
    async invitesOf(inviter, limit) { return copy(invites.filter((i) => i.inviter === inviter).reverse().slice(0, limit)); },
    async addWarGift(g) { warGifts.push(copy(g)); },
    async standings(week, limit) {
      const score = new Map<number, number>();
      for (const g of warGifts) if (g.week === week) score.set(g.guildId, (score.get(g.guildId) ?? 0) + g.value);
      return [...score].map(([guildId, sc]) => { const g = guilds.find((x) => x.id === guildId); return { guildId, name: g?.name ?? "?", tag: g?.tag ?? "?", score: sc }; })
        .sort((a, b) => b.score - a.score || a.guildId - b.guildId).slice(0, limit);
    },
    async warGuildOf(owner, week) { return warGifts.findLast((g) => g.owner === owner && g.week === week)?.guildId ?? null; },
    async claimWar(owner, week) { const k = `${owner}|${week}`; if (warClaims.has(k)) return false; warClaims.add(k); return true; },
    async addLot(l) { const row = { ...copy(l), id: lots.length + 1 }; lots.push(row); return copy(row); },
    async openLots(now, limit) { return copy(lots.filter((l) => l.endsAt > now).sort((a, b) => a.endsAt - b.endsAt).slice(0, limit)); },
    async myLots(seller) { return copy(lots.filter((l) => l.seller === seller && !l.sellerSettled)); },
    async bid(id, bidder, amount, now) {
      const l = lots.find((x) => x.id === id);
      if (!l || l.endsAt <= now || l.seller === bidder || amount < nextBid(l)) return null;
      if (l.highBidder) refunds.push({ bidder: l.highBidder, amount: l.highBid, claimed: false });
      l.highBid = amount;
      l.highBidder = bidder;
      return copy(l);
    },
    async settleAuctions(owner, now) {
      const ended = lots.filter((l) => l.endsAt <= now);
      const won = ended.filter((l) => l.highBidder === owner && !l.buyerSettled);
      const mine = ended.filter((l) => l.seller === owner && !l.sellerSettled);
      for (const l of won) l.buyerSettled = true;
      for (const l of mine) l.sellerSettled = true;
      const back = refunds.filter((r) => r.bidder === owner && !r.claimed);
      for (const r of back) r.claimed = true;
      return copy({ won, sold: mine.filter((l) => l.highBidder), unsold: mine.filter((l) => !l.highBidder), refunds: back.reduce((a, r) => a + r.amount, 0) });
    },
    async putPlea(p) { pleas.set(p.owner, copy(p)); },
    async pleas(except, now, limit) { return copy([...pleas.values()].filter((p) => p.owner !== except && p.until > now).sort((a, b) => b.at - a.at).slice(0, limit)); },
    async plea(owner, now) { const p = pleas.get(owner); return p && p.until > now ? copy(p) : null; },
    async addRelief(r) {
      if (reliefs.some((x) => x.sender === r.sender && x.recipient === r.recipient && x.day === r.day)) return false;
      reliefs.push({ ...copy(r), id: reliefs.length + 1, claimed: false });
      return true;
    },
    async claimRelief(recipient) {
      const due = reliefs.filter((r) => r.recipient === recipient && !r.claimed);
      for (const r of due) r.claimed = true;
      return copy(due);
    },
  };
}

/** A building type check for visit views (unknown types from newer saves are dropped by the client). */
export const knownBuilding = (t: string) => Object.hasOwn(BUILDINGS, t);

/** The SocialStore on Postgres (Neon). Tables: db/social.sql. */
export function sqlSocialStore(sql: Sql): SocialStore {
  const ts = (v: unknown) => new Date(v as string).getTime();
  const profile = (r: Record<string, unknown>): Profile => ({
    owner: r.owner_id as string, name: r.name as string, title: r.title as string, residents: Number(r.residents),
    townhall: Number(r.townhall), guildId: r.guild_id == null ? null : Number(r.guild_id), updatedAt: ts(r.updated_at),
    crest: parseCrest(r.crest) ? (r.crest as string) : null,
  });
  const offer = (r: Record<string, unknown>): StoredOffer => ({
    id: Number(r.id), seller: r.seller as string, give: r.give as Resource, giveAmount: Number(r.give_amount), want: r.want as Resource,
    wantAmount: Number(r.want_amount), createdAt: ts(r.created_at), taker: (r.taker as string) ?? null, takenAt: r.taken_at ? ts(r.taken_at) : null,
    settled: !!r.settled, cancelled: !!r.cancelled,
  });
  const guild = (r: Record<string, unknown>): Guild => ({ id: Number(r.id), name: r.name as string, tag: r.tag as string, createdBy: r.created_by as string, createdAt: ts(r.created_at), level: Number(r.level ?? 0), progress: Number(r.progress ?? 0) });
  const convoy = (r: Record<string, unknown>): Convoy => ({ id: Number(r.id), sender: r.sender as string, recipient: r.recipient as string, good: r.good as Resource,
    amount: Number(r.amount), sentAt: ts(r.sent_at), arriveAt: ts(r.arrive_at), claimed: !!r.claimed });
  const gift = (r: Record<string, unknown>): StoredGift => ({ id: Number(r.id), sender: r.sender as string, recipient: r.recipient as string, good: r.good as Resource, amount: Number(r.amount), day: Number(r.day), claimed: !!r.claimed });
  const iso = (t: number) => new Date(t).toISOString();
  const lot = (r: Record<string, unknown>): StoredLot => ({
    id: Number(r.id), seller: r.seller as string, good: r.good as Resource, amount: Number(r.amount), minBid: Number(r.min_bid), endsAt: ts(r.ends_at),
    highBid: Number(r.high_bid), highBidder: (r.high_bidder as string) ?? null, buyerSettled: !!r.buyer_settled, sellerSettled: !!r.seller_settled,
  });
  const plea = (r: Record<string, unknown>): Plea => ({ owner: r.owner_id as string, kind: r.kind as DistressKind, at: ts(r.at), until: ts(r.until) });
  return {
    ...sqlTogether(sql),
    ...sqlWonders(sql),
    ...sqlTour(sql),
    ...sqlIsles(sql),
    ...sqlMazes(sql),
    ...sqlDuels(sql),
    async record(owner) { const r = await sql`select data from records where owner_id = ${owner}`; return r.length ? (r[0].data as PlayRecord) : null; },
    async putRecord(owner, r) { await sql`insert into records (owner_id, data) values (${owner}, ${JSON.stringify(r)}::jsonb) on conflict (owner_id) do update set data = excluded.data`; },
    async putProfile(p) {
      await sql`insert into profiles (owner_id, name, title, residents, townhall, guild_id, updated_at, crest)
                values (${p.owner}, ${p.name}, ${p.title}, ${p.residents}, ${p.townhall}, ${p.guildId}, ${iso(p.updatedAt)}, ${p.crest ?? null})
                on conflict (owner_id) do update set name = excluded.name, title = excluded.title, residents = excluded.residents,
                  townhall = excluded.townhall, guild_id = excluded.guild_id, updated_at = excluded.updated_at, crest = excluded.crest`;
    },
    async profile(o) { const r = await sql`select * from profiles where owner_id = ${o}`; return r.length ? profile(r[0]) : null; },
    async towns(except, limit) { return (await sql`select * from profiles where owner_id <> ${except} order by updated_at desc limit ${limit}`).map(profile); },
    async addHelp(h) {
      const r = await sql`insert into helps (helper, target, day) values (${h.helper}, ${h.target}, ${h.day}) on conflict do nothing returning day`;
      return r.length > 0;
    },
    async helpsGiven(helper, day) { return Number((await sql`select count(*) as n from helps where helper = ${helper} and day = ${day}`)[0].n); },
    async helpedToday(helper, day) { return (await sql`select target from helps where helper = ${helper} and day = ${day} order by target`).map((r) => String(r.target)); },
    async helpsReceived(target, day) { return Number((await sql`select count(*) as n from helps where target = ${target} and day = ${day}`)[0].n); },
    async claimHelps(target) { return (await sql`update helps set claimed = true where target = ${target} and not claimed returning day`).length; },
    async createGuild(g) {
      const r = await sql`insert into guilds (name, tag, created_by, created_at) values (${g.name}, ${g.tag}, ${g.createdBy}, ${iso(g.createdAt)})
                          on conflict do nothing returning *`;
      return r.length ? guild(r[0]) : null;
    },
    async guild(id) { const r = await sql`select * from guilds where id = ${id}`; return r.length ? guild(r[0]) : null; },
    async contribute(id, value, goal, maxLevel) {
      // One statement, so two members giving at once both count.
      const r = await sql`update guilds set
          level = least(${maxLevel}, level + (progress + ${value}) / ${goal}),
          progress = case when level + (progress + ${value}) / ${goal} >= ${maxLevel} then least(${goal}, progress + ${value}) else (progress + ${value}) % ${goal} end
        where id = ${id} returning *`;
      return r.length ? guild(r[0]) : null;
    },
    async top(limit) { return (await sql`select * from profiles order by residents desc, townhall desc, owner_id collate "C" limit ${limit}`).map(profile); },
    async addGift(g) {
      const r = await sql`insert into gifts (sender, recipient, good, amount, day) values (${g.sender}, ${g.recipient}, ${g.good}, ${g.amount}, ${g.day})
                          on conflict do nothing returning id`;
      return r.length > 0;
    },
    async claimGifts(recipient) { return (await sql`update gifts set claimed = true where recipient = ${recipient} and not claimed returning *`).map(gift); },
    async addConvoy(c, perDay) {
      // The day's cap is checked in the same statement as the insert.
      const r = await sql`insert into convoys (sender, recipient, good, amount, sent_at, arrive_at, day)
                          select ${c.sender}, ${c.recipient}, ${c.good}, ${c.amount}, ${iso(c.sentAt)}, ${iso(c.arriveAt)}, ${c.day}
                          where (select count(*) from convoys where sender = ${c.sender} and day = ${c.day}) < ${perDay}
                          returning *`;
      return r.length ? convoy(r[0]) : null;
    },
    async convoysOf(owner, now) {
      return (await sql`select * from convoys where (sender = ${owner} or recipient = ${owner})
                         and (arrive_at > ${iso(now)} or (recipient = ${owner} and not claimed)) order by sent_at desc limit 50`).map(convoy);
    },
    async convoysOnRoad(now, limit) {
      return (await sql`select * from convoys where sent_at <= ${iso(now)} and arrive_at > ${iso(now)} order by sent_at desc limit ${limit}`).map(convoy);
    },
    async claimConvoys(recipient, now) {
      return (await sql`update convoys set claimed = true where recipient = ${recipient} and not claimed and arrive_at <= ${iso(now)} returning *`).map(convoy);
    },
    async guilds(limit) {
      const r = await sql`select g.*, (select count(*) from profiles p where p.guild_id = g.id) as members from guilds g order by g.id limit ${limit}`;
      return r.map((x) => ({ ...guild(x), members: Number(x.members) }));
    },
    async members(id) { return (await sql`select * from profiles where guild_id = ${id} order by residents desc`).map(profile); },
    async setGuild(owner, id) { await sql`update profiles set guild_id = ${id} where owner_id = ${owner}`; },
    async addOffer(o) {
      const r = await sql`insert into offers (seller, give, give_amount, want, want_amount, created_at)
                          values (${o.seller}, ${o.give}, ${o.giveAmount}, ${o.want}, ${o.wantAmount}, ${iso(o.createdAt)}) returning *`;
      return offer(r[0]);
    },
    async openOffers(except, limit) {
      return (await sql`select * from offers where taker is null and not cancelled and seller <> ${except} order by created_at desc limit ${limit}`).map(offer);
    },
    async myOffers(seller) { return (await sql`select * from offers where seller = ${seller} and not settled and not cancelled order by created_at desc`).map(offer); },
    async take(id, taker, at) {
      const r = await sql`update offers set taker = ${taker}, taken_at = ${iso(at)}
                          where id = ${id} and taker is null and not cancelled and seller <> ${taker} returning *`;
      return r.length ? offer(r[0]) : null;
    },
    async cancel(id, seller) {
      const r = await sql`update offers set cancelled = true where id = ${id} and seller = ${seller} and taker is null and not cancelled returning *`;
      return r.length ? offer(r[0]) : null;
    },
    async settle(seller) { return (await sql`update offers set settled = true where seller = ${seller} and taker is not null and not settled returning *`).map(offer); },
    async addInvite(i) {
      const r = await sql`insert into invites (invitee, inviter, at, rewarded) values (${i.invitee}, ${i.inviter}, ${iso(i.at)}, ${i.rewarded}) on conflict do nothing returning inviter`;
      return r.length > 0;
    },
    async rewardInvites(inviter, hall) {
      return (await sql`update invites i set rewarded = true from profiles p where i.inviter = ${inviter} and not i.rewarded and p.owner_id = i.invitee and p.townhall >= ${hall} returning i.invitee`).map((r) => r.invitee as string);
    },
    async invitesOf(inviter, limit) {
      return (await sql`select * from invites where inviter = ${inviter} order by at desc, invitee limit ${limit}`).map((r) => ({ inviter: r.inviter as string, invitee: r.invitee as string, at: ts(r.at), rewarded: !!r.rewarded }));
    },
    async addWarGift(g) { await sql`insert into war_gifts (owner_id, guild_id, week, value) values (${g.owner}, ${g.guildId}, ${g.week}, ${g.value})`; },
    async standings(week, limit) {
      const r = await sql`select w.guild_id, g.name, g.tag, sum(w.value) as score from war_gifts w join guilds g on g.id = w.guild_id
                          where w.week = ${week} group by w.guild_id, g.name, g.tag order by score desc, w.guild_id limit ${limit}`;
      return r.map((x) => ({ guildId: Number(x.guild_id), name: x.name as string, tag: x.tag as string, score: Number(x.score) }));
    },
    async warGuildOf(owner, week) {
      const r = await sql`select guild_id from war_gifts where owner_id = ${owner} and week = ${week} order by id desc limit 1`;
      return r.length ? Number(r[0].guild_id) : null;
    },
    async claimWar(owner, week) { return (await sql`insert into war_claims (owner_id, week) values (${owner}, ${week}) on conflict do nothing returning week`).length > 0; },
    async addLot(l) {
      const r = await sql`insert into lots (seller, good, amount, min_bid, ends_at) values (${l.seller}, ${l.good}, ${l.amount}, ${l.minBid}, ${iso(l.endsAt)}) returning *`;
      return lot(r[0]);
    },
    async openLots(now, limit) { return (await sql`select * from lots where ends_at > ${iso(now)} order by ends_at limit ${limit}`).map(lot); },
    async myLots(seller) { return (await sql`select * from lots where seller = ${seller} and not seller_settled order by ends_at`).map(lot); },
    async bid(id, bidder, amount, now) {
      // One statement: the raise, and the beaten bid owed back, happen together or not at all.
      const r = await sql`with old as (select id, high_bid, high_bidder from lots where id = ${id} for update),
          up as (update lots l set high_bid = ${amount}, high_bidder = ${bidder} from old
                 where l.id = old.id and l.ends_at > ${iso(now)} and l.seller <> ${bidder}
                   and ${amount} >= case when old.high_bid = 0 then l.min_bid else greatest(old.high_bid + 1, ceil(old.high_bid * 1.05)) end
                 returning l.*),
          back as (insert into refunds (bidder, amount) select old.high_bidder, old.high_bid from old, up where old.high_bidder is not null)
        select * from up`;
      return r.length ? lot(r[0]) : null;
    },
    async settleAuctions(owner, now) {
      const won = (await sql`update lots set buyer_settled = true where high_bidder = ${owner} and not buyer_settled and ends_at <= ${iso(now)} returning *`).map(lot);
      const mine = (await sql`update lots set seller_settled = true where seller = ${owner} and not seller_settled and ends_at <= ${iso(now)} returning *`).map(lot);
      const back = await sql`update refunds set claimed = true where bidder = ${owner} and not claimed returning amount`;
      return { won, sold: mine.filter((l) => l.highBidder), unsold: mine.filter((l) => !l.highBidder), refunds: back.reduce((a, x) => a + Number(x.amount), 0) };
    },
    async putPlea(p) {
      await sql`insert into pleas (owner_id, kind, at, until) values (${p.owner}, ${p.kind}, ${iso(p.at)}, ${iso(p.until)})
                on conflict (owner_id) do update set kind = excluded.kind, at = excluded.at, until = excluded.until`;
    },
    async pleas(except, now, limit) { return (await sql`select * from pleas where owner_id <> ${except} and until > ${iso(now)} order by at desc limit ${limit}`).map(plea); },
    async plea(owner, now) { const r = await sql`select * from pleas where owner_id = ${owner} and until > ${iso(now)}`; return r.length ? plea(r[0]) : null; },
    async addRelief(x) {
      return (await sql`insert into relief (sender, recipient, good, amount, day) values (${x.sender}, ${x.recipient}, ${x.good}, ${x.amount}, ${x.day})
                        on conflict do nothing returning id`).length > 0;
    },
    async claimRelief(recipient) {
      return (await sql`update relief set claimed = true where recipient = ${recipient} and not claimed returning *`).map((x) => ({
        id: Number(x.id), sender: x.sender as string, recipient: x.recipient as string, good: x.good as Resource, amount: Number(x.amount), day: Number(x.day), claimed: true,
      }));
    },
  };
}
