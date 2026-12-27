// Expeditions: send a party off the map for hours. They come back with goods,
// rare finds, a carved stone (three lead to a lost ruin), or a tale.
// The outcome is a deterministic roll on the seed and the expedition's number,
// and it is settled when the player hears them out (returnExpedition), so
// nothing changes in advance().

import { type Resource, type ResourceBag } from "./config";
import { findPiece } from "./treasure";
import { chronicle } from "./chronicle";
import { roll } from "./fire";
import { RELICS, addRelic, wildRelic, type RelicId } from "./relics";
import { advance, analyze, type GameState } from "./sim";
import { ANIMALS, metAnimal, takeIn, type AnimalId } from "./animals";
import { canAfford, type Result } from "./commands";

export type ExpeditionKind = "scouts" | "trek";

export const EXPEDITIONS: Record<ExpeditionKind, { name: string; icon: string; hours: number; cost: ResourceBag; blurb: string }> = {
  scouts: { name: "Scouting party", icon: "🥾", hours: 2, cost: { coins: 150, bread: 20 }, blurb: "Two hours in the hills. Mostly timber and stone, sometimes more." },
  trek: { name: "Long trek", icon: "🏔️", hours: 6, cost: { coins: 400, bread: 60, planks: 20 }, blurb: "Six hours past the far ridge. Rare finds, and always a piece of a treasure map." },
};

/** Town Hall level needed to send expeditions. */
export const EXPEDITION_TOWNHALL = 2;
/** Carved stones that lead to a ruin. */
export const FRAGMENTS_FOR_RUIN = 3;
export const RUIN_REWARD = { coins: 3000, fine: 20 } satisfies ResourceBag;

export interface Expedition { kind: ExpeditionKind; n: number; from: number; back: number }

export type Find =
  | { kind: "goods"; goods: ResourceBag }
  | { kind: "rare"; goods: ResourceBag }
  | { kind: "fragment"; ruin: boolean }
  | { kind: "tale"; text: string; reputation: number; coins: number };

const TALES = [
  "a hermit who swore the river once ran backwards",
  "a ring of standing stones that hummed at dusk",
  "a ruined watchtower, its last captain's name scratched on the door",
  "a valley of wild horses that would not be caught",
  "a shepherd who sold them a song for a loaf",
  "the bones of something far too large to be a bear",
];

/** What an expedition finds: a pure roll. */
export function expeditionFind(seed: number, e: Expedition, fragments: number): Find {
  const r = roll(seed, e.n, 4441), big = e.kind === "trek";
  const a = roll(seed, e.n, 4442);
  // Scouts: 50% goods, 25% rare, 15% fragment, 10% tale. Trek: 30 / 35 / 25 / 10.
  const [g, ra, f] = big ? [0.3, 0.65, 0.9] : [0.5, 0.75, 0.9];
  if (r < g) {
    const k = big ? 2.5 : 1;
    return { kind: "goods", goods: { wood: Math.round((80 + a * 80) * k), stone: Math.round((40 + a * 60) * k) } };
  }
  if (r < ra) return { kind: "rare", goods: a < 0.5 ? { fine: big ? 8 : 3 } : { iron: big ? 60 : 25 } };
  if (r < f) return { kind: "fragment", ruin: fragments + 1 >= FRAGMENTS_FOR_RUIN };
  return { kind: "tale", text: TALES[Math.floor(a * TALES.length)], reputation: big ? 2 : 1, coins: big ? 300 : 100 };
}

export function expeditionBlocker(s: GameState, kind: ExpeditionKind): string | null {
  if (!EXPEDITIONS[kind]) return "No such expedition";
  if (analyze(s).townhallLevel < EXPEDITION_TOWNHALL) return `Needs Town Hall level ${EXPEDITION_TOWNHALL}`;
  if (s.expedition) return "A party is already out";
  if (!canAfford(s.resources, EXPEDITIONS[kind].cost)) return "Not enough supplies";
  return null;
}

export function startExpedition(state: GameState, kind: ExpeditionKind, now: number): Result {
  const s = advance(state, now);
  const why = expeditionBlocker(s, kind);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(EXPEDITIONS[kind].cost) as [Resource, number][]) next.resources[r] -= v;
  const n = (next.expeditionSeq ?? 0) + 1;
  next.expeditionSeq = n;
  next.expedition = { kind, n, from: now, back: now + EXPEDITIONS[kind].hours * 3600_000 };
  chronicle(next, now, `A ${EXPEDITIONS[kind].name.toLowerCase()} set out from the town.`);
  return { ok: true, state: next };
}

/** Hear the party out once they are back: settle what they found. */
export function returnExpedition(state: GameState, now: number): Result & { find?: Find; relic?: RelicId | null; animal?: AnimalId | null; piece?: boolean } {
  const s = advance(state, now);
  const e = s.expedition;
  if (!e) return { ok: false, error: "No party is out" };
  if (now < e.back) return { ok: false, error: "They are not back yet" };
  const next = structuredClone(s);
  delete next.expedition;
  const find = expeditionFind(next.seed, e, next.fragments ?? 0);
  const add = (bag: ResourceBag) => { for (const [r, v] of Object.entries(bag) as [Resource, number][]) next.resources[r] += v; };
  const party = EXPEDITIONS[e.kind].name.toLowerCase();
  if (find.kind === "goods" || find.kind === "rare") {
    add(find.goods);
    const list = (Object.entries(find.goods) as [Resource, number][]).map(([r, v]) => `${v} ${r === "fine" ? "fine goods" : r}`).join(" and ");
    chronicle(next, now, find.kind === "rare" ? `The ${party} came home with a rare find: ${list}.` : `The ${party} came home laden: ${list}.`);
  } else if (find.kind === "fragment") {
    if (find.ruin) {
      next.fragments = 0;
      next.ruins = (next.ruins ?? 0) + 1;
      add(RUIN_REWARD);
      next.reputation = (next.reputation ?? 0) + 3;
      chronicle(next, now, `The last of the carved stones led the ${party} to a lost ruin. They brought back its treasure: ${RUIN_REWARD.coins} coins and ${RUIN_REWARD.fine} fine goods.`);
    } else {
      next.fragments = (next.fragments ?? 0) + 1;
      chronicle(next, now, `The ${party} found a carved stone from a lost ruin (${next.fragments} of ${FRAGMENTS_FOR_RUIN}).`);
    }
  } else {
    next.resources.coins += find.coins;
    next.reputation = (next.reputation ?? 0) + find.reputation;
    chronicle(next, now, `The ${party} told of ${find.text}. The tale spread, and the town's name with it.`);
  }
  const piece = findPiece(next, e.kind, e.n);
  const relic = wildRelic(next, e.n, e.kind === "trek");
  if (relic && addRelic(next, relic, now)) chronicle(next, now, `The ${party} also brought ${RELICS[relic].name.replace(/^The /, "the ").replace(/^A /, "a ")} for the museum.`);
  const animal = metAnimal(next, e.n, e.kind === "trek", analyze(next).townhallLevel);
  if (animal) {
    const x = ANIMALS[animal], second = !!next.park?.found[animal];
    takeIn(next, animal);
    chronicle(next, now, `The ${party} came upon ${second ? x.again : x.found}, and would not leave it there.`);
  }
  return { ok: true, state: next, find, relic, animal, piece };
}
