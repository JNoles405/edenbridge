// Day/night cycle. Purely visual: it never affects the simulation.

import { mix } from "./draw";

/** One full day lasts this long in real time. */
export const DAY_MS = 24 * 60 * 1000;

interface Key { at: number; tint: string; strength: number; sun: number; lights: number }

// `strength` is how strongly the multiply tint applies; `sun` scales cast
// shadows; `lights` turns windows, lamps and fireflies on.
const KEYS: Key[] = [
  { at: 0.0, tint: "#ff9e7a", strength: 0.32, sun: 0.4, lights: 0.4 }, // dawn
  { at: 0.08, tint: "#fff1d6", strength: 0.08, sun: 0.9, lights: 0 },
  { at: 0.5, tint: "#ffffff", strength: 0, sun: 1, lights: 0 }, // noon-ish
  { at: 0.62, tint: "#ffd29a", strength: 0.18, sun: 0.8, lights: 0 },
  { at: 0.7, tint: "#ff8a5c", strength: 0.38, sun: 0.4, lights: 0.5 }, // dusk
  { at: 0.76, tint: "#3a4a8c", strength: 0.62, sun: 0, lights: 1 }, // night
  { at: 0.93, tint: "#33447f", strength: 0.62, sun: 0, lights: 1 },
  { at: 1.0, tint: "#ff9e7a", strength: 0.32, sun: 0.4, lights: 0.4 },
];

export interface Daylight { phase: number; tint: string; strength: number; sun: number; lights: number }

export function daylight(now: number): Daylight {
  // Offset so a fresh city opens mid-morning rather than at a random hour.
  // For testing, `window.edenPhase = 0.8` in the console pins the time of day.
  const forced = typeof window !== "undefined" ? (window as { edenPhase?: number }).edenPhase : undefined;
  const phase = forced ?? ((now / DAY_MS) + 0.18) % 1;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].at <= phase) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = (phase - a.at) / (b.at - a.at);
  const s = t * t * (3 - 2 * t);
  return {
    phase,
    tint: mix(a.tint, b.tint, s),
    strength: a.strength + (b.strength - a.strength) * s,
    sun: a.sun + (b.sun - a.sun) * s,
    lights: a.lights + (b.lights - a.lights) * s,
  };
}

/** Multiply colour: the tint pulled toward white by (1 - strength). */
export function multiplyColor(d: Daylight) {
  return mix("#ffffff", d.tint, d.strength);
}
