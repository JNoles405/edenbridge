// Who is in a room when you look inside a building: the people who work there,
// the family at home, the council in the hall, children at their desks, and a
// few guests off the road. Everyone is somebody the town already has (people.ts,
// families.ts, council.ts); nothing is stored and looking changes nothing. Pure.

import { isHome, type BuildingType } from "./config";
import { SEATS, SEAT_IDS, councillorName, type Councillor } from "./council";
import { hash, homeWants, householdOf, memberRole } from "./families";
import { personOf, thoughtOf } from "./people";
import type { Analysis, Building, GameState } from "./sim";

export type RoomId = "tavern" | "smithy" | "bakery" | "home" | "school" | "townhall" | "chapel" | "trophyhall";
export type RoomPart = "work" | "guest" | "child" | "elder" | "head";

export interface Occupant {
  name: string;
  role: string;
  says: string;
  part: RoomPart;
  /** A child: drawn smaller. */
  small?: boolean;
  /** 0 to 1, the same for the same person: which figure to draw. */
  look: number;
}

const ROOMS: Partial<Record<BuildingType, RoomId>> = { tavern: "tavern", smithy: "smithy", bakery: "bakery", school: "school", townhall: "townhall", chapel: "chapel", trophyhall: "trophyhall" };
/** The room behind this building's door, if it can be looked into: it must be finished. */
export const interiorOf = (b: Building): RoomId | null => (b.level < 1 ? null : isHome(b.type) ? "home" : ROOMS[b.type] ?? null);

const GUESTS: Partial<Record<RoomId, number>> = { tavern: 5, bakery: 2, townhall: 2, chapel: 4, trophyhall: 3 };
const PUPILS = 6;

const lookOf = (s: GameState, name: string) => hash(s.seed, 53, ...[...name].map((c) => c.charCodeAt(0)));

const PUPIL_SAYS = ["I can write my whole name now.", "Seven eights are… wait. Do not tell me.", "Is it time to go out yet?", "I drew the river. That is a duck.", "When I grow up I am going to build a bridge.", "I am listening! Mostly."];
const CHILD_SAYS = ["Watch how high I can stack them!", "I am not tired. I am not!", "Can we have a dog?", "There is a monster under the bed. We are friends."];
const ELDER_SAYS = ["Sit down, sit down. There is soup.", "This house was a field when I was small.", "I spin a little every day. It keeps the hands young."];
const SEAT_SAYS = { steward: "Everything has its place, and everyone their task.", marshal: "The gates, the watch, the road. I sleep when they do.", treasurer: "Every coin is counted twice. Some three times." };

/** Everybody in the building's room at `now`. */
export function insideOf(s: GameState, a: Analysis, b: Building, now: number): Occupant[] {
  const room = interiorOf(b), out: Occupant[] = [];
  if (!room) return out;
  const add = (name: string, role: string, says: string, part: RoomPart, small?: boolean) => out.push({ name, role, says, part, ...(small ? { small } : {}), look: lookOf(s, name) });
  const pick = (list: string[], n: number) => list[Math.floor(hash(s.seed, b.id, n, 59) * list.length)];

  if (room === "home") {
    const fam = householdOf(s, b, now), wants = homeWants(s, a, b, now);
    fam.members.forEach((m, j) => {
      const says = m.stage === "child" ? pick(CHILD_SAYS, j) : m.stage === "elder" ? pick(ELDER_SAYS, j) : wants.startsWith("Nothing") ? "We have all we need. It is a good house." : `What would we like? ${wants}.`;
      const role = memberRole(s, b, m, j);
      add(`${m.name} ${fam.surname}`, `${role[0].toUpperCase()}${role.slice(1)}, ${m.age}`, says, m.stage === "child" ? "child" : m.stage === "elder" ? "elder" : "work", m.stage === "child");
    });
    return out;
  }
  const day = room === "chapel" && s.weds?.day && s.weds.day.until > now ? s.weds.day : null;
  if (day) for (const n of [day.a, day.b]) add(`${n} ${day.surname}`, "Newly wed", n === day.a ? "Is my collar straight? Never mind. Too late now." : "I have never seen so many flowers in one place.", "head");
  if (room === "townhall") {
    const sat = SEAT_IDS.map((seat) => [seat, s.council?.[seat]] as const).filter((x): x is [typeof x[0], Councillor] => !!x[1]);
    if (!sat.some(([, c]) => c === "hale")) add(councillorName("hale"), "Keeps the hall", sat.length ? "The council is at its table. Come in, come in." : "Three empty chairs. A council would do this town good.", sat.some(([seat]) => seat === "steward") ? "work" : "head");
    for (const [seat, c] of sat) add(councillorName(c), SEATS[seat].name, SEAT_SAYS[seat], seat === "steward" ? "head" : "work");
  }
  // On strike, or cut off from the road: nobody has come in.
  const rep = a.reports.get(b.id);
  if (rep?.active && !b.strike) for (let i = 0; ; i++) {
    const p = personOf(s, a, { at: b.id, i }, now);
    if (!p) break;
    add(`${p.name} ${p.surname}`, `${p.job}, ${p.age}`, thoughtOf(s, a, p, now), "work");
  }
  if (room === "school") {
    const kids = s.buildings.filter((h) => isHome(h.type) && h.level >= 1).flatMap((h) => {
      const fam = householdOf(s, h, now);
      return fam.members.filter((m) => m.stage === "child" && m.age >= 5).map((m) => ({ name: `${m.name} ${fam.surname}`, age: m.age }));
    }).sort((p, q) => hash(s.seed, b.id, lookOf(s, p.name) * 1e6) - hash(s.seed, b.id, lookOf(s, q.name) * 1e6));
    kids.slice(0, PUPILS).forEach((k, j) => add(k.name, `Pupil, ${k.age}`, PUPIL_SAYS[j % PUPIL_SAYS.length], "child", true));
  }
  if (rep?.active !== false && !b.strike) for (let road = 0; road < Math.min(GUESTS[room] ?? 0, Math.floor(a.residents / 6)); road++) {
    const p = personOf(s, a, { road }, now);
    if (p) add(`${p.name} ${p.surname}`, `${p.job}, ${p.age}`, thoughtOf(s, a, p, now), "guest");
  }
  return out;
}
