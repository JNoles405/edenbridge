// Visitors: short, optional events. Every VISIT_TICK_MS (counted from the
// season epoch) a visitor may arrive, decided by a hashed roll, and stays
// VISIT_MS. The player can accept what they offer or let them go. Wolves are
// the one unwelcome visitor: while they prowl, woodcutters work at half speed
// unless hunters are hired.

import {
  ORDER_VALUE, VISIT_CHANCE, VISIT_MS, VISIT_TICK_MS, type Resource, type ResourceBag,
} from "./config";
import { roll } from "./fire";
import { seasonAt, seasonEpoch } from "./seasons";
import type { Analysis, GameState } from "./sim";

export type VisitorKind = "merchant" | "bard" | "inspector" | "wolves" | "pilgrims";

export interface Visitor {
  kind: VisitorKind;
  arrivedAt: number;
  leavesAt: number;
  /** What the player gets on accepting (merchant goods, inspector purse). */
  gives?: ResourceBag;
  /** What accepting costs (merchant price, hunters' pay, pilgrims' bread). */
  wants?: ResourceBag;
}

export const VISITOR_META: Record<VisitorKind, { icon: string; name: string; text: string; accept: string }> = {
  merchant: { icon: "🐪", name: "A travelling merchant", text: "has rare goods from far away, at a fair price.", accept: "Buy" },
  bard: { icon: "🪕", name: "A wandering bard", text: "offers to play in the square: an hour of festival, for free.", accept: "Let them play" },
  inspector: { icon: "🎩", name: "The royal inspector", text: "rewards a content town (mood 60 or more) with a purse and reputation.", accept: "Show them around" },
  wolves: { icon: "🐺", name: "Wolves", text: "prowl the forest edge. Woodcutters work at half speed until hunters drive them off, and they take sheep when they go.", accept: "Hire hunters" },
  pilgrims: { icon: "🙏", name: "Hungry pilgrims", text: "ask for bread. Charity earns the town reputation.", accept: "Feed them" },
};

/** Wolves halve woodcutters while they are here (and not driven off). */
export const WOLF_MULT = 0.5;
export const INSPECTOR_MOOD = 60;

export function nextVisitTick(s: GameState, t: number) {
  const e = seasonEpoch(s);
  return e + (Math.floor((t - e) / VISIT_TICK_MS) + 1) * VISIT_TICK_MS;
}

export const wolvesAbout = (s: GameState, t = s.time) => s.visitor?.kind === "wolves" && t < s.visitor.leavesAt;

const MERCHANT_GOODS: Resource[] = ["planks", "stone", "fish", "bread", "wood"];

/** Who comes on this tick, if anyone. Pure: decided by the seed and the slot. */
export function visitorFor(s: GameState, a: Analysis, t: number): Visitor | null {
  const slot = Math.round((t - seasonEpoch(s)) / VISIT_TICK_MS);
  if (roll(s.seed, slot, 23) >= VISIT_CHANCE) return null;
  if (a.residents === 0) return null;
  const season = seasonAt(s, t).season;
  const kinds: VisitorKind[] = ["merchant", "bard", "inspector", "pilgrims"];
  // Wolves come down from the hills when it is cold and there are woodcutters to bother.
  if ((season === "autumn" || season === "winter") && s.buildings.some((b) => b.type === "woodcutter" && b.level >= 1)) kinds.push("wolves", "wolves");
  const kind = kinds[Math.floor(roll(s.seed, slot, 29) * kinds.length)];
  const v: Visitor = { kind, arrivedAt: t, leavesAt: t + VISIT_MS };
  const size = Math.max(40, Math.min(300, Math.round(a.storage * 0.08 / 10) * 10));
  if (kind === "merchant") {
    const good = MERCHANT_GOODS[Math.floor(roll(s.seed, slot, 31) * MERCHANT_GOODS.length)];
    v.gives = { [good]: size };
    v.wants = { coins: Math.round((size * (ORDER_VALUE[good] ?? 1) * 0.9) / 5) * 5 };
  } else if (kind === "inspector") {
    v.gives = { coins: Math.max(100, Math.round(a.residents * 12 / 10) * 10) };
  } else if (kind === "wolves") {
    v.wants = { coins: 60 + 10 * s.buildings.filter((b) => b.type === "woodcutter").length };
  } else if (kind === "pilgrims") {
    v.wants = { bread: Math.max(20, Math.round(a.residents * 0.8)) };
  }
  return v;
}

/** On a visit tick: the current visitor leaves when due; a new one may come. Mutates `s`. */
export function resolveVisitors(s: GameState, a: Analysis, t: number) {
  if (s.visitor && t >= s.visitor.leavesAt) delete s.visitor;
  const e = seasonEpoch(s);
  if ((t - e) % VISIT_TICK_MS !== 0 || s.visitor) return;
  const v = visitorFor(s, a, t);
  if (v) s.visitor = v;
}
