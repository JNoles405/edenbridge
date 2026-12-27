// Who each figure on the map is. The renderer shows up to a few figures at a
// workplace, and idle people on the roads; this gives every one of them a name,
// a home and something on their mind, from the families (families.ts), so the
// same figure is the same person each time you meet them. Nothing is stored
// and nothing here changes the town. Pure.

import { BUILDINGS, isHome, type BuildingType } from "./config";
import { NAMES, hash, homeWants, householdOf, yearsAt } from "./families";
import type { Dayfolk } from "./routine";
import { festivalOn } from "./festival";
import { contentmentOf } from "./mood";
import { snowTalk } from "./pastimes";
import { seasonAt } from "./seasons";
import type { Analysis, Building, GameState } from "./sim";
import { isSpy, spyThought } from "./warlord";
import { weatherAt } from "./weather";

/** A figure: number `i` at a workplace, or number `i` of the people out on the roads. */
export type Who = { at: number; i: number } | { road: number };

export interface Person {
  name: string;
  surname: string;
  age: number;
  /** The building they live in, if the town has homes. */
  home: Building | null;
  /** The building they work at. */
  work: Building | null;
  job: string;
  /** A lodger, not one of the household. */
  lodger?: boolean;
  /** Ravenhold's spy (warlord.ts). The card must not say so; only their talk gives them away. */
  spy?: boolean;
}

/** What people call themselves at each workplace. */
const JOB_NAMES: Partial<Record<BuildingType, string>> = {
  woodcutter: "Woodcutter", quarry: "Quarry hand", farm: "Farm hand", bakery: "Baker", sawmill: "Sawyer", warehouse: "Storekeeper", shipyard: "Shipwright", university: "Scholar",
  bank: "Clerk", pottery: "Potter", vineyard: "Vintner", chapel: "Priest", lodge: "Hunter", park: "Animal keeper", museum: "Keeper at the museum", harbour: "Docker", tavern: "Barkeep", orchard: "Fruit picker", apiary: "Beekeeper", dairy: "Dairy hand", watchhouse: "Watchman", theatre: "Player", bathhouse: "Bath attendant", siege: "Engineer", smithy: "Smith", school: "Teacher", watermill: "Miller", landing: "Bargee", fishery: "Fisher",
};

interface Slot { home: Building; name: string; surname: string; age: number; key: number }

/** The named grown-ups of the town, workers first, then the retired. */
function grownUps(s: GameState, now: number) {
  const workers: Slot[] = [], elders: Slot[] = [];
  for (const home of s.buildings) {
    if (!isHome(home.type) || home.level < 1) continue;
    const fam = householdOf(s, home, now);
    fam.members.forEach((m, j) => {
      if (m.stage === "child") return;
      (m.stage === "worker" ? workers : elders).push({ home, name: m.name, surname: fam.surname, age: m.age, key: home.id * 16 + j });
    });
  }
  return { workers, elders };
}

/** The slots people fill at work, in a fixed order: up to four a workplace, as the map shows. */
const PER_PLACE = 4;

interface Roster { crew: Map<string, { slot: Slot | null; place: number; b: Building }>; rest: (readonly [Slot, boolean])[] }
const rosters = new WeakMap<GameState, { a: Analysis; r: Roster }>();

/**
 * Who fills each place at work, by "building:number", and who is left over. Each
 * place in turn picks the free grown-up who suits it best by a fixed draw, so a
 * new building elsewhere rarely changes who anyone is. When the named people run
 * out, the rest are lodgers. Kept for as long as the same state is asked about.
 */
function rosterOf(s: GameState, a: Analysis, now: number): Roster {
  const had = rosters.get(s);
  if (had?.a === a) return had.r;
  const { workers, elders } = grownUps(s, now);
  const free = new Map(workers.map((w) => [w.key, w]));
  const draw = (place: number) => {
    let best: Slot | null = null, top = -1;
    for (const w of free.values()) { const r = hash(s.seed, w.key, place, 31); if (r > top) { top = r; best = w; } }
    if (best) free.delete(best.key);
    return best;
  };
  const crew: Roster["crew"] = new Map();
  for (const b of [...s.buildings].sort((p, q) => p.id - q.id)) {
    const rep = a.reports.get(b.id);
    if (!rep?.active || !BUILDINGS[b.type].workers) continue;
    for (let i = 0; i < Math.min(PER_PLACE, rep.staffed); i++) crew.set(`${b.id}:${i}`, { slot: draw(b.id * 8 + i), place: b.id * 8 + i, b });
  }
  // On the roads: whoever has no work, then the retired out for a walk, then lodgers.
  const rest = [...[...free.values()].sort((p, q) => hash(s.seed, p.key, 47) - hash(s.seed, q.key, 47)).map((x) => [x, false] as const), ...elders.map((x) => [x, true] as const)];
  const r = { crew, rest };
  rosters.set(s, { a, r });
  return r;
}

/** Where a lodger has a room. */
function roomOf(s: GameState, place: number): Building | null {
  const homes = s.buildings.filter((b) => isHome(b.type) && b.level >= 1);
  return homes.length ? homes[Math.floor(hash(s.seed, place, 37) * homes.length)] : null;
}

/** Everybody with a place at work, by "building:number", as routine.ts needs them. */
export function crewOf(s: GameState, a: Analysis, now: number): Map<string, Dayfolk> {
  return new Map([...rosterOf(s, a, now).crew].map(([key, c]) => [key, { key: c.slot?.key ?? -c.place, home: c.slot?.home ?? roomOf(s, c.place), work: c.b }]));
}
/** The same for one person, on the roads or at work. */
export function dayfolkOf(s: GameState, a: Analysis, who: Who, now: number): Dayfolk | null {
  if ("at" in who) return crewOf(s, a, now).get(`${who.at}:${who.i}`) ?? null;
  const pick = rosterOf(s, a, now).rest[who.road]?.[0];
  return { key: pick?.key ?? -1 - who.road, home: pick?.home ?? roomOf(s, -1 - who.road), work: null };
}

export function personOf(s: GameState, a: Analysis, who: Who, now: number): Person | null {
  const { crew, rest } = rosterOf(s, a, now);  const make = (slot: Slot | null, place: number, work: Building | null, retired = false): Person => {
    const job = work ? JOB_NAMES[work.type] ?? `Works at the ${BUILDINGS[work.type].name.toLowerCase()}` : retired ? "Retired" : "Looking for work";
    if (slot) return { name: slot.name, surname: slot.surname, age: slot.age, home: slot.home, work, job };
    // A lodger: a name of their own, a room in somebody's house.
    const home = roomOf(s, place), life = Math.floor(yearsAt(s, now) / 40);
    const kin = home ? householdOf(s, home, now).surname : "";
    return { name: NAMES[Math.floor(hash(s.seed, place, life, 41) * NAMES.length)], surname: kin, age: 18 + Math.floor(hash(s.seed, place, 43) * 30), home, work, job, lodger: true };
  };
  if ("at" in who) { const c = crew.get(`${who.at}:${who.i}`); return c ? make(c.slot, c.place, c.b) : null; }
  if (isSpy(s, who)) return { ...make(null, -1 - who.road, null), spy: true };
  const pick = rest[who.road];
  return make(pick?.[0] ?? null, -1 - who.road, null, pick?.[1]);
}

const HALF_HOUR = 30 * 60_000;

/** What is on their mind: something pressing if there is anything, else a passing thought that changes every half hour. */
export function thoughtOf(s: GameState, a: Analysis, p: Person, now: number): string {
  const pick = (list: string[]) => list[Math.floor(hash(s.seed, Math.floor(now / HALF_HOUR), p.age, p.name.length, p.name.charCodeAt(0), p.home?.id ?? 0) * list.length)];
  if (p.spy) return spyThought(s, now);
  const near: string[] = [];
  if (p.work?.fire || p.home?.fire) return "Fire! Has anyone sent for water?";
  if (p.work?.strike) return "We are not going back in until somebody listens to us.";
  if (s.raid && s.raid.at > now) near.push("They say bandits are on the road. Is the watchtower manned?");
  if (p.home?.flood || p.work?.flood) near.push("The river is in the house again. We could do with a levee.");
  if (s.resources.bread < 1 && s.resources.fish < 1) near.push("I have not had a proper meal since yesterday.");
  if (seasonAt(s, now).season === "winter" && (s.warm ?? 1) < 0.7) near.push("There is no firewood. My hands will not warm up.");
  if ((s.sick ?? 0) > a.residents * 0.1) near.push("Half the street is coughing. We need the herbalist.");
  if (near.length) return pick(near);

  const say: string[] = [], mood = contentmentOf(s);
  if (festivalOn(s, now)) say.push("I am off to the green as soon as I can. Can you hear the music?", "I have eaten too much and I regret nothing.");
  const wants = p.home ? homeWants(s, a, p.home, now) : "";
  if (wants && !wants.startsWith("Nothing")) say.push(`What would I like? ${wants}.`);
  if (!p.work && p.job !== "Retired") say.push("I have two good hands and nothing to do with them.", "Is anyone hiring? I would take anything.", "I walked to the river and back. That is my whole day so far.", "They say the workshops may want more hands soon.", "I know everybody on this road by their boots.");
  if (p.job === "Retired") say.push(`I remember when there was nothing here but the river. ${a.residents} people now!`, "My knees say rain. They are usually right.", "I have worked enough for one life. Now I watch others do it.");
  if (p.lodger && p.home) say.push(`The ${p.surname}s are good to me, but I would like a place of my own.`);
  if (p.work) {
    const rep = a.reports.get(p.work.id), place = BUILDINGS[p.work.type].name.toLowerCase();
    if (rep && rep.staffed < rep.jobs) say.push(`We are ${rep.jobs - rep.staffed} short at the ${place}. It is a lot for the rest of us.`);
    else say.push(`It is a good crew at the ${place}. I would not swap.`);
    if (rep && rep.mill > 1) say.push("The mill does the heavy work now. My back is grateful.");
    if (rep && rep.barge > 1) say.push("The barge takes it all away before I can count it.");
    if (p.work.nightShift) say.push("Nights again. I have forgotten what the sun looks like.");
  }
  if (s.lord?.stage === "spy") say.push("Somebody moved my tools in the night. It was not the cat.");
  if (s.lord?.stage === "march") say.push("I can see their fires from my window. We will hold, will we not?");
  const sky = weatherAt(s, now).kind;
  if (sky === "rain") say.push("Good for the fields, they say. Bad for my boots.");
  if (sky === "storm") say.push("Did you hear that thunder? I am staying close to a roof.");
  if (sky === "snow") say.push("The children have built a snowman. It looks like the steward.");
  const season = seasonAt(s, now).season;
  const fight = snowTalk(s, now);
  if (fight) say.push(...(fight.won ? ["The children say you throw like a catapult. They want to know who taught you.", "My youngest is still finding snow down their collar. They are very proud of it."] : ["The children beat you at snowballs, I hear. They will be telling it when they are eighty.", "You should keep your head down, mayor. That is what my youngest says, and they would know."]));
  say.push({ spring: "The blossom is out. It makes the whole town look new.", summer: "Long days. I like to sit by the river when the work is done.", autumn: "Time to fill the larder. Winter comes quicker than you think.", winter: "The river has frozen. It is so quiet without it." }[season]);
  if (mood >= 80) say.push("I would not live anywhere else.", "People smile at you here. It was not like that where I came from.");
  else if (mood < 40) say.push("People are not happy, and I cannot blame them.", "My cousin says things are better over the bridge.");
  return pick(say);
}
