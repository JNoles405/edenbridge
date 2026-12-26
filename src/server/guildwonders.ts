// Guild wonders (game/guildwonders.ts): the shared record, in memory and in
// Postgres, and the actions. A gift is one statement, so two members giving at
// once both count and nobody gives more than the stage still lacks.

import { RAISE_HOURS, WONDER_STAGES, giftWorth, isGuildWonder, wonderDone, wonderGift, wonderNeeds, wonderScale, type GuildWonder, type GuildWonderId, type Resource } from "../game";
import type { Sql } from "./cities";

export interface WonderGift { guildId: number; kind: GuildWonderId; owner: string; stage: number; index: number; amount: number; needs: number[]; now: number; nextReady: number; worth: number }
export interface Giver { owner: string; value: number }

export interface WonderStore {
  /** Wonders of one guild, in the order they were begun. */
  wonders(guildId: number): Promise<GuildWonder[]>;
  /** Every guild's, for the map. */
  allWonders(limit: number): Promise<(GuildWonder & { guildId: number })[]>;
  /** False when it stands already, or another is not finished. */
  beginWonder(guildId: number, kind: GuildWonderId, scale: number, now: number): Promise<boolean>;
  /** Give to the stage; what was taken. The last gift closes the stage. */
  giveWonder(g: WonderGift): Promise<number>;
  givers(guildId: number, kind: GuildWonderId): Promise<Giver[]>;
  /** Finished wonders this player gave to and has not been thanked for; now marked. */
  claimWonders(owner: string, now: number): Promise<{ kind: GuildWonderId; value: number }[]>;
}

type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };
const no = (error: string): Reply => ({ ok: false, error });
type Who = { profile(o: string): Promise<{ name: string; guildId: number | null } | null>; members(id: number): Promise<{ owner: string }[]> };

export async function wonderAction(store: WonderStore, who: Who, owner: string, body: Record<string, unknown>, now: number, toWar: (guildId: number, value: number) => Promise<void>): Promise<Reply | null> {
  switch (body.action) {
    case "wonders": {
      const id = (await who.profile(owner))?.guildId;
      if (!id) return { ok: true, wonders: [], givers: [] };
      const wonders = await store.wonders(id), last = wonders.at(-1);
      const givers = last ? await Promise.all((await store.givers(id, last.kind)).slice(0, 20).map(async (g) => ({ ...g, name: (await who.profile(g.owner))?.name ?? "A town" }))) : [];
      return { ok: true, wonders, givers };
    }
    case "beginWonder": {
      if (!isGuildWonder(body.kind)) return no("Pick a wonder");
      const id = (await who.profile(owner))?.guildId;
      if (!id) return no("Join a guild first");
      return (await store.beginWonder(id, body.kind, wonderScale((await who.members(id)).length), now)) ? { ok: true } : no("Your guild has it, or is still building another");
    }
    case "giveWonder": {
      const amount = Number.isInteger(body.amount) ? (body.amount as number) : 0;
      if (!(amount >= 1)) return no("How much?");
      const id = (await who.profile(owner))?.guildId;
      if (!id) return no("Join a guild first");
      const w = (await store.wonders(id)).at(-1);
      if (!w) return no("Your guild has not begun a wonder");
      const g = wonderGift(w, body.good, now);
      if ("error" in g) return no(g.error);
      const worth = giftWorth(body.good as Resource);
      const took = await store.giveWonder({ guildId: id, kind: w.kind, owner, stage: w.stage, index: g.index, amount, needs: wonderNeeds(w).map(([, n]) => n), now, nextReady: now + RAISE_HOURS[w.stage] * 3_600_000, worth });
      if (!took) return no("Someone else has just brought the last of it");
      await toWar(id, Math.round(took * worth));
      const after = (await store.wonders(id)).find((x) => x.kind === w.kind)!;
      return { ok: true, took, wonder: after, closed: after.stage > w.stage };
    }
    case "claimWonders":
      return { ok: true, thanks: await store.claimWonders(owner, now) };
    default:
      return null;
  }
}

/** The kinds a guild has finished, for its members' bonuses. */
export const finishedOf = (list: GuildWonder[], now: number) => list.filter((w) => wonderDone(w, now)).map((w) => w.kind);

export function memoryWonders() {
  const all: (GuildWonder & { guildId: number })[] = [], gave: (Giver & { guildId: number; kind: GuildWonderId; claimed: boolean })[] = [];
  const pub = ({ kind, scale, stage, got, readyAt }: GuildWonder): GuildWonder => ({ kind, scale, stage, got: [...got], readyAt });
  const due = (owner: string, now: number) => gave.filter((g) => g.owner === owner && !g.claimed && all.some((w) => w.guildId === g.guildId && w.kind === g.kind && wonderDone(w, now)));
  const store: WonderStore = {
    async wonders(id) { return all.filter((w) => w.guildId === id).map(pub); },
    async allWonders(limit) { return all.slice(0, limit).map((w) => ({ ...pub(w), guildId: w.guildId })); },
    async beginWonder(guildId, kind, scale, now) {
      if (all.some((w) => w.guildId === guildId && (w.kind === kind || !wonderDone(w, now)))) return false;
      all.push({ guildId, kind, scale, stage: 0, got: [0, 0, 0], readyAt: now });
      return true;
    },
    async giveWonder(g) {
      const w = all.find((x) => x.guildId === g.guildId && x.kind === g.kind);
      if (!w || w.stage !== g.stage || w.readyAt > g.now) return 0;
      const took = Math.min(g.amount, g.needs[g.index] - w.got[g.index]);
      if (took <= 0) return 0;
      w.got[g.index] += took;
      if (g.needs.every((n, i) => w.got[i] >= n)) { w.stage++; w.got = [0, 0, 0]; w.readyAt = g.nextReady; }
      const mine = gave.find((x) => x.guildId === g.guildId && x.kind === g.kind && x.owner === g.owner), value = Math.round(took * g.worth);
      if (mine) mine.value += value; else gave.push({ guildId: g.guildId, kind: g.kind, owner: g.owner, value, claimed: false });
      return took;
    },
    async givers(id, kind) { return gave.filter((g) => g.guildId === id && g.kind === kind).sort((a, b) => b.value - a.value).map(({ owner, value }) => ({ owner, value })); },
    async claimWonders(owner, now) {
      const list = due(owner, now);
      for (const g of list) g.claimed = true;
      return list.map(({ kind, value }) => ({ kind, value }));
    },
  };
  return { store, due: (owner: string, now: number) => due(owner, now).length };
}

export function sqlWonders(sql: Sql): WonderStore {
  const iso = (t: number) => new Date(t).toISOString();
  const row = (r: Record<string, unknown>): GuildWonder => ({ kind: r.kind as GuildWonderId, scale: Number(r.scale), stage: Number(r.stage), got: [Number(r.got0), Number(r.got1), Number(r.got2)], readyAt: new Date(r.ready_at as string).getTime() });
  return {
    async wonders(id) { return (await sql`select * from guild_wonders where guild_id = ${id} order by id`).map(row); },
    async allWonders(limit) { return (await sql`select * from guild_wonders order by id limit ${limit}`).map((r) => ({ ...row(r), guildId: Number(r.guild_id) })); },
    async beginWonder(guildId, kind, scale, now) {
      return (await sql`insert into guild_wonders (guild_id, kind, scale, ready_at) select ${guildId}::int, ${kind}, ${scale}::int, ${iso(now)}::timestamptz
                        where not exists (select 1 from guild_wonders where guild_id = ${guildId} and (stage < ${WONDER_STAGES} or ready_at > ${iso(now)}))
                        on conflict do nothing returning id`).length > 0;
    },
    async giveWonder(g) {
      const add = [0, 1, 2].map((i) => (i === g.index ? g.amount : 0)), [n0, n1, n2] = g.needs;
      const r = await sql`with old as (select * from guild_wonders where guild_id = ${g.guildId} and kind = ${g.kind} and stage = ${g.stage} and ready_at <= ${iso(g.now)} for update),
          c as (select id, got0 + got1 + got2 as had, least(${n0}::int, got0 + ${add[0]}::int) as x0, least(${n1}::int, got1 + ${add[1]}::int) as x1, least(${n2}::int, got2 + ${add[2]}::int) as x2 from old),
          f as (select *, x0 + x1 + x2 - had as took, x0 >= ${n0}::int and x1 >= ${n1}::int and x2 >= ${n2}::int as filled from c),
          up as (update guild_wonders w set stage = w.stage + case when filled then 1 else 0 end, got0 = case when filled then 0 else x0 end, got1 = case when filled then 0 else x1 end, got2 = case when filled then 0 else x2 end,
            ready_at = case when filled then ${iso(g.nextReady)}::timestamptz else w.ready_at end from f where w.id = f.id and took > 0 returning took),
          gv as (insert into wonder_givers (guild_id, kind, owner_id, value) select ${g.guildId}::int, ${g.kind}, ${g.owner}, round(took * ${g.worth}::numeric)::int from up
            on conflict (guild_id, kind, owner_id) do update set value = wonder_givers.value + excluded.value)
        select took from up`;
      return r.length ? Number(r[0].took) : 0;
    },
    async givers(id, kind) { return (await sql`select owner_id, value from wonder_givers where guild_id = ${id} and kind = ${kind} order by value desc, owner_id limit 50`).map((r) => ({ owner: r.owner_id as string, value: Number(r.value) })); },
    async claimWonders(owner, now) {
      return (await sql`update wonder_givers g set claimed = true from guild_wonders w where g.owner_id = ${owner} and not g.claimed and w.guild_id = g.guild_id and w.kind = g.kind
                          and w.stage >= ${WONDER_STAGES} and w.ready_at <= ${iso(now)} returning g.kind, g.value`).map((r) => ({ kind: r.kind as GuildWonderId, value: Number(r.value) }));
    },
  };
}
