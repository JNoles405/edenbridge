// Villagers' wishes: tap somebody and hear the one small thing that would make
// their days better. A bench by the water, a shorter walk to work, no mud at the
// door. Wishes are about the shape of the town, never about goods (favours.ts
// asks for those). Promise up to three at once; keep one and they thank you, and
// spend their evenings at the place you made (routine.ts). Pure.

import { BUILDINGS, MAP_SIZE, isHome, type BuildingType } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { dayOf } from "./daily";
import { hash } from "./families";
import { gap } from "./fire";
import type { GoalShow } from "./goals";
import { suggestSpot, type Suggestion } from "./guide";
import { contentmentOf } from "./mood";
import { dayfolkOf, personOf, type Who } from "./people";
import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";
import { pavedOf } from "./streets";
import { terrainOf } from "./terrain";

export const WISHES_TOWNHALL = 2;
export const WISHES_HELD = 3;
/** Thanked for this many a day; a kept promise beyond them waits for tomorrow. */
export const WISHES_A_DAY = 6;
export const WISH_COINS = 45;
export const WISH_MOOD = 1;
/** Lasting mood: one for every so many people whose wish came true, up to a most. */
export const WISH_EACH = 4, WISH_MOOD_CAP = 5;
/** How many thankful people the town remembers by name. */
const REMEMBER = 60;

export type WishKind = "bench" | "nearer" | "smoke" | "tavern" | "bell" | "mud" | "way" | "room";
/** Empty tiles: how near is near enough. */
export const WISH_NEAR = { water: 2, bench: 10, work: 6, tavern: 8, bell: 10, way: 3 } as const;
const FAR_WORK = 10;
const PRETTY: BuildingType[] = ["flowerbed", "garden", "ornament", "fountain", "statue"];
const SEATS: BuildingType[] = ["ornament", "garden"];
const BELLS: BuildingType[] = ["chapel", "cathedral"];

const SAYS: Record<WishKind, string[]> = {
  bench: ["I would like somewhere to sit by the water when the day is done. That is all. Just to sit.", "My father fished here standing up for forty years. I would like to do it sitting down."],
  nearer: ["It is dark when I leave for work and dark when I come home, and most of the day is the walk.", "I have worn out three pairs of boots between my door and my work. The work itself is easy on them."],
  smoke: ["I hang the washing out white and take it in grey. I would like one white shirt.", "I open the window and close it again. I should like to leave it open."],
  tavern: ["The tavern is so far off that the song has gone out of me before I am home.", "I would like to hear music from my own doorstep of an evening."],
  bell: ["I would like to hear a bell in the morning. Then I would know it was one.", "My grandmother said a house should stand where it can hear a bell."],
  mud: ["There is a hole outside my door that has a name. The children named it. I would like stones there instead.", "One dry step between my door and the street, and I would wear my good shoes."],
  way: ["I pass nothing on my way to work but backs of houses. One pretty thing would do it.", "If there were flowers halfway, I would have something to walk towards."],
  room: ["There are too many of us and one table. Another room, and we could all sit down at once.", "I know every word my family says, and so does everyone, because the walls are where they are."],
};

export interface Wish {
  /** Whose it is: their own number (people.ts). */
  key: number;
  name: string;
  home: number;
  kind: WishKind;
  line: number;
  /** Their work, for the two that are about the way there. */
  work?: number;
  /** How large the home was, for "room". */
  level?: number;
}
export interface Kept { key: number; kind: WishKind; /** The building that made it true, or 0. */ at: number }
export interface Wishes { held: Wish[]; kept: Kept[]; done: number; day: number; today: number }

const none: Wishes = { held: [], kept: [], done: 0, day: 0, today: 0 };
export const wishesOf = (s: GameState): Wishes => s.wishes ?? none;
export const wishesOpen = (s: GameState, th: number) => !s.challenge && th >= WISHES_TOWNHALL;
export const wishesMood = (s: GameState) => Math.min(WISH_MOOD_CAP, Math.floor(wishesOf(s).done / WISH_EACH));
export const wishCoins = (a: Pick<Analysis, "townhallLevel">) => WISH_COINS * (1 + a.townhallLevel);

const byId = (s: GameState, id: number | undefined) => s.buildings.find((b) => b.id === id);
const up = (s: GameState, types: BuildingType[]) => s.buildings.filter((b) => types.includes(b.type) && b.level >= 1 && !b.construction);
const mid = (b: Building) => { const n = BUILDINGS[b.type].size / 2; return [b.x + n, b.y + n]; };

function byWater(s: GameState, b: Building): boolean {
  const land = terrainOf(s), n = BUILDINGS[b.type].size, r = WISH_NEAR.water;
  for (let y = Math.max(0, b.y - r); y < Math.min(MAP_SIZE, b.y + n + r); y++) for (let x = Math.max(0, b.x - r); x < Math.min(MAP_SIZE, b.x + n + r); x++) if (land[y * MAP_SIZE + x] === "water") return true;
  return false;
}
/** The best surface of any road at the door. */
function doorStones(s: GameState, h: Building): number {
  return s.buildings.reduce((m, b) => (b.type === "road" && b.level >= 1 && gap(b, h) === 0 ? Math.max(m, pavedOf(b)) : m), 0);
}

/** What makes the wish true now: a building's id, 0 for true with nothing to point at, or null for not yet. */
export function wishMet(s: GameState, a: Analysis, w: Pick<Wish, "kind" | "home" | "work" | "level">): number | null {
  const h = byId(s, w.home);
  if (!h) return null;
  const near = (list: Building[], d: number) => list.filter((b) => gap(b, h) <= d).sort((p, q) => gap(p, h) - gap(q, h) || p.id - q.id)[0]?.id ?? null;
  switch (w.kind) {
    case "bench": return near(up(s, SEATS).filter((b) => byWater(s, b)), WISH_NEAR.bench);
    case "tavern": return near(up(s, ["tavern"]), WISH_NEAR.tavern);
    case "bell": return near(up(s, BELLS), WISH_NEAR.bell);
    case "smoke": return (a.reports.get(h.id)?.smoke ?? 0) > 0 ? null : 0;
    case "mud": return doorStones(s, h) > 1 ? 0 : null;
    case "room": return h.level > (w.level ?? h.level) ? 0 : null;
    case "nearer": { const k = byId(s, w.work); return k && gap(k, h) <= WISH_NEAR.work ? 0 : null; }
    case "way": {
      const k = byId(s, w.work);
      if (!k) return null;
      const [x1, y1] = mid(h), [x2, y2] = mid(k), x = (x1 + x2) / 2, y = (y1 + y2) / 2;
      return up(s, PRETTY).map((b) => { const [p, q] = mid(b); return { id: b.id, d: Math.max(Math.abs(p - x), Math.abs(q - y)) }; }).filter((o) => o.d <= WISH_NEAR.way + 1).sort((p, q) => p.d - q.d || p.id - q.id)[0]?.id ?? null;
    }
  }
}

/** What this person wishes for, or null: they have nothing to ask, or theirs came true. The same wish until the town changes it. */
export function wishOf(s: GameState, a: Analysis, who: Who, now: number): Wish | null {
  if (!wishesOpen(s, a.townhallLevel)) return null;
  const folk = dayfolkOf(s, a, who, now);
  // Lodgers come and go; only the named people of a house are asked about.
  if (!folk || folk.key < 0 || !folk.home || !isHome(folk.home.type) || folk.home.level < 1) return null;
  const w = wishesOf(s), held = w.held.find((x) => x.key === folk.key);
  if (held) return held;
  if (w.kept.some((x) => x.key === folk.key)) return null;
  const p = personOf(s, a, who, now);
  if (!p || p.spy || p.lodger) return null;
  const h = folk.home, k = folk.work, th = a.townhallLevel, has = (t: BuildingType) => BUILDINGS[t].unlockAt <= th;
  const base = { key: folk.key, name: `${p.name} ${p.surname}`, home: h.id };
  const could: Omit<Wish, "line">[] = [];
  if (has("ornament")) could.push({ ...base, kind: "bench" });
  if (has("tavern")) could.push({ ...base, kind: "tavern" });
  if (has("chapel")) could.push({ ...base, kind: "bell" });
  if (th >= 3 && doorStones(s, h) === 1) could.push({ ...base, kind: "mud" });
  if ((a.reports.get(h.id)?.smoke ?? 0) > 0) could.push({ ...base, kind: "smoke" });
  if (h.level < Math.min(BUILDINGS[h.type].maxLevel, th)) could.push({ ...base, kind: "room", level: h.level });
  if (k && gap(k, h) >= FAR_WORK) could.push({ ...base, kind: "nearer", work: k.id });
  if (k && gap(k, h) >= 4) could.push({ ...base, kind: "way", work: k.id });
  const open = could.filter((x) => wishMet(s, a, x) === null);
  if (!open.length) return null;
  // Each kind has its own draw, so another wish coming true elsewhere rarely changes this one.
  const draw = (x: { kind: WishKind }) => hash(s.seed, folk.key, x.kind.length, x.kind.charCodeAt(0), 53, 7);
  const best = open.sort((p1, q) => draw(q) - draw(p1))[0];
  return { ...best, line: Math.floor(hash(s.seed, folk.key, 59, 3) * SAYS[best.kind].length) };
}

/** Whether they were promised something that came true, once. */
export const thankful = (s: GameState, key: number) => wishesOf(s).kept.find((x) => x.key === key) ?? null;

export interface WishText { says: string; task: string; show?: GoalShow; label?: string }
export function wishText(s: GameState, w: Wish): WishText {
  const says = SAYS[w.kind][w.line] ?? SAYS[w.kind][0], work = byId(s, w.work), wk = work ? BUILDINGS[work.type].name.toLowerCase() : "work";
  const place = (t: BuildingType) => ({ show: { build: t, wish: w.key } as GoalShow, label: `Place a ${BUILDINGS[t].name.toLowerCase()}` });
  const home = { show: { id: w.home } as GoalShow, label: "Go to their home" };
  switch (w.kind) {
    case "bench": return { says, task: `Put an ornament or a garden within ${WISH_NEAR.water} tiles of water, no more than ${WISH_NEAR.bench} from their home`, show: { build: "ornament", wish: w.key }, label: "Place an ornament" };
    case "tavern": return { says, task: `Have a tavern within ${WISH_NEAR.tavern} tiles of their home`, ...place("tavern") };
    case "bell": return { says, task: `Have a chapel within ${WISH_NEAR.bell} tiles of their home`, ...place("chapel") };
    case "smoke": return { says, task: "Move their home, or the workshops beside it, until no smoke reaches the house. Moving is free", ...home };
    case "mud": return { says, task: "Pave the road at their door: tap the road, then choose “This street”", ...home };
    case "room": return { says, task: `Upgrade their home to level ${(w.level ?? 1) + 1}`, ...home };
    case "nearer": return { says, task: `Bring their home and the ${wk} within ${WISH_NEAR.work} tiles of each other. Moving is free`, ...home };
    case "way": return { says, task: `Put flowers, a garden, an ornament, a fountain or a statue halfway between their home and the ${wk}`, show: { build: "flowerbed", wish: w.key }, label: "Place a flower bed" };
  }
}
/** The best free spot for something that would make a promised wish come true. */
export function wishPlace(s: GameState, key: number, type: BuildingType): Suggestion | null {
  const w = wishesOf(s).held.find((x) => x.key === key), a = analyze(s);
  // Only the new building is asked about: nothing that stands already will do, or it would have come true.
  return w ? suggestSpot(s, type, undefined, undefined, (x, y) => wishMet({ ...s, buildings: s.buildings.filter((b) => b.id === w.home || b.id === w.work).concat({ id: -1, type, level: 1, x, y }) }, a, w) !== null) : null;
}

/** Said on their card once it is done. */
export const THANKS: Record<WishKind, string> = {
  bench: "I sit by the water every evening now. Come and sit too, there is room.", nearer: "I was home before dark. My supper was still hot!", smoke: "White shirts, all of them. Look at that line.",
  tavern: "I hear the music from my step. Some nights I even go.", bell: "The bell rang and I thought: yes, morning.", mud: "Dry shoes! The children miss the hole. I do not.",
  way: "I walk to work slower now, and nobody minds.", room: "We all sat down at once. It was very loud. It was lovely.",
};

export function promiseWish(state: GameState, at: number, i: number, now: number): Result {
  const s = advance(state, now), a = analyze(s), w = wishOf(s, a, at < 0 ? { road: i } : { at, i }, now), have = wishesOf(s);
  if (!w) return { ok: false, error: "They have nothing to ask for" };
  if (have.held.some((x) => x.key === w.key)) return { ok: false, error: "You have promised them already" };
  if (have.held.length >= WISHES_HELD) return { ok: false, error: `You can hold ${WISHES_HELD} promises at once. Keep one first` };
  return { ok: true, state: { ...s, wishes: { ...have, held: [...have.held, w] } } };
}

export const wishesLeft = (s: GameState, now: number) => WISHES_A_DAY - (wishesOf(s).day === dayOf(now) ? wishesOf(s).today : 0);

export function keepWish(state: GameState, key: number, now: number): Result & { kind?: WishKind } {
  const s = advance(state, now), a = analyze(s), had = wishesOf(s), w = had.held.find((x) => x.key === key);
  if (!w) return { ok: false, error: "You have promised them nothing" };
  const at = wishMet(s, a, w);
  if (at === null) return { ok: false, error: "It has not come true yet" };
  if (wishesLeft(s, now) <= 0) return { ok: false, error: "Enough good deeds for one day. They will thank you tomorrow" };
  const next = structuredClone(s), v = (next.wishes ??= structuredClone(none)), day = dayOf(now);
  v.held = v.held.filter((x) => x.key !== key);
  v.kept = [...v.kept.slice(1 - REMEMBER), { key, kind: w.kind, at }];
  v.done++;
  v.today = v.day === day ? v.today + 1 : 1;
  v.day = day;
  next.resources.coins += wishCoins(a);
  next.contentment = Math.min(100, contentmentOf(s) + WISH_MOOD);
  if (v.done === 1 || v.done % 10 === 0) chronicle(next, now, v.done === 1 ? `${w.name} wished for something small, and the mayor saw to it.` : `${v.done} people of the town have had a wish come true.`);
  return { ok: true, state: next, kind: w.kind };
}

/** Let a promise go. They understand. */
export function dropWish(state: GameState, key: number, now: number): Result {
  const s = advance(state, now), w = wishesOf(s);
  if (!w.held.some((x) => x.key === key)) return { ok: false, error: "You have promised them nothing" };
  return { ok: true, state: { ...s, wishes: { ...w, held: w.held.filter((x) => x.key !== key) } } };
}
/** The home, or the workplace the promise was about, is gone. */
export const wishGone = (s: GameState, w: Wish) => !byId(s, w.home) || (w.work !== undefined && !byId(s, w.work));
