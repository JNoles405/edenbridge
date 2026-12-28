// The bounty board: three jobs a day, Simple, Perilous and Dire. A party goes
// out, one at a time, and comes home with the purse or without it: the harder
// the job, the better it pays and the more often it goes wrong. What the party
// is given to take with them raises the odds, which are shown before they go.
// The harder ones can bring home a trophy (trophies.ts). The outcome is a roll
// on the seed and the party's number, settled when they are heard out. Pure.

import type { Resource, ResourceBag } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, type Result } from "./commands";
import { dayOf } from "./daily";
import { roll } from "./fire";
import { soldiersOf } from "./army";
import { stewardOdds } from "./steward";
import type { TrophyId } from "./trophies";
import { advance, analyze, type GameState } from "./sim";

export const BOUNTY_TOWNHALL = 3;
export const BOUNTY_GRADES = ["Simple", "Perilous", "Dire"] as const;
export type GradeName = (typeof BOUNTY_GRADES)[number];

export interface BountyDef { title: string; text: string; won: string; lost: string; trophy?: TrophyId }
export const BOUNTIES: BountyDef[][] = [
  [
    { title: "The runaway pig", text: "She has eaten a bishop's hat and is thought to be heading east.", won: "The pig was found asleep in a haystack, wearing the hat.", lost: "The pig was seen twice, and laughed both times." },
    { title: "A letter for the hermit", text: "It has come back three times. Somebody has to put it in the hermit's hand.", won: "The hermit read it, wept, and sent back a jar of plums.", lost: "The hermit was not at home. The hermit is never not at home." },
    { title: "The well that whistles", text: "A farm down the valley cannot sleep. Would somebody look down it, please.", won: "It was a cracked pipe and a frog. Both are well.", lost: "It stopped when the party came, and began again when they left." },
    { title: "Lost: one bell-wether", text: "Forty sheep follow him, so forty-one are missing.", won: "He was on the wrong side of the river, looking pleased. So were the other forty.", lost: "Forty-one sheep went over the hill. Nobody could say which hill." },
    { title: "Mend the milestone", text: "It says the town is nine miles off. It is two. Travellers keep giving up.", won: "It says two now. Three travellers arrived before supper.", lost: "The ground was frozen hard, and the milestone still lies." },
  ],
  [
    { title: "The boar of Hob Wood", text: "He has treed two foresters and a tax man. Only the foresters are asking to come down.", won: "The boar charged once too often. The foresters are down, and the tax man is grateful.", lost: "The boar treed the party as well. They came home by the high branches.", trophy: "boar" },
    { title: "The white stag", text: "Every spring he leaves his antlers somewhere on the ridge. A collector will pay for this year's.", won: "They lay under a thorn tree, as white as milk. The stag stood by and watched them taken.", lost: "They followed the white stag for a day, and he led them neatly back to where they began.", trophy: "antlers" },
    { title: "Old Jenny of the mere", text: "A pike as long as a door. She has had four nets, two ducks and an oar.", won: "It took five people and a barn door, and Old Jenny was on it.", lost: "Old Jenny has five nets now.", trophy: "pike" },
    { title: "Lights on the marsh", text: "Somebody hangs a lantern where the path is not. Two carts have gone in.", won: "The wreckers fled and left the lantern. The path is where it says it is again.", lost: "They followed the light. They were a long time getting out.", trophy: "lantern" },
  ],
  [
    { title: "What sleeps under Cold Fell", text: "The shepherds hear it breathing. They have moved the sheep. They would like it moved, too.", won: "It had been dead a thousand years: the breathing was the wind in its ribs. They brought down the skull.", lost: "It breathed in, and the party ran. None of them will say what they saw.", trophy: "skull" },
    { title: "The drowned bell", text: "The old abbey went into the lake with its bell. It still rings before a storm.", won: "They dived for two days and raised it, green as grass. It rang once by itself on the way home.", lost: "The ropes broke in the night. The bell rang under the water until morning.", trophy: "bell" },
    { title: "The king of the road", text: "A bandit with forty men has had a crown made, and collects taxes. Better ones than ours, some say.", won: "The king of the road came down with no crown on. His forty men had urgent business elsewhere.", lost: "There were not forty men. There were ninety. The party paid the tax.", trophy: "crown" },
    { title: "The giant's stair", text: "Something throws rocks at anybody on the high pass. The rocks have been getting bigger.", won: "They talked. The giant was lonely, and is a better road-mender than anybody expected. The club was a present.", lost: "The rocks were bigger still. The high pass is closed until further notice.", trophy: "club" },
  ],
];

/** Per grade: the odds with nothing taken along, how long it takes, and what it pays for each Town Hall level. */
export const BOUNTY_TERMS = [
  { odds: 0.85, minutes: 20, coins: 90, reputation: 0 },
  { odds: 0.55, minutes: 45, coins: 260, reputation: 2 },
  { odds: 0.3, minutes: 90, coins: 650, reputation: 4 },
] as const;
export const ODDS_MOST = 0.95;

export type Kit = "food" | "rope" | "guards";
export const KITS: Kit[] = ["food", "rope", "guards"];
const GUARDS_LEAST = 5;
export const KIT_META: Record<Kit, { icon: string; name: string; odds: number }> = {
  food: { icon: "boots", name: "Good boots and bread", odds: 0.1 },
  rope: { icon: "hammer", name: "Planks and rope", odds: 0.1 },
  guards: { icon: "shield", name: "Soldiers to go with them", odds: 0.15 },
};
/** What a kit costs, or for the guards what it takes. */
export const kitCost = (kit: Kit, th: number): ResourceBag => (kit === "food" ? { bread: 12 * th } : kit === "rope" ? { planks: 8 * th } : {});
export const kitBlocker = (s: GameState, kit: Kit): string | null =>
  kit === "guards" && soldiersOf(s) < GUARDS_LEAST ? `Needs ${GUARDS_LEAST} soldiers in the town` : null;

export interface Outing { day: number; grade: number; n: number; from: number; back: number; odds: number; coins: number }
export interface Bounties {
  /** Parties sent so far: decides how the next one fares. */
  seq: number;
  /** Which of the day's three have been taken. */
  day: number;
  taken: number[];
  out?: Outing;
  won: number[];
  lost: number;
  trophies: TrophyId[];
}
const fresh = (day: number): Bounties => ({ seq: 0, day, taken: [], won: [0, 0, 0], lost: 0, trophies: [] });

export const bountiesOpen = (s: GameState, th: number) => !s.challenge && th >= BOUNTY_TOWNHALL;
/** The job of this grade on that day. They go round in turn, so none comes twice before all have been. */
export const bountyOn = (s: GameState, day: number, grade: number): BountyDef => {
  const of = BOUNTIES[grade];
  return of[(day + Math.floor(roll(s.seed, grade, 8203) * of.length)) % of.length];
};
export const bountyTaken = (s: GameState, now: number, grade: number) => s.bounties?.day === dayOf(now, s) && s.bounties.taken.includes(grade);
export const bountyPay = (grade: number, th: number) => ({ coins: BOUNTY_TERMS[grade].coins * th, reputation: BOUNTY_TERMS[grade].reputation });
export const bountyOdds = (s: GameState, grade: number, kits: Kit[]) =>
  Math.min(ODDS_MOST, BOUNTY_TERMS[grade].odds + stewardOdds(s) + KITS.reduce((n, k) => n + (kits.includes(k) ? KIT_META[k].odds : 0), 0));
/** The party is home and waits to be heard. */
export const bountyBack = (s: GameState, now: number) => !!s.bounties?.out && now >= s.bounties.out.back;

const kitBill = (kits: Kit[], th: number) => {
  const bill: ResourceBag = {};
  for (const k of KITS) if (kits.includes(k)) Object.assign(bill, kitCost(k, th));
  return bill;
};

export function bountyBlocker(s: GameState, grade: number, kits: Kit[], now: number): string | null {
  if (!BOUNTY_TERMS[grade]) return "No such bounty";
  const th = analyze(s).townhallLevel;
  if (!bountiesOpen(s, th)) return s.challenge ? "Not in this town" : `The bounty board opens at Town Hall level ${BOUNTY_TOWNHALL}`;
  if (s.bounties?.out) return "A party is already out";
  if (bountyTaken(s, now, grade)) return "Somebody has already tried that one today";
  for (const k of kits) { const why = kitBlocker(s, k); if (why) return why; }
  return canAfford(s.resources, kitBill(kits, th)) ? null : "Not enough goods for what they would take";
}

export function takeBounty(state: GameState, grade: number, kits: Kit[], now: number): Result {
  const s = advance(state, now), why = bountyBlocker(s, grade, kits, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s), th = analyze(s).townhallLevel, day = dayOf(now, s), b = (next.bounties ??= fresh(day));
  for (const [r, v] of Object.entries(kitBill(kits, th)) as [Resource, number][]) next.resources[r] -= v;
  if (b.day !== day) { b.day = day; b.taken = []; }
  b.taken.push(grade);
  b.out = { day, grade, n: ++b.seq, from: now, back: now + BOUNTY_TERMS[grade].minutes * 60_000, odds: bountyOdds(s, grade, kits), coins: bountyPay(grade, th).coins };
  chronicle(next, now, `A party took the bounty “${bountyOn(s, day, grade).title}”.`);
  return { ok: true, state: next };
}

export interface BountyTale { won: boolean; def: BountyDef; grade: number; coins: number; reputation: number; /** New on the wall. */ trophy?: TrophyId }
/** Hear the party out. */
export function hearBounty(state: GameState, now: number): Result & { tale?: BountyTale } {
  const s = advance(state, now), o = s.bounties?.out;
  if (!o) return { ok: false, error: "No party is out" };
  if (now < o.back) return { ok: false, error: "They are not back yet" };
  const next = structuredClone(s), b = next.bounties!, def = bountyOn(s, o.day, o.grade), won = roll(s.seed, o.n, 8209) < o.odds;
  delete b.out;
  if (!won) {
    b.lost++;
    chronicle(next, now, `The bounty “${def.title}” came to nothing. ${def.lost}`);
    return { ok: true, state: next, tale: { won, def, grade: o.grade, coins: 0, reputation: 0 } };
  }
  const { reputation } = BOUNTY_TERMS[o.grade], trophy = def.trophy && !b.trophies.includes(def.trophy) ? def.trophy : undefined;
  b.won[o.grade]++;
  if (trophy) b.trophies.push(trophy);
  next.resources.coins += o.coins;
  next.reputation = (next.reputation ?? 0) + reputation;
  chronicle(next, now, `The bounty “${def.title}” was won: ${o.coins.toLocaleString("en")} coins. ${def.won}`);
  return { ok: true, state: next, tale: { won, def, grade: o.grade, coins: o.coins, reputation, trophy } };
}
