// Spending what boosts.ts keeps: an hourglass on one building or study, the
// horn on all of them, the bell on the workplaces. Pure.

import { BUILDINGS, type BuildingType } from "./config";
import { chronicle } from "./chronicle";
import { BELL_LABEL, BELL_MS, BELL_MULT, BOOSTS, GLASS_MS, boostCount, spendBoost, type BoostId, type Glass } from "./boosts";
import type { Result } from "./commands";
import { studiesOf, type TechId } from "./research";
import { advance, type GameState } from "./sim";

/** Whatever is hurried is done a moment later, by the town's own clock, so that finishing works as it always does. */
const SOON = 1000;
const WORKPLACES = (Object.keys(BUILDINGS) as BuildingType[]).filter((t) => BUILDINGS[t].workers);

/** Everything a glass can be used on now, the longest wait first. */
export function waitsOf(s: GameState, now: number): { building?: number; tech?: TechId; left: number }[] {
  return [
    ...s.buildings.filter((b) => b.construction).map((b) => ({ building: b.id, left: b.construction!.endsAt - now })),
    ...studiesOf(s).map((x) => ({ tech: x.id, left: x.endsAt - now })),
  ].filter((x) => x.left > SOON).sort((a, b) => b.left - a.left);
}

/** Why it cannot be used now, or null. */
export function boostBlocker(s: GameState, id: BoostId, now: number): string | null {
  if (s.challenge) return "Not in a scenario: everyone plays it on the same terms";
  if (boostCount(s, id) < 1) return `You have no ${BOOSTS[id].many}`;
  if (id === "bell") return s.modifiers?.some((m) => m.label === BELL_LABEL && m.until > now) ? "The bell is still ringing" : null;
  return waitsOf(s, now).length ? null : "Nothing is being built or studied";
}

/** An hourglass on a building going up or being raised. */
export function hurryBuilding(state: GameState, id: number, glass: Glass, now: number): Result {
  const s = advance(state, now), why = boostBlocker(s, glass, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), c = next.buildings.find((b) => b.id === id)?.construction;
  if (!c) return { ok: false, error: "Nothing is being built there" };
  c.endsAt = Math.max(Math.min(c.endsAt, now + SOON), c.endsAt - GLASS_MS[glass]);
  spendBoost(next, glass);
  return { ok: true, state: next };
}

/** An hourglass on a study under way. */
export function hurryStudy(state: GameState, id: TechId, glass: Glass, now: number): Result {
  const s = advance(state, now), why = boostBlocker(s, glass, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), c = studiesOf(next).find((x) => x.id === id);
  if (!c) return { ok: false, error: "That is not being studied" };
  c.endsAt = Math.max(Math.min(c.endsAt, now + SOON), c.endsAt - GLASS_MS[glass]);
  spendBoost(next, glass);
  return { ok: true, state: next };
}

/** The horn: half the time left on everything under way. */
export function blowHorn(state: GameState, now: number): Result {
  const s = advance(state, now), why = boostBlocker(s, "horn", now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const halve = (c: { endsAt: number }) => { if (c.endsAt - now > SOON) c.endsAt = Math.max(now + SOON, Math.round(now + (c.endsAt - now) / 2)); };
  for (const b of next.buildings) if (b.construction) halve(b.construction);
  for (const c of studiesOf(next)) halve(c);
  spendBoost(next, "horn");
  chronicle(next, now, "The builders' horn was blown, and the scaffolding shook with hurrying feet.");
  return { ok: true, state: next };
}

/** The bell: every workplace hurries for a while. */
export function ringBell(state: GameState, now: number): Result {
  const s = advance(state, now), why = boostBlocker(s, "bell", now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  (next.modifiers ??= []).push({ label: BELL_LABEL, types: WORKPLACES, mult: BELL_MULT, until: now + BELL_MS });
  spendBoost(next, "bell");
  chronicle(next, now, "The work bell rang out over the roofs, and nobody walked where they could run.");
  return { ok: true, state: next };
}
