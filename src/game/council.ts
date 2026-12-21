// The council: three seats (steward, marshal, treasurer) filled from the
// townsfolk the town has helped, plus Steward Hale, who is always willing.
// Each councillor has their own skill in each seat, and each draws a wage
// from the treasury every hour. Pure.

import { chronicle } from "./chronicle";
import type { Result } from "./commands";
import type { GameState } from "./sim";
import { advance } from "./sim";
import { FOLK, folkOf, type FolkId } from "./townsfolk";

export type Seat = "steward" | "marshal" | "treasurer";
export type Councillor = FolkId | "hale";

export const SEATS: Record<Seat, { name: string; icon: string; text: (skill: number, th: number) => string }> = {
  steward: { name: "Steward", icon: "📋", text: (k) => `Workplaces make ${k}% more.` },
  marshal: { name: "Marshal", icon: "⚔️", text: (k, th) => `${marshalDefence(k, th)} defence against bandits.` },
  treasurer: { name: "Treasurer", icon: "💰", text: (k) => `Homes pay ${k}% more taxes.` },
};
export const SEAT_IDS = Object.keys(SEATS) as Seat[];

/** Skill per seat (a percentage for steward and treasurer, a defence weight for the marshal). */
export const SKILLS: Record<Councillor, Record<Seat, number>> = {
  hale: { steward: 5, marshal: 4, treasurer: 5 },
  bram: { steward: 8, marshal: 2, treasurer: 4 },
  ada: { steward: 3, marshal: 2, treasurer: 7 },
  rook: { steward: 3, marshal: 10, treasurer: 2 },
  mira: { steward: 6, marshal: 2, treasurer: 8 },
  tobin: { steward: 9, marshal: 6, treasurer: 3 },
};
export const COUNCIL_TOWNHALL = 3;
/** Coins an hour per councillor, per Town Hall level. */
export const COUNCIL_WAGE = 15;

const marshalDefence = (k: number, th: number) => k * 4 * th;
const thOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 1;

export const councillorName = (c: Councillor) => (c === "hale" ? "Steward Hale" : FOLK[c].name);
export const councillorIcon = (c: Councillor) => (c === "hale" ? "🧑‍🌾" : FOLK[c].icon);
/** Who may sit: Hale, and every villager the town has helped at least once. */
export const eligible = (s: GameState): Councillor[] => ["hale", ...(Object.keys(FOLK) as FolkId[]).filter((id) => folkOf(s, id).step >= 1)];

const seated = (s: GameState, seat: Seat) => s.council?.[seat];

/**
 * Councillors grow with service: every hour in a seat counts, and each rank
 * adds a point to their skill in every seat. Hours are kept per councillor,
 * so a veteran who changes seats stays a veteran.
 */
export const RANKS = [
  { name: "", hours: 0 },
  { name: "Seasoned", hours: 4 },
  { name: "Veteran", hours: 12 },
  { name: "Legendary", hours: 30 },
] as const;
export const servedHours = (s: GameState, c: Councillor) => s.councilXp?.[c] ?? 0;
export function rankOf(s: GameState, c: Councillor): number {
  const h = servedHours(s, c);
  let r = 0;
  RANKS.forEach((x, i) => { if (h >= x.hours) r = i; });
  return r;
}
/** Hours of service to the next rank, or null at the top. */
export const hoursToNextRank = (s: GameState, c: Councillor) => {
  const r = rankOf(s, c);
  return r + 1 < RANKS.length ? RANKS[r + 1].hours - servedHours(s, c) : null;
};
/** A councillor's skill in a seat, with their rank. */
export const skillOf = (s: GameState, c: Councillor, seat: Seat) => SKILLS[c][seat] + rankOf(s, c);
const skill = (s: GameState, seat: Seat) => {
  const c = seated(s, seat);
  return c ? skillOf(s, c, seat) : 0;
};

/** Count the hours each seated councillor served between two times. Mutates `s`; called at the end of advance(). */
export function resolveCouncilXp(s: GameState, from: number, to: number) {
  if (!s.council || to <= from) return;
  const hours = (to - from) / 3_600_000;
  for (const seat of SEAT_IDS) {
    const c = s.council[seat];
    if (!c) continue;
    const before = rankOf(s, c);
    s.councilXp = { ...(s.councilXp ?? {}), [c]: servedHours(s, c) + hours };
    const after = rankOf(s, c);
    if (after > before) chronicle(s, to, `${councillorName(c)} has served the council long enough to be called ${RANKS[after].name.toLowerCase()}: +1 skill in every seat.`);
  }
}
export const councilWorkMult = (s: GameState) => 1 + skill(s, "steward") / 100;
export const councilTaxMult = (s: GameState) => 1 + skill(s, "treasurer") / 100;
export const councilDefence = (s: GameState) => marshalDefence(skill(s, "marshal"), thOf(s));
/** Coins an hour the council costs. */
export const councilWage = (s: GameState) => SEAT_IDS.filter((x) => seated(s, x)).length * COUNCIL_WAGE * thOf(s);

export function appointBlocker(s: GameState, seat: Seat, who: Councillor | null): string | null {
  if (!SEATS[seat]) return "No such seat";
  if (thOf(s) < COUNCIL_TOWNHALL) return `The council sits from Town Hall ${COUNCIL_TOWNHALL}`;
  if (who === null) return seated(s, seat) ? null : "The seat is empty already";
  if (!SKILLS[who]) return "Nobody by that name";
  if (!eligible(s).includes(who)) return `${councillorName(who)} does not know the town well enough yet`;
  if (seated(s, seat) === who) return "Already in that seat";
  return null;
}

/** Seat someone (moving them from any other seat), or empty a seat with null. */
export function appoint(state: GameState, seat: Seat, who: Councillor | null, now: number): Result {
  const s = advance(state, now);
  const why = appointBlocker(s, seat, who);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  const council = { ...(next.council ?? {}) };
  for (const x of SEAT_IDS) if (who && council[x] === who) delete council[x];
  if (who) council[seat] = who;
  else delete council[seat];
  next.council = council;
  chronicle(next, now, who ? `${councillorName(who)} took the ${SEATS[seat].name.toLowerCase()}'s seat on the council.` : `The ${SEATS[seat].name.toLowerCase()}'s seat on the council stands empty.`);
  return { ok: true, state: next };
}
