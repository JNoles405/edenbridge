// The town of the day: a quarter of an hour, one goal, and the same town for
// everybody that day. The map, the goal and the day's twist come from the day
// number (UTC), so nothing has to be fetched. It is a scenario town
// (scenarios.ts) whose rules are made here. Pure.

import { isHome, type BuildingType, type ResourceBag } from "./config";
import { roll } from "./fire";
import type { Scenario } from "./scenarios";
import type { Analysis, GameState } from "./sim";
import type { HomeIsland } from "./terrain";

export const TODAY_MINUTES = 15;
/** The town of the day keeps how many stars it had at each of these minutes, to tell the story of the run. */
export const MARK_MINUTES = [3, 6, 9, 12, 15];

interface Aim { icon: string; task: string; noun: string; stars: [number, number, number]; have: (s: GameState, a: Analysis) => number }
const roofs = (s: GameState) => s.buildings.filter((b) => b.level >= 1 && (b.workers !== undefined || isHome(b.type)));
export const AIMS: Record<string, Aim> = {
  people: { icon: "👥", task: "House as many people as you can in a quarter of an hour.", noun: "people", stars: [60, 95, 130], have: (_, a) => a.residents },
  roofs: { icon: "🏘️", task: "Raise as many homes and workplaces as you can in a quarter of an hour.", noun: "homes and workplaces standing", stars: [12, 17, 22], have: (s) => roofs(s).length },
  work: { icon: "🧺", task: "Find work for as many people as you can in a quarter of an hour.", noun: "people at work", stars: [18, 27, 36], have: (_, a) => a.assigned },
  levels: { icon: "🔨", task: "Raise what you have: every level of a home or a workplace counts.", noun: "levels in all", stars: [14, 19, 24], have: (s) => roofs(s).reduce((n, b) => n + b.level, 0) },
};

interface Twist { text: string; purse: number; ban: BuildingType[]; why?: string; sparks?: boolean }
export const TWISTS: Record<string, Twist> = {
  plain: { text: "The stores are full and the weather is kind.", purse: 1, ban: [] },
  lean: { text: "The last caravan was robbed: the stores hold a third less than they should.", purse: 0.67, ban: [] },
  sparks: { text: "The heath is burning: sparks come over in the 5th and the 10th minute. Wells put them out.", purse: 1.05, ban: [], sparks: true },
  noquarry: { text: "The quarry has flooded. The stone in the store is all there is.", purse: 1, ban: ["quarry"], why: "The quarry is flooded today" },
};
const PURSE: ResourceBag = { coins: 2400, wood: 900, stone: 420, planks: 200, bread: 220, grain: 40, fish: 40 };
const ISLANDS: HomeIsland[] = ["river", "wildwood", "highlands", "lakeland"];

const pick = <T,>(day: number, salt: number, of: T[]) => of[Math.floor(roll(day, salt) * of.length)] ?? of[0];
const twistOf = (day: number) => TWISTS[pick(day, 4243, Object.keys(TWISTS))];
/** The goal never repeats two days running: it steps on by one or two each day. */
const aimId = (day: number) => Object.keys(AIMS)[(day + Math.floor(day / 4)) % 4];
const aimOf = (day: number) => AIMS[aimId(day)];
export const todayAim = (s: GameState) => aimId(s.challenge?.scenario?.day ?? 0);

export function todayRules(day: number): Scenario {
  const g = aimOf(day), w = twistOf(day), lean = w.purse < 1 ? 0.75 : 1;
  return {
    name: "The town of the day", icon: g.icon, minutes: TODAY_MINUTES, story: w.text, task: g.task, ban: w.ban, why: w.why,
    tips: ["Everybody has the same town today. Tomorrow there is another.", "Both builders should never stand idle, and roads cost next to nothing."],
    trouble: w.sparks ? { at: [5, 10], name: "The wind gets up" } : undefined,
    stars: g.stars.map((n) => ({ text: `${Math.round(n * lean)} ${g.noun}`, met: (_r, a, s) => g.have(s, a) >= Math.round(n * lean) })),
    tally: (_r, a, s) => `${g.have(s, a)} ${g.noun}`,
  };
}

export function todayStart(day: number): { seed: number; island: HomeIsland; hall: number; purse: ResourceBag; built: BuildingType[] } {
  const w = twistOf(day);
  return {
    seed: Math.floor(roll(day, 4241) * 2 ** 31), island: pick(day, 4242, ISLANDS), hall: 2, built: ["house", "house", "woodcutter"],
    purse: Object.fromEntries(Object.entries(PURSE).map(([r, v]) => [r, Math.round(v! * w.purse)])),
  };
}

const SQUARES = ["⬜", "🟨", "🟧", "🟩"];
/** How a finished town of the day went, in a few lines to send to a friend. It gives nothing away about how it was done. */
export function todayShare(s: GameState, a: Analysis, run: number, link: string): string {
  const r = s.challenge!.scenario!, day = r.day ?? 0, g = aimOf(day), stars = r.over?.stars ?? 0;
  const date = new Date(day * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  return [
    `Edenbridge, the town of ${date}`,
    `${g.icon} ${g.have(s, a)} ${g.noun} ${stars ? "⭐".repeat(stars) : "no stars"}`,
    [(r.marks ?? []).map((n) => SQUARES[n] ?? SQUARES[0]).join(""), run > 1 ? `🔥 ${run} days in a row` : ""].filter(Boolean).join(" "),
    link,
  ].filter(Boolean).join("\n");
}
