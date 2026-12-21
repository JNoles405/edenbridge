// Social features on the server (docs/SERVER_PLAN.md, phase 3): visits,
// helping neighbours, guilds, the player market and invite links. Pure apart
// from the store it is given, like cities.ts, so every rule is tested without
// a database. One route (src/app/api/social/route.ts) sends each action here.
//
// What a city gains or pays is applied by the player's own game (the commands
// in src/game/social.ts); the server keeps the shared record and makes sure
// each thing happens once: an offer is taken by one buyer, a help counted once
// a day, an invite rewarded once.

import { BUILDINGS, GIFT_MAX, GUILD_MAX_LEVEL, GUILD_PROJECT_GOAL, MAX_OFFER, projectValue, RESOURCES, GUILD_MAX_MEMBERS, HELPS_PER_DAY, analyze, offerProblem, titleOf, DAY_MS, type GameState, type MarketOffer, type Resource } from "../game";
import type { CityStore, Sql } from "./cities";

export interface Profile {
  owner: string;
  name: string;
  title: string;
  residents: number;
  townhall: number;
  guildId: number | null;
  updatedAt: number;
}

export interface Guild { id: number; name: string; tag: string; createdBy: string; createdAt: number; level: number; progress: number }
export interface StoredGift { id: number; sender: string; recipient: string; good: Resource; amount: number; day: number; claimed: boolean }
export interface Help { helper: string; target: string; day: number; claimed: boolean }
export interface StoredOffer extends MarketOffer { createdAt: number; taker: string | null; takenAt: number | null; settled: boolean; cancelled: boolean }
export interface Invite { inviter: string; invitee: string; at: number; rewarded: boolean }

/** Where the shared records live. Each method is one statement in Postgres. */
export interface SocialStore {
  putProfile(p: Profile): Promise<void>;
  profile(owner: string): Promise<Profile | null>;
  /** Recently active towns, newest first, not counting `except`. */
  towns(except: string, limit: number): Promise<Profile[]>;

  /** Record a help; false if this helper already helped this town today. */
  addHelp(h: Help): Promise<boolean>;
  helpsGiven(helper: string, day: number): Promise<number>;
  helpsReceived(target: string, day: number): Promise<number>;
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
  /** Mark the inviter's unrewarded invites rewarded; returns how many. */
  rewardInvites(inviter: string): Promise<number>;
}

export const MAX_OPEN_OFFERS = 5;

/** The public face of a town, from its save. */
export function profileOf(owner: string, s: GameState, name: string | null, now: number): Profile {
  const a = analyze(s);
  return {
    owner, name: (name ?? s.name ?? "").trim().slice(0, 32) || `Edenbridge ${owner.slice(-4)}`, title: titleOf(s).name,
    residents: a.residents, townhall: a.townhallLevel, guildId: s.guild?.id ?? null, updatedAt: now,
  };
}

/** What a visitor may see of another town: the layout and its standing, not its stores. */
export function visitView(s: GameState) {
  return {
    seed: s.seed, island: s.island, buildings: s.buildings.map(({ id, type, level, x, y }) => ({ id, type, level, x, y })),
    title: titleOf(s).name, residents: analyze(s).residents, achievements: s.achievements?.length ?? 0,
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
    case "rename": {
      const name = str(body.name, 32);
      if (name.length < 3) return no("A town name needs 3 to 32 letters");
      const me = await store.profile(owner);
      if (!me) return no("Save your city first");
      await store.putProfile({ ...me, name });
      return { ok: true };
    }

    case "towns":
      return { ok: true, towns: await store.towns(owner, 500) };

    case "visit": {
      const target = str(body.owner, 64);
      if (!target) return no("Which town?");
      const city = await cities.get(target);
      if (!city) return no("That town has no city yet");
      const p = await store.profile(target);
      return { ok: true, town: { ...visitView(city.state), name: p?.name ?? "A town", owner: target } };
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
      return { ok: true, guilds: await store.guilds(50) };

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
      return { ok: true, guild: { id: g.id, name: g.name, tag: g.tag, members: members.length, level: g.level, progress: g.progress, goal: GUILD_PROJECT_GOAL }, members };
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
      const g = await store.contribute(me.guildId, projectValue(good as Resource, amount), GUILD_PROJECT_GOAL, GUILD_MAX_LEVEL);
      return g ? { ok: true, guild: { id: g.id, name: g.name, tag: g.tag, level: g.level, progress: g.progress } } : no("No such guild");
    }

    case "acceptInvite": {
      const inviter = str(body.inviter, 64);
      if (!inviter || inviter === owner) return no("Not a friend's invite");
      if (!(await store.profile(inviter))) return no("That invite is not valid");
      if (!(await store.addInvite({ inviter, invitee: owner, at: now, rewarded: false }))) return no("You have already accepted an invite");
      return { ok: true };
    }

    case "claimInvites":
      return { ok: true, friends: await store.rewardInvites(owner) };

    default:
      return no("Unknown action");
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
  const copy = <T>(v: T) => structuredClone(v);
  return {
    async putProfile(p) { profiles.set(p.owner, copy(p)); },
    async profile(o) { return copy(profiles.get(o) ?? null); },
    async towns(except, limit) { return copy([...profiles.values()].filter((p) => p.owner !== except).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, limit)); },
    async addHelp(h) {
      if (helps.some((x) => x.helper === h.helper && x.target === h.target && x.day === h.day)) return false;
      helps.push(copy(h));
      return true;
    },
    async helpsGiven(helper, day) { return helps.filter((h) => h.helper === helper && h.day === day).length; },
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
    async top(limit) { return copy([...profiles.values()].sort((a, b) => b.residents - a.residents || b.townhall - a.townhall).slice(0, limit)); },
    async addGift(g) {
      if (gifts.some((x) => x.sender === g.sender && x.day === g.day)) return false;
      gifts.push({ ...copy(g), id: gifts.length + 1, claimed: false });
      return true;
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
    async rewardInvites(inviter) {
      const due = invites.filter((i) => i.inviter === inviter && !i.rewarded);
      for (const i of due) i.rewarded = true;
      return due.length;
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
  });
  const offer = (r: Record<string, unknown>): StoredOffer => ({
    id: Number(r.id), seller: r.seller as string, give: r.give as Resource, giveAmount: Number(r.give_amount), want: r.want as Resource,
    wantAmount: Number(r.want_amount), createdAt: ts(r.created_at), taker: (r.taker as string) ?? null, takenAt: r.taken_at ? ts(r.taken_at) : null,
    settled: !!r.settled, cancelled: !!r.cancelled,
  });
  const guild = (r: Record<string, unknown>): Guild => ({ id: Number(r.id), name: r.name as string, tag: r.tag as string, createdBy: r.created_by as string, createdAt: ts(r.created_at), level: Number(r.level ?? 0), progress: Number(r.progress ?? 0) });
  const gift = (r: Record<string, unknown>): StoredGift => ({ id: Number(r.id), sender: r.sender as string, recipient: r.recipient as string, good: r.good as Resource, amount: Number(r.amount), day: Number(r.day), claimed: !!r.claimed });
  const iso = (t: number) => new Date(t).toISOString();
  return {
    async putProfile(p) {
      await sql`insert into profiles (owner_id, name, title, residents, townhall, guild_id, updated_at)
                values (${p.owner}, ${p.name}, ${p.title}, ${p.residents}, ${p.townhall}, ${p.guildId}, ${iso(p.updatedAt)})
                on conflict (owner_id) do update set name = excluded.name, title = excluded.title, residents = excluded.residents,
                  townhall = excluded.townhall, guild_id = excluded.guild_id, updated_at = excluded.updated_at`;
    },
    async profile(o) { const r = await sql`select * from profiles where owner_id = ${o}`; return r.length ? profile(r[0]) : null; },
    async towns(except, limit) { return (await sql`select * from profiles where owner_id <> ${except} order by updated_at desc limit ${limit}`).map(profile); },
    async addHelp(h) {
      const r = await sql`insert into helps (helper, target, day) values (${h.helper}, ${h.target}, ${h.day}) on conflict do nothing returning day`;
      return r.length > 0;
    },
    async helpsGiven(helper, day) { return Number((await sql`select count(*) as n from helps where helper = ${helper} and day = ${day}`)[0].n); },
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
    async top(limit) { return (await sql`select * from profiles order by residents desc, townhall desc limit ${limit}`).map(profile); },
    async addGift(g) {
      const r = await sql`insert into gifts (sender, recipient, good, amount, day) values (${g.sender}, ${g.recipient}, ${g.good}, ${g.amount}, ${g.day})
                          on conflict do nothing returning id`;
      return r.length > 0;
    },
    async claimGifts(recipient) { return (await sql`update gifts set claimed = true where recipient = ${recipient} and not claimed returning *`).map(gift); },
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
      const r = await sql`insert into invites (invitee, inviter, at) values (${i.invitee}, ${i.inviter}, ${iso(i.at)}) on conflict do nothing returning inviter`;
      return r.length > 0;
    },
    async rewardInvites(inviter) { return (await sql`update invites set rewarded = true where inviter = ${inviter} and not rewarded returning invitee`).length; },
  };
}
