// District health. Homes packed close together need clean water and drains:
// a crowded home with no well or no drain within reach is at risk, and its
// people fall ill in any season (and worse in winter). Sickness itself is
// resolved in sickness.ts; this module only says how risky each home is.
// Pure: nothing here reads the clock.

import { BUILDINGS, isHome, levelScale } from "./config";
import { gap } from "./fire";
import { BATH_CARE, bathNear, waterNear } from "./waterworks";
// Types only: sim imports sickness, which imports this.
import type { Building, GameState } from "./sim";

/** Wells and drains serve homes within this many tiles. */
export const HEALTH_REACH = 3;
/** A home is crowded from this many other homes close by (at most `CROWD_GAP` empty tiles between). */
export const CROWD_FROM = 4, CROWD_GAP = 2;
/** Share of the risk that a missing well and a missing drain each make up. */
export const NO_WELL_RISK = 0.6, NO_DRAIN_RISK = 0.4;
/** Year-round catch rate for a fully at-risk home, as a share of the winter rate (SICK_CATCH). */
export const CROWD_SICK = 0.25;

export interface HomeHealth {
  /** Other homes close by. */
  crowd: number;
  well: boolean;
  drain: boolean;
  /** 0..1. */
  risk: number;
}

const serves = (s: GameState, b: Building, test: (o: Building) => boolean) =>
  s.buildings.some((o) => o.level >= 1 && test(o) && gap(o, b) < HEALTH_REACH);

export function homeHealth(s: GameState, b: Building): HomeHealth {
  const crowd = s.buildings.filter((o) => o !== b && o.level >= 1 && isHome(o.type) && gap(o, b) <= CROWD_GAP).length;
  const running = waterNear(s, b);
  const well = running || serves(s, b, (o) => BUILDINGS[o.type].douses !== undefined);
  const drain = running || serves(s, b, (o) => o.type === "drain");
  const packed = crowd < CROWD_FROM ? 0 : Math.min(1, (crowd - CROWD_FROM + 1) / 4);
  return { crowd, well, drain, risk: packed * ((well ? 0 : NO_WELL_RISK) + (drain ? 0 : NO_DRAIN_RISK)) };
}

/** Residents in at-risk homes, weighted by risk, and all residents. */
export function townHealth(s: GameState) {
  let weighted = 0, total = 0, atRisk = 0, bathers = 0;
  for (const b of s.buildings) {
    if (!isHome(b.type) || b.level < 1) continue;
    const r = Math.round((BUILDINGS[b.type].residents ?? 0) * levelScale(b.level));
    const h = homeHealth(s, b);
    total += r;
    weighted += r * h.risk;
    if (h.risk > 0) atRisk += r;
    if (bathNear(s, b)) bathers += r;
  }
  return { weighted, total, atRisk, risk: total ? weighted / total : 0,
    /** Illness is this many times as likely, for all who go to the baths. */
    care: total ? 1 - (BATH_CARE * bathers) / total : 1 };
}

/** A word for a home's health. */
export const healthWord = (risk: number) => (risk === 0 ? "Good" : risk < 0.4 ? "Fair" : "Poor");
