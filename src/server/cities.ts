// Cloud saves (docs/SERVER_PLAN.md, phase 1). One city per account, stored
// whole, with a version number so two devices cannot silently overwrite each
// other: a save names the version it was based on, and loses if that is no
// longer the latest.
//
// Pure apart from the store it is given: no database driver or sign-in code
// lives here, so the rules are tested without either.

import { BUILDINGS, RESOURCES, advance, migrate, type GameState } from "../game";

/** Largest save accepted. A big late-game city is about 60 KB, and a save can hold three towns (towns.ts). */
export const MAX_SAVE_BYTES = 512 * 1024;
/** How far ahead of the server's clock a save's own time may be (clock drift). */
export const CLOCK_SLACK_MS = 5 * 60_000;

export interface StoredCity {
  state: GameState;
  /** 1 for the first save, then +1 per save. 0 means "no city yet". */
  version: number;
  updatedAt: number;
}

export type PutResult = { ok: true; version: number } | { ok: false; conflict: StoredCity | null };

/** Where cities live. `put` succeeds only if the stored version is still `expected`. */
export interface CityStore {
  get(owner: string): Promise<StoredCity | null>;
  put(owner: string, state: GameState, expected: number, now: number): Promise<PutResult>;
}

/**
 * Why an uploaded save cannot be stored, or null if it can. Phase 1 trusts the
 * player's own simulation; this only refuses what is broken or impossible.
 */
export function uploadProblem(raw: string, now: number): string | null {
  if (raw.length > MAX_SAVE_BYTES) return "Save is too large";
  let s: GameState;
  try {
    s = JSON.parse(raw);
  } catch {
    return "Save is not valid JSON";
  }
  if (!s || typeof s !== "object" || s.version !== 1) return "Unknown save version";
  if (!Number.isFinite(s.time) || !Number.isInteger(s.seed)) return "Save has no time or seed";
  if (s.time > now + CLOCK_SLACK_MS) return "Save is from the future";
  if (!Array.isArray(s.buildings) || !s.buildings.every((b) => b && BUILDINGS[b.type] && Number.isInteger(b.x) && Number.isInteger(b.y) && Number.isInteger(b.level)))
    return "Save has an unknown building";
  if (!s.resources || typeof s.resources !== "object") return "Save has no resources";
  for (const r of RESOURCES) {
    const v = s.resources[r];
    if (v !== undefined && (!Number.isFinite(v) || v < 0)) return `Save has a bad amount of ${r}`;
  }
  try {
    migrate(s);
  } catch {
    return "Save cannot be loaded";
  }
  return null;
}

/** A store in memory: for tests and local development only (lost on restart). */
export function memoryStore(): CityStore {
  const rows = new Map<string, StoredCity>();
  return {
    async get(owner) {
      const row = rows.get(owner);
      return row ? structuredClone(row) : null;
    },
    async put(owner, state, expected, now) {
      const row = rows.get(owner);
      if ((row?.version ?? 0) !== expected) return { ok: false, conflict: row ? structuredClone(row) : null };
      const version = expected + 1;
      rows.set(owner, { state: structuredClone(state), version, updatedAt: now });
      return { ok: true, version };
    },
  };
}

/**
 * The SQL a Postgres store runs (Neon). `sql` is a tagged-template query
 * function, the shape of `neon(DATABASE_URL)` from @neondatabase/serverless.
 * Table: db/schema.sql.
 */
export type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>;

export function sqlStore(sql: Sql): CityStore {
  const read = async (owner: string): Promise<StoredCity | null> => {
    const rows = await sql`select state, version, updated_at from cities where owner_id = ${owner}`;
    if (!rows.length) return null;
    const r = rows[0];
    return { state: r.state as GameState, version: Number(r.version), updatedAt: new Date(r.updated_at as string).getTime() };
  };
  return {
    get: read,
    async put(owner, state, expected, now) {
      const json = JSON.stringify(state);
      const at = new Date(now).toISOString();
      // First save: insert only if there is no row. Later saves: update only if
      // the version is still the one this save was based on.
      const rows = expected === 0
        ? await sql`insert into cities (owner_id, state, version, updated_at) values (${owner}, ${json}::jsonb, 1, ${at})
                    on conflict (owner_id) do nothing returning version`
        : await sql`update cities set state = ${json}::jsonb, version = version + 1, updated_at = ${at}
                    where owner_id = ${owner} and version = ${expected} returning version`;
      if (rows.length) return { ok: true, version: Number(rows[0].version) };
      return { ok: false, conflict: await read(owner) };
    },
  };
}

/** What the client sends to save: the save itself and the version it was based on. */
export interface SaveRequest {
  state: string;
  baseVersion: number;
}

export type SaveResponse =
  | { ok: true; version: number }
  | { ok: false; error: string; conflict?: StoredCity | null };

/** Check and store one save. */
export async function saveCity(store: CityStore, owner: string, req: SaveRequest, now: number): Promise<SaveResponse> {
  if (!Number.isInteger(req.baseVersion) || req.baseVersion < 0) return { ok: false, error: "Bad base version" };
  if (typeof req.state !== "string") return { ok: false, error: "No save" };
  const problem = uploadProblem(req.state, now);
  if (problem) return { ok: false, error: problem };
  const r = await store.put(owner, JSON.parse(req.state), req.baseVersion, now);
  return r.ok ? r : { ok: false, error: "Saved from another device since", conflict: r.conflict };
}

/** A save file chosen by the player: checked like an upload, then caught up to now. */
export function readSaveFile(text: string, now: number): { ok: true; state: GameState } | { ok: false; error: string } {
  const problem = uploadProblem(text, now);
  if (problem) return { ok: false, error: problem };
  return { ok: true, state: advance(migrate(JSON.parse(text)), now) };
}
