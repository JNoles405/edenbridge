// The weekend contest between players (game/tour.ts): who sits where, and what
// each scored. A seat goes to one team and a player has three tries a round,
// each settled by one statement; the bracket is worked out from the scores.

import {
  CONTESTS, PASTIMES, TOUR_TRIES, bracket, contestOf, freeSlot, groupOf, placeOf, roundAt, teamScore, weekOf,
  type Tour, type TourEntry, type TourScores,
} from "../game";
import type { Sql } from "./cities";

export interface TourRow { owner: string; team: string; round: number; best: number; tries: number }
export interface TourStore {
  tourEntries(week: number): Promise<TourEntry[]>;
  /** False when the seat, or a seat for this team, is taken already. */
  tourEnter(week: number, e: TourEntry): Promise<boolean>;
  tourRows(week: number): Promise<TourRow[]>;
  /** One more try; false when all are used. */
  tourScore(week: number, r: Omit<TourRow, "tries">, tries: number): Promise<boolean>;
  /** Contests before `week` this player took part in and has not been told of; now marked. */
  tourClaim(owner: string, week: number): Promise<{ week: number; team: string }[]>;
}
type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };
type Who = { profile(o: string): Promise<{ name: string; guildId: number | null } | null>; guild(id: number): Promise<{ name: string } | null> };
const no = (error: string): Reply => ({ ok: false, error });

export function scoresOf(rows: TourRow[]): TourScores {
  const bests: Record<string, number[][]> = {};
  for (const r of rows) ((bests[r.team] ??= [[], [], []])[r.round]).push(r.best);
  return Object.fromEntries(Object.entries(bests).map(([t, b]) => [t, b.map(teamScore)]));
}

export async function tourAction(store: TourStore, who: Who, owner: string, body: Record<string, unknown>, now: number): Promise<Reply | null> {
  const week = weekOf(now), round = roundAt(now);
  /** The team a player is on: the one they first played for this week, or their guild's, or their own. */
  const teamOf = async (rows: TourRow[]) => {
    const had = rows.find((r) => r.owner === owner)?.team, me = await who.profile(owner);
    return had ?? (me?.guildId ? `g${me.guildId}` : `u${owner}`);
  };
  const book = async (): Promise<Reply> => {
    const [entries, rows] = await Promise.all([store.tourEntries(week), store.tourRows(week)]);
    const scores = scoresOf(rows), team = await teamOf(rows), e = entries.find((x) => x.team === team);
    const group = groupOf(e ? e.slot : freeSlot(week, Math.max(0, round), entries, scores)), near = entries.filter((x) => groupOf(x.slot) === group);
    const mine = rows.filter((r) => r.owner === owner), of = (k: "best" | "tries") => [0, 1, 2].map((i) => mine.find((r) => r.round === i)?.[k] ?? 0);
    const tour: Tour | null = e ? { week, slot: e.slot, from: e.from, best: of("best"), tries: of("tries"), out: round > 0 && !bracket(week, group, entries, scores, round)[round].includes(e.slot) } : null;
    const mates = e ? await Promise.all(rows.filter((r) => r.team === team && r.round === round).sort((a, b) => b.best - a.best).slice(0, 8).map(async (r) => ({ name: (await who.profile(r.owner))?.name ?? "A town", best: r.best, me: r.owner === owner }))) : [];
    // Ids of players stay here: a team is known to the page by its seat.
    const named = near.map((x) => ({ ...x, team: `s${x.slot}` }));
    return { ok: true, week, group, tour, mates, entries: named, scores: Object.fromEntries(near.map((x) => [`s${x.slot}`, scores[x.team] ?? [0, 0, 0]])) };
  };
  switch (body.action) {
    case "tour": return book();
    case "tourPlay": {
      const score = Number.isInteger(body.score) ? (body.score as number) : -1;
      if (!(score >= 0)) return no("No such score");
      if (round < 0) return no("The contest begins on Friday");
      const me = await who.profile(owner);
      if (!me) return no("Save your city first");
      const team = await teamOf(await store.tourRows(week));
      for (let go = 0; ; go++) {
        const [entries, rows] = await Promise.all([store.tourEntries(week), store.tourRows(week)]), scores = scoresOf(rows), e = entries.find((x) => x.team === team);
        if (e) {
          if (!bracket(week, groupOf(e.slot), entries, scores, round)[round].includes(e.slot)) return no("Your team is out of this one. There is another next weekend");
          break;
        }
        if (go > 5) return no("The boats are all setting off at once: try again");
        const name = team[0] === "g" ? (await who.guild(Number(team.slice(1))))?.name ?? me.name : me.name;
        await store.tourEnter(week, { slot: freeSlot(week, round, entries, scores), team, name, from: round });
      }
      if (!(await store.tourScore(week, { owner, team, round, best: Math.min(score, PASTIMES[CONTESTS[contestOf(week)].game].top) }, TOUR_TRIES))) return no("All three tries of this round are used");
      return book();
    }
    case "claimTour": {
      const list = await store.tourClaim(owner, week);
      const results = await Promise.all(list.map(async (x) => {
        const [entries, rows] = await Promise.all([store.tourEntries(x.week), store.tourRows(x.week)]), e = entries.find((y) => y.team === x.team);
        return e ? [{ week: x.week, place: placeOf(x.week, e.slot, entries, scoresOf(rows)) }] : [];
      }));
      return { ok: true, results: results.flat() };
    }
    default: return null;
  }
}

export function memoryTour(): TourStore {
  const entries: (TourEntry & { week: number })[] = [], rows: (TourRow & { week: number; claimed: boolean })[] = [];
  return {
    async tourEntries(week) { return entries.filter((e) => e.week === week).sort((a, b) => a.slot - b.slot).map(({ slot, team, name, from }) => ({ slot, team, name, from })); },
    async tourEnter(week, e) { if (entries.some((x) => x.week === week && (x.slot === e.slot || x.team === e.team))) return false; entries.push({ ...e, week }); return true; },
    async tourRows(week) { return rows.filter((r) => r.week === week).map(({ owner, team, round, best, tries }) => ({ owner, team, round, best, tries })); },
    async tourScore(week, r, most) {
      const had = rows.find((x) => x.week === week && x.owner === r.owner && x.round === r.round);
      if (!had) { rows.push({ ...r, week, tries: 1, claimed: false }); return true; }
      if (had.tries >= most) return false;
      had.tries++; had.best = Math.max(had.best, r.best);
      return true;
    },
    async tourClaim(owner, week) {
      const due = rows.filter((r) => r.owner === owner && r.week < week && !r.claimed);
      for (const r of due) r.claimed = true;
      return [...new Map(due.map((r) => [r.week, { week: r.week, team: r.team }])).values()].sort((a, b) => a.week - b.week);
    },
  };
}

export function sqlTour(sql: Sql): TourStore {
  return {
    async tourEntries(week) { return (await sql`select slot, team, name, joined from tour_entries where week = ${week} order by slot`).map((r) => ({ slot: Number(r.slot), team: r.team as string, name: r.name as string, from: Number(r.joined) })); },
    async tourEnter(week, e) { return (await sql`insert into tour_entries (week, slot, team, name, joined) values (${week}, ${e.slot}, ${e.team}, ${e.name}, ${e.from}) on conflict do nothing returning slot`).length > 0; },
    async tourRows(week) { return (await sql`select owner_id, team, round, best, tries from tour_scores where week = ${week}`).map((r) => ({ owner: r.owner_id as string, team: r.team as string, round: Number(r.round), best: Number(r.best), tries: Number(r.tries) })); },
    async tourScore(week, r, most) {
      return (await sql`insert into tour_scores (week, round, owner_id, team, best, tries) values (${week}, ${r.round}, ${r.owner}, ${r.team}, ${r.best}, 1)
                        on conflict (week, round, owner_id) do update set best = greatest(tour_scores.best, excluded.best), tries = tour_scores.tries + 1 where tour_scores.tries < ${most} returning tries`).length > 0;
    },
    async tourClaim(owner, week) {
      const r = await sql`update tour_scores set claimed = true where owner_id = ${owner} and week < ${week} and not claimed returning week, team`;
      return [...new Map(r.map((x) => [Number(x.week), { week: Number(x.week), team: x.team as string }])).values()].sort((a, b) => a.week - b.week);
    },
  };
}
