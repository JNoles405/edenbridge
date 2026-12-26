// Runs the balance bot (src/sim), one process a town, all at once, and writes docs/balance-runs.md.
// BALANCE_LANDS=1 plays the four lands of lands.ts instead, two towns in each, and only prints.
// BALANCE_DAYS=30 npm run balance for longer runs. BALANCE_KEEP=folder keeps the towns as they end, BALANCE_FROM=folder goes on from them (both only print). BALANCE makes the test not skip itself.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const DAYS = Number(process.env.BALANCE_DAYS ?? 10), LANDS = !!process.env.BALANCE_LANDS, TOWNS = LANDS ? 8 : 6;
const dir = mkdtempSync(join(tmpdir(), "edenbridge-balance-"));
const one = (i) => new Promise((done, fail) => {
  const out = join(dir, `${i}.json`);
  let said = "";
  const p = spawn("npx", ["vitest", "run", "src/sim/balance.run.test.ts"], { shell: true, env: { ...process.env, BALANCE: "1", BALANCE_ONE: String(i), BALANCE_OUT: out, BALANCE_DAYS: String(DAYS) } });
  p.stdout.on("data", (d) => { said += d; });
  p.stderr.on("data", (d) => { said += d; });
  p.on("close", (code) => (code ? fail(new Error(said)) : done(JSON.parse(readFileSync(out, "utf8")))));
});
const runs = await Promise.all(Array.from({ length: TOWNS }, (_, i) => one(LANDS ? i + 6 : i)));

const md = [
  "# Balance runs", "",
  `Written by \`npm run balance\` (src/sim/bot.ts plays; ${DAYS} days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.`, "",
  "| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |",
  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |",
  ...runs.map((r) => {
    const e = r.days[r.days.length - 1];
    return `| ${r.label} | ${Object.entries(r.firstTh).map(([l, d]) => `${l}: ${d}`).join(", ")} | ${e.pop} | ${e.coins} | ${e.netCoins} | ${r.breadOutHours} | ${r.studies} | ${r.strikeHours} | ${Object.entries(r.waits).sort((p, q) => q[1] - p[1]).map(([k, v]) => `${k} ${v}`).join(", ")} | ${Object.entries(r.events).map(([k, v]) => `${k} ${v}`).join(", ") || "none"} |`;
  }),
  "",
];
for (const r of runs) {
  md.push(`## ${r.label}`, "", "| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  for (const d of r.days) md.push(`| ${d.day} | ${d.th} | ${d.pop} | ${d.idle} | ${d.coins} | ${d.wood} | ${d.stone} | ${d.bread} | ${d.netCoins} | ${d.mood} | ${d.strikes} | ${d.buildings} |`);
  md.push("");
}
md.push("## The lodge, the chapel and the settlement", "", ...runs.map((r) => `- ${r.label}: ${Object.entries(r.late).map(([k, v]) => `${k} ${v}`).join(", ")}`), "");
// BALANCE_SKIP=lodge,chapel,colony,guard,packet,jobs,finds,favours,park leaves features out, to see what they do; such a run only prints.
if (!LANDS && !process.env.BALANCE_SKIP && !process.env.BALANCE_FROM && !process.env.BALANCE_KEEP && DAYS === 10) writeFileSync("docs/balance-runs.md", md.join("\n"));
console.log(md.slice(4, 6 + runs.length).join("\n"));
console.log(runs.map((r) => `${r.label}: ${JSON.stringify(r.late)}`).join("\n"));
const last = runs.map((r) => r.days[r.days.length - 1]), sum = (k) => last.reduce((n, d) => n + d[k], 0);
console.log(`Sums on the last day: TH ${sum("th")}, people ${sum("pop")}, net coins/h ${sum("netCoins")}`);
