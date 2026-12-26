// The tables make themselves. The first query to find one missing (a new
// database, or a new version of the game) runs the setup below once and is then
// tried again, so nobody has to paste SQL after an update. Every statement is
// "if not exists": it adds what is missing and never changes or drops anything.
//
// `next build` packs only code, so the SQL is here as text, made from
// db/schema.sql and db/social.sql by scripts/tables.mjs; tables.test.ts fails
// if the two drift apart.

import type { Sql } from "./cities";
import { STATEMENTS } from "./tables.sql";

/** Postgres's own codes: no such table, no such column. */
const MISSING = new Set(["42P01", "42703"]);

const plain = (q: string): TemplateStringsArray => Object.assign([q], { raw: [q] }) as unknown as TemplateStringsArray;

/** `sql`, but a missing table or column is made and the query run again, once for each server. */
export function selfMaking(sql: Sql, statements: readonly string[] = STATEMENTS): Sql {
  let made: Promise<void> | null = null;
  const make = async () => { for (const q of statements) await sql(plain(q)); };
  return async (strings, ...values) => {
    try {
      return await sql(strings, ...values);
    } catch (e) {
      if (!MISSING.has((e as { code?: string })?.code ?? "")) throw e;
      made ??= make().catch((err) => { made = null; throw err; });
      await made;
      return sql(strings, ...values);
    }
  };
}
