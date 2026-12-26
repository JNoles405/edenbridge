import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Sql } from "./cities";
import { selfMaking } from "./tables";
import { STATEMENTS } from "./tables.sql";

describe("tables that make themselves", () => {
  it("are the ones in db/, statement for statement (node scripts/tables.mjs)", () => {
    const all = ["db/schema.sql", "db/social.sql"].flatMap((f) => readFileSync(f, "utf8").replace(/\r/g, "").replace(/--.*$/gm, "").split(";").map((q) => q.replace(/\s+/g, " ").trim()).filter(Boolean));
    expect(STATEMENTS).toEqual(all);
  });
  it("only ever add: every statement is safe to run twice", () => {
    for (const q of STATEMENTS) {
      expect(q).toMatch(/if not exists/);
      expect(q).not.toMatch(/\bdrop\b|\bdelete\b|\btruncate\b|\bupdate\b/i);
    }
  });
  it("are made once when one is missing, and any other fault is left alone", async () => {
    let there = false, made = 0;
    const sql: Sql = async (q) => {
      if (q[0].startsWith("create")) { made++; there = true; return []; }
      if (q[0] === "bad") throw Object.assign(new Error("syntax"), { code: "42601" });
      if (!there) throw Object.assign(new Error("no table"), { code: "42P01" });
      return [{ n: 1 }];
    };
    const s = selfMaking(sql, ["create a if not exists", "create b if not exists"]);
    expect(await Promise.all([s`select 1`, s`select 2`])).toEqual([[{ n: 1 }], [{ n: 1 }]]);
    expect(made).toBe(2);
    await expect(s`bad`).rejects.toThrow("syntax");
    expect(made).toBe(2);
  });
});
