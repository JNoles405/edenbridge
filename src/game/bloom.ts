// The flower and produce show. In spring a grower of the town is entered with a
// marrow, honey or roses. It wants looking after three times, and what it wants
// is there to be read. An hour into summer the judge comes, three neighbouring
// towns bring theirs, and there are ribbons. Pure but for resolveBloom, which
// the simulation calls on its own copy.

import { neighbourTowns } from "./bridges";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { SEASON_MS, type BuildingType } from "./config";
import { hash } from "./families";
import { contentmentOf } from "./mood";
import { seasonAt } from "./seasons";
import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";

export const SHOW_TOWNHALL = 3, TENDINGS = 3, TEND_MS = 20 * 60_000, FIRST_TEND_MS = 5 * 60_000, JUDGE_AFTER_MS = 60 * 60_000, SHOW_YEAR_MS = SEASON_MS * 4;
export const RIBBON_MOOD = 2;
export type Crop = "marrow" | "honey" | "rose";
type Way = [best: string, fine: string, poor: string];
export const CROPS: Record<Crop, { name: string; icon: string; needs?: BuildingType; tends: { sign: string; ways: Way }[] }> = {
  marrow: { name: "Biggest marrow", icon: "🥒", needs: "farm", tends: [
    { sign: "The leaves hang limp at noon, and the soil is pale and cracked.", ways: ["Water it deeply, morning and evening", "Put straw round the roots", "Dig in more manure"] },
    { sign: "There are silver trails on the path, and a neat round hole in one leaf.", ways: ["Ring it with crushed eggshell", "Pick off the torn leaf", "Water it well tonight"] },
    { sign: "Five little marrows on one stem, and not one of them bigger than a thumb.", ways: ["Keep the best one, and cut the rest", "Cut off two of them", "Leave them all, to be fair"] },
    { sign: "It lies on wet earth, and underneath it has gone soft and yellow.", ways: ["Lift it on to a dry slate", "Turn it over", "Water it again"] },
  ] },
  honey: { name: "Finest honey", icon: "🍯", needs: "apiary", tends: [
    { sign: "The bees come home with empty legs. There is nothing in flower near the hive.", ways: ["Carry the hive up to the clover", "Sow flowers beside it", "Tap the hive to wake them up"] },
    { sign: "It is roaring hot, and they are hanging outside the door in a beard.", ways: ["Give the hive shade and a second door", "Put out a dish of water", "Wrap the hive in a blanket"] },
    { sign: "A mouse has been in: there are crumbs of wax on the step.", ways: ["Make the doorway smaller", "Set a cat to sit by it", "Leave the lid off tonight"] },
    { sign: "The comb is full, but only half of the cells are sealed with wax.", ways: ["Wait until every cell is sealed", "Take only the sealed half", "Take it all today"] },
  ] },
  rose: { name: "Loveliest roses", icon: "🌹", tends: [
    { sign: "The new buds are green with tiny flies, packed in like people at a fair.", ways: ["Bring ladybirds from the hedge", "Wash them off with soapy water", "Feed the bush"] },
    { sign: "There are black spots on the lower leaves, and they were wet all night.", ways: ["Clear the spotted leaves away, and water only the roots", "Pick off the worst leaves", "Water it from above, to rinse it"] },
    { sign: "One long stem has shot up from below the join, pale, with too many thorns.", ways: ["Tear it off where it starts", "Cut it back by half", "Tie it up, it is doing well"] },
    { sign: "The first bloom has gone over, and the petals are brown at the edges.", ways: ["Cut it back to a strong bud", "Pull off the brown petals", "Leave it for the judge to see"] },
  ] },
};
export const CROP_IDS = Object.keys(CROPS) as Crop[];
const POINTS = [16, 8, 0];

export interface Entrant { town: string; score: number; mine?: true }
export interface Bloom {
  /** When the spring it was entered in began. */
  season: number; crop: Crop;
  /** What each tending was worth: 0 the best way, 1 a fair one, 2 a poor one. */
  care: number[];
  next: number;
  /** Everybody who brought one, best first, once the judge has been. */
  result?: Entrant[]; at?: number; seen?: true;
}

const judgeAt = (b: Bloom) => b.season + SEASON_MS + JUDGE_AFTER_MS;
/** Blue, red, yellow, and a card that says thank you: 0 to 3. */
export const placeOfShow = (b: Bloom): number => b.result?.findIndex((e) => e.mine) ?? -1;
export const RIBBONS = ["Blue ribbon", "Red ribbon", "Yellow ribbon", "A card that says thank you"];
const COINS = [150, 90, 50, 10], REPUTATION = [10, 5, 2, 0];
export const showCoins = (s: GameState, place: number) => COINS[place] * (s.buildings.find((b) => b.type === "townhall")?.level ?? 1);

/** The entry that is still of this year: growing, or judged and not yet a year old. */
export const bloomNow = (s: GameState, t: number): Bloom | null => (s.bloom && t < s.bloom.season + SHOW_YEAR_MS ? s.bloom : null);
/** The tables stand from the start of summer until it ends. */
export const showStands = (s: GameState, t: number) => { const b = bloomNow(s, t); return !!b && t >= b.season + SEASON_MS && t < b.season + 2 * SEASON_MS; };
export const cropAt = (s: GameState, a: Analysis, c: Crop): Building | null => {
  const n = CROPS[c].needs;
  return n ? s.buildings.find((b) => b.type === n && a.reports.get(b.id)?.active) ?? null : s.buildings.find((b) => b.type === "townhall")!;
};

export function enterBlocker(s: GameState, a: Analysis, now: number): string | null {
  if (a.townhallLevel < SHOW_TOWNHALL) return `Needs Town Hall ${SHOW_TOWNHALL}`;
  const at = seasonAt(s, now);
  if (at.season !== "spring") return "The show is entered in spring";
  return s.bloom?.season === at.startsAt ? "The town is entered already" : null;
}
export function enterShow(state: GameState, crop: Crop, now: number): Result {
  const s = structuredClone(advance(state, now)), a = analyze(s), why = enterBlocker(s, a, now);
  if (why) return { ok: false, error: why };
  if (!Object.hasOwn(CROPS, crop)) return { ok: false, error: "The judge has no table for that" };
  if (!cropAt(s, a, crop)) return { ok: false, error: `Needs ${CROPS[crop].needs === "apiary" ? "a bee garden" : "a farm"} with workers in it` };
  s.bloom = { season: seasonAt(s, now).startsAt, crop, care: [], next: now + FIRST_TEND_MS };
  return { ok: true, state: s };
}

/** What can be seen of it now, and three things that could be done, in no telling order. */
export function tendingOf(s: GameState, b: Bloom): { sign: string; ways: { w: number; text: string }[] } | null {
  if (b.result || b.care.length >= TENDINGS) return null;
  const roll = (...k: number[]) => hash(s.seed, Math.floor(b.season / 60_000), ...k), list = CROPS[b.crop].tends;
  const x = list.map((v, i) => [v, roll(i, 95)] as const).sort((p, q) => p[1] - q[1])[b.care.length][0];
  return { sign: x.sign, ways: x.ways.map((text, w) => ({ w, text })).sort((p, q) => roll(b.care.length, p.w, 96) - roll(b.care.length, q.w, 96)) };
}
export function tendShow(state: GameState, w: number, now: number): Result {
  const s = structuredClone(advance(state, now)), b = s.bloom;
  if (!b || b.result || !tendingOf(s, b)) return { ok: false, error: "There is nothing to tend" };
  if (now < b.next) return { ok: false, error: "It is best left alone for now" };
  if (!Number.isInteger(w) || w < 0 || w > 2) return { ok: false, error: "That is not a way to tend it" };
  b.care.push(w);
  b.next = now + TEND_MS;
  return { ok: true, state: s };
}
export function seeShow(state: GameState, now: number): Result {
  const s = structuredClone(advance(state, now));
  if (!s.bloom?.result || s.bloom.seen) return { ok: false, error: "There is nothing new from the judge" };
  s.bloom.seen = true;
  return { ok: true, state: s };
}

/** When the judge comes, or a blue ribbon has hung for its year. */
export function nextBloom(s: GameState, t: number): number {
  const b = s.bloom;
  if (!b) return Infinity;
  const at = b.result ? b.season + SHOW_YEAR_MS : judgeAt(b);
  return at > t ? at : Infinity;
}
export function resolveBloom(s: GameState, t: number) {
  const b = s.bloom;
  if (!b || b.result || t < judgeAt(b)) return;
  const roll = (...k: number[]) => hash(s.seed, Math.floor(b.season / 60_000), ...k);
  const mine = 46 + b.care.reduce((n, w) => n + POINTS[w], 0) + Math.floor(roll(97) * 5), top = 34 + Math.min(10, (s.ribbons ?? 0) * 2);
  const all: Entrant[] = [{ town: s.name ?? "Our town", score: mine, mine: true }, ...neighbourTowns(s.seed).map((n, i) => ({ town: n.name === s.name ? `Little ${n.name}` : n.name, score: 50 + Math.floor(roll(i, 98) * top) }))];
  b.result = all.sort((p, q) => q.score - p.score || (p.mine ? -1 : 1));
  b.at = t;
  const place = placeOfShow(b);
  s.resources.coins += showCoins(s, place);
  s.reputation = (s.reputation ?? 0) + REPUTATION[place];
  if (place === 0) s.ribbons = (s.ribbons ?? 0) + 1;
  if (place < 3) s.contentment = Math.min(100, contentmentOf(s) + 3 - place);
  chronicle(s, t, place === 0 ? `Our ${b.crop === "rose" ? "roses" : b.crop} took the blue ribbon at the show.` : `At the show our ${b.crop === "rose" ? "roses" : b.crop} came ${["", "second", "third", "last"][place]}, behind ${b.result[0].town}.`);
}
export const ribbonMood = (s: GameState, t: number) => { const b = bloomNow(s, t); return b?.result && placeOfShow(b) === 0 ? RIBBON_MOOD : 0; };

export function showNews(s: GameState, a: Analysis, now: number): { title: string; stage: "enter" | "tend" | "result" } | null {
  const b = bloomNow(s, now);
  if (b?.result) return b.seen ? null : { title: placeOfShow(b) === 0 ? "We won the blue ribbon!" : "The judge has decided", stage: "result" };
  if (b) return now >= b.next && b.care.length < TENDINGS ? { title: `The ${b.crop === "rose" ? "roses need" : b.crop === "honey" ? "bees need" : "marrow needs"} a hand`, stage: "tend" } : null;
  return enterBlocker(s, a, now) ? null : { title: "The flower and produce show", stage: "enter" };
}
