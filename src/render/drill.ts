// Soldiers at home: spearmen at the straw men in the barracks yard, archers at
// the targets, and people still learning beside them. Only shown, never stored.

import { TROOP_META, readyForce, type Building, type GameState } from "@/game";
import { P, hash, type Ctx } from "./draw";
import { drawCharacter, VILLAGERS } from "./people";

type Obj = { depth: number; draw: () => void };
/** Places in each yard, in tiles from the building's corner; the first few stand before a dummy or a target. */
const YARD: Record<"barracks" | "range", [number, number][]> = {
  barracks: [[0.52, 2.72], [0.94, 2.66], [1.45, 1.85], [1.85, 1.85], [2.25, 1.85], [1.45, 2.25], [1.85, 2.25]],
  range: [[0.42, 1.62], [0.98, 1.66], [1.5, 1.5]],
};

export function drillDraws(ctx: Ctx, s: GameState, t: number, night: boolean, visible: (x: number, y: number) => boolean): Obj[] {
  const out: Obj[] = [];
  if (!s.army || night) return out;
  const left = readyForce(s), pool = { barracks: left.spear, range: left.bow }, learning = { barracks: 0, range: 0 };
  for (const x of s.army.training ?? []) learning[TROOP_META[x.troop].at as "barracks" | "range"] += x.n;
  for (const b of s.buildings as Building[]) {
    if ((b.type !== "barracks" && b.type !== "range") || b.level < 1 || b.fire || b.flood || !visible(...P(b.x + 1, b.y + 1))) continue;
    const kind = b.type, size = kind === "barracks" ? 3 : 2;
    YARD[kind].forEach(([lx, ly], i) => {
      const pupil = learning[kind] > 0;
      if (pupil) learning[kind]--;
      else if (pool[kind] > 0) pool[kind]--;
      else return;
      const at = kind === "range" || i < 2, who = pupil ? VILLAGERS[(b.id + i) % 4] : kind === "barracks" ? "soldier_spear" : "soldier_bow";
      // Drill by turns: a rank thrusts together, then stands.
      const beat = Math.floor(t / 2600 + (at ? hash(i, b.id) * 2 : 0)) % 3;
      out.push({ depth: b.x + b.y + size * 2 - 1 + 0.01 * (lx + ly), draw: () => drawCharacter(ctx, who, beat ? "chop" : "idle", at ? 0 : 1, at ? -1 : 0, at ? t + i * 300 : t, ...P(b.x + lx, b.y + ly)) });
    });
  }
  return out;
}
