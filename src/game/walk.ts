// Walking your streets: going along with one of the townsfolk (render/folk.ts), hearing what people say of the town,
// and being stopped now and then by somebody who wants something. Four favours a day; one at a time, and it waits
// until it is done or let go. Pure.

import { BUILDINGS, MAP_SIZE, RESOURCE_META, isHome, type BuildingType, type Resource } from "./config";
import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import { dayOf } from "./daily";
import { hash } from "./families";
import { contentmentOf, moodFactors } from "./mood";
import { personOf, type Who } from "./people";
import { advance, analyze, type Analysis, type Building, type GameState } from "./sim";
import { terrainOf } from "./terrain";

export const WALK_ASKS_A_DAY = 4;
export const WALK_COINS = 40;
export const WALK_MOOD = 1;
/** Every so many favours the town is better spoken of. */
export const WALK_REPUTATION = 5;
/** How near their home something pretty has to stand, in tiles. */
export const PRETTY_NEAR = 5;

/** Things people lose (scripts/props/edenbridge_walk.py makes them; sprites `lost_…`). */
export const LOST = {
  kite: { one: "a red kite", lost: "The wind took my little one's kite" },
  ball: { one: "a striped ball", lost: "The children have kicked their ball clean out of sight" },
  basket: { one: "a basket of eggs", lost: "I put my egg basket down for one moment" },
  horse: { one: "a wooden horse", lost: "My youngest will not sleep without the wooden horse" },
  hat: { one: "a straw hat", lost: "My good straw hat blew off" },
  fiddle: { one: "a fiddle", lost: "I had my fiddle at the tavern, and not when I got home" },
} as const;
export type LostId = keyof typeof LOST;
export const LOST_IDS = Object.keys(LOST) as LostId[];

/** `hash` hardly stirs the last two numbers it is given, so neighbours come out alike; two more turns see to that. */
const mix = (...parts: number[]) => hash(...parts, 3, 7);

/** What stands for something pretty, the first to be had first. */
const PRETTY: BuildingType[] = ["garden", "fountain", "statue"];

export type WalkAsk = { name: string; /** Where they live, or work. */ home: number } & (
  | { kind: "lost"; id: LostId; x: number; y: number; /** The building it lies by. */ by: number }
  | { kind: "spare"; good: Resource; amount: number }
  | { kind: "word"; to: number; friend: string }
  | { kind: "pretty"; /** Buildings with a number from here on are new since they asked. */ from: number });

export interface Walks { day: number; /** Stopped by somebody today, whether helped or not. */ heard: number; done: number; ask?: WalkAsk }

export const walkAskOf = (s: GameState): WalkAsk | null => s.walks?.ask ?? null;
const heardToday = (s: GameState, now: number) => (s.walks?.day === dayOf(now) ? s.walks.heard : 0);
export const walkAsksLeft = (s: GameState, now: number) => (s.challenge ? 0 : WALK_ASKS_A_DAY - heardToday(s, now));
export const walkPay = (a: Analysis) => WALK_COINS * (1 + a.townhallLevel);

const beside = (s: GameState, id: number) => s.buildings.find((b) => b.id === id) ?? null;
export const namePlace = (b: Building) => BUILDINGS[b.type].name.toLowerCase();

/** An open square a step or two from a building, where something small can be seen lying. */
function lieBy(s: GameState, a: Analysis, b: Building, n: number): [number, number] | null {
  const land = terrainOf(s), size = BUILDINGS[b.type].size, spots: [number, number][] = [];
  // On the side towards the viewer, or the building would hide it.
  for (let y = b.y; y <= b.y + size + 1; y++) for (let x = b.x; x <= b.x + size + 1; x++) {
    if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE || (x < b.x + size && y < b.y + size)) continue;
    const i = y * MAP_SIZE + x, behind = [i + 1, i + MAP_SIZE, i + MAP_SIZE + 1].some((k) => a.occupancy[k] && BUILDINGS[beside(s, a.occupancy[k])?.type ?? "road"].size > 0 && beside(s, a.occupancy[k])?.type !== "road");
    if (land[i] === "grass" && !a.occupancy[i] && !behind && !s.finds?.out.some((o) => o.x === x && o.y === y)) spots.push([x, y]);
  }
  return spots.length ? spots[Math.floor(mix(s.seed, n, b.id, 5) * spots.length)] : null;
}

/** What this person would ask today, or null: they have nothing to ask, or the mayor has been asked enough. */
export function askOfWalker(s: GameState, a: Analysis, who: Who, now: number): WalkAsk | null {
  if (walkAskOf(s) || walkAsksLeft(s, now) <= 0) return null;
  const p = personOf(s, a, who, now), own = p?.home ?? p?.work;
  if (!p || p.spy || !own) return null;
  const n = dayOf(now) * 8 + heardToday(s, now), roll = (k: number) => mix(s.seed, n, k, p.age, p.name.charCodeAt(0)), base = { name: `${p.name}${p.lodger ? "" : ` ${p.surname}`}`, home: own.id };
  const up = s.buildings.filter((b) => b.level >= 1 && b.type !== "road" && b.type !== "bridge" && b.id !== own.id && !b.fire && !b.flood);
  const near = up.map((b) => ({ b, d: Math.hypot(b.x - own.x, b.y - own.y) })).filter((o) => o.d < 16).sort((q, r) => q.d - r.d || q.b.id - r.b.id).map((o) => o.b);
  const made: (() => WalkAsk | null)[] = [
    () => {
      const from = Math.floor(roll(1) * near.length);
      for (let i = 0; i < near.length; i++) { const b = near[(from + i) % near.length], at = lieBy(s, a, b, n); if (at) return { ...base, kind: "lost", id: LOST_IDS[Math.floor(roll(2) * LOST_IDS.length)], x: at[0], y: at[1], by: b.id }; }
      return null;
    },
    () => {
      const to = near.filter((b) => (isHome(b.type) || BUILDINGS[b.type].workers) && b.type !== own.type);
      return to.length ? { ...base, kind: "word", to: to[Math.floor(roll(3) * to.length)].id, friend: ["my sister", "my brother", "my old friend", "my cousin"][Math.floor(roll(4) * 4)] } : null;
    },
    () => {
      const goods = (["bread", "fish", "planks", "wood"] as Resource[]).filter((g) => s.resources[g] >= 30);
      return goods.length ? { ...base, kind: "spare", good: goods[Math.floor(roll(5) * goods.length)], amount: Math.min(60, 10 + 5 * a.townhallLevel) } : null;
    },
    () => (p.home && a.townhallLevel >= 3 && !s.buildings.some((b) => PRETTY.includes(b.type) && Math.hypot(b.x - own.x, b.y - own.y) <= PRETTY_NEAR) ? { ...base, kind: "pretty", from: s.nextId } : null),
  ];
  const first = Math.floor(roll(0) * made.length);
  for (let i = 0; i < made.length; i++) { const got = made[(first + i) % made.length](); if (got) return got; }
  return null;
}

const day = (s: GameState, now: number): Walks => ({ day: dayOf(now), heard: heardToday(s, now), done: s.walks?.done ?? 0 });

/** Say yes or no to whoever stopped the mayor. `at` is a workplace and `i` a place in it, or -1 and somebody on the road. */
export function answerWalker(state: GameState, at: number, i: number, yes: boolean, now: number): Result {
  const s = advance(state, now), ask = askOfWalker(s, analyze(s), at < 0 ? { road: i } : { at, i }, now);
  if (!ask) return { ok: false, error: "They have nothing to ask just now" };
  const w = day(s, now);
  return { ok: true, state: { ...s, walks: { ...w, heard: w.heard + 1, ...(yes ? { ask } : {}) } } };
}

/** Why the favour is not done yet, or null when it is. `at` is what was tapped: a building, or the square something lies on. */
export function walkBlocker(s: GameState, at?: number): string | null {
  const k = walkAskOf(s);
  if (!k) return "Nobody has asked for anything";
  if (k.kind === "lost") return at === k.y * MAP_SIZE + k.x ? null : "It is not here";
  if (k.kind === "word") return at === k.to ? null : "Not here";
  if (k.kind === "spare") return s.resources[k.good] >= k.amount ? null : `Not enough ${RESOURCE_META[k.good].label.toLowerCase()} in store`;
  const h = beside(s, k.home);
  return h && s.buildings.some((b) => b.id >= k.from && b.level >= 1 && PRETTY.includes(b.type) && Math.hypot(b.x - h.x, b.y - h.y) <= PRETTY_NEAR) ? null : `Needs a garden, a fountain or a statue within ${PRETTY_NEAR} tiles of their door`;
}

/** The place it was about is gone, so it cannot be done any more. */
export function walkGone(s: GameState): boolean {
  const k = walkAskOf(s);
  return !!k && (k.kind === "word" ? !beside(s, k.to) : k.kind === "pretty" ? !beside(s, k.home) : k.kind === "lost" ? s.buildings.some((b) => { const n = BUILDINGS[b.type].size; return k.x >= b.x && k.x < b.x + n && k.y >= b.y && k.y < b.y + n; }) : false);
}

export function finishWalk(state: GameState, at: number, now: number): Result {
  const s = advance(state, now), why = walkBlocker(s, at), k = walkAskOf(s);
  if (why || !k) return { ok: false, error: why ?? "Nobody has asked for anything" };
  const next = structuredClone(s), w = next.walks!;
  delete w.ask;
  w.done += 1;
  if (k.kind === "spare") next.resources[k.good] -= k.amount;
  next.resources.coins += walkPay(analyze(s));
  next.contentment = Math.min(100, contentmentOf(s) + WALK_MOOD);
  if (w.done % WALK_REPUTATION === 0) { next.reputation = (next.reputation ?? 0) + 1; chronicle(next, now, `The mayor is often seen about the streets, and has done ${w.done} favours there.`); }
  return { ok: true, state: next };
}

export function dropWalk(state: GameState): Result {
  if (!walkAskOf(state)) return { ok: false, error: "Nobody has asked for anything" };
  const walks = { ...state.walks! };
  delete walks.ask;
  return { ok: true, state: { ...state, walks } };
}

/** What they say when they stop the mayor. */
export function walkWords(s: GameState, k: WalkAsk): string {
  if (k.kind === "lost") { const b = beside(s, k.by); return `${LOST[k.id].lost}. It must be ${b ? `somewhere by the ${namePlace(b)}` : "close by"}. Would you look?`; }
  if (k.kind === "word") { const b = beside(s, k.to); return `Are you going past the ${b ? namePlace(b) : "square"}? Tell ${k.friend} there that supper is at seven.`; }
  if (k.kind === "spare") return `We have visitors and a bare shelf. Could the town spare ${k.amount} ${RESOURCE_META[k.good].label.toLowerCase()}?`;
  return "There is nothing to look at from my door but the house opposite. A garden, a fountain or a statue would cheer the whole street.";
}
/** What is left to do, as a line. */
export function walkTodo(s: GameState, k: WalkAsk): string {
  if (k.kind === "lost") { const b = beside(s, k.by); return `Find ${LOST[k.id].one}${b ? ` by the ${namePlace(b)}` : ""} and tap it`; }
  if (k.kind === "word") { const b = beside(s, k.to); return `Tap the ${b ? namePlace(b) : "house"} to pass the message on`; }
  if (k.kind === "spare") return `Give ${k.amount} ${RESOURCE_META[k.good].label.toLowerCase()}`;
  return `Build a garden, a fountain or a statue within ${PRETTY_NEAR} tiles of their door`;
}

// ---------------------------------------------------------------- what people say

/** What is said about each thing that moves the town's mood (mood.ts), by how its label begins. */
const SAID: [string, string[]][] = [
  ["Food (", ["There was no bread again by the time I got there.", "My stomach has been talking all morning."]],
  ["Smoky", ["I wash a sheet white and take it in grey. It is that smoke.", "You can taste the workshops from our window."]],
  ["Summer heat", ["Not a scrap of shade on our street. A tree would be a mercy."]],
  ["Cold", ["We burned the last of the wood on Tuesday.", "I have slept in my coat all week."]],
  ["No work", ["Three of us at home, and not a day's work between us.", "They want bakers. I am not a baker."]],
  ["A strike", ["They have downed tools, and I do not blame them."]],
  ["Sickness", ["Do not come in, we are all coughing."]],
  ["A rushed", ["They have us running at the workshop. Something will break, or somebody."]],
  ["A night shift", ["He leaves as I get up. We wave."]],
  ["A fire", ["Did you see the smoke? Somebody should ring a bell."]],
  ["A flood", ["There is a fish in my cellar. Alive."]],
  ["Town beauty", ["I go home the long way now, past the flowers.", "It is getting to be a pretty town, this."]],
  ["A beautiful town", ["My cousin came to visit and would not stop looking about."]],
  ["Pride in fine", ["Have you seen the new fronts on the houses? We are coming up in the world."]],
  ["Well fed", ["Bread every day, and nobody even remarks on it. I do.", "The baker threw in a bun. For nothing!"]],
  ["Varied food", ["Fish on Friday, bread on Saturday. You would think we were gentry."]],
  ["Fresh fruit", ["The pears are in. I have had four."]],
  ["Honey", ["Honey on the table twice this week."]],
  ["Good cheese", ["That cheese is worth the walk."]],
  ["Harmony", ["It is quiet where we live. You hear the birds.", "I would not swap our street for any other."]],
  ["Spring air", ["Smell that? That is spring, that is."]],
  ["Warm hearths", ["Snow outside, and I am in my shirtsleeves. Good wood, this."]],
  ["Common law", ["You know where you are, with a proper law."]],
  ["Festival", ["Are you coming to the green? They have started already."]],
  ["The animal park", ["The bear looked right at me."]],
  ["A wedding", ["I cried. I always cry."]],
];

export interface Overheard { text: string; label: string; value: number }
/** Something two people are saying as you go by, number `n`: always about what really moves the town's mood, and by how much. */
export function overheard(s: GameState, a: Analysis, now: number, n: number): Overheard | null {
  const all = moodFactors(s, a, s.fed ?? 1, now, s.warm ?? 1).filter((f) => f.label !== "Base" && Math.abs(f.value) >= 0.5).sort((p, q) => Math.abs(q.value) - Math.abs(p.value)).slice(0, 10);
  if (!all.length) return null;
  // Every third thing heard is a grumble, if there is anything to grumble at.
  const bad = all.filter((f) => f.value < 0), list = n % 3 === 0 && bad.length ? bad : all, f = list[Math.floor(mix(s.seed, n, 71) * list.length)];
  const lines = SAID.find(([k]) => f.label.startsWith(k))?.[1] ?? (f.value > 0 ? [`${f.label.replace(/ \(.*/, "")}: that is what I like about living here.`] : [`${f.label.replace(/ \(.*/, "")}, again. Somebody should tell the mayor.`]);
  return { text: lines[Math.floor(mix(s.seed, n, 73) * lines.length)], label: f.label.replace(/ \(.*/, ""), value: f.value };
}
