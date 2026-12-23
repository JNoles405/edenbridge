// Disasters with omens. Some seasons bring a disaster, and the town sees it
// coming: an omen shows OMEN_WARN_MS before it strikes, long enough to prepare.
// Pure: whether a season has one is a roll on the seed and the season, and how
// bad it is depends on the town as it stands while it lasts.
//
//   summer  drought  fields wither unless there are wells enough to water them
//   autumn  plague   workers fall ill unless there are herbalists enough
//   winter  siege    no one works outside the walls unless the watch is strong
//
// Spring has its floods already (floods.ts), so it has no omen.

import { BUILDINGS, FIELD_TYPES, isHome, type BuildingType } from "./config";
import { roll } from "./fire";
import { towerDefence } from "./raids";
import { droughtMult } from "./research";
import { seasonAt } from "./seasons";
import type { GameState } from "./sim";

export type DisasterKind = "drought" | "plague" | "siege";

/** Town Hall level from which disasters come. */
export const OMEN_FROM_LEVEL = 3;
/** Chance that a summer, autumn or winter brings its disaster. */
export const OMEN_CHANCE = 0.5;
/** The omen shows this long after the season starts... */
export const OMEN_SHOW_MS = 15 * 60_000;
/** ...and the disaster strikes this long after that. */
export const OMEN_WARN_MS = 45 * 60_000;
/** How long it lasts once it strikes. */
export const DISASTER_MS = 45 * 60_000;

const FIELDS: BuildingType[] = FIELD_TYPES;
const OUTSIDE: BuildingType[] = ["woodcutter", "quarry", "mine", "fishery", "apiary", ...FIELD_TYPES];

export const DISASTERS: Record<DisasterKind, {
  name: string; icon: string; omen: string; struck: string; prepare: string; fix: BuildingType;
  /** Output of the buildings it hits: unprepared, prepared. */
  mult: [number, number];
  hits: (t: BuildingType) => boolean;
}> = {
  drought: {
    name: "Drought", icon: "☀️", fix: "well", mult: [0.4, 0.9], hits: (t) => FIELDS.includes(t),
    omen: "The frogs have gone quiet and the well water tastes of dust. A drought is coming.",
    struck: "Drought! The fields are withering.",
    prepare: "One level of well for every two fields keeps them watered.",
  },
  plague: {
    name: "Plague", icon: "🐀", fix: "herbalist", mult: [0.7, 0.95], hits: (t) => !!BUILDINGS[t].workers,
    omen: "Rats in the granary, and a cough in the lower street. Plague is on its way.",
    struck: "Plague! Workers are falling ill all over town.",
    prepare: "One level of herbalist for every eight homes keeps it in check.",
  },
  siege: {
    name: "Siege", icon: "🏴", fix: "watchtower", mult: [0.5, 1], hits: (t) => OUTSIDE.includes(t),
    omen: "Strangers' campfires on the hills at night. A warband means to lay siege.",
    struck: "Siege! No one dares work outside the walls.",
    prepare: "Watchtowers with 15 defence per Town Hall level turn the warband away.",
  },
};

const KIND_BY_SEASON: (DisasterKind | null)[] = [null, "drought", "plague", "siege"];

export interface Disaster {
  kind: DisasterKind;
  /** When the omen shows, when it strikes, when it is over. */
  showAt: number;
  strikeAt: number;
  endsAt: number;
}

const townhallLevel = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;

/** This season's disaster, if it has one (whether or not it has shown yet). */
export function disasterOf(s: GameState, t: number): Disaster | null {
  if (townhallLevel(s) < OMEN_FROM_LEVEL) return null;
  const season = seasonAt(s, t);
  const kind = KIND_BY_SEASON[season.index];
  if (!kind || roll(s.seed, season.startsAt, 61) >= OMEN_CHANCE) return null;
  const showAt = season.startsAt + OMEN_SHOW_MS, strikeAt = showAt + OMEN_WARN_MS;
  return { kind, showAt, strikeAt, endsAt: strikeAt + DISASTER_MS };
}

/** What can be seen at `t`: the omen, the disaster itself, or nothing. */
export function omenAt(s: GameState, t: number): (Disaster & { phase: "omen" | "strike" }) | null {
  const d = disasterOf(s, t);
  if (!d || t < d.showAt || t >= d.endsAt) return null;
  return { ...d, phase: t < d.strikeAt ? "omen" : "strike" };
}

/** How well the town is prepared: what it has against what it needs. */
export function preparedness(s: GameState, kind: DisasterKind) {
  const levels = (type: BuildingType) => s.buildings.reduce((n, b) => (b.type === type && !b.fire ? n + b.level : n), 0);
  const count = (pred: (t: BuildingType) => boolean) => s.buildings.filter((b) => b.level >= 1 && pred(b.type)).length;
  let have: number, need: number;
  if (kind === "drought") { have = levels("well"); need = Math.ceil(count((t) => FIELDS.includes(t)) / 2); }
  else if (kind === "plague") { have = levels("herbalist"); need = Math.ceil(count(isHome) / 8); }
  else { have = towerDefence(s); need = 15 * townhallLevel(s); }
  return { have, need, ready: have >= need };
}

/** Output multiplier for a building while a disaster lasts. */
export function disasterMult(s: GameState, type: BuildingType, t: number) {
  const o = omenAt(s, t);
  if (!o || o.phase !== "strike") return 1;
  const d = DISASTERS[o.kind];
  if (!d.hits(type)) return 1;
  const m = d.mult[preparedness(s, o.kind).ready ? 1 : 0];
  return o.kind === "drought" ? droughtMult(s, m) : m;
}

/** The next time the disaster picture changes after `t` (for advance()'s spans). */
export function nextOmenChange(s: GameState, t: number) {
  const d = disasterOf(s, t);
  if (!d) return Infinity;
  for (const at of [d.strikeAt, d.endsAt]) if (at > t) return at;
  return Infinity;
}
