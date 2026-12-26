// The shared island (game/isle.ts): who lives on which, and the island itself.
// Every change is made on the version that was read and written only if nobody
// changed it meanwhile, so two friends building at once never lose a building.

import { ISLE_REST_MS, ISLE_NAME, isleAct, isleLoad, isleNow, newIsle, worldSpot, type Isle, type IsleSeat } from "../game";
import type { Sql } from "./cities";

export interface IsleFolk { owner: string; seat: IsleSeat; last: number }
export interface IsleRow { id: number; name: string; isle: Isle; version: number; asked: string | null; folk: IsleFolk[] }
export interface IsleStore {
  isleOf(owner: string): Promise<IsleRow | null>;
  isleRow(id: number): Promise<IsleRow | null>;
  /** Islands whose people have asked this player over. */
  islesAsking(owner: string): Promise<IsleRow[]>;
  /** False when this player has an island already. */
  isleBegin(owner: string, name: string, isle: Isle, now: number): Promise<boolean>;
  /** Written only over the version that was read. */
  isleWrite(id: number, version: number, isle: Isle): Promise<boolean>;
  isleAsk(id: number, to: string | null): Promise<void>;
  /** Takes the free seat on an island that asked for them. */
  isleJoin(id: number, owner: string, now: number): Promise<boolean>;
  /** Marks our boat sent, if it was last sent at `was`, and counts it. */
  isleBoat(owner: string, was: number, now: number): Promise<boolean>;
  isleLeave(owner: string): Promise<void>;
}
type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };
type Who = { profile(o: string): Promise<{ name: string } | null> };
const no = (error: string): Reply => ({ ok: false, error });

export async function isleAction(store: IsleStore, who: Who, owner: string, body: Record<string, unknown>, now: number): Promise<Reply | null> {
  const nameOf = async (o: string) => (await who.profile(o))?.name ?? "A town";
  const book = async (extra: Record<string, unknown> = {}): Promise<Reply> => {
    const row = await store.isleOf(owner), me = row?.folk.find((f) => f.owner === owner), other = row?.folk.find((f) => f.owner !== owner);
    const asking = await Promise.all((await store.islesAsking(owner)).map(async (r) => ({ id: r.id, name: r.name, from: r.folk[0] ? await nameOf(r.folk[0].owner) : "A town" })));
    return { ok: true, ...extra, asking, isle: row && me ? { id: row.id, name: row.name, isle: isleNow(row.isle, now), seat: me.seat, last: me.last, friend: other ? { owner: other.owner, name: await nameOf(other.owner), last: other.last } : null, asked: row.asked ? await nameOf(row.asked) : null } : null };
  };
  switch (body.action) {
    case "isle": return book();
    case "isleBegin": {
      const name = typeof body.name === "string" ? body.name.replace(/\s+/g, " ").trim().slice(0, ISLE_NAME) : "";
      if (name.length < 3) return no(`A name needs 3 to ${ISLE_NAME} letters`);
      if (!(await who.profile(owner))) return no("Save your city first");
      let seed = 7;
      for (const c of owner) seed = (Math.imul(seed, 31) + c.charCodeAt(0)) >>> 0;
      return (await store.isleBegin(owner, name, newIsle((seed ^ Math.floor(now / 1000)) >>> 0, worldSpot(owner)), now)) ? book() : no("You have an island already");
    }
    case "isleAsk": {
      const to = typeof body.owner === "string" ? body.owner.slice(0, 64) : "", row = await store.isleOf(owner);
      if (!row) return no("You have no island yet");
      if (row.folk.length > 1) return no("Your friend is here already");
      if (to === owner) return no("Ask another player");
      if (to && !(await who.profile(to))) return no("No such town");
      await store.isleAsk(row.id, to || null);
      return book();
    }
    case "isleAnswer": {
      const row = Number.isInteger(body.id) ? await store.isleRow(body.id as number) : null;
      if (row?.asked !== owner) return no("They no longer ask");
      if (body.yes !== true) { await store.isleAsk(row.id, null); return book(); }
      if (await store.isleOf(owner)) return no("Leave your own island first");
      return (await store.isleJoin(row.id, owner, now)) ? book() : no("There is no room for you there now");
    }
    case "isleAct": {
      for (let go = 0; go < 5; go++) {
        const row = await store.isleOf(owner), me = row?.folk.find((f) => f.owner === owner);
        if (!row || !me) return no("You have no island yet");
        const r = isleAct(row.isle, me.seat, body.act, now, row.folk.length < 2);
        if ("error" in r) return no(r.error);
        if (await store.isleWrite(row.id, row.version, r.isle)) return book({ cost: r.cost, back: r.back });
      }
      return no("You are both building at once: try again");
    }
    case "isleBoat": {
      const row = await store.isleOf(owner), me = row?.folk.find((f) => f.owner === owner);
      if (!row || !me) return no("You have no island yet");
      if (now - me.last < ISLE_REST_MS) return no("The boat has only just come back: it loads for an hour at least");
      const load = isleLoad(isleNow(row.isle, now), me.last, now);
      if (!Object.keys(load).length) return no("There is nothing to load yet");
      return (await store.isleBoat(owner, me.last, now)) ? book({ load }) : no("The boat has just sailed");
    }
    case "isleLeave":
      await store.isleLeave(owner);
      return book();
    default: return null;
  }
}

export function memoryIsles(): IsleStore {
  const rows: Omit<IsleRow, "folk">[] = [], folk: (IsleFolk & { id: number })[] = [];
  const full = (r?: Omit<IsleRow, "folk">): IsleRow | null => (r ? { ...structuredClone(r), folk: folk.filter((f) => f.id === r.id).sort((a, b) => a.seat - b.seat).map(({ owner, seat, last }) => ({ owner, seat, last })) } : null);
  const store: IsleStore = {
    async isleOf(owner) { const f = folk.find((x) => x.owner === owner); return f ? full(rows.find((r) => r.id === f.id)) : null; },
    async isleRow(id) { return full(rows.find((r) => r.id === id)); },
    async islesAsking(owner) { return rows.filter((r) => r.asked === owner).map((r) => full(r)!); },
    async isleBegin(owner, name, isle, now) { if (folk.some((f) => f.owner === owner)) return false; rows.push({ id: rows.length + 1, name, isle: structuredClone(isle), version: 1, asked: null }); folk.push({ owner, id: rows.length, seat: 0, last: now }); return true; },
    async isleWrite(id, version, isle) { const r = rows.find((x) => x.id === id && x.version === version); if (!r) return false; r.isle = { ...structuredClone(isle), trips: r.isle.trips }; r.version++; return true; },
    async isleAsk(id, to) { const r = rows.find((x) => x.id === id); if (r) r.asked = to; },
    async isleJoin(id, owner, now) {
      const r = rows.find((x) => x.id === id && x.asked === owner), there = folk.filter((f) => f.id === id);
      if (!r || there.length > 1 || folk.some((f) => f.owner === owner)) return false;
      r.asked = null;
      folk.push({ owner, id, seat: there.some((f) => f.seat === 0) ? 1 : 0, last: now });
      return true;
    },
    async isleBoat(owner, was, now) { const f = folk.find((x) => x.owner === owner && x.last === was); if (!f) return false; f.last = now; rows.find((r) => r.id === f.id)!.isle.trips++; return true; },
    async isleLeave(owner) { const k = folk.findIndex((f) => f.owner === owner); if (k >= 0) folk.splice(k, 1); },
  };
  return store;
}

export function sqlIsles(sql: Sql): IsleStore {
  const read = async (list: Record<string, unknown>[]): Promise<IsleRow[]> => Promise.all(list.map(async (r) => ({
    id: Number(r.id), name: r.name as string, version: Number(r.version), asked: (r.asked as string | null) ?? null,
    isle: { ...((typeof r.body === "string" ? JSON.parse(r.body) : r.body) as Isle), trips: Number(r.trips) },
    folk: (await sql`select owner_id, seat, last_at from isle_folk where isle_id = ${r.id} order by seat`).map((f) => ({ owner: f.owner_id as string, seat: Number(f.seat) as IsleSeat, last: Number(f.last_at) })),
  })));
  return {
    async isleOf(owner) { return (await read(await sql`select i.* from isles i join isle_folk f on f.isle_id = i.id where f.owner_id = ${owner}`))[0] ?? null; },
    async isleRow(id) { return (await read(await sql`select * from isles where id = ${id}`))[0] ?? null; },
    async islesAsking(owner) { return read(await sql`select * from isles where asked = ${owner} order by id limit 10`); },
    async isleBegin(owner, name, isle, now) {
      return (await sql`with i as (insert into isles (name, body) select ${name}, ${JSON.stringify(isle)}::jsonb where not exists (select 1 from isle_folk where owner_id = ${owner}) returning id)
                        insert into isle_folk (owner_id, isle_id, seat, last_at) select ${owner}, id, 0, ${now}::bigint from i on conflict do nothing returning isle_id`).length > 0;
    },
    async isleWrite(id, version, isle) { return (await sql`update isles set body = ${JSON.stringify(isle)}::jsonb, version = version + 1 where id = ${id} and version = ${version} returning id`).length > 0; },
    async isleAsk(id, to) { await sql`update isles set asked = ${to} where id = ${id}`; },
    async isleJoin(id, owner, now) {
      return (await sql`with i as (update isles set asked = null where id = ${id} and asked = ${owner} and (select count(*) from isle_folk where isle_id = ${id}) < 2 and not exists (select 1 from isle_folk where owner_id = ${owner}) returning id)
                        insert into isle_folk (owner_id, isle_id, seat, last_at) select ${owner}, id, case when exists (select 1 from isle_folk where isle_id = ${id} and seat = 0) then 1 else 0 end, ${now}::bigint from i on conflict do nothing returning isle_id`).length > 0;
    },
    async isleBoat(owner, was, now) {
      return (await sql`with f as (update isle_folk set last_at = ${now}::bigint where owner_id = ${owner} and last_at = ${was}::bigint returning isle_id)
                        update isles set trips = trips + 1 from f where isles.id = f.isle_id returning isles.id`).length > 0;
    },
    async isleLeave(owner) { await sql`delete from isle_folk where owner_id = ${owner}`; },
  };
}
