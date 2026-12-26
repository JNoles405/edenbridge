// Guild phrases, requests for goods and fairs (game/asks.ts, game/fairs.ts):
// the shared record, in memory and in Postgres, and the rules. Part of the
// social store (social.ts), kept apart only for size. As everywhere on the
// server, what must happen once happens in one statement.

import {
  INVITE_TOWNHALL, WONDER_STAGES, ASKS_PER_DAY, GOODS_ASK_MS, DAY_MS, FAIR_MAX_STALLS, FAIR_MS, FAIR_STARTS, PHRASES_PER_HOUR, askProblem, isPhrase, isStall, isTheme,
  type GoodsAsk, type GuestFair, type FairStall, type FairTheme, type GuildNote, type PhraseId, type Resource, type StallId,
} from "../game";
import type { Sql } from "./cities";

export interface AskLoad { id: number; sender: string; good: Resource; amount: number }
/** What waits for a player who has not looked: how many of each. */
export interface Waiting { parcels: number; sales: number; asks: number; notes: number }

export interface TogetherStore {
  /** Say a phrase; false when this player has said `perHour` in the last hour. */
  addNote(n: Omit<GuildNote, "id"> & { guildId: number }, perHour: number): Promise<boolean>;
  notes(guildId: number, limit: number): Promise<GuildNote[]>;

  /** GoodsAsk for goods; null when one is still open or `perDay` were made today. */
  addAsk(a: Omit<GoodsAsk, "id" | "filled">, day: number, perDay: number): Promise<GoodsAsk | null>;
  openAsks(now: number, limit: number): Promise<GoodsAsk[]>;
  closeAsk(owner: string, now: number): Promise<void>;
  /** Fill up to `amount` of a request; what was taken, or null when it is closed. */
  fillAsk(id: number, sender: string, amount: number, now: number): Promise<{ ask: GoodsAsk; took: number } | null>;
  claimAskLoads(owner: string): Promise<AskLoad[]>;

  /** Announce a fair; null when this host has one that is not over. */
  addFair(f: Omit<GuestFair, "id">, now: number): Promise<GuestFair | null>;
  /** Fairs announced or open, soonest first, with their stalls. */
  fairs(now: number, limit: number): Promise<{ fair: GuestFair; stalls: FairStall[] }[]>;
  /** Send a stall; false when the fair is over, full, one's own or already has one of ours. */
  addStall(x: FairStall, max: number, now: number): Promise<boolean>;
  /** Ended fairs of this host not yet paid, now marked paid. */
  settleHosted(host: string, now: number): Promise<{ fair: GuestFair; stalls: FairStall[] }[]>;
  /** Our stalls at ended fairs not yet paid, now marked paid; `stalls` counts all the stalls there. */
  settleStalls(sender: string, now: number): Promise<{ fair: GuestFair; stall: FairStall; stalls: number }[]>;

  /** What waits for this player: things to collect, requests they could fill, phrases since `since`. */
  waiting(owner: string, guildId: number | null, since: number, now: number): Promise<Waiting>;
}

type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };
const no = (error: string): Reply => ({ ok: false, error });
const int = (v: unknown) => (Number.isInteger(v) ? (v as number) : NaN);

/** The actions of this part, or null for one it does not know. */
export async function togetherAction(store: TogetherStore, who: { profile(o: string): Promise<{ name: string; guildId: number | null } | null> }, owner: string, body: Record<string, unknown>, now: number): Promise<Reply | null> {
  const day = Math.floor(now / DAY_MS);
  const nameOf = async (o: string) => (await who.profile(o))?.name ?? "a town";
  switch (body.action) {
    case "say": {
      if (!isPhrase(body.phrase)) return no("Pick a phrase");
      const me = await who.profile(owner);
      if (!me?.guildId) return no("Join a guild first");
      return (await store.addNote({ guildId: me.guildId, owner, phrase: body.phrase, at: now }, PHRASES_PER_HOUR)) ? { ok: true } : no("That is enough talk for this hour");
    }
    case "notes": {
      const me = await who.profile(owner);
      return { ok: true, notes: me?.guildId ? await store.notes(me.guildId, 30) : [] };
    }

    case "ask": {
      const why = askProblem(body.good, body.amount);
      if (why) return no(why);
      if (!(await who.profile(owner))) return no("Save your city first");
      const a = await store.addAsk({ owner, good: body.good as Resource, amount: body.amount as number, at: now, until: now + GOODS_ASK_MS }, day, ASKS_PER_DAY);
      return a ? { ok: true, ask: a } : no(`One request at a time, ${ASKS_PER_DAY} a day`);
    }
    case "asks": {
      const list = await store.openAsks(now, 60), mine = list.find((a) => a.owner === owner) ?? null, me = await who.profile(owner);
      const others = await Promise.all(list.filter((a) => a.owner !== owner).map(async (a) => { const p = await who.profile(a.owner); return { ...a, name: p?.name ?? "A town", friend: !!me?.guildId && p?.guildId === me.guildId }; }));
      return { ok: true, mine, asks: others.sort((a, b) => Number(b.friend) - Number(a.friend) || a.until - b.until) };
    }
    case "closeAsk":
      await store.closeAsk(owner, now);
      return { ok: true };
    case "fillAsk": {
      const id = int(body.id), amount = int(body.amount);
      if (Number.isNaN(id) || !(amount >= 1)) return no("How much?");
      const r = await store.fillAsk(id, owner, amount, now);
      return r ? { ok: true, took: r.took, good: r.ask.good, last: r.ask.filled >= r.ask.amount } : no("Someone else has filled it, or it was withdrawn");
    }
    case "claimAsks": {
      const got = await store.claimAskLoads(owner);
      return { ok: true, gifts: await Promise.all(got.map(async (g) => ({ ...g, senderName: await nameOf(g.sender) }))) };
    }

    case "holdFair": {
      if (!isTheme(body.theme)) return no("Pick a kind of fair");
      if (!FAIR_STARTS.includes(body.minutes as number)) return no("Pick when it opens");
      if (!(await who.profile(owner))) return no("Save your city first");
      const opensAt = now + (body.minutes as number) * 60_000;
      const fair = await store.addFair({ host: owner, theme: body.theme, opensAt, endsAt: opensAt + FAIR_MS }, now);
      return fair ? { ok: true, fair } : no("Your last fair is not over yet");
    }
    case "fairs": {
      const list = await store.fairs(now, 40);
      return { ok: true, fairs: await Promise.all(list.map(async (f) => ({ ...f, hostName: await nameOf(f.fair.host), stalls: await Promise.all(f.stalls.map(async (x) => ({ ...x, from: await nameOf(x.sender) }))) }))) };
    }
    case "sendStall": {
      const id = int(body.id), size = int(body.size);
      if (Number.isNaN(id) || !isStall(body.kind)) return no("Pick a stall");
      if (!(size >= 1 && size <= 10)) return no("Bad size");
      if (!(await who.profile(owner))) return no("Save your city first");
      return (await store.addStall({ fair: id, sender: owner, kind: body.kind, size }, FAIR_MAX_STALLS, now)) ? { ok: true } : no("That fair is full or over, or you have a stall there");
    }
    case "settleFairs": {
      const [hosted, sent] = [await store.settleHosted(owner, now), await store.settleStalls(owner, now)];
      return { ok: true, hosted: hosted.map((h) => ({ fair: h.fair, kinds: h.stalls.map((x) => x.kind) })),
        sent: await Promise.all(sent.map(async (x) => ({ fair: x.fair, hostName: await nameOf(x.fair.host), kind: x.stall.kind, size: x.stall.size, stalls: x.stalls }))) };
    }

    case "waiting": {
      const me = await who.profile(owner);
      const since = typeof body.since === "number" && Number.isFinite(body.since) ? Math.min(now, Math.max(0, body.since)) : 0;
      const mine = (await store.fairs(now, 40)).find((f) => f.fair.host === owner);
      return { ok: true, ...(await store.waiting(owner, me?.guildId ?? null, since, now)),
        fair: mine ? { fair: mine.fair, stalls: await Promise.all(mine.stalls.map(async (x) => ({ from: await nameOf(x.sender), kind: x.kind }))) } : null };
    }
    default:
      return null;
  }
}

/** The parts of the memory store this one counts for `waiting`. */
export interface MemoryPeek { parcels(owner: string, now: number): number; sales(owner: string, now: number): number }

export function memoryTogether(peek: MemoryPeek): TogetherStore {
  const notes: (GuildNote & { guildId: number })[] = [], asks: (GoodsAsk & { day: number })[] = [], loads: (AskLoad & { owner: string; claimed: boolean })[] = [];
  const fairs: (GuestFair & { settled: boolean })[] = [], stalls: (FairStall & { settled: boolean })[] = [];
  const pubAsk = ({ id, owner, good, amount, filled, at, until }: GoodsAsk): GoodsAsk => ({ id, owner, good, amount, filled, at, until });
  const pubFair = ({ id, host, theme, opensAt, endsAt }: GuestFair): GuestFair => ({ id, host, theme, opensAt, endsAt });
  const pubStall = ({ fair, sender, kind, size }: FairStall): FairStall => ({ fair, sender, kind, size });
  const at = (id: number) => stalls.filter((x) => x.fair === id).map(pubStall);
  const open = (now: number) => asks.filter((a) => a.until > now && a.filled < a.amount);
  return {
    async addNote(n, perHour) {
      if (notes.filter((x) => x.owner === n.owner && x.at > n.at - 3_600_000).length >= perHour) return false;
      notes.push({ ...n, id: notes.length + 1 });
      return true;
    },
    async notes(g, limit) { return notes.filter((n) => n.guildId === g).slice(-limit).reverse().map(({ id, owner, phrase, at }) => ({ id, owner, phrase, at })); },
    async addAsk(a, day, perDay) {
      if (open(a.at).some((x) => x.owner === a.owner) || asks.filter((x) => x.owner === a.owner && x.day === day).length >= perDay) return null;
      const row = { ...a, id: asks.length + 1, filled: 0, day };
      asks.push(row);
      return pubAsk(row);
    },
    async openAsks(now, limit) { return open(now).sort((a, b) => a.until - b.until).slice(0, limit).map(pubAsk); },
    async closeAsk(owner, now) { for (const a of open(now)) if (a.owner === owner) a.until = now; },
    async fillAsk(id, sender, amount, now) {
      const a = open(now).find((x) => x.id === id);
      if (!a || a.owner === sender) return null;
      const took = Math.min(amount, a.amount - a.filled);
      a.filled += took;
      loads.push({ id: loads.length + 1, owner: a.owner, sender, good: a.good, amount: took, claimed: false });
      return { ask: pubAsk(a), took };
    },
    async claimAskLoads(owner) {
      const due = loads.filter((l) => l.owner === owner && !l.claimed);
      for (const l of due) l.claimed = true;
      return due.map(({ id, sender, good, amount }) => ({ id, sender, good, amount }));
    },
    async addFair(f, now) {
      if (fairs.some((x) => x.host === f.host && x.endsAt > now)) return null;
      const row = { ...f, id: fairs.length + 1, settled: false };
      fairs.push(row);
      return pubFair(row);
    },
    async fairs(now, limit) { return fairs.filter((f) => f.endsAt > now).sort((a, b) => a.opensAt - b.opensAt).slice(0, limit).map((f) => ({ fair: pubFair(f), stalls: at(f.id) })); },
    async addStall(x, max, now) {
      const f = fairs.find((y) => y.id === x.fair);
      if (!f || f.endsAt <= now || f.host === x.sender || at(f.id).length >= max || at(f.id).some((y) => y.sender === x.sender)) return false;
      stalls.push({ ...x, settled: false });
      return true;
    },
    async settleHosted(host, now) {
      const due = fairs.filter((f) => f.host === host && f.endsAt <= now && !f.settled);
      for (const f of due) f.settled = true;
      return due.map((f) => ({ fair: pubFair(f), stalls: at(f.id) }));
    },
    async settleStalls(sender, now) {
      const due = stalls.filter((x) => x.sender === sender && !x.settled && fairs.some((f) => f.id === x.fair && f.endsAt <= now));
      for (const x of due) x.settled = true;
      return due.map((x) => ({ fair: pubFair(fairs.find((f) => f.id === x.fair)!), stall: pubStall(x), stalls: at(x.fair).length }));
    },
    async waiting(owner, guildId, since, now) {
      return {
        parcels: peek.parcels(owner, now) + loads.filter((l) => l.owner === owner && !l.claimed).length,
        sales: peek.sales(owner, now) + fairs.filter((f) => f.host === owner && f.endsAt <= now && !f.settled).length
          + stalls.filter((x) => x.sender === owner && !x.settled && fairs.some((f) => f.id === x.fair && f.endsAt <= now)).length,
        asks: open(now).filter((a) => a.owner !== owner && a.at > since).length,
        notes: guildId ? notes.filter((n) => n.guildId === guildId && n.owner !== owner && n.at > since).length : 0,
      };
    },
  };
}

export function sqlTogether(sql: Sql): TogetherStore {
  const ts = (v: unknown) => new Date(v as string).getTime(), iso = (t: number) => new Date(t).toISOString();
  const ask = (r: Record<string, unknown>): GoodsAsk => ({ id: Number(r.id), owner: r.owner_id as string, good: r.good as Resource, amount: Number(r.amount), filled: Number(r.filled), at: ts(r.at), until: ts(r.until) });
  const fair = (r: Record<string, unknown>): GuestFair => ({ id: Number(r.id), host: r.host as string, theme: r.theme as FairTheme, opensAt: ts(r.opens_at), endsAt: ts(r.ends_at) });
  const stall = (r: Record<string, unknown>): FairStall => ({ fair: Number(r.fair_id), sender: r.sender as string, kind: r.kind as StallId, size: Number(r.size) });
  const withStalls = async (list: GuestFair[]) => {
    if (!list.length) return [];
    // One query for all of them: ids go as a comma list, since the driver sends plain values.
    const all = (await sql`select * from fair_stalls where fair_id = any(string_to_array(${list.map((f) => f.id).join(",")}, ',')::int[]) order by id`).map(stall);
    return list.map((f) => ({ fair: f, stalls: all.filter((x) => x.fair === f.id) }));
  };
  return {
    async addNote(n, perHour) {
      return (await sql`insert into guild_notes (guild_id, owner_id, phrase, at) select ${n.guildId}, ${n.owner}, ${n.phrase}, ${iso(n.at)}
                        where (select count(*) from guild_notes where owner_id = ${n.owner} and at > ${iso(n.at - 3_600_000)}) < ${perHour} returning id`).length > 0;
    },
    async notes(g, limit) {
      return (await sql`select * from guild_notes where guild_id = ${g} order by id desc limit ${limit}`).map((r) => ({ id: Number(r.id), owner: r.owner_id as string, phrase: r.phrase as PhraseId, at: ts(r.at) }));
    },
    async addAsk(a, day, perDay) {
      const r = await sql`insert into asks (owner_id, good, amount, at, until, day) select ${a.owner}, ${a.good}, ${a.amount}, ${iso(a.at)}, ${iso(a.until)}, ${day}
                          where not exists (select 1 from asks where owner_id = ${a.owner} and until > ${iso(a.at)} and filled < amount)
                            and (select count(*) from asks where owner_id = ${a.owner} and day = ${day}) < ${perDay} returning *`;
      return r.length ? ask(r[0]) : null;
    },
    async openAsks(now, limit) { return (await sql`select * from asks where until > ${iso(now)} and filled < amount order by until, id limit ${limit}`).map(ask); },
    async closeAsk(owner, now) { await sql`update asks set until = ${iso(now)} where owner_id = ${owner} and until > ${iso(now)} and filled < amount`; },
    async fillAsk(id, sender, amount, now) {
      // One statement: the load is recorded for exactly what the request still lacked.
      const r = await sql`with old as (select id, filled from asks where id = ${id} and owner_id <> ${sender} and until > ${iso(now)} and filled < amount for update),
          up as (update asks a set filled = least(a.amount, old.filled + ${amount}) from old where a.id = old.id returning a.*, a.filled - old.filled as took),
          put as (insert into ask_loads (owner_id, sender, good, amount) select owner_id, ${sender}, good, took from up)
        select * from up`;
      return r.length ? { ask: ask(r[0]), took: Number(r[0].took) } : null;
    },
    async claimAskLoads(owner) {
      return (await sql`update ask_loads set claimed = true where owner_id = ${owner} and not claimed returning *`)
        .map((r) => ({ id: Number(r.id), sender: r.sender as string, good: r.good as Resource, amount: Number(r.amount) }));
    },
    async addFair(f, now) {
      const r = await sql`insert into fairs (host, theme, opens_at, ends_at) select ${f.host}, ${f.theme}, ${iso(f.opensAt)}, ${iso(f.endsAt)}
                          where not exists (select 1 from fairs where host = ${f.host} and ends_at > ${iso(now)}) returning *`;
      return r.length ? fair(r[0]) : null;
    },
    async fairs(now, limit) { return withStalls((await sql`select * from fairs where ends_at > ${iso(now)} order by opens_at, id limit ${limit}`).map(fair)); },
    async addStall(x, max, now) {
      return (await sql`insert into fair_stalls (fair_id, sender, kind, size) select ${x.fair}, ${x.sender}, ${x.kind}, ${x.size}
                        where exists (select 1 from fairs where id = ${x.fair} and ends_at > ${iso(now)} and host <> ${x.sender})
                          and (select count(*) from fair_stalls where fair_id = ${x.fair}) < ${max}
                        on conflict do nothing returning id`).length > 0;
    },
    async settleHosted(host, now) { return withStalls((await sql`update fairs set settled = true where host = ${host} and ends_at <= ${iso(now)} and not settled returning *`).map(fair)); },
    async settleStalls(sender, now) {
      const r = await sql`update fair_stalls x set settled = true from fairs f where f.id = x.fair_id and x.sender = ${sender} and not x.settled and f.ends_at <= ${iso(now)}
                          returning x.fair_id, x.sender, x.kind, x.size, f.id, f.host, f.theme, f.opens_at, f.ends_at, (select count(*) from fair_stalls y where y.fair_id = f.id) as stalls`;
      return r.map((x) => ({ fair: fair(x), stall: stall(x), stalls: Number(x.stalls) }));
    },
    async waiting(owner, guildId, since, now) {
      const t = iso(now), from = iso(since);
      const r = (await sql`select
          (select count(*) from gifts where recipient = ${owner} and not claimed)
            + (select count(*) from relief where recipient = ${owner} and not claimed)
            + (select count(*) from convoys where recipient = ${owner} and not claimed and arrive_at <= ${t})
            + (select count(*) from helps where target = ${owner} and not claimed)
            + (select count(*) from ask_loads where owner_id = ${owner} and not claimed)
            + (select count(*) from invites i join profiles p on p.owner_id = i.invitee where i.inviter = ${owner} and not i.rewarded and p.townhall >= ${INVITE_TOWNHALL})
            + (select count(*) from wonder_givers g join guild_wonders w on w.guild_id = g.guild_id and w.kind = g.kind where g.owner_id = ${owner} and not g.claimed and w.stage >= ${WONDER_STAGES} and w.ready_at <= ${t}) as parcels,
          (select count(*) from offers where seller = ${owner} and taker is not null and not settled)
            + (select count(*) from lots where ends_at <= ${t} and ((high_bidder = ${owner} and not buyer_settled) or (seller = ${owner} and not seller_settled)))
            + (select count(*) from refunds where bidder = ${owner} and not claimed)
            + (select count(*) from fairs where host = ${owner} and ends_at <= ${t} and not settled)
            + (select count(*) from fair_stalls x join fairs f on f.id = x.fair_id where x.sender = ${owner} and not x.settled and f.ends_at <= ${t}) as sales,
          (select count(*) from asks where owner_id <> ${owner} and until > ${t} and filled < amount and at > ${from}) as asks,
          (select count(*) from guild_notes where guild_id = ${guildId ?? 0} and owner_id <> ${owner} and at > ${from}) as notes`)[0];
      return { parcels: Number(r.parcels), sales: Number(r.sales), asks: Number(r.asks), notes: Number(r.notes) };
    },
  };
}
