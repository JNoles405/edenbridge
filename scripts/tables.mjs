// Writes src/server/tables.sql.ts from db/schema.sql and db/social.sql: one
// string for each statement, comments taken out. Run after changing either:
//   node scripts/tables.mjs
import { readFileSync, writeFileSync } from "node:fs";

export const statements = () => ["db/schema.sql", "db/social.sql"].flatMap((f) => readFileSync(f, "utf8").replace(/\r/g, "").replace(/--.*$/gm, "").split(";").map((q) => q.replace(/\s+/g, " ").trim()).filter(Boolean));

if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/tables.mjs")) {
  const list = statements();
  writeFileSync("src/server/tables.sql.ts", `// Made by scripts/tables.mjs from db/schema.sql and db/social.sql. Do not edit.\nexport const STATEMENTS: readonly string[] = [\n${list.map((q) => `  ${JSON.stringify(q)},`).join("\n")}\n];\n`);
  console.log(`${list.length} statements`);
}
