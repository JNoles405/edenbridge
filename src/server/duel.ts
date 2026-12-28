// Dice between players (game/duel.ts): the tables, whose turn it is, and dice
// nobody but the server and their owner can see. A move is written only over the
// version it was made on, and a prize is handed out once for each of the two.

import { randomInt } from "node:crypto";
import { DUELS_A_DAY, DUEL_REST_MS, DUEL_TABLES, duelBid, duelCall, duelLeft, duelView, newDuel, type Duel, type DuelSeat } from "../game";
import type { Sql } from "./cities";

export interface DuelRow { id: number; a: string; b: string | null; asked: string | null; body: Duel | null; version: number; at: number; day: number; over: boolean; paid: [boolean, boolean] }
export interface DuelStore {
  /** Everything this player sits at, but for games that are over and paid. */
  duelsOf(owner: string): Promise<DuelRow[]>;
  duelRow(id: number): Promise<DuelRow | null>;
  /** Tables where this player was asked by name. */
  duelsAsking(owner: string): Promise<DuelRow[]>;
  /** Tables anybody may sit down at, newest first. */
  duelsOpen(but: string, since: number, most: number): Promise<DuelRow[]>;
  /** How many games they sat down to on a day. */
  duelsOn(owner: string, day: number): Promise<number>;
  duelBegin(a: string, asked: string | null, now: number, day: number): Promise<number>;
  /** False when somebody else was quicker. */
  duelJoin(id: number, b: string, body: Duel, now: number): Promise<boolean>;
  duelWrite(id: number, version: number, body: Duel, now: number): Promise<boolean>;
  /** Clears a table nobody has sat down at. */
  duelDrop(id: number): Promise<boolean>;
  /** True once for each seat of a finished game. */
  duelPay(id: number, seat: DuelSeat): Promise<boolean>;
}
type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };
type Who = { profile(o: string): Promise<{ name: string; townhall?: number } | null> };
const no = (error: string): Reply => ({ ok: false, error }), OPEN_MS = 7 * 86_400_000;
const fair = () => randomInt(1 << 30) / (1 << 30);

/** How many tables wait for this player: a turn, an invitation or a prize. */
export async function duelsWaiting(store: DuelStore, owner: string): Promise<number> {
  const mine = await store.duelsOf(owner);
  return (await store.duelsAsking(owner)).length + mine.filter((r) => r.b && (r.over || r.body!.turn === (r.a === owner ? 0 : 1))).length;
}

export async function duelAction(store: DuelStore, who: Who, owner: string, body: Record<string, unknown>, now: number, roll: () => number = fair): Promise<Reply | null> {
  const nameOf = async (o: string | null) => (o && (await who.profile(o))?.name) || "A town", day = Math.floor(now / 86_400_000);
  const list = async (extra: Record<string, unknown> = {}): Promise<Reply> => ({
    ok: true, ...extra,
    tables: await Promise.all((await store.duelsOf(owner)).sort((x, y) => y.at - x.at || y.id - x.id).map(async (r) => {
      const seat: DuelSeat = r.a === owner ? 0 : 1, other = seat ? r.a : r.b ?? r.asked;
      return { id: r.id, other, name: other ? await nameOf(other) : null, at: r.at, view: r.body ? duelView(r.body, seat) : null, left: !!r.body && duelLeft(r.body, seat, r.at, now) };
    })),
    asking: await Promise.all((await store.duelsAsking(owner)).map(async (r) => ({ id: r.id, name: await nameOf(r.a) }))),
    open: await Promise.all((await store.duelsOpen(owner, now - OPEN_MS, 6)).map(async (r) => ({ id: r.id, name: await nameOf(r.a) }))),
  });
  const mayPlay = async () => {
    if (!(await who.profile(owner))) return "Save your city first";
    if ((await store.duelsOf(owner)).filter((r) => !r.over).length >= DUEL_TABLES) return `You have ${DUEL_TABLES} games going: finish one first`;
    return (await store.duelsOn(owner, day)) >= DUELS_A_DAY ? "That is enough games with others for one day" : null;
  };
  const act = typeof body.action === "string" ? body.action : "";
  if (!act.startsWith("duel")) return null;
  if (act === "duels") return list();
  if (act === "duelAsk") {
    const to = typeof body.owner === "string" ? body.owner.slice(0, 64) : null;
    if (to === owner) return no("Ask another player");
    if (to && !(await who.profile(to))) return no("No such town");
    const why = await mayPlay();
    if (why) return no(why);
    if (to && (await store.duelsOf(owner)).some((r) => !r.over && (r.a === to || r.b === to || r.asked === to))) return no("You have a table with them already");
    await store.duelBegin(owner, to, now, day);
    return list(to ? { tell: { to, title: "🎲 Asked to a game of dice", body: `${await nameOf(owner)} has a chair for you at the tavern` } } : {});
  }
  const row = Number.isInteger(body.id) ? await store.duelRow(body.id as number) : null;
  if (!row) return no("That table has been cleared");
  if (act === "duelJoin") {
    if (row.b || row.a === owner || (row.asked && row.asked !== owner)) return no("Somebody else sat down first");
    const why = await mayPlay();
    if (why) return no(why);
    // Whoever sits down is here now, so they begin.
    return (await store.duelJoin(row.id, owner, newDuel(1, roll), now)) ? list() : no("Somebody else sat down first");
  }
  if (act === "duelDrop") {
    if (row.b || (row.a !== owner && row.asked !== owner)) return no("That game has begun");
    return (await store.duelDrop(row.id)) ? list() : no("That game has begun");
  }
  const seat: DuelSeat | null = row.a === owner ? 0 : row.b === owner ? 1 : null;
  if (seat === null || !row.body) return no("You do not sit at that table");
  const other = seat ? row.a : row.b!;
  if (act === "duelPrize") return row.over && (await store.duelPay(row.id, seat)) ? list({ won: row.body.over!.won === seat }) : no("You have had that already");
  let next: Duel | string;
  if (act === "duelBid") next = duelBid(row.body, seat, body.count as number, body.face as number, body.habit as number | undefined);
  else if (act === "duelCall") next = duelCall(row.body, seat, roll);
  else if (act === "duelTake") next = duelLeft(row.body, seat, row.at, now) ? { ...row.body, over: { won: seat, left: true } } : `They have ${DUEL_REST_MS / 86_400_000} days for each turn`;
  else return null;
  if (typeof next === "string") return no(next);
  if (!(await store.duelWrite(row.id, row.version, next, now))) return no("The table has moved on: look again");
  const mine = await nameOf(owner);
  return list(next.over ? { tell: { to: other, title: "🎲 The game is over", body: next.over.won === seat ? `${mine} has the last cup. Look in at the tavern` : `You beat ${mine}. Your prize waits at the tavern` } }
    : next.turn !== seat ? { tell: { to: other, title: "🎲 Your turn at dice", body: act === "duelCall" ? `${mine} did not believe you` : `${mine} has said something. Do you believe it?` } } : {});
}

export function memoryDuels(): DuelStore {
  let rows: DuelRow[] = [], next = 1;
  const copy = <T,>(x: T): T => structuredClone(x), seatOf = (r: DuelRow, o: string) => (r.a === o ? 0 : 1);
  return {
    async duelsOf(owner) { return copy(rows.filter((r) => (r.a === owner || r.b === owner) && !(r.over && r.paid[seatOf(r, owner)]))); },
    async duelRow(id) { return copy(rows.find((r) => r.id === id) ?? null); },
    async duelsAsking(owner) { return copy(rows.filter((r) => !r.b && r.asked === owner)); },
    async duelsOpen(but, since, most) { return copy(rows.filter((r) => !r.b && !r.asked && r.a !== but && r.at >= since).sort((x, y) => y.at - x.at || y.id - x.id).slice(0, most)); },
    async duelsOn(owner, day) { return rows.filter((r) => (r.a === owner || r.b === owner) && r.day === day).length; },
    async duelBegin(a, asked, at, day) { rows.push({ id: next, a, b: null, asked, body: null, version: 1, at, day, over: false, paid: [false, false] }); return next++; },
    async duelJoin(id, b, body, now) { const r = rows.find((x) => x.id === id && !x.b); if (!r) return false; Object.assign(r, { b, body: copy(body), at: now, version: r.version + 1 }); return true; },
    async duelWrite(id, version, body, now) { const r = rows.find((x) => x.id === id && x.version === version); if (!r) return false; Object.assign(r, { body: copy(body), at: now, version: version + 1, over: !!body.over }); return true; },
    async duelDrop(id) { const n = rows.length; rows = rows.filter((r) => r.id !== id || r.b); return rows.length < n; },
    async duelPay(id, seat) { const r = rows.find((x) => x.id === id && x.over && !x.paid[seat]); if (r) r.paid[seat] = true; return !!r; },
  };
}

export function sqlDuels(sql: Sql): DuelStore {
  const row = (r: Record<string, unknown>): DuelRow => ({ id: Number(r.id), a: r.a as string, b: r.b as string | null, asked: r.asked as string | null, body: (typeof r.body === "string" ? JSON.parse(r.body) : r.body) as Duel | null, version: Number(r.version), at: Number(r.at), day: Number(r.day), over: r.over as boolean, paid: [r.paid_a as boolean, r.paid_b as boolean] });
  return {
    async duelsOf(owner) { return (await sql`select * from dice_duels where (a = ${owner} and not (over and paid_a)) or (b = ${owner} and not (over and paid_b)) order by id`).map(row); },
    async duelRow(id) { const [r] = await sql`select * from dice_duels where id = ${id}`; return r ? row(r) : null; },
    async duelsAsking(owner) { return (await sql`select * from dice_duels where b is null and asked = ${owner} order by id`).map(row); },
    async duelsOpen(but, since, most) { return (await sql`select * from dice_duels where b is null and asked is null and a <> ${but} and at >= ${since}::bigint order by at desc, id desc limit ${most}`).map(row); },
    async duelsOn(owner, day) { const [r] = await sql`select count(*)::int as n from dice_duels where (a = ${owner} or b = ${owner}) and day = ${day}`; return Number(r?.n ?? 0); },
    async duelBegin(a, asked, at, day) { const [r] = await sql`insert into dice_duels (a, asked, at, day) values (${a}, ${asked}, ${at}::bigint, ${day}) returning id`; return Number(r?.id ?? 0); },
    async duelJoin(id, b, body, now) { return (await sql`update dice_duels set b = ${b}, body = ${JSON.stringify(body)}::jsonb, at = ${now}::bigint, version = version + 1 where id = ${id} and b is null returning id`).length > 0; },
    async duelWrite(id, version, body, now) { return (await sql`update dice_duels set body = ${JSON.stringify(body)}::jsonb, at = ${now}::bigint, over = ${!!body.over}, version = version + 1 where id = ${id} and version = ${version} returning id`).length > 0; },
    async duelDrop(id) { return (await sql`delete from dice_duels where id = ${id} and b is null returning id`).length > 0; },
    async duelPay(id, seat) {
      return (seat === 0 ? await sql`update dice_duels set paid_a = true where id = ${id} and over and not paid_a returning id` : await sql`update dice_duels set paid_b = true where id = ${id} and over and not paid_b returning id`).length > 0;
    },
  };
}
