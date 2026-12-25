// The steward's rank: experience for what the town has done, and a small
// lasting perk to pick at every level. Experience is not stored: it is counted
// from what the save already remembers, so an old town gets its due at once.
// Only the perks picked are kept. Pure.

import { FIELD_TYPES, isWay, type BuildingType } from "./config";
import type { Result } from "./commands";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { FOLK_ORDER } from "./townsfolk";
import { advance, type GameState } from "./sim";
import type { Perk } from "./story";

export const STEWARD_MAX = 20;
export const PERK_RANKS = 3;
/** Perks to choose between at each level. */
export const PERK_OFFERS = 3;

const XP = { goal: 20, order: 10, job: 15, favour: 10, folk: 25, stage: 40, ending: 60, level: 6, expedition: 10, raid: 15, bounty: [20, 45, 90], wager: 50 };
export const XP_FOR = XP;

/** Everything the steward has learned so far. */
export function stewardXp(s: GameState): number {
  const built = s.buildings.reduce((n, b) => n + (isWay(b.type) || b.type === "wall" ? 0 : b.level), 0);
  const folk = FOLK_ORDER.reduce((n, id) => n + (s.folk?.[id]?.step ?? 0), 0);
  const st = s.story, won = s.bounties?.won ?? [0, 0, 0];
  return (s.goal ?? 0) * XP.goal + (s.filled ?? 0) * XP.order + (s.jobs?.done ?? 0) * XP.job + (s.favours?.done ?? 0) * XP.favour + folk * XP.folk
    + (st ? st.endings.length * (3 * XP.stage + XP.ending) + st.stage * XP.stage : 0) + built * XP.level
    + (s.expeditionSeq ?? 0) * XP.expedition + (s.raidsHeld ?? 0) * XP.raid + won.reduce((n, w, i) => n + w * XP.bounty[i], 0) + (s.wagers?.won ?? 0) * XP.wager;
}

/** Experience to go from this level to the next. */
export const xpForNext = (level: number) => 80 + 50 * (level - 1);

/** The steward's level, and how far into it. A perk once picked is never lost, so the level is at least what the perks took. */
export function stewardLevel(s: GameState): { level: number; into: number; need: number } {
  let level = 1, left = stewardXp(s);
  while (level < STEWARD_MAX && left >= xpForNext(level)) left -= xpForNext(level++);
  const least = (s.steward?.length ?? 0) + 1;
  if (level < least) return { level: least, into: 0, need: xpForNext(least) };
  return level >= STEWARD_MAX ? { level, into: 0, need: 0 } : { level, into: left, need: xpForNext(level) };
}

export type StewardPerk = "fields" | "timber" | "crafts" | "door" | "watch" | "bargain" | "taxes" | "cellars" | "study" | "company" | "thanks";
const CRAFTS: BuildingType[] = ["sawmill", "bakery", "brewery", "weaver", "smithy", "glassworks", "jeweller", "printer", "dairy"];
export const STEWARD_PERKS: Record<StewardPerk, { icon: string; name: string; /** What one rank does. */ text: (rank: number) => string }> = {
  fields: { icon: "wheat", name: "Green fingers", text: (n) => `Farms and pastures make ${3 * n}% more` },
  timber: { icon: "axe", name: "Good timber", text: (n) => `Woodcutters, quarries and mines make ${3 * n}% more` },
  crafts: { icon: "hammer", name: "Steady hands", text: (n) => `Workshops and bakeries make ${3 * n}% more` },
  door: { icon: "door", name: "Open door", text: (n) => `+${n} mood` },
  watch: { icon: "shield", name: "Light sleeper", text: (n) => `+${5 * n} defence for each Town Hall level` },
  bargain: { icon: "scales", name: "Firm handshake", text: (n) => `Orders, ships and caravans pay ${2 * n}% more` },
  taxes: { icon: "coins", name: "Careful books", text: (n) => `Homes pay ${2 * n}% more tax` },
  cellars: { icon: "barrel", name: "Deep cellars", text: (n) => `The stores hold ${4 * n}% more` },
  study: { icon: "book", name: "Late candles", text: (n) => `Studies take ${3 * n}% less time` },
  company: { icon: "boots", name: "Good company", text: (n) => `+${4 * n}% to the odds of every bounty` },
  thanks: { icon: "hands", name: "Kind words", text: (n) => `Favours pay ${15 * n}% more coins` },
};
export const STEWARD_PERK_IDS = Object.keys(STEWARD_PERKS) as StewardPerk[];

export const perkRank = (s: GameState, id: StewardPerk) => s.steward?.reduce((n, p) => n + (p === id ? 1 : 0), 0) ?? 0;
/** Perks earned and not yet picked. */
export const perksToPick = (s: GameState) => (s.challenge ? 0 : stewardLevel(s).level - 1 - (s.steward?.length ?? 0));

/** The perks to choose between now. The same until one is picked. */
export function perkOffers(s: GameState): StewardPerk[] {
  if (perksToPick(s) <= 0) return [];
  const n = s.steward?.length ?? 0;
  return STEWARD_PERK_IDS.map((id, i) => ({ id, r: roll(s.seed, n, 8100 + i) })).filter((x) => perkRank(s, x.id) < PERK_RANKS)
    .sort((a, b) => a.r - b.r).slice(0, PERK_OFFERS).map((x) => x.id);
}

export function pickPerk(state: GameState, id: StewardPerk, now: number): Result {
  const s = advance(state, now);
  if (perksToPick(s) <= 0) return { ok: false, error: "No perk to pick yet" };
  if (!perkOffers(s).includes(id)) return { ok: false, error: "That perk is not on offer" };
  const next = structuredClone(s);
  (next.steward ??= []).push(id);
  chronicle(next, now, `The steward reached level ${next.steward.length + 1}. ${STEWARD_PERKS[id].name}: ${STEWARD_PERKS[id].text(perkRank(next, id)).toLowerCase()}.`);
  return { ok: true, state: next };
}

/** The perks that work like a story's (story.ts): output, mood and defence. */
export function stewardBoons(s: GameState): Perk[] {
  if (!s.steward?.length) return [];
  const r = (id: StewardPerk) => perkRank(s, id), out: Perk[] = [];
  if (r("fields")) out.push({ kind: "output", types: FIELD_TYPES, mult: 1 + 0.03 * r("fields") });
  if (r("timber")) out.push({ kind: "output", types: ["woodcutter", "quarry", "mine"], mult: 1 + 0.03 * r("timber") });
  if (r("crafts")) out.push({ kind: "output", types: CRAFTS, mult: 1 + 0.03 * r("crafts") });
  if (r("watch")) out.push({ kind: "defence", perLevel: 5 * r("watch") });
  return out;
}
export const stewardMood = (s: GameState) => perkRank(s, "door");
export const stewardPay = (s: GameState) => 1 + 0.02 * perkRank(s, "bargain");
export const stewardTax = (s: GameState) => 1 + 0.02 * perkRank(s, "taxes");
export const stewardRoom = (s: GameState) => 1 + 0.04 * perkRank(s, "cellars");
export const stewardStudy = (s: GameState) => 1 - 0.03 * perkRank(s, "study");
export const stewardThanks = (s: GameState) => 1 + 0.15 * perkRank(s, "thanks");
export const stewardOdds = (s: GameState) => 0.04 * perkRank(s, "company");
