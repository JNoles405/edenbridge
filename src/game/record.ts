// A player's record outside any town: scenario stars (and so the prizes), the
// town of the day and its run, the week's best challenge time, and the shelf
// of made scenarios. Kept in the browser and, signed in, with the account.
// Two copies are joined by keeping the best of each, so it does not matter
// which device was first or how often they are joined. Pure.

import { checkMade, type Made } from "./made";
import { SCENARIO_IDS, type ScenarioId } from "./scenarios";

/** How the town of the day went: the day, the best that day, and how many days in a row have had a star. */
export interface TodayRecord { day: number; stars: number; run: number; /** The best try, to send to a friend. */ share?: string }
export interface OnShelf { m: Made; stars: number; mine: boolean; /** When it was put there. */ at?: number }
export interface PlayRecord {
  stars: Partial<Record<ScenarioId, number>>;
  today: TodayRecord | null;
  week: { week: number; ms: number } | null;
  shelf: OnShelf[];
  /** Made scenarios thrown away, and when, so that another device does not bring them back. */
  gone: { m: Made; at: number }[];
}
export const SHELF = 20;
const GONE = 40;
export const NO_RECORD: PlayRecord = { stars: {}, today: null, week: null, shelf: [], gone: [] };

const IDS: ScenarioId[] = [...SCENARIO_IDS, "daily"];
const whole = (v: unknown, low: number, high: number): v is number => Number.isInteger(v) && (v as number) >= low && (v as number) <= high;
const MOST = Number.MAX_SAFE_INTEGER;
const keyOf = (m: Made) => JSON.stringify(m);

/** Only what a record may hold, in one fixed order; anything else is left out. */
export function cleanRecord(v: unknown): PlayRecord {
  const r = (v && typeof v === "object" ? v : {}) as Partial<Record<keyof PlayRecord, unknown>>;
  const stars: PlayRecord["stars"] = {}, given = (r.stars && typeof r.stars === "object" ? r.stars : {}) as Record<string, unknown>;
  for (const id of IDS) if (Object.hasOwn(given, id) && whole(given[id], 1, 3)) stars[id] = given[id] as number;
  const t = r.today as TodayRecord | null, w = r.week as PlayRecord["week"];
  const list = (x: unknown) => (Array.isArray(x) ? x.slice(0, 200) : []);
  const time = (n: unknown) => (whole(n, 0, MOST) ? n : 0);
  return {
    stars,
    today: t && typeof t === "object" && whole(t.day, 0, 1e6) && whole(t.stars, 0, 3) && whole(t.run, 0, 1e5) ? { day: t.day, stars: t.stars, run: t.run, ...(typeof t.share === "string" ? { share: t.share.slice(0, 600) } : {}) } : null,
    week: w && typeof w === "object" && whole(w.week, 0, 1e6) && whole(w.ms, 1, MOST) ? { week: w.week, ms: w.ms } : null,
    shelf: list(r.shelf).flatMap((x: OnShelf | null) => { const m = checkMade(x?.m); return m ? [{ m, stars: whole(x!.stars, 0, 3) ? x!.stars : 0, mine: !!x!.mine, at: time(x!.at) }] : []; }).slice(0, SHELF),
    gone: list(r.gone).flatMap((x: { m: Made; at: number } | null) => { const m = checkMade(x?.m); return m ? [{ m, at: time(x!.at) }] : []; }).slice(0, GONE),
  };
}

function joinToday(a: TodayRecord | null, b: TodayRecord | null): TodayRecord | null {
  if (!a || !b) return a ?? b;
  if (a.day === b.day) { const best = b.stars > a.stars ? b : a; return { ...best, run: Math.max(a.run, b.run) }; }
  const [old, late] = a.day < b.day ? [a, b] : [b, a];
  // Yesterday's run, played on the other device, goes on today.
  return old.day === late.day - 1 ? { ...late, run: Math.max(late.run, old.run + (late.stars > 0 ? 1 : 0)) } : late;
}

/** Both records in one. The order does not matter, and joining again changes nothing. */
export function joinRecords(one: PlayRecord, two: PlayRecord): PlayRecord {
  const a = cleanRecord(one), b = cleanRecord(two), stars: PlayRecord["stars"] = {};
  for (const id of IDS) { const n = Math.max(a.stars[id] ?? 0, b.stars[id] ?? 0); if (n) stars[id] = n; }
  const gone = new Map<string, { m: Made; at: number }>(), shelf = new Map<string, OnShelf>();
  for (const x of [...a.gone, ...b.gone]) if ((gone.get(keyOf(x.m))?.at ?? -1) < x.at) gone.set(keyOf(x.m), x);
  for (const x of [...a.shelf, ...b.shelf]) {
    const k = keyOf(x.m), was = shelf.get(k);
    shelf.set(k, was ? { m: x.m, stars: Math.max(was.stars, x.stars), mine: was.mine || x.mine, at: Math.max(was.at!, x.at!) } : x);
  }
  for (const [k, x] of gone) { const on = shelf.get(k); if (on) { if (on.at! > x.at) gone.delete(k); else shelf.delete(k); } }
  const newest = <T extends { m: Made; at?: number }>(m: Map<string, T>, most: number) => [...m].sort(([i, x], [j, y]) => y.at! - x.at! || (i < j ? -1 : 1)).map(([, x]) => x).slice(0, most);
  return {
    stars, today: joinToday(a.today, b.today),
    week: !a.week || !b.week ? a.week ?? b.week : a.week.week !== b.week.week ? (a.week.week > b.week.week ? a.week : b.week) : a.week.ms <= b.week.ms ? a.week : b.week,
    shelf: newest(shelf, SHELF), gone: newest(gone, GONE),
  };
}
