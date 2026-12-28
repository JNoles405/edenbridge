// The night sky from the Star Observatory: every season shows four figures of its
// own, and on a clear night the mayor finds them among the other stars and joins
// them up. The sky is worked out from the seed and the night, so it is the same
// for the server; a figure is turned a little differently every night. Sixteen
// figures in all, kept in the star book for good. Pure.

import { earnBoost } from "./boosts";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { SEASONS } from "./config";
import { dayOf } from "./daily";
import { draw } from "./families";
import { contentmentOf } from "./mood";
import { saleOf } from "./saleroom";
import { seasonAt } from "./seasons";
import { advance, analyze, type GameState } from "./sim";
import { NIGHT_DAY_MS, NIGHT_FROM, NIGHT_TO, PHASE_OFFSET, isNight, nightIndex } from "./smugglers";
import { weatherAt } from "./weather";
import { wonderLevel } from "./wonders";

export interface Figure { id: string; name: string; tale: string; /** Where its stars are, in a box of 100 by 100. */ at: [number, number][]; lines: [number, number][] }
const loop = (n: number, from = 0): [number, number][] => Array.from({ length: n }, (_, i) => [from + i, from + ((i + 1) % n)]);
const row = (...p: number[]): [number, number][] => p.slice(1).map((b, i) => [p[i], b]);
/** By season, in the order of SEASONS. */
export const FIGURES: Figure[][] = [
  [
    { id: "hare", name: "The Hare", tale: "It ran from the Fox so fast that it ran off the edge of the hill, and did not notice.", at: [[28, 4], [48, 6], [36, 32], [64, 46], [90, 62], [36, 80], [80, 92]], lines: [[0, 2], [1, 2], ...row(2, 3, 4, 6), [2, 5]] },
    { id: "swallow", name: "The Swallow", tale: "When it stands over the bridge, the real ones are three days off. Nobody has ever caught it being wrong.", at: [[6, 42], [35, 46], [56, 4], [60, 94], [66, 50], [94, 32], [97, 66]], lines: [...row(0, 1, 2, 4), [1, 3], [3, 4], [4, 5], [4, 6]] },
    { id: "ladle", name: "The Ladle", tale: "It is full in spring and tips over by autumn. That is where the rain comes from.", at: [[4, 14], [27, 20], [47, 30], [64, 44], [62, 74], [92, 78], [97, 46]], lines: [...row(0, 1, 2, 3, 4, 5, 6), [6, 3]] },
    { id: "tulip", name: "The Tulip", tale: "A gardener asked for a flower that would not fade. The gardener ought to have asked for a nearer one.", at: [[52, 98], [50, 60], [24, 42], [16, 8], [50, 26], [84, 6], [77, 40]], lines: [[0, 1], ...loop(6, 1)] },
  ],
  [
    { id: "fish", name: "The Fish", tale: "The one that got away. It has grown a little every year since.", at: [[3, 50], [33, 22], [62, 28], [78, 50], [62, 74], [33, 80], [99, 24], [98, 78]], lines: [...loop(6), [3, 6], [3, 7]] },
    { id: "scythe", name: "The Scythe", tale: "When its handle touches the hill, the barley is ready. The farmers knew already, but it is polite to look.", at: [[8, 97], [28, 68], [48, 38], [62, 8], [34, 4], [8, 22]], lines: row(0, 1, 2, 3, 4, 5) },
    { id: "heron", name: "The Heron", tale: "It has been standing in the same place for ever, and has very nearly caught something.", at: [[3, 30], [28, 18], [40, 44], [62, 52], [96, 60], [58, 76], [55, 99]], lines: [...row(0, 1, 2, 3, 4), ...row(3, 5, 6)] },
    { id: "crown", name: "The Crown", tale: "It belongs to nobody. Two kings once went to war over it, and looked very small doing so.", at: [[14, 86], [4, 26], [30, 52], [50, 8], [71, 50], [96, 24], [88, 88]], lines: loop(7) },
  ],
  [
    { id: "lantern", name: "The Lantern", tale: "Somebody went out to look for the cat, and is still looking.", at: [[50, 2], [51, 26], [24, 42], [26, 80], [50, 97], [77, 78], [75, 40]], lines: [[0, 1], ...loop(6, 1)] },
    { id: "stag", name: "The Stag", tale: "It carries a tree on its head. On still nights in autumn you can hear the leaves come off.", at: [[10, 6], [30, 28], [54, 4], [38, 50], [64, 60], [95, 56], [60, 98], [92, 97]], lines: [[0, 1], [2, 1], ...row(1, 3, 4, 5), [4, 6], [5, 7]] },
    { id: "key", name: "The Key", tale: "Nobody knows what it opens. Everybody has tried the bank.", at: [[4, 48], [22, 26], [42, 48], [22, 70], [70, 48], [97, 47], [71, 78], [96, 76]], lines: [...loop(4), ...row(2, 4, 5), [4, 6], [5, 7]] },
    { id: "fox", name: "The Fox", tale: "It has been after the Hare for half a year. They are said to be very good friends, really.", at: [[8, 8], [29, 28], [52, 10], [10, 52], [56, 54], [80, 64], [98, 32]], lines: [[0, 1], [1, 2], [0, 3], [2, 4], ...row(3, 4, 5, 6)] },
  ],
  [
    { id: "bell", name: "The Bell", tale: "It rings once a year, very quietly, and then it is midwinter.", at: [[50, 4], [30, 30], [25, 62], [6, 88], [94, 86], [76, 62], [70, 30]], lines: loop(7) },
    { id: "wolf", name: "The Wolf", tale: "It sings to the moon. The moon has asked it, more than once, for something else.", at: [[8, 4], [22, 30], [42, 16], [44, 50], [74, 58], [99, 80], [40, 96], [74, 97]], lines: [[0, 1], [0, 2], [1, 3], ...row(2, 3, 4, 5), [3, 6], [4, 7]] },
    { id: "sledge", name: "The Sledge", tale: "It goes down the whole of the winter in one night, and somebody has to pull it up again.", at: [[3, 60], [18, 92], [86, 92], [99, 66], [26, 58], [80, 56]], lines: [...row(0, 1, 2, 3), [0, 4], [4, 5], [1, 4], [2, 5]] },
    { id: "candle", name: "The Candle", tale: "It was lit for a traveller who was late. If you can see it, you are nearly home.", at: [[50, 2], [36, 22], [63, 21], [50, 42], [51, 72], [12, 94], [90, 92]], lines: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6], [5, 6]] },
  ],
];
export const ALL_FIGURES = FIGURES.flat();

export const NIGHTS_A_DAY = 3;
export const SKY_NEW = 70, SKY_AGAIN = 30;
/** So many wrong lines are nobody's business. */
export const SKY_SLIPS = 2;
/** Somebody halfway through when the dawn comes may finish. */
export const SKY_GRACE = 5 * 60_000;
export const SKY_W = 1500, SKY_H = 820;
const BOX = 250;

export interface NightBook { day: number; plays: number; /** Figures found, and when first. */ found: Record<string, number>; charted: number }
const NEW: NightBook = { day: 0, plays: 0, found: {}, charted: 0 };
export const nightBook = (s: Pick<GameState, "stars">): NightBook => s.stars ?? NEW;
export const chartsLeft = (s: GameState, now: number) => NIGHTS_A_DAY - (s.stars?.day === dayOf(now, s) ? s.stars.plays : 0);
/** Seasons with all four figures in the book. */
export const seasonsFull = (s: Pick<GameState, "stars">) => FIGURES.filter((q) => q.every((f) => f.id in nightBook(s).found)).length;
/** A season's sky learnt by heart is something to talk about, for good. */
export const starMood = (s: Pick<GameState, "stars">) => seasonsFull(s);

export const skyBlocker = (s: GameState): string | null => (s.challenge ? "Not in this town" : wonderLevel(s, "observatory") < 1 ? "Needs a Star Observatory" : null);

const nightStart = (k: number) => (k + NIGHT_FROM - PHASE_OFFSET) * NIGHT_DAY_MS;
const NIGHT_MS = (NIGHT_TO - NIGHT_FROM) * NIGHT_DAY_MS;
/** Whether the stars come out on night `k`. Clear weather always shows them; rain and snow part for one night in two. */
export function clearNight(s: GameState, k: number): boolean {
  const w = weatherAt(s, nightStart(k)).kind;
  return w === "clear" || draw(s.seed, k, 8209) < (w === "cloudy" ? 0.8 : 0.5);
}
export const skyClear = (s: GameState, now: number) => isNight(now) && clearNight(s, nightIndex(now));
/** When the stars are next to be seen: now, if they are out. */
export function nextSky(s: GameState, now: number): number {
  if (skyClear(s, now)) return now;
  for (let k = nightIndex(now) + 1, i = 0; i < 60; i++, k++) if (clearNight(s, k)) return nightStart(k);
  return nightStart(nightIndex(now) + 60);
}
export const skyEnds = (now: number) => nightStart(nightIndex(now)) + NIGHT_MS;

export interface Star { x: number; y: number; /** 0 faint to 1 bright. */ mag: number; /** Whose it is: a figure of the season, and which of its stars. */ of?: [number, number] }
export interface Sky { night: number; season: number; figures: Figure[]; stars: Star[] }
export function skyOf(s: GameState, k: number): Sky {
  const season = SEASONS.indexOf(seasonAt(s, nightStart(k)).season), figures = FIGURES[season], stars: Star[] = [], r = (...p: number[]) => draw(s.seed, k, 8219, ...p);
  const slots = [0, 1, 2, 3].map((i) => ({ i, d: r(1, i) })).sort((a, b) => a.d - b.d).map((o) => o.i);
  figures.forEach((f, n) => {
    const cx = SKY_W * (0.25 + 0.5 * (slots[n] % 2)) + (r(2, n) - 0.5) * 330, cy = SKY_H * (0.25 + 0.5 * Math.floor(slots[n] / 2)) + (r(3, n) - 0.5) * 36, turn = (r(4, n) - 0.5) * 1.5, c = Math.cos(turn), z = Math.sin(turn);
    f.at.forEach(([x, y], i) => { const u = ((x - 50) / 100) * BOX, v = ((y - 50) / 100) * BOX; stars.push({ x: cx + u * c - v * z, y: cy + u * z + v * c, mag: 0.62 + 0.38 * r(5, n, i), of: [n, i] }); });
  });
  for (let i = 0; i < 260; i++) {
    const x = 14 + r(6, i) * (SKY_W - 28), y = 14 + r(7, i) * (SKY_H - 28);
    if (stars.every((o) => Math.hypot(o.x - x, o.y - y) > 40)) stars.push({ x, y, mag: r(8, i) ** 1.6 * 0.95 });
  }
  return { night: k, season, figures, stars };
}
/** The line between two stars, if it belongs to a figure: its number there, or -1. */
export function lineOf(sky: Sky, figure: number, a: number, b: number): number {
  const p = sky.stars[a]?.of, q = sky.stars[b]?.of;
  return p && q && p[0] === figure && q[0] === figure ? sky.figures[figure].lines.findIndex(([x, y]) => (x === p[1] && y === q[1]) || (x === q[1] && y === p[1])) : -1;
}

export interface Charted { figure: Figure; first: boolean; coins: number; slips: number; season: boolean; all: boolean }
/** Put a figure in the star book: every line drawn, right and wrong, as pairs of stars. */
export function chartStars(state: GameState, id: string, pairs: number[], now: number): Result & { charted?: Charted } {
  const why = skyBlocker(state);
  if (why) return { ok: false, error: why };
  const s = structuredClone(advance(state, now)), night = nightIndex(now);
  if (!clearNight(s, night) || now > skyEnds(now) + SKY_GRACE) return { ok: false, error: "The stars have gone in" };
  const sky = skyOf(s, night), n = sky.figures.findIndex((f) => f.id === id), figure = sky.figures[n];
  if (!figure) return { ok: false, error: "That one is not up at this time of the year" };
  if (pairs.length % 2) return { ok: false, error: "A line has two ends" };
  const right = new Set<number>();
  let slips = 0;
  for (let i = 0; i < pairs.length; i += 2) { const l = lineOf(sky, n, pairs[i], pairs[i + 1]); if (l < 0) slips++; else right.add(l); }
  if (right.size < figure.lines.length) return { ok: false, error: "It is not all joined up yet" };
  const k = (s.stars ??= structuredClone(NEW)), day = dayOf(now, s), first = !(id in k.found), full = seasonsFull(s);
  if (k.day !== day) { k.day = day; k.plays = 0; }
  const th = analyze(s).townhallLevel, coins = k.plays >= NIGHTS_A_DAY ? 0 : Math.round(((first ? SKY_NEW : SKY_AGAIN) * th * (slips <= SKY_SLIPS ? 1 : 0.6)) / 10) * 10;
  k.plays++;
  k.charted++;
  s.resources.coins += coins;
  if (first) { k.found[id] = now; s.contentment = Math.min(100, contentmentOf(s) + 1); }
  const season = seasonsFull(s) > full, all = season && full === FIGURES.length - 1;
  if (season) { earnBoost(s, "gold"); chronicle(s, now, `The ${SEASONS[sky.season]} sky is in the star book, all four figures of it.`); }
  if (all) {
    const u = structuredClone(saleOf(s, now));
    // At the front: the saleroom takes the last for whatever was won this season.
    s.sale = { ...u, own: ["stargazer", ...u.own], fresh: "stargazer" };
    if (s.upriver) delete s.upriver.fresh;
    chronicle(s, now, "All sixteen figures of the sky are in the star book. The guilds have cast a stargazer in bronze.");
  }
  return { ok: true, state: s, charted: { figure, first, coins, slips, season, all } };
}
