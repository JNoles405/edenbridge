// Street designs: a street copied off the map, kept, turned and drawn again
// somewhere else as town plans (plans.ts), so the builders raise it as goods
// come in. A design is only kinds and places, so it can be sent to a friend.
// Pure: a design from outside goes through checkDesign first.

import { type Result } from "./commands";
import { BUILDINGS, MAP_SIZE, upgradeCost, type BuildingType, type Resource, type ResourceBag } from "./config";
import { PLANS_TOWNHALL, planBlocker, plansOf, workPlans } from "./plans";
import { advance, type GameState } from "./sim";

/** Kinds and where they stand, counted from the design's own corner. */
export interface Design { name: string; w: number; h: number; parts: [BuildingType, number, number][] }
export const MOST_DESIGNS = 12;
/** Tiles along a side, and pieces, at the most. */
export const DESIGN_SIDE = 18;
/** The longest box to copy with: a building may stick out of it by up to two tiles on each side. */
export const COPY_SIDE = DESIGN_SIDE - 4;
export const DESIGN_PARTS = 60;
export const NAME_LENGTH = 24;

/** Some to begin with. */
export const STARTERS: Design[] = [
  { name: "Cottage row", w: 6, h: 5, parts: [...road(6, 2), ["house", 0, 0], ["house", 2, 0], ["house", 4, 0], ["house", 0, 3], ["garden", 2, 3], ["garden", 3, 3], ["house", 4, 3]] },
  { name: "Craft street", w: 7, h: 5, parts: [...road(7, 2), ["woodcutter", 0, 0], ["sawmill", 2, 0], ["house", 5, 0], ["house", 0, 3], ["well", 2, 3], ["bakery", 3, 3], ["house", 5, 3]] },
];
function road(w: number, y: number): Design["parts"] { return Array.from({ length: w }, (_, x) => ["road", x, y]); }

export const designsOf = (s: GameState): Design[] => s.designs ?? [];
const size = (t: BuildingType) => BUILDINGS[t].size;
const inside = (at: number, n: number, from: number, to: number) => at + n / 2 > from && at + n / 2 < to + 1;
const tidy = (name: string) => name.trim().replace(/\s+/g, " ").slice(0, NAME_LENGTH);

/** Everything that stands or is planned with its middle inside the box, but for the town hall. Null when that is nothing. */
export function copyStreet(s: GameState, x0: number, y0: number, x1: number, y1: number, name: string): Design | null {
  const [l, r] = x0 < x1 ? [x0, x1] : [x1, x0], [t, b] = y0 < y1 ? [y0, y1] : [y1, y0];
  const all = [...s.buildings, ...plansOf(s)].filter((p) => p.type !== "townhall" && inside(p.x, size(p.type), l, r) && inside(p.y, size(p.type), t, b));
  if (!all.length) return null;
  const x = Math.min(...all.map((p) => p.x)), y = Math.min(...all.map((p) => p.y));
  return { name: tidy(name) || "A street", w: Math.max(...all.map((p) => p.x + size(p.type))) - x, h: Math.max(...all.map((p) => p.y + size(p.type))) - y, parts: all.map((p) => [p.type, p.x - x, p.y - y]) };
}

/** A quarter turn. */
export const turned = (d: Design): Design => ({ ...d, w: d.h, h: d.w, parts: d.parts.map(([t, x, y]) => [t, d.h - y - size(t), x]) });

/** A design from outside, made safe; or null if it is not one. */
export function checkDesign(v: unknown): Design | null {
  const d = v as Design | null, whole = (n: unknown, most: number): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) <= most;
  if (!d || typeof d !== "object" || typeof d.name !== "string" || !Array.isArray(d.parts) || !d.parts.length || d.parts.length > DESIGN_PARTS) return null;
  if (!whole(d.w, DESIGN_SIDE) || !whole(d.h, DESIGN_SIDE)) return null;
  const taken = new Set<number>(), parts: Design["parts"] = [];
  for (const p of d.parts) {
    if (!Array.isArray(p) || typeof p[0] !== "string" || !Object.hasOwn(BUILDINGS, p[0]) || p[0] === "townhall") return null;
    const [t, x, y] = p, n = size(t);
    if (!whole(x, d.w - n) || !whole(y, d.h - n)) return null;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = (y + j) * MAP_SIZE + x + i; if (taken.has(k)) return null; taken.add(k); }
    parts.push([t, x, y]);
  }
  return { name: tidy(d.name) || "A street", w: d.w, h: d.h, parts };
}

/** What it costs to build all of it on open grass. */
export function designCost(d: Design): ResourceBag {
  const sum: ResourceBag = {};
  for (const [t] of d.parts) for (const [r, v] of Object.entries(upgradeCost(t, 1)) as [Resource, number][]) sum[r] = (sum[r] ?? 0) + v;
  return sum;
}

export function keepDesign(state: GameState, design: Design, now: number): Result {
  const d = checkDesign(design), have = designsOf(state);
  if (!d) return { ok: false, error: `A design is ${DESIGN_SIDE} by ${DESIGN_SIDE} squares and ${DESIGN_PARTS} pieces at the most` };
  if (have.length >= MOST_DESIGNS) return { ok: false, error: `The drawer holds ${MOST_DESIGNS} designs: throw one away first` };
  let name = d.name;
  for (let n = 2; have.some((x) => x.name === name); n++) name = `${d.name.slice(0, NAME_LENGTH - 3)} ${n}`;
  return { ok: true, state: { ...advance(state, now), designs: [...have, { ...d, name }] } };
}

export function dropDesign(state: GameState, name: string, now: number): Result {
  const left = designsOf(state).filter((d) => d.name !== name);
  if (left.length === designsOf(state).length) return { ok: false, error: "No such design" };
  return { ok: true, state: { ...advance(state, now), designs: left } };
}

/** Which pieces fit with the design's corner here, in its own order. A road or a building of the same kind already there counts as done. */
export function fitDesign(s: GameState, d: Design, x: number, y: number): ("fits" | "there" | string)[] {
  // Every piece is asked for alone but for bridges, which stand on the one before.
  let on = s, bridges = 0;
  return d.parts.map(([t, dx, dy]) => {
    const px = x + dx, py = y + dy;
    if ([...s.buildings, ...plansOf(s)].some((b) => b.type === t && b.x === px && b.y === py)) return "there";
    const why = planBlocker(t === "bridge" ? on : s, t, px, py);
    if (t === "bridge" && !why) on = { ...on, plans: [...plansOf(on), { id: -++bridges, type: t, x: px, y: py }] };
    return why ?? "fits";
  });
}

/** Draw the design on the ground as plans; pieces that cannot stand there are left out. */
export function stampDesign(state: GameState, design: Design, x: number, y: number, now: number): Result & { drawn?: number; out?: number } {
  const s = advance(state, now), d = checkDesign(design);
  if (!d || !Number.isInteger(x) || !Number.isInteger(y)) return { ok: false, error: "That is not a design" };
  if ((s.buildings.find((b) => b.type === "townhall")?.level ?? 0) < PLANS_TOWNHALL) return { ok: false, error: `Plans can be drawn from Town Hall level ${PLANS_TOWNHALL}` };
  let next = structuredClone(s), drawn = 0, out = 0, why = "";
  // Roads first, so that the buildings beside them can open.
  for (const [t, dx, dy] of [...d.parts].sort((a, b) => Number(b[0] === "road") - Number(a[0] === "road"))) {
    const px = x + dx, py = y + dy;
    if ([...next.buildings, ...plansOf(next)].some((b) => b.type === t && b.x === px && b.y === py)) continue;
    const no = planBlocker(next, t, px, py);
    if (no) { out++; why ||= no; continue; }
    next = { ...next, nextId: next.nextId + 1, plans: [...plansOf(next), { id: next.nextId, type: t, x: px, y: py }] };
    drawn++;
  }
  if (!drawn) return { ok: false, error: why || "This street stands here already" };
  workPlans(next, now);
  return { ok: true, state: next, drawn, out };
}
/** The design's own corner when its middle is held over a square. */
export const stampCorner = (d: Design, at: { x: number; y: number }) => ({ x: at.x - Math.floor((d.w - 1) / 2), y: at.y - Math.floor((d.h - 1) / 2) });
