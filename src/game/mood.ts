import {
  BUILDINGS, CONTENTMENT_BASE, CONTENTMENT_START, CONTENTMENT_TAU_MS, CONTENT_FED, CONTENT_HARMONY_CAP, CONTENT_HARMONY_PER,
  CONTENT_HUNGER, CONTENT_IDLE, CONTENT_PER_STRIKE, FESTIVAL_BONUS, FESTIVAL_BREAD_PER_RESIDENT, FESTIVAL_COINS,
  FESTIVAL_COINS_PER_RESIDENT, IDLE_GRACE, MOOD_BEST, MOOD_STEADY, MOOD_WORST, STRIKE_AFTER_MS, STRIKE_BELOW,
  STRIKE_ENDS_AT, STRIKE_PAY_PER_WORKER, levelScale, type ResourceBag,
} from "./config";
// Types only: sim imports this module, so a runtime import back would be circular.
import type { Analysis, Building, GameState } from "./sim";

export interface MoodFactor { label: string; value: number }

export const contentmentOf = (s: GameState) => s.contentment ?? CONTENTMENT_START;

/** Work speed at a mood: x1 in the steady band, up to MOOD_BEST at 100, down to MOOD_WORST at 0. */
export function workMult(c: number) {
  const [lo, hi] = MOOD_STEADY;
  if (c > hi) return 1 + (MOOD_BEST - 1) * (Math.min(100, c) - hi) / (100 - hi);
  if (c < lo) return MOOD_WORST + (1 - MOOD_WORST) * Math.max(0, c) / lo;
  return 1;
}

/**
 * What a building actually turns out relative to its report: 0 on strike,
 * the mood multiplier for workplaces, 1 for homes and the Town Hall.
 */
export function outputMult(s: GameState, b: Building) {
  if (b.strike) return 0;
  return BUILDINGS[b.type].workers ? workMult(contentmentOf(s)) : 1;
}

/**
 * The parts of the town's target mood, for the simulation and the HUD alike.
 * `fed` is the share of the bread need met (1 when nobody needs bread).
 */
export function moodFactors(s: GameState, a: Analysis, fed: number, t: number): MoodFactor[] {
  const out: MoodFactor[] = [{ label: "Base", value: CONTENTMENT_BASE }];
  let homes = 0, harmonySum = 0, breadNeeded = false;
  for (const b of s.buildings) {
    const r = a.reports.get(b.id);
    if (!r?.active) continue;
    const residents = (BUILDINGS[b.type].residents ?? 0) * levelScale(b.level);
    if (b.type === "house") {
      homes += residents;
      harmonySum += r.harmony * residents;
      if ((r.consumes.bread ?? 0) > 0) breadNeeded = true;
    }
  }
  if (breadNeeded) {
    const f = Math.max(0, Math.min(1, fed));
    out.push({ label: f >= 1 ? "Well fed" : `Food (${Math.round(f * 100)}% fed)`, value: CONTENT_FED * f + CONTENT_HUNGER * (1 - f) });
  }
  if (homes > 0) {
    out.push({ label: "Harmony at home", value: Math.min(CONTENT_HARMONY_CAP, (harmonySum / homes) * CONTENT_HARMONY_PER) });
  }
  const idle = Math.max(0, a.idle - IDLE_GRACE);
  if (idle > 0 && a.residents > 0) out.push({ label: "No work", value: CONTENT_IDLE * idle / a.residents });
  const strikes = s.buildings.filter((b) => b.strike).length;
  if (strikes) out.push({ label: strikes > 1 ? `${strikes} strikes` : "A strike", value: CONTENT_PER_STRIKE * strikes });
  if ((s.festivalUntil ?? 0) > t) out.push({ label: "Festival", value: FESTIVAL_BONUS });
  return out;
}

export const moodTarget = (f: MoodFactor[]) => Math.max(0, Math.min(100, f.reduce((n, x) => n + x.value, 0)));

/**
 * Move the mood `dt` ms toward its target, then start or end strikes.
 * Called by step() after production; mutates `s`.
 */
export function stepMood(s: GameState, a: Analysis, fed: number, t: number, dt: number) {
  const target = moodTarget(moodFactors(s, a, fed, t));
  const c0 = contentmentOf(s);
  // Exact exponential approach, so one long step equals many short ones while the target holds.
  const c = target + (c0 - target) * Math.exp(-dt / CONTENTMENT_TAU_MS);
  s.contentment = c;
  s.fed = fed;

  if (c >= STRIKE_ENDS_AT) {
    for (const b of s.buildings) delete b.strike;
  }
  if (c < STRIKE_BELOW) {
    s.grievance = (s.grievance ?? 0) + dt;
    if (s.grievance >= STRIKE_AFTER_MS) {
      s.grievance = 0;
      // The biggest working crew walks out first (ties: the oldest building).
      let pick: Building | null = null, most = 0;
      for (const b of s.buildings) {
        const staffed = a.reports.get(b.id)?.staffed ?? 0;
        if (!b.strike && staffed > most) { pick = b; most = staffed; }
      }
      if (pick) pick.strike = { since: t + dt };
    }
  } else {
    s.grievance = 0;
  }
}

/** Coins that settle a strike at once. */
export function strikePay(a: Analysis, b: Building) {
  return STRIKE_PAY_PER_WORKER * Math.max(1, a.reports.get(b.id)?.staffed ?? 0);
}

export function festivalCost(a: Analysis): ResourceBag {
  return {
    coins: FESTIVAL_COINS + FESTIVAL_COINS_PER_RESIDENT * a.residents,
    bread: FESTIVAL_BREAD_PER_RESIDENT * a.residents,
  };
}
