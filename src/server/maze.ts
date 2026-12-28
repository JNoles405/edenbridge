// Hedge mazes open to other players (game/maze.ts): one for each town, and the
// best time of everybody who found the way out. A new plan clears the times.

import { MAZE_LEAST, MAZE_MOST_S, THANKED_AT_ONCE, fastest, readMaze, stepsOf, wayOut, writeMaze } from "../game";
import type { Sql } from "./cities";

export interface MazeRow { owner: string; plan: string; steps: number; at: number }
export interface MazeRun { runner: string; ms: number; /** The owner has had what they left. */ told: boolean }
export interface MazeStore {
  mazeOf(owner: string): Promise<MazeRow | null>;
  /** The newest, without this player's own. */
  mazesOpen(but: string, most: number): Promise<MazeRow[]>;
  /** Puts it up. Another plan than the one there clears the times. */
  mazePut(row: MazeRow): Promise<void>;
  mazeShut(owner: string): Promise<void>;
  /** Best times first. */
  mazeRuns(owner: string): Promise<MazeRun[]>;
  /** Kept if it is their best. */
  mazeRun(owner: string, runner: string, ms: number): Promise<void>;
  /** Visitors the owner has not been told of, now marked; at most `most`. */
  mazeThanks(owner: string, most: number): Promise<number>;
}
type Reply = { ok: true; [k: string]: unknown } | { ok: false; error: string };
type Who = { profile(o: string): Promise<{ name: string } | null> };
const no = (error: string): Reply => ({ ok: false, error });
const SHOWN = 12;

export async function mazeAction(store: MazeStore, who: Who, owner: string, body: Record<string, unknown>, now: number): Promise<Reply | null> {
  const nameOf = async (o: string) => (await who.profile(o))?.name ?? "A town";
  const host = typeof body.owner === "string" ? body.owner.slice(0, 64) : "";
  const times = async (o: string) => Promise.all((await store.mazeRuns(o)).slice(0, 8).map(async (r) => ({ name: await nameOf(r.runner), ms: r.ms, me: r.runner === owner })));
  switch (body.action) {
    case "mazes": {
      const list = await store.mazesOpen(owner, SHOWN), own = await store.mazeOf(owner);
      const mazes = await Promise.all(list.map(async (m) => { const runs = await store.mazeRuns(m.owner); return { owner: m.owner, name: await nameOf(m.owner), steps: m.steps, runs: runs.length, best: runs[0]?.ms ?? 0, mine: runs.find((r) => r.runner === owner)?.ms ?? 0 }; }));
      return { ok: true, mazes, open: own?.plan ?? null, times: own ? await times(owner) : [], waiting: own ? (await store.mazeRuns(owner)).filter((r) => !r.told).length : 0 };
    }
    case "maze": {
      const m = await store.mazeOf(host);
      return m ? { ok: true, owner: host, plan: m.plan, name: await nameOf(host), times: await times(host) } : no("Their maze is shut");
    }
    case "mazeOpen": {
      const p = readMaze(body.plan);
      if (!p || !wayOut(p)) return no("There is no way out of that one");
      if (stepsOf(p) < MAZE_LEAST) return no("The way out is too short");
      if (!(await who.profile(owner))) return no("Save your city first");
      await store.mazePut({ owner, plan: writeMaze(p), steps: stepsOf(p), at: now });
      return { ok: true };
    }
    case "mazeShut":
      await store.mazeShut(owner);
      return { ok: true };
    case "mazeRun": {
      const m = await store.mazeOf(host), p = m && readMaze(m.plan), ms = Number.isInteger(body.ms) ? (body.ms as number) : 0;
      if (!m || !p) return no("Their maze is shut");
      if (host === owner) return no("Your own does not count");
      if (body.plan !== m.plan) return no("They have moved the hedges since");
      if (ms < fastest(p) || ms > MAZE_MOST_S * 1000) return no("Nobody walks as fast as that");
      await store.mazeRun(host, owner, ms);
      const all = await store.mazeRuns(host);
      return { ok: true, place: 1 + all.findIndex((r) => r.runner === owner), of: all.length, times: await times(host) };
    }
    case "mazeThanks": return { ok: true, n: await store.mazeThanks(owner, THANKED_AT_ONCE) };
    default: return null;
  }
}

export function memoryMazes(): MazeStore {
  let rows: MazeRow[] = [], runs: (MazeRun & { owner: string })[] = [];
  return {
    async mazeOf(owner) { return rows.find((r) => r.owner === owner) ?? null; },
    async mazesOpen(but, most) { return rows.filter((r) => r.owner !== but).sort((a, b) => b.at - a.at || a.owner.localeCompare(b.owner)).slice(0, most); },
    async mazePut(row) {
      if (rows.some((r) => r.owner === row.owner && r.plan !== row.plan)) runs = runs.filter((r) => r.owner !== row.owner);
      rows = [...rows.filter((r) => r.owner !== row.owner), row];
    },
    async mazeShut(owner) { rows = rows.filter((r) => r.owner !== owner); runs = runs.filter((r) => r.owner !== owner); },
    async mazeRuns(owner) { return runs.filter((r) => r.owner === owner).sort((a, b) => a.ms - b.ms || a.runner.localeCompare(b.runner)).map(({ runner, ms, told }) => ({ runner, ms, told })); },
    async mazeRun(owner, runner, ms) { const had = runs.find((r) => r.owner === owner && r.runner === runner); if (had) had.ms = Math.min(had.ms, ms); else runs.push({ owner, runner, ms, told: false }); },
    async mazeThanks(owner, most) { const list = runs.filter((r) => r.owner === owner && !r.told).slice(0, most); for (const r of list) r.told = true; return list.length; },
  };
}

export function sqlMazes(sql: Sql): MazeStore {
  const row = (r: Record<string, unknown>): MazeRow => ({ owner: r.owner_id as string, plan: r.plan as string, steps: Number(r.steps), at: Number(r.at) });
  return {
    async mazeOf(owner) { const [r] = await sql`select * from mazes where owner_id = ${owner}`; return r ? row(r) : null; },
    async mazesOpen(but, most) { return (await sql`select * from mazes where owner_id <> ${but} order by at desc, owner_id limit ${most}`).map(row); },
    async mazePut(m) {
      await sql`with gone as (delete from maze_runs where owner_id = ${m.owner} and exists (select 1 from mazes where owner_id = ${m.owner} and plan <> ${m.plan}))
                insert into mazes (owner_id, plan, steps, at) values (${m.owner}, ${m.plan}, ${m.steps}, ${m.at}::bigint) on conflict (owner_id) do update set plan = excluded.plan, steps = excluded.steps, at = excluded.at`;
    },
    async mazeShut(owner) { await sql`with gone as (delete from maze_runs where owner_id = ${owner}) delete from mazes where owner_id = ${owner}`; },
    async mazeRuns(owner) { return (await sql`select runner, ms, told from maze_runs where owner_id = ${owner} order by ms, runner`).map((r) => ({ runner: r.runner as string, ms: Number(r.ms), told: r.told as boolean })); },
    async mazeRun(owner, runner, ms) { await sql`insert into maze_runs (owner_id, runner, ms) values (${owner}, ${runner}, ${ms}) on conflict (owner_id, runner) do update set ms = least(maze_runs.ms, excluded.ms)`; },
    async mazeThanks(owner, most) {
      return (await sql`update maze_runs set told = true where owner_id = ${owner} and not told and runner in (select runner from maze_runs where owner_id = ${owner} and not told order by runner limit ${most}) returning runner`).length;
    },
  };
}
