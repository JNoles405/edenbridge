// Balance runs: `npm run balance` (skipped by `npm test`).
// Plays towns with the bot for DAYS days on each difficulty and writes the
// numbers to docs/balance-runs.md. Takes a few minutes.

import { writeFileSync } from "node:fs";
import { describe, it } from "vitest";
import { analyze, contentmentOf, netRates, newGame, type GameState } from "@/game";
import { HOUR, botHour } from "./bot";

const DAYS = Number(process.env.BALANCE_DAYS ?? 14);
const T0 = Date.UTC(2026, 0, 5, 8);

interface Day { day: number; th: number; pop: number; idle: number; coins: number; wood: number; stone: number; bread: number; netCoins: number; mood: number; strikes: number; buildings: number }
interface Run { label: string; days: Day[]; firstTh: Record<number, number>; breadOutHours: number; strikeHours: number; events: Record<string, number> }

function play(seed: number, difficulty: "easy" | "normal" | "hard"): Run {
  let s: GameState = newGame(seed, T0, { difficulty });
  const days: Day[] = [], firstTh: Record<number, number> = {};
  let breadOut = 0, strikes = 0;
  for (let h = 1; h <= DAYS * 24; h++) {
    s = botHour(s, T0 + h * HOUR);
    const a = analyze(s);
    if (!(a.townhallLevel in firstTh)) firstTh[a.townhallLevel] = +(h / 24).toFixed(1);
    if (s.resources.bread < 1) breadOut++;
    strikes += s.buildings.filter((b) => b.strike).length ? 1 : 0;
    if (h % 24 === 0) {
      const r = netRates(s, a);
      days.push({
        day: h / 24, th: a.townhallLevel, pop: a.residents, idle: a.idle, coins: Math.round(s.resources.coins),
        wood: Math.round(s.resources.wood), stone: Math.round(s.resources.stone), bread: Math.round(s.resources.bread),
        netCoins: Math.round(r.coins), mood: Math.round(contentmentOf(s)), strikes: s.buildings.filter((b) => b.strike).length,
        buildings: s.buildings.filter((b) => b.type !== "road").length,
      });
    }
  }
  const events: Record<string, number> = {};
  for (const e of s.chronicle ?? []) for (const [k, re] of Object.entries({ fire: /fire|burn/i, flood: /flood/i, raid: /bandit|raid/i, sickness: /sick|plague|fever/i, strike: /strike/i })) if (re.test(e.text)) events[k] = (events[k] ?? 0) + 1;
  return { label: `seed ${seed}, ${difficulty}`, days, firstTh, breadOutHours: breadOut, strikeHours: strikes, events };
}

describe.skipIf(!process.env.BALANCE)("balance", () => {
  it("plays towns and writes docs/balance-runs.md", () => {
    const runs = [play(7, "normal"), play(42, "normal"), play(7, "easy"), play(7, "hard")];
    const md: string[] = [
      "# Balance runs", "",
      `Written by \`npm run balance\` (src/sim/bot.ts plays; ${DAYS} days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.`, "",
      "| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no bread | Hours with a strike | Events (chronicle) |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      ...runs.map((r) => {
        const e = r.days[r.days.length - 1];
        return `| ${r.label} | ${Object.entries(r.firstTh).map(([l, d]) => `${l}: ${d}`).join(", ")} | ${e.pop} | ${e.coins} | ${e.netCoins} | ${r.breadOutHours} | ${r.strikeHours} | ${Object.entries(r.events).map(([k, v]) => `${k} ${v}`).join(", ") || "none"} |`;
      }),
      "",
    ];
    for (const r of runs) {
      md.push(`## ${r.label}`, "", "| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
      for (const d of r.days) md.push(`| ${d.day} | ${d.th} | ${d.pop} | ${d.idle} | ${d.coins} | ${d.wood} | ${d.stone} | ${d.bread} | ${d.netCoins} | ${d.mood} | ${d.strikes} | ${d.buildings} |`);
      md.push("");
    }
    writeFileSync("docs/balance-runs.md", md.join("\n"));
    console.log(md.slice(0, 10).join("\n"));
  }, 900_000);
});
