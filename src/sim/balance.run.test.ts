// Balance runs: `npm run balance` (skipped by `npm test`).
// Plays one town with the bot for DAYS days; scripts/balance.mjs starts one
// process a town and writes the numbers to docs/balance-runs.md.

import { writeFileSync } from "node:fs";
import { describe, it } from "vitest";
import { analyze, contentmentOf, netRates, newGame, type GameState } from "@/game";
import { HOUR, botHour, hallWait } from "./bot";

const DAYS = Number(process.env.BALANCE_DAYS ?? 10);
const T0 = Date.UTC(2026, 0, 5, 8);

interface Day { day: number; th: number; pop: number; idle: number; coins: number; wood: number; stone: number; bread: number; netCoins: number; mood: number; strikes: number; buildings: number }
interface Run { label: string; days: Day[]; firstTh: Record<number, number>; breadOutHours: number; strikeHours: number; events: Record<string, number>; waits: Record<string, number>; studies: number }

function play(seed: number, difficulty: "easy" | "normal" | "hard"): Run {
  let s: GameState = newGame(seed, T0, { difficulty });
  const days: Day[] = [], firstTh: Record<number, number> = {};
  const waits: Record<string, number> = {};
  let breadOut = 0, strikes = 0;
  for (let h = 1; h <= DAYS * 24; h++) {
    s = botHour(s, T0 + h * HOUR);
    const a = analyze(s);
    if (!(a.townhallLevel in firstTh)) firstTh[a.townhallLevel] = +(h / 24).toFixed(1);
    if (s.resources.bread + s.resources.fish < 1) breadOut++;
    strikes += s.buildings.filter((b) => b.strike).length ? 1 : 0;
    const w = hallWait(s);
    waits[w] = (waits[w] ?? 0) + 1;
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
  return { label: `seed ${seed}, ${difficulty}`, days, firstTh, breadOutHours: breadOut, strikeHours: strikes, events, waits, studies: s.research?.done.length ?? 0 };
}

const RUNS = [[7, "normal"], [42, "normal"], [7, "easy"], [7, "hard"], [99, "normal"], [1234, "normal"]] as const;

describe.skipIf(!process.env.BALANCE)("balance", () => {
  it("plays one town (scripts/balance.mjs starts them all, one process each)", () => {
    const [seed, difficulty] = RUNS[Number(process.env.BALANCE_ONE ?? 0)];
    writeFileSync(process.env.BALANCE_OUT!, JSON.stringify(play(seed, difficulty)));
  }, 900_000);
});
