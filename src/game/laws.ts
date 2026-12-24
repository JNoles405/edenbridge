// Town laws: permanent choices with a cost, in the spirit of a book of laws.
// Once passed a law stands for good; some exclude each other, and the council
// can pass one law every LAW_COOLDOWN_MS. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import type { GameState } from "./sim";
import { advance } from "./sim";

export type LawId = "longdays" | "rest" | "tithe" | "relief" | "wardens" | "watch" | "almshouse" | "guildcharter";

export interface Law {
  name: string;
  icon: string;
  text: string;
  /** Town Hall level needed. */
  unlockAt: number;
  /** A law that cannot stand beside this one. */
  excludes?: LawId;
  /** Workplace output multiplier. */
  work?: number;
  /** Homes' tax multiplier. */
  tax?: number;
  mood: number;
  /** Fire chance multiplier. */
  fire?: number;
  /** Bandit strength multiplier. */
  raid?: number;
  theft?: number;
  /** Bread eaten multiplier. */
  bread?: number;
  /** Converter (workshop) output multiplier. */
  craft?: number;
}

export const LAWS: Record<LawId, Law> = {
  longdays: { name: "Long working days", icon: "⏰", text: "Workplaces make 15% more; everyone is wearier.", unlockAt: 2, excludes: "rest", work: 1.15, mood: -6 },
  rest: { name: "A day of rest", icon: "🛌", text: "Workplaces make 10% less; the town is happier for it.", unlockAt: 2, excludes: "longdays", work: 0.9, mood: 8 },
  tithe: { name: "The tithe", icon: "💰", text: "Homes pay 20% more taxes, and resent it.", unlockAt: 3, excludes: "relief", tax: 1.2, mood: -8 },
  relief: { name: "Tax relief", icon: "🤲", text: "Homes pay 15% less taxes; the town is grateful.", unlockAt: 3, excludes: "tithe", tax: 0.85, mood: 6 },
  wardens: { name: "Fire wardens and curfew", icon: "🧯", text: "Half as many fires start; evenings are dull.", unlockAt: 3, fire: 0.5, mood: -2 },
  watch: { name: "The night watch", icon: "🏮", text: "Bandits come 25% weaker and thieves half as often; people feel watched.", unlockAt: 3, raid: 0.75, theft: 0.5, mood: -3 },
  almshouse: { name: "Bread for the poor", icon: "🥖", text: "Homes eat 15% more bread, and are kinder for it.", unlockAt: 4, bread: 1.15, mood: 5 },
  guildcharter: { name: "Guild charters", icon: "📜", text: "Workshops that turn one good into another make 12% more; the guilds want their say.", unlockAt: 5, craft: 1.12, mood: -3 },
};

export const LAW_IDS = Object.keys(LAWS) as LawId[];
/** Time the council needs between laws. */
export const LAW_COOLDOWN_MS = 2 * 3_600_000;

export const lawsOf = (s: GameState) => (s.laws ?? []).map((l) => l.id);
const has = (s: GameState) => s.laws?.length ? s.laws.map((l) => LAWS[l.id]) : [];
const product = (s: GameState, k: "work" | "tax" | "fire" | "raid" | "theft" | "bread" | "craft") => has(s).reduce((m, l) => m * (l[k] ?? 1), 1);

export const lawWorkMult = (s: GameState, converter: boolean) => product(s, "work") * (converter ? product(s, "craft") : 1);
export const lawTaxMult = (s: GameState) => product(s, "tax");
export const lawFireMult = (s: GameState) => product(s, "fire");
export const lawRaidMult = (s: GameState) => product(s, "raid");
/** Thieves, under the night watch. */
export const lawTheftMult = (s: GameState) => product(s, "theft");
export const lawBreadMult = (s: GameState) => product(s, "bread");
/** Mood factors, one per law that moves the mood. */
export const lawMoods = (s: GameState) => has(s).filter((l) => l.mood).map((l) => ({ label: l.name, value: l.mood }));

/** When the next law may be passed (0 if now). */
export const nextLawAt = (s: GameState) => {
  const last = s.laws?.at(-1)?.at;
  return last === undefined ? 0 : last + LAW_COOLDOWN_MS;
};

export function lawBlocker(s: GameState, id: LawId, now: number): string | null {
  const law = LAWS[id];
  if (!law) return "No such law";
  const passed = lawsOf(s);
  if (passed.includes(id)) return "Already the law";
  if (law.excludes && passed.includes(law.excludes)) return `Cannot stand beside "${LAWS[law.excludes].name}"`;
  const th = s.buildings.find((b) => b.type === "townhall")?.level ?? 1;
  if (th < law.unlockAt) return `Needs Town Hall ${law.unlockAt}`;
  if (now < nextLawAt(s)) return "The council is still debating the last law";
  return null;
}

export function passLaw(state: GameState, id: LawId, now: number): Result {
  const s = advance(state, now);
  const why = lawBlocker(s, id, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  next.laws = [...(next.laws ?? []), { id, at: now }];
  chronicle(next, now, `The council passed a law: ${LAWS[id].name}.`);
  return { ok: true, state: next };
}
