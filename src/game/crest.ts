// The town crest: a shield the player designs, shown by the town's name, on
// the world map and in guild lists. Stored as a six-character code (one
// base-36 digit each for shape, field, second tincture, division, charge and
// charge tincture) so it fits in a profile row and travels to other players.
// A town that never designed one gets a crest from its seed. Pure.

import type { Result } from "./commands";
import { roll } from "./fire";
import type { GameState } from "./sim";

export const TINCTURES = [
  { name: "Gules", hex: "#b3261e" }, { name: "Azure", hex: "#1f4e9c" }, { name: "Vert", hex: "#2e7d32" },
  { name: "Sable", hex: "#1c1917" }, { name: "Purpure", hex: "#6b2c91" }, { name: "Or", hex: "#e8b923" },
  { name: "Argent", hex: "#e7e5e4" }, { name: "Tenné", hex: "#c2621b" },
] as const;
export const SHAPES = ["Heater", "Round", "Kite", "Banner"] as const;
export const DIVISIONS = ["Plain", "Per pale", "Per fess", "Per bend", "Chevron", "Quarterly"] as const;
export const CHARGES = ["", "🦁", "🦅", "🌳", "🌾", "⚓", "🗝️", "🌙", "⭐", "🐟", "🏰", "🐻", "🌹", "🐺", "🔥", "🍺", "⚔️"] as const;

export interface Crest { shape: number; field: number; second: number; division: number; charge: number; tint: number }

const LIMITS: Record<keyof Crest, number> = { shape: SHAPES.length, field: TINCTURES.length, second: TINCTURES.length, division: DIVISIONS.length, charge: CHARGES.length, tint: TINCTURES.length };
const ORDER: (keyof Crest)[] = ["shape", "field", "second", "division", "charge", "tint"];

export const crestCode = (c: Crest) => ORDER.map((k) => c[k].toString(36)).join("");

/** A crest from its code, or null if the code is not a valid crest. */
export function parseCrest(code: unknown): Crest | null {
  if (typeof code !== "string" || code.length !== ORDER.length) return null;
  const out = {} as Crest;
  for (let i = 0; i < ORDER.length; i++) {
    const n = parseInt(code[i], 36);
    if (!Number.isInteger(n) || n < 0 || n >= LIMITS[ORDER[i]]) return null;
    out[ORDER[i]] = n;
  }
  return out;
}

/** The crest a town has before the player designs one. */
export function defaultCrest(seed: number): Crest {
  const pick = (k: keyof Crest, salt: number) => Math.floor(roll(seed, 6600 + salt) * LIMITS[k]);
  const field = pick("field", 1);
  let second = pick("second", 2);
  if (second === field) second = (second + 3) % TINCTURES.length;
  let tint = pick("tint", 5);
  if (tint === field) tint = (tint + 5) % TINCTURES.length;
  return { shape: 0, field, second, division: pick("division", 3), charge: 1 + Math.floor(roll(seed, 6604) * (CHARGES.length - 1)), tint };
}

export const crestOf = (s: Pick<GameState, "crest" | "seed">): Crest => parseCrest(s.crest) ?? defaultCrest(s.seed);

export function setCrest(state: GameState, crest: Crest): Result {
  const code = crestCode(crest);
  if (!parseCrest(code)) return { ok: false, error: "That is not a crest" };
  return { ok: true, state: { ...state, crest: code } };
}
