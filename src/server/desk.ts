// The maker's desk: what players write to us, how far new ones get, and what
// went wrong in their browsers. Steps are bare counts (game/tally.ts): no
// name, address or device is kept with them. Only OWNER_ID may read the desk.

import { DAY_MS } from "../game";
import { MILESTONE_IDS, isCount, type Count } from "../game/tally";
import type { Sql } from "./cities";

export interface Note { id: number; owner: string | null; town: string | null; kind: NoteKind; words: string; about: string; at: number; done: boolean }
export interface Fault { words: string; n: number; last: number }
export interface Desk {
  towns: { all: number; day: number; week: number; month: number };
  /** Town Hall level to number of towns. */
  halls: [number, number][];
  /** Every count, by day. */
  tallies: { day: number; what: string; n: number }[];
  notes: Note[];
  faults: Fault[];
}
export const NOTE_KINDS = ["problem", "idea", "other"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export const NOTE_MAX = 1000;
/** Notes a day: from one account, and from everybody who is not signed in. */
export const NOTES_EACH = 10, NOTES_GUESTS = 100;
const FAULTS = 200;

export interface DeskStore {
  count(day: number, what: Count[]): Promise<void>;
  notesSince(owner: string | null, since: number): Promise<number>;
  addNote(n: Omit<Note, "id" | "done" | "town">): Promise<void>;
  addFault(words: string, now: number): Promise<void>;
  finish(id: number, done: boolean): Promise<void>;
  read(now: number): Promise<Desk>;
}

type Answer = { ok: true; [k: string]: unknown } | { ok: false; error: string };
const no = (error: string): Answer => ({ ok: false, error });
const tidy = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max) : "");
/** A fault's message without addresses, long numbers or ids, which could name somebody. */
export const faultWords = (v: unknown) => tidy(v, 400).replace(/\b(?:https?|blob|data):\S+/g, "…").replace(/\S+@\S+/g, "…").replace(/[\w-]{20,}/g, "…").replace(/\d{4,}/g, "#").replace(/\s+/g, " ").slice(0, 160);

export async function deskAction(store: DeskStore, owner: string | null, isMaker: boolean, body: Record<string, unknown>, now: number): Promise<Answer> {
  switch (body.action) {
    case "count": {
      const what = Array.isArray(body.what) ? [...new Set(body.what)].filter(isCount) : [];
      if (what.length) await store.count(Math.floor(now / DAY_MS), what);
      return { ok: true };
    }
    case "tell": {
      const words = tidy(body.words, NOTE_MAX), kind = NOTE_KINDS.find((k) => k === body.kind);
      if (!kind || words.length < 3) return no("Write a few words first");
      if (await store.notesSince(owner, now - DAY_MS) >= (owner ? NOTES_EACH : NOTES_GUESTS)) return no("That is a lot of notes for one day. Try again tomorrow");
      await store.addNote({ owner, kind, words, about: tidy(body.about, 200), at: now });
      return { ok: true };
    }
    case "fault": {
      const words = faultWords(body.words);
      if (words) await store.addFault(words, now);
      return { ok: true };
    }
    case "read": return isMaker ? { ok: true, desk: await store.read(now) } : no("This page is for the maker of the game");
    case "finish": {
      if (!isMaker) return no("This page is for the maker of the game");
      if (!Number.isInteger(body.id)) return no("Unknown note");
      await store.finish(body.id as number, body.done !== false);
      return { ok: true };
    }
    default: return no("Unknown action");
  }
}

/** Of the devices that began, how many got to each step. */
export function funnel(tallies: Desk["tallies"], since: number): { step: (typeof MILESTONE_IDS)[number]; n: number }[] {
  return MILESTONE_IDS.map((step) => ({ step, n: tallies.reduce((sum, t) => sum + (t.what === step && t.day >= since ? t.n : 0), 0) }));
}

const NOBODY: Pick<Desk, "towns" | "halls"> = { towns: { all: 0, day: 0, week: 0, month: 0 }, halls: [] };
/** In memory, for tests and local play. It cannot see the towns. */
export function memoryDeskStore(): DeskStore {
  const tallies = new Map<string, Desk["tallies"][number]>(), faults = new Map<string, Fault>();
  let notes: Note[] = [];
  return {
    async count(day, what) { for (const w of what) { const k = `${day} ${w}`, t = tallies.get(k) ?? { day, what: w, n: 0 }; tallies.set(k, { ...t, n: t.n + 1 }); } },
    async notesSince(owner, since) { return notes.filter((n) => n.owner === owner && n.at > since).length; },
    async addNote(n) { notes.push({ ...n, id: notes.length + 1, town: null, done: false }); },
    async addFault(words, now) { const f = faults.get(words); if (f || faults.size < FAULTS) faults.set(words, { words, n: (f?.n ?? 0) + 1, last: now }); },
    async finish(id, done) { notes = notes.map((n) => (n.id === id ? { ...n, done } : n)); },
    async read() {
      return { ...NOBODY, tallies: [...tallies.values()].sort((a, b) => b.day - a.day || a.what.localeCompare(b.what)), notes: [...notes].sort((a, b) => b.id - a.id), faults: [...faults.values()].sort((a, b) => b.last - a.last || a.words.localeCompare(b.words)) };
    },
  };
}

export function sqlDeskStore(sql: Sql): DeskStore {
  const iso = (t: number) => new Date(t).toISOString(), ts = (v: unknown) => new Date(v as string).getTime();
  return {
    async count(day, what) {
      await sql`insert into tallies (day, what, n) select ${day}::integer, x, 1 from json_array_elements_text(${JSON.stringify(what)}::json) as x
                on conflict (day, what) do update set n = tallies.n + 1`;
    },
    async notesSince(owner, since) {
      const r = await sql`select count(*) as n from notes where owner_id is not distinct from ${owner}::text and at > ${iso(since)}::timestamptz`;
      return Number(r[0].n);
    },
    async addNote(n) { await sql`insert into notes (owner_id, kind, words, about, at) values (${n.owner}, ${n.kind}, ${n.words}, ${n.about}, ${iso(n.at)})`; },
    async addFault(words, now) {
      await sql`insert into faults (words, n, last) select ${words}::text, 1, ${iso(now)}::timestamptz
                where exists (select 1 from faults where words = ${words}::text) or (select count(*) from faults) < ${FAULTS}::integer
                on conflict (words) do update set n = faults.n + 1, last = excluded.last`;
    },
    async finish(id, done) { await sql`update notes set done = ${done} where id = ${id}`; },
    async read(now) {
      const [towns, halls, tallies, notes, faults] = await Promise.all([
        sql`select count(*) as total, count(*) filter (where updated_at > ${iso(now - DAY_MS)}::timestamptz) as day, count(*) filter (where updated_at > ${iso(now - 7 * DAY_MS)}::timestamptz) as week,
              count(*) filter (where updated_at > ${iso(now - 30 * DAY_MS)}::timestamptz) as month from cities`,
        sql`select hall, count(*) as n from (select coalesce((select max((b->>'level')::integer) from jsonb_array_elements(state->'buildings') b where b->>'type' = 'townhall'), 0) as hall from cities) t group by hall order by hall`,
        sql`select day, what, n from tallies where day > ${Math.floor(now / DAY_MS) - 60}::integer order by day desc, what`,
        sql`select n.*, p.name as town from notes n left join profiles p on p.owner_id = n.owner_id order by n.id desc limit 200`,
        sql`select * from faults order by last desc, words limit 50`,
      ]);
      const t = towns[0];
      return {
        towns: { all: Number(t.total), day: Number(t.day), week: Number(t.week), month: Number(t.month) },
        halls: halls.map((r) => [Number(r.hall), Number(r.n)]),
        tallies: tallies.map((r) => ({ day: Number(r.day), what: r.what as string, n: Number(r.n) })),
        notes: notes.map((r) => ({ id: Number(r.id), owner: r.owner_id as string | null, town: (r.town as string) ?? null, kind: r.kind as NoteKind, words: r.words as string, about: r.about as string, at: ts(r.at), done: !!r.done })),
        faults: faults.map((r) => ({ words: r.words as string, n: Number(r.n), last: ts(r.last) })),
      };
    },
  };
}
