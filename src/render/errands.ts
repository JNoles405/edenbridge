// The day's round for people with work (game/routine.ts): once they are done at
// their workplace they walk the streets to the market, the tavern or home, stand
// about there or go in, and are back at work in the morning. The same figure is
// the same person at work and out (game/people.ts). Nothing is stored.

import { crewOf, dayIndex, dayPlan, stopAt, type Analysis, type Building, type GameState, type Stop, type StopKind } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { lantern } from "./effects";
import { crewKeys, crewLook, crewReady, drawCharacter, keepOff } from "./people";
import { doorTiles, streetMap, streetWay, type Tile } from "./ways";

interface Errand {
  /** Where they are or are going. */
  at: number;
  kind: StopKind;
  /** Squares still to walk; empty when they are there. */
  way: Tile[];
  fx: number; fy: number; tx: number; ty: number; p: number;
  /** Outside where they can be seen, or in. */
  out: boolean;
  seed: number; speed: number;
}
const errands = new Map<string, Errand>();
const PACE = 0.95;
/** Kinds of stop where people stand about outside. */
const OUTSIDE: Partial<Record<StopKind, number>> = { market: 0.85, green: 1, tavern: 0.4, chapel: 0.15, show: 0.2, visit: 0.15 };

let looked = -Infinity, day = -1, plans = new Map<string, Stop[]>(), crew: ReturnType<typeof crewOf> = new Map(), streets: Uint8Array | null = null;

/** Every person's plan is worked out afresh every few seconds: homes and taverns come and go. */
function look(s: GameState, a: Analysis, now: number, t: number) {
  if (t - looked < 4000 && t >= looked && day === dayIndex(now)) return;
  looked = t;
  day = dayIndex(now);
  crew = crewOf(s, a, now);
  plans = new Map([...crew].map(([key, w]) => [key, dayPlan(s, w, day)]));
  streets = streetMap(s, a);
}

export function updateErrands(s: GameState, a: Analysis, now: number, phase: number, t: number, dt: number) {
  look(s, a, now, t);
  const byId = new Map(s.buildings.map((b) => [b.id, b])), there = new Set(crewKeys());
  for (const key of errands.keys()) if (!there.has(key)) errands.delete(key);
  for (const key of there) {
    const w = crew.get(key), plan = plans.get(key), seed = hash(Number(key.replace(":", "")), 7);
    const stop = w && plan ? stopAt(plan, phase) : null, e = errands.get(key);
    const work = !stop || !w?.work || stop.kind === "work" || w.work.nightShift || byId.get(w.work.id)?.strike;
    if (!e) {
      if (work) { keepOff(key, false); continue; }
      const fresh = keepOff(key, true);
      // A figure first seen now is already where they should be; others finish the job in hand and set off.
      if (fresh || crewReady(key)) setOff(key, byId.get(w!.work!.id), stop!, byId, seed, fresh);
      continue;
    }
    if (e.way.length || e.p < 1) {
      e.p += ((dt / 1000) * PACE * e.speed) / Math.max(0.01, Math.hypot(e.tx - e.fx, e.ty - e.fy));
      while (e.p >= 1 && e.way.length) {
        const left = (e.p - 1) * Math.hypot(e.tx - e.fx, e.ty - e.fy), [x, y] = e.way.shift()!;
        [e.fx, e.fy, e.tx, e.ty] = [e.tx, e.ty, x, y];
        e.p = left / Math.max(0.01, Math.hypot(e.tx - e.fx, e.ty - e.fy));
      }
      if (e.p >= 1) e.p = 1;
      continue;
    }
    if (work) {
      if (w?.work && e.at !== w.work.id) setOff(key, byId.get(e.at), { kind: "work", to: w.work, at: 0, text: "" }, byId, seed, false);
      else { errands.delete(key); keepOff(key, false); }
    } else if (e.at !== stop!.to.id) setOff(key, byId.get(e.at), stop!, byId, seed, false);
  }
}

function setOff(key: string, from: Building | undefined, stop: Stop, byId: Map<number, Building>, seed: number, already: boolean) {
  const to = byId.get(stop.to.id), old = errands.get(key);
  const base = { at: stop.to.id, kind: stop.kind, seed, speed: 0.85 + seed * 0.35, out: hash(stop.to.id, seed * 1000) < (OUTSIDE[stop.kind] ?? 0) };
  const way = from && to && streets ? streetWay(streets, doorTiles(streets, from), doorTiles(streets, to)) : null;
  // No street between them, or there already: they are simply there next time you look.
  const [ox, oy] = [(seed - 0.5) * 0.5, (hash(seed * 999, 3) - 0.5) * 0.5];
  const pts = (way ?? []).map(([x, y]) => [x + 0.5 + ox, y + 0.5 + oy] as Tile), end = pts.at(-1);
  if (!end) { errands.set(key, { ...base, way: [], out: false, fx: 0, fy: 0, tx: 0, ty: 0, p: 1 }); return; }
  if (already) { errands.set(key, { ...base, way: [], fx: end[0] - 0.1, fy: end[1], tx: end[0], ty: end[1], p: 1 }); return; }
  const start: Tile = old?.out ? [old.tx, old.ty] : pts[0], rest = old?.out ? pts : pts.slice(1);
  const first = rest.shift() ?? end;
  errands.set(key, { ...base, way: rest, fx: start[0], fy: start[1], tx: first[0], ty: first[1], p: 0 });
}

const walking = (e: Errand) => e.way.length > 0 || e.p < 1;
const seen = (e: Errand) => walking(e) || e.out;
const posOf = (e: Errand) => ({ x: e.fx + (e.tx - e.fx) * e.p, y: e.fy + (e.ty - e.fy) * e.p });

/** Everybody out on an errand who can be seen, as their place at work and where they stand. */
export function errandsOut() {
  return [...errands].filter(([, e]) => seen(e)).map(([key, e]) => { const [b, i] = key.split(":").map(Number); return { b, i, ...posOf(e) }; });
}
/** Whether this worker is on the way somewhere just now. */
export const onTheWay = (b: number, i: number) => { const e = errands.get(`${b}:${i}`); return !!e && walking(e); };

export function errandDraws(ctx: Ctx, t: number, night: boolean, visible: (sx: number, sy: number) => boolean, lights: [number, number, number, number][]) {
  const out: { depth: number; draw: () => void }[] = [];
  for (const [key, e] of errands) {
    if (!seen(e)) continue;
    const { x, y } = posOf(e), [sx, sy] = P(x, y);
    if (!visible(sx, sy)) continue;
    const go = walking(e), who = crewLook(key), turn = hash(e.seed * 500, 11) * Math.PI * 2;
    const [dx, dy] = go ? [e.tx - e.fx, e.ty - e.fy] : [Math.cos(turn), Math.sin(turn)];
    if (!who) continue;
    if (night) lights.push([x, y, 10, 30]);
    out.push({ depth: x + y + 0.02, draw: () => { if (drawCharacter(ctx, who, go ? "walk" : "idle", dx, dy, t + e.seed * 7000, sx, sy) && night) lantern(ctx, sx + 4, sy - 9, t + e.seed * 5000); } });
  }
  return out;
}
