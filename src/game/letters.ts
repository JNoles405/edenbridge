// Letters home. People leave a town: upriver, to the city, to sea. Those who
// lived in one of its homes write back, three letters each, and every answer
// opens the next one and bends how it ends: some come home with a skill, some
// stay and send a share, some are helped and stay close. Nothing runs out while
// the player is away; a letter waits until it is answered. Pure: see
// letterbook.ts for the words.

import { earnBoost, type BoostId } from "./boosts";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { isHome, type BuildingType, type ResourceBag } from "./config";
import { COME_OF_AGE, ELDER, hash, householdOf } from "./families";
import { ARCS, ARC_IDS, type ArcId, type Way } from "./letterbook";
import { advance, type GameState } from "./sim";

const HOUR = 3_600_000;
export const LETTERS_TOWNHALL = 3;
/** The first letter comes this long after the town is ready, and the next ones this long after an answer. */
export const LETTER_FIRST_MS = 10 * 60_000, LETTER_GAP_MS: [number, number] = [6 * HOUR, 12 * HOUR];
/** How long after one friend leaves the next one may; much longer once every story has been told, as the words come round again. */
export const LEAVE_MS = 36 * HOUR, LEAVE_AGAIN_MS = 5 * 24 * HOUR;
/** Friends away at the same time. */
export const LETTERS_AT_ONCE = 2;
export const LETTER_SKILL = 0.04, LETTER_MOOD = 1;
/** Coins for each Town Hall level with an ending. */
export const LETTER_COINS: Record<Way, number> = { home: 60, on: 260, help: 100 };

export interface Penfriend { arc: ArcId; name: string; surname: string; /** Letters answered, and how. */ ways: Way[]; /** When the next letter comes. */ at: number }
export interface Farewell { arc: ArcId; name: string; surname: string; way: Way; at: number }
export interface Post { away: Penfriend[]; done: Farewell[]; /** Friends ever sent out, and when the next one leaves. */ sent: number; next: number }

const hallOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
const gapAt = (s: GameState, n: number) => LETTER_GAP_MS[0] + (LETTER_GAP_MS[1] - LETTER_GAP_MS[0]) * hash(s.seed, n, 911);
/** Letters here and not yet answered, oldest first. */
export const lettersHere = (s: GameState, t: number) => (s.post?.away ?? []).filter((p) => p.at <= t).sort((a, b) => a.at - b.at);
/** An answered story: the last letter, which only needs reading. */
export const isLast = (p: Penfriend) => p.ways.length >= ARCS[p.arc].letters.length;

/** How it ends: the way answered most; when all three were used once, the last word decides. */
export function endOf(ways: Way[]): Way {
  const n = (w: Way) => ways.filter((x) => x === w).length;
  return [...ways].reverse().reduce((best, w) => (n(w) > n(best) ? w : best), ways[ways.length - 1]);
}
export const letterText = (p: Penfriend) => {
  const a = ARCS[p.arc], k = p.ways.length;
  if (k >= a.letters.length) return { opening: "", text: a.ends[endOf(p.ways)] };
  const before = k ? a.letters[k - 1].replies.find((r) => r.way === p.ways[k - 1])?.then ?? "" : "";
  return { opening: before, text: a.letters[k].text };
};
/** What a helping hand costs. */
export const helpCost = (s: GameState, p: Penfriend): ResourceBag => { const th = hallOf(s), k = p.ways.length; return k === 0 ? { coins: 30 * th, bread: 5 * th } : k === 1 ? { coins: 40 * th, planks: 4 * th } : { coins: 120 * th }; };

/** Someone grown up, from a home, who has not written before. */
function leaver(s: GameState, t: number, n: number): { name: string; surname: string } | null {
  const homes = s.buildings.filter((b) => isHome(b.type) && b.type !== "townhall" && b.level > 0);
  const known = new Set([...(s.post?.away ?? []), ...(s.post?.done ?? [])].map((p) => `${p.name} ${p.surname}`));
  for (let k = 0; k < Math.min(12, homes.length * 2); k++) {
    const h = householdOf(s, homes[Math.floor(hash(s.seed, n * 31 + k, 912) * homes.length)], t), grown = h.members.filter((m) => m.age >= COME_OF_AGE && m.age < ELDER && !known.has(`${m.name} ${h.surname}`));
    if (grown.length) return { name: grown[Math.floor(hash(s.seed, n * 31 + k, 913) * grown.length)].name, surname: h.surname };
  }
  return null;
}

export function nextPost(s: GameState, t: number) {
  if (s.challenge || !s.post) return Infinity;
  return Math.min(...[s.post.next, ...s.post.away.map((p) => p.at)].filter((x) => x > t), Infinity);
}
/** Somebody leaves when there is room for another story. Mutates `s`. */
export function resolvePost(s: GameState, t: number) {
  if (s.challenge || hallOf(s) < LETTERS_TOWNHALL) return;
  const p = (s.post ??= { away: [], done: [], sent: 0, next: t + LETTER_FIRST_MS });
  if (p.next > t || p.away.length >= LETTERS_AT_ONCE) return;
  const who = leaver(s, t, p.sent);
  if (!who) { p.next = t + HOUR; return; }
  p.away.push({ arc: ARC_IDS[(p.sent + Math.floor(hash(s.seed, 1, 914) * ARC_IDS.length)) % ARC_IDS.length], ...who, ways: [], at: t });
  p.sent++;
  p.next = t + (p.sent < ARC_IDS.length ? LEAVE_MS : LEAVE_AGAIN_MS);
}

export function replyBlocker(s: GameState, arc: ArcId, way: Way, now: number): string | null {
  const p = lettersHere(s, now).find((x) => x.arc === arc);
  if (!p) return "There is no such letter";
  if (!isLast(p) && way === "help" && !canAfford(s.resources, helpCost(s, p))) return "Not enough goods to send";
  return null;
}
export interface LetterEnd { way: Way; coins: number; boost: BoostId; /** The skill they came home with; left out when the town has it already. */ skill?: string }
/** Answer a letter; the last one is only put away, and whatever came with it is kept. */
export function answerLetter(state: GameState, arc: ArcId, way: Way, now: number): Result & { ending?: LetterEnd } {
  const s = advance(state, now), why = replyBlocker(s, arc, way, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), post = next.post!, p = post.away.find((x) => x.arc === arc)!;
  if (!isLast(p)) {
    if (way === "help") for (const [r, v] of Object.entries(helpCost(s, p)) as [keyof typeof next.resources, number][]) next.resources[r] -= v;
    p.ways.push(way);
    p.at = now + gapAt(s, post.sent * 7 + p.ways.length);
    return { ok: true, state: next };
  }
  const end = endOf(p.ways), known = post.done.some((d) => d.arc === arc && d.way === "home"), coins = LETTER_COINS[end] * hallOf(s), boost: BoostId = end === "on" ? "silver" : "small";
  next.resources.coins += coins;
  earnBoost(next, boost);
  post.away = post.away.filter((x) => x !== p);
  post.done.push({ arc, name: p.name, surname: p.surname, way: end, at: now });
  post.next = Math.max(post.next, now + HOUR);
  chronicle(next, now, end === "home" ? `${p.name} ${p.surname} came home, and brought a trade along.` : end === "on" ? `${p.name} ${p.surname} did well far away, and sent the town a share.` : `${p.name} ${p.surname} stayed away, and stayed a friend of the town.`);
  return { ok: true, state: next, ending: { way: end, coins, boost, ...(end === "home" && !known ? { skill: ARCS[arc].skill.text } : {}) } };
}

/** Output from what the homecomers learned; each skill counts once. */
export function letterMult(s: GameState, type: BuildingType) {
  const d = s.post?.done;
  return d?.length ? 1 + LETTER_SKILL * ARC_IDS.filter((a) => ARCS[a].skill.types.includes(type) && d.some((x) => x.arc === a && x.way === "home")).length : 1;
}
/** Friends the town helped: a point of mood for each story. */
export const letterMood = (s: GameState) => LETTER_MOOD * ARC_IDS.filter((a) => s.post?.done.some((x) => x.arc === a && x.way === "help")).length;
