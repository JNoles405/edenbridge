// What hangs in the trophy hall: things won, not found (those go to the
// museum, relics.ts). Most are brought home by bounties, the rest are the
// town's own great days, read from what the save remembers. Pure.

import type { GameState } from "./sim";

export type TrophyId = "boar" | "antlers" | "pike" | "lantern" | "skull" | "bell" | "crown" | "club" | "cup" | "banner" | "shield" | "purse";

/** `how`: what to do for it, while it is missing. `tale`: what the card under it says. */
export const TROPHIES: Record<TrophyId, { name: string; how: string; tale: string }> = {
  boar: { name: "The Boar of Hob Wood", how: "Win the Perilous bounty “The boar of Hob Wood”", tale: "He looks surprised. So did everybody." },
  antlers: { name: "The White Antlers", how: "Win the Perilous bounty “The white stag”", tale: "Given, not taken. The stag is well, and still on the ridge." },
  pike: { name: "Old Jenny", how: "Win the Perilous bounty “Old Jenny of the mere”", tale: "They found the oar inside her, and one very angry duck." },
  lantern: { name: "The Wreckers' Lantern", how: "Win the Perilous bounty “Lights on the marsh”", tale: "It is lit every evening, in the right place." },
  skull: { name: "The Sleeper of Cold Fell", how: "Win the Dire bounty “What sleeps under Cold Fell”", tale: "On windy nights it still breathes, a little." },
  bell: { name: "The Drowned Bell", how: "Win the Dire bounty “The drowned bell”", tale: "Nobody rings it. It has never been silent before a storm." },
  crown: { name: "The Crown of the Road", how: "Win the Dire bounty “The king of the road”", tale: "Brass, and too small. The king of the road had been told it suited him." },
  club: { name: "The Giant's Club", how: "Win the Dire bounty “The giant's stair”", tale: "Four people carried it in. The giant had it behind one ear." },
  cup: { name: "The Midsummer Cup", how: "Win the midsummer race with a horse from the stables", tale: "The horse was allowed to drink from it once." },
  banner: { name: "The Raven Banner", how: "Break the rival lord's siege", tale: "It came to the gate with an army behind it, and stayed without one." },
  shield: { name: "The Captain's Shield", how: "Win a march on a lost place with the army", tale: "The dent in the middle is ours." },
  purse: { name: "The Rival's Purse", how: "Win a wager against a neighbouring lord", tale: "Empty. The coins were spent, and the purse was kept." },
};
export const TROPHY_IDS = Object.keys(TROPHIES) as TrophyId[];

const EARNED: Partial<Record<TrophyId, (s: GameState) => boolean>> = {
  cup: (s) => (s.racing?.wins ?? 0) > 0,
  banner: (s) => s.lord?.stage === "won" || s.lord?.stage === "done",
  shield: (s) => (s.cleared?.length ?? 0) > 0,
  purse: (s) => (s.wagers?.won ?? 0) > 0,
};
export const hasTrophy = (s: GameState, id: TrophyId) => EARNED[id]?.(s) ?? !!s.bounties?.trophies.includes(id);
export const trophiesOf = (s: GameState) => TROPHY_IDS.filter((id) => hasTrophy(s, id));

export const TROPHY_MOOD = 0.5;
/** The hall must stand, and be in one piece, for anybody to be proud of it. */
export const trophyHall = (s: GameState) => s.buildings.find((b) => b.type === "trophyhall" && b.level >= 1 && !b.fire && !b.flood);
export const trophyMood = (s: GameState) => (trophyHall(s) ? TROPHY_MOOD * trophiesOf(s).length : 0);
