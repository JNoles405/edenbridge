// Alerts sent to a phone or computer while the game is closed. When a player
// leaves, the town's next day is worked out (game/alerts.ts) and kept as a
// list; a timer (vercel.json) sends each alert when its time comes. While
// somebody is playing nothing is sent: their next save makes a new list.

import { ALERT_GROUP_IDS, fairAlerts, isAlertGroup, migrate, planAlerts, quietAt, type Alert, type AlertGroup, type GameState } from "../game";
import type { CityStore, Sql } from "./cities";
import type { SocialStore } from "./social";
import { makeKeys, pushTarget, type PushKeys, type PushTarget } from "./webpush";

export interface Device extends PushTarget { owner: string; groups: AlertGroup[]; quiet: boolean; tz: string }
export type DueAlert = Alert & { owner: string };

export interface AlertStore {
  /** The game's own key pair, made the first time it is asked for. */
  keys(): Promise<PushKeys>;
  putDevice(d: Device): Promise<void>;
  dropDevice(endpoint: string): Promise<void>;
  devices(owner: string): Promise<Device[]>;
  /** Swap the town's list for a new one. Alerts other players caused (queue) stay. */
  setPlan(owner: string, list: Alert[]): Promise<void>;
  queue(owner: string, a: Alert): Promise<void>;
  /** When the next alert is due, for anybody. */
  nextAt(): Promise<number | null>;
  /** Alerts whose time has come, for players not seen since `seenBefore`; taken off the list. */
  takeDue(now: number, seenBefore: number): Promise<DueAlert[]>;
}

export const MAX_DEVICES = 6;
/** A game that is open saves every 30 seconds: this long without a save means it is closed. */
export const AWAY_MS = 75_000;
/** An alert this late is no longer news. */
export const STALE_MS = 45 * 60_000;

type Answer = { ok: true; [k: string]: unknown } | { ok: false; error: string };
const no = (error: string): Answer => ({ ok: false, error });

export async function alertAction(store: AlertStore, owner: string, body: Record<string, unknown>): Promise<Answer> {
  const endpoint = typeof body.endpoint === "string" ? body.endpoint : "";
  const mine = async () => (await store.devices(owner)).find((d) => d.endpoint === endpoint);
  switch (body.action) {
    case "status": {
      const d = await mine();
      return { ok: true, key: (await store.keys()).publicKey, device: d ? { groups: d.groups, quiet: d.quiet } : null };
    }
    case "set": {
      const to = pushTarget(body.subscription);
      if (!to) return no("This browser's alerts are not supported");
      const groups = Array.isArray(body.groups) ? ALERT_GROUP_IDS.filter((g) => (body.groups as unknown[]).includes(g)) : [...ALERT_GROUP_IDS];
      const tz = typeof body.tz === "string" && /^[\w+\-/]{1,64}$/.test(body.tz) ? body.tz : "UTC";
      const all = await store.devices(owner);
      if (all.length >= MAX_DEVICES && !all.some((d) => d.endpoint === to.endpoint)) return no(`Alerts are already on for ${MAX_DEVICES} devices`);
      await store.putDevice({ ...to, owner, groups, quiet: body.quiet !== false, tz });
      return { ok: true };
    }
    case "off": {
      if (await mine()) await store.dropDevice(endpoint);
      return { ok: true };
    }
    default: return no("Unknown action");
  }
}

/** Make the list for a player who is leaving. True when it was made. */
export async function planFor(store: AlertStore, social: SocialStore, owner: string, state: GameState, now: number): Promise<boolean> {
  const groups = [...new Set((await store.devices(owner)).flatMap((d) => d.groups))].filter(isAlertGroup);
  if (!groups.length) return false;
  const fairs = groups.includes("fairs") ? await Promise.all((await social.fairs(now, 40)).filter((f) => f.fair.host === owner || f.stalls.some((x) => x.sender === owner))
    .map(async (f) => ({ fair: f.fair, stall: f.stalls.some((x) => x.sender === owner), hostName: (await social.profile(f.fair.host))?.name ?? "a friend's town" }))) : [];
  await store.setPlan(owner, [...planAlerts(migrate(state), now, groups), ...fairAlerts(owner, fairs, now)]);
  return true;
}

export type Send = (to: PushTarget, a: Alert, keys: PushKeys) => Promise<"sent" | "gone" | "failed">;

/** Send everything that is due. */
export async function sendDue(store: AlertStore, now: number, send: Send): Promise<{ sent: number }> {
  const due = (await store.takeDue(now, now - AWAY_MS)).filter((a) => a.at > now - STALE_MS);
  if (!due.length) return { sent: 0 };
  const keys = await store.keys(), owners = new Map<string, Device[]>();
  for (const o of new Set(due.map((a) => a.owner))) owners.set(o, await store.devices(o));
  const results = await Promise.all(due.flatMap((a) => owners.get(a.owner)!.filter((d) => d.groups.includes(a.group) && !(d.quiet && quietAt(now, d.tz))).map(async (d) => {
    const r = await send(d, { at: a.at, group: a.group, title: a.title, body: a.body, tag: a.tag }, keys);
    if (r === "gone") await store.dropDevice(d.endpoint);
    return r;
  })));
  return { sent: results.filter((r) => r === "sent").length };
}

export function memoryAlertStore(cities: CityStore): AlertStore {
  let keys: PushKeys | null = null, list: (DueAlert & { plan: boolean })[] = [];
  const devices = new Map<string, Device>();
  return {
    async keys() { return (keys ??= makeKeys()); },
    async putDevice(d) { devices.set(d.endpoint, { ...d }); },
    async dropDevice(e) { devices.delete(e); },
    async devices(owner) { return [...devices.values()].filter((d) => d.owner === owner).map((d) => ({ ...d })); },
    async setPlan(owner, plan) { list = [...list.filter((a) => a.owner !== owner || !a.plan), ...plan.map((a) => ({ ...a, owner, plan: true }))]; },
    async queue(owner, a) { list.push({ ...a, owner, plan: false }); },
    async nextAt() { return list.length ? Math.min(...list.map((a) => a.at)) : null; },
    async takeDue(now, seenBefore) {
      const seen = new Map<string, number>();
      for (const o of new Set(list.map((a) => a.owner))) seen.set(o, (await cities.get(o))?.updatedAt ?? 0);
      const due = list.filter((a) => a.at <= now && seen.get(a.owner)! <= seenBefore);
      list = list.filter((a) => !due.includes(a));
      return due.map(({ owner, at, group, title, body, tag }) => ({ owner, at, group, title, body, tag })).sort((a, b) => a.at - b.at);
    },
  };
}

export function sqlAlertStore(sql: Sql): AlertStore {
  const iso = (t: number) => new Date(t).toISOString(), ts = (v: unknown) => new Date(v as string).getTime();
  return {
    async keys() {
      const read = () => sql`select public_key, private_key from alert_keys where id = 1`;
      let r = await read();
      if (!r.length) {
        const k = makeKeys();
        await sql`insert into alert_keys (id, public_key, private_key) values (1, ${k.publicKey}, ${k.privateKey}) on conflict (id) do nothing`;
        r = await read(); // Another server may have been first: its pair is the one that counts.
      }
      return { publicKey: r[0].public_key as string, privateKey: r[0].private_key as string };
    },
    async putDevice(d) {
      await sql`insert into alert_devices (endpoint, owner_id, p256dh, auth, groups, quiet, tz) values (${d.endpoint}, ${d.owner}, ${d.p256dh}, ${d.auth}, ${d.groups.join(",")}, ${d.quiet}, ${d.tz})
                on conflict (endpoint) do update set owner_id = excluded.owner_id, p256dh = excluded.p256dh, auth = excluded.auth, groups = excluded.groups, quiet = excluded.quiet, tz = excluded.tz`;
    },
    async dropDevice(e) { await sql`delete from alert_devices where endpoint = ${e}`; },
    async devices(owner) {
      return (await sql`select * from alert_devices where owner_id = ${owner}`).map((r) => ({ endpoint: r.endpoint as string, owner, p256dh: r.p256dh as string, auth: r.auth as string,
        groups: (r.groups as string).split(",").filter(isAlertGroup), quiet: !!r.quiet, tz: r.tz as string }));
    },
    async setPlan(owner, list) {
      await sql`with gone as (delete from alerts where owner_id = ${owner} and plan)
                insert into alerts (owner_id, at, grp, title, body, tag, plan)
                select ${owner}::text, x.at, x.grp, x.title, x.body, x.tag, true
                from json_to_recordset(${JSON.stringify(list.map((a) => ({ at: iso(a.at), grp: a.group, title: a.title, body: a.body, tag: a.tag })))}::json) as x(at timestamptz, grp text, title text, body text, tag text)`;
    },
    async queue(owner, a) { await sql`insert into alerts (owner_id, at, grp, title, body, tag, plan) values (${owner}, ${iso(a.at)}, ${a.group}, ${a.title}, ${a.body}, ${a.tag}, false)`; },
    async nextAt() { const r = await sql`select min(at) as at from alerts`; return r[0]?.at ? ts(r[0].at) : null; },
    async takeDue(now, seenBefore) {
      const rows = await sql`delete from alerts a where a.at <= ${iso(now)}::timestamptz
        and not exists (select 1 from cities c where c.owner_id = a.owner_id and c.updated_at > ${iso(seenBefore)}::timestamptz) returning *`;
      return rows.map((r) => ({ owner: r.owner_id as string, at: ts(r.at), group: r.grp as AlertGroup, title: r.title as string, body: r.body as string, tag: r.tag as string })).sort((a, b) => a.at - b.at);
    },
  };
}
