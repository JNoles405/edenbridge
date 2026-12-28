// The steward's jobs: three things to do, always. They take over from the
// guided goals (goals.ts) and never run out: a small job, something to build,
// and something bigger. Each is picked from what the town can really do now,
// counts from where the town stood when it was given, and is replaced the
// moment its reward is claimed or it is swapped. Pure.

import { earnBoost } from "./boosts";
import { BUILDINGS, RESOURCE_META, RESOURCES, isHome, upgradeCost, type BuildingType, type Resource, type ResourceBag } from "./config";
import { neighbourTowns } from "./bridges";
import { nextLevelCost, type Result } from "./commands";
import { roll } from "./fire";
import { GOALS, goalIndex, type GoalShow } from "./goals";
import { fineOf, fineSteps, nearestStep, wantShow, WANTS } from "./homes";
import { homeless, parkOf, pensAt } from "./animals";
import { foundInAll } from "./finds";
import { delveBlocker } from "./delve";
import { suggestSpot } from "./guide";
import { WORK_TOP, WORK_TYPES, WORKS_TOWNHALL, isWork } from "./works";
import { LAW_IDS, lawBlocker, nextLawAt } from "./laws";
import { contentmentOf } from "./mood";
import { KEYSTONE_MAX } from "./packet";
import { openStudies, studiesOf } from "./research";
import { advance, analyze, netRates, type Analysis, type GameState } from "./sim";
import { metrics } from "./weekly";

export type JobKind = "orders" | "study" | "bridge" | "law" | "store" | "new" | "raise" | "people" | "hall" | "levels" | "mood" | "favour" | "find" | "mine" | "pen" | "work" | "fine";
export interface Job {
  kind: JobKind;
  /** Where the count stood when the job was given, and where it must get to. */
  from: number;
  want: number;
  /** The building type to put up, or the building to raise. */
  type?: BuildingType;
  id?: number;
  good?: Resource;
}
export interface Jobs {
  /** One per slot of JOB_SLOTS; null only until the next advance(). */
  open: (Job | null)[];
  /** Jobs given so far: decides the next pick. */
  seq: number;
  done: number;
}

/** What each slot may ask for: something small, something to build, something bigger. */
export const JOB_SLOTS: JobKind[][] = [["orders", "study", "bridge", "law", "favour", "find", "mine"], ["new", "raise", "pen"], ["hall", "levels", "people", "mood", "work", "fine"]];
/** From this Town Hall level the jobs open even if a guided goal is still waiting. */
export const JOBS_TOWNHALL = 4;
/** Every tenth job earns a keystone (packet.ts). */
export const JOBS_PER_KEYSTONE = 10;
const COINS = [40, 60, 120];
/** Coins per Town Hall level in place of a keystone, when the yard holds all it can. */
export const YARD_FULL_COINS = 200;

/** Not asked for: laid by the dozen, seasonal, or useless on their own. */
const NOT_ASKED = new Set<BuildingType>(["townhall", "road", "bridge", "wall", "levee", "drain", "aqueduct", "bathhouse", "midwinter", "gardens", "colossus", "observatory", "balloon", "bandstand", "maze", "clock", "siege", ...WORK_TYPES]);
const label = (t: BuildingType) => (t === "tradepost" ? BUILDINGS[t].name : BUILDINGS[t].name.toLowerCase());
/** "a bakery", "an iron mine". */
export const aBuilding = (t: BuildingType) => `${/^[aeio]/i.test(BUILDINGS[t].name) ? "an" : "a"} ${label(t)}`;

export const jobsOpen = (s: GameState, th: number) => !s.challenge && (goalIndex(s) >= GOALS.length || th >= JOBS_TOWNHALL);

function countOf(s: GameState, a: Analysis, j: Pick<Job, "kind" | "type" | "id" | "good">): number {
  switch (j.kind) {
    case "orders": return s.reputation ?? 0;
    case "study": return s.research?.done.length ?? 0;
    case "bridge": return s.bridges?.open.length ?? 0;
    case "law": return s.laws?.length ?? 0;
    case "store": return Math.floor(s.resources[j.good!]);
    case "new": return s.buildings.some((b) => b.type === j.type && b.level >= 1) ? 1 : 0;
    case "raise": return s.buildings.find((b) => b.id === j.id)?.level ?? 0;
    case "people": return a.residents;
    case "hall": return a.townhallLevel;
    case "levels": return metrics(s).levels;
    case "mood": return Math.floor(contentmentOf(s));
    case "favour": return s.favours?.done ?? 0;
    case "find": return foundInAll(s);
    case "mine": return s.delve?.n ?? 0;
    case "pen": return s.park?.homes.length ?? 0;
    case "fine": return fineSteps(s);
    case "work": return s.buildings.reduce((n, b) => n + (isWork(b.type) ? b.level : 0), 0);
  }
}

/** A job of this kind the town can do now, or null. */
function offer(s: GameState, a: Analysis, kind: JobKind, seq: number): Job | null {
  const th = a.townhallLevel, now = countOf(s, a, { kind: kind === "new" || kind === "raise" || kind === "store" ? "hall" : kind });
  const more = (n: number): Job => ({ kind, from: now, want: now + n });
  switch (kind) {
    case "orders": return more(3);
    case "study": return openStudies(s, th).length || studiesOf(s).length ? more(1) : null;
    case "bridge": return now < neighbourTowns(s.seed).length && s.buildings.some((b) => b.type === "tradepost" && b.level >= 1) ? more(1) : null;
    case "law": {
      const at = Math.max(s.time, nextLawAt(s));
      return LAW_IDS.some((id) => !lawBlocker(s, id, at)) ? more(1) : null;
    }
    case "hall": return th < BUILDINGS.townhall.maxLevel ? more(1) : null;
    // Only while enough levels are left to win under this Town Hall.
    case "levels": return s.buildings.reduce((n, b) => n + Math.max(0, Math.min(BUILDINGS[b.type].maxLevel, th) - b.level), 0) >= 12 ? more(5) : null;
    case "people": return s.buildings.some((b) => BUILDINGS[b.type].residents && b.type !== "townhall" && b.level < Math.min(th, BUILDINGS[b.type].maxLevel)) || suggestSpot(s, "house") ? more(Math.max(4, Math.round(now * 0.1))) : null;
    case "mood": return now < 75 ? { kind, from: now, want: Math.min(80, now + 5) } : null;
    case "favour": return s.favours ? more(2) : null;
    case "find": return s.finds ? more(4) : null;
    case "mine": return delveBlocker(s, a) ? null : more(1);
    // An animal waits, and there is a pen for it.
    case "pen": return homeless(s).length && now < pensAt(parkOf(s)?.level ?? 0) ? more(1) : null;
    // Homes that want something the town can already give them.
    case "fine": return th >= 3 && s.buildings.filter((b) => isHome(b.type) && b.level >= 1 && fineOf(b) < 2).length >= 3 ? more(3) : null;
    // The first stage of a new one, or the next stage of one that stands.
    case "work": return th >= WORKS_TOWNHALL && s.buildings.filter((b) => isWork(b.type) && b.level >= WORK_TOP).length < WORK_TYPES.length ? more(1) : null;
    case "new": {
      const own = new Set(s.buildings.map((b) => b.type));
      const types = (Object.keys(BUILDINGS) as BuildingType[]).filter((t) => !own.has(t) && !NOT_ASKED.has(t) && BUILDINGS[t].unlockAt <= th)
        .sort((p, q) => BUILDINGS[p].unlockAt - BUILDINGS[q].unlockAt);
      const type = types.slice(0, 6).find((t) => suggestSpot(s, t));
      return type ? { kind, type, from: 0, want: 1 } : null;
    }
    case "raise": {
      const can = s.buildings.filter((b) => b.level >= 1 && !b.construction && (BUILDINGS[b.type].workers || BUILDINGS[b.type].residents) && b.level < Math.min(th, BUILDINGS[b.type].maxLevel) && b.type !== "townhall");
      if (!can.length) return null;
      const low = Math.min(...can.map((b) => b.level)), pick = can.filter((b) => b.level === low);
      const b = pick[Math.floor(roll(s.seed, seq, 223) * pick.length)];
      return { kind, id: b.id, type: b.type, from: b.level, want: b.level + 1 };
    }
    case "store": {
      const net = netRates(s, a);
      const can = RESOURCES.filter((r) => r !== "coins" && net[r] > 5 && s.resources[r] + net[r] * 1.5 < a.storage * 0.95);
      const good = can[Math.floor(roll(s.seed, seq, 227) * can.length)];
      return good ? { kind, good, from: 0, want: Math.floor(s.resources[good] + net[good] * 1.5) } : null;
    }
  }
}

function pick(s: GameState, a: Analysis, slot: number, last?: JobKind): Job {
  const jobs = s.jobs!, seq = jobs.seq++;
  const busy = jobs.open.filter((j, i) => j && i !== slot).map((j) => j!.kind);
  const offers = JOB_SLOTS[slot].map((k) => offer(s, a, k, seq)).filter((j): j is Job => !!j && !busy.includes(j.kind));
  const fresh = offers.filter((j) => j.kind !== last), from = fresh.length ? fresh : offers;
  if (from.length) return from[Math.floor(roll(s.seed, seq, 211) * from.length)];
  // Nothing of this sort is left in the town: goods to put by, then the orders board, which never ends.
  return (last !== "store" && !busy.includes("store") && offer(s, a, "store", seq)) || offer(s, a, "orders", seq)!;
}

/** Keep every slot filled. Called at the end of advance(). Mutates `s`. */
export function resolveJobs(s: GameState) {
  const th = s.buildings.find((b) => b.type === "townhall")?.level ?? 0;
  if (!jobsOpen(s, th)) return;
  s.jobs ??= { open: JOB_SLOTS.map(() => null), seq: 0, done: 0 };
  let a: Analysis | null = null;
  s.jobs.open.forEach((j, i) => {
    // A building to raise that was pulled down cannot be raised.
    if (j && !(j.kind === "raise" && !s.buildings.some((b) => b.id === j.id))) return;
    s.jobs!.open[i] = pick(s, (a ??= analyze(s)), i, j?.kind);
  });
}

export const jobProgress = (s: GameState, a: Analysis, j: Job): [number, number] =>
  [Math.max(0, Math.min(j.want, countOf(s, a, j)) - j.from), j.want - j.from];
export const jobMet = (s: GameState, a: Analysis, j: Job) => countOf(s, a, j) >= j.want;
/** How many of the open jobs have a reward waiting. */
export const jobsReady = (s: GameState, a: Analysis) => (s.jobs?.open ?? []).filter((j) => j && jobMet(s, a, j)).length;

export const jobReward = (slot: number, th: number): ResourceBag => ({ coins: COINS[slot] * th, ...(slot === 1 ? { wood: 15 * th, stone: 15 * th } : {}) });

export interface JobText { icon: string; title: string; hint: string; show?: GoalShow; cost?: ResourceBag }
/** What the job says, how to do it, and where "Show me" goes. */
export function jobText(s: GameState, a: Analysis, j: Job): JobText {
  const add = j.want - j.from;
  switch (j.kind) {
    case "orders": return { icon: "📜", title: `Earn ${add} reputation`, hint: "Fill orders on the Orders board: each good an order asks for is worth 1 reputation.", show: { panel: "orders" } };
    case "study": return { icon: "📚", title: "Finish a study", hint: studiesOf(s).length ? "One is under way. It finishes by itself." : "Pick one in the Research panel. It finishes by itself, even while you are away.", show: { panel: "research" } };
    case "bridge": {
      const nb = neighbourTowns(s.seed).find((n) => !s.bridges?.open.includes(n.id));
      return { icon: "🌉", title: nb ? `Open a trade bridge to ${nb.name}` : "Open a trade bridge", hint: "Open the Trade panel and press “Build the bridge” under the town's name. Then loads go out every hour.", show: { panel: "bridges" }, cost: nb?.cost };
    }
    case "law": return { icon: "⚖️", title: "Pass a law", hint: "Pick one in the Laws panel. Laws last for good, so read both sides. One can be passed every two hours.", show: { panel: "laws" } };
    case "store": return { icon: "📦", title: `Have ${j.want.toLocaleString("en")} ${RESOURCE_META[j.good!].label.toLowerCase()} in store`, hint: `The town makes more than it uses, so it comes by itself. Another workplace, or more hands, brings it sooner.`, show: { panel: "stores" } };
    case "new": {
      const up = s.buildings.find((b) => b.type === j.type);
      return { icon: "🏗️", title: `Build ${aBuilding(j.type!)}`, hint: up ? "It is going up now." : BUILDINGS[j.type!].blurb, show: up ? { id: up.id } : { build: j.type! }, cost: up ? undefined : BUILDINGS[j.type!].cost };
    }
    case "raise": {
      const b = s.buildings.find((x) => x.id === j.id);
      return { icon: "⬆️", title: `Raise a ${label(j.type!)} to level ${j.want}`, hint: b?.construction ? "The builders are at work on it." : "“Show me” picks out the one. Press Upgrade in its panel.", show: { id: j.id! }, cost: b && !b.construction ? nextLevelCost(s, b) : undefined };
    }
    case "people": return { icon: "🏠", title: `Grow to ${j.want} residents`, hint: "Build another cottage, or raise the ones you have. Homes with food and a road fill up.", show: { build: "house" } };
    case "hall": {
      const hall = s.buildings.find((b) => b.type === "townhall");
      return { icon: "🏛️", title: `Raise the Town Hall to level ${j.want}`, hint: hall?.construction ? "The builders are at work on it." : "It unlocks new buildings and studies, and lets every other building go a level higher.", show: { select: "townhall" }, cost: hall?.construction ? undefined : upgradeCost("townhall", j.want) };
    }
    case "levels": return { icon: "🔨", title: `Raise buildings by ${add} levels in all`, hint: "Tap any building and press Upgrade. A new building counts as one level." };
    case "mood": return { icon: "😊", title: `Lift the town's mood to ${j.want}`, hint: `It is ${Math.floor(contentmentOf(s))} now. The Mood panel lists what pleases people and what does not.`, show: { panel: "mood" } };
    case "favour": return { icon: "🤝", title: `Do ${add} favours for the neighbours`, hint: "Three neighbours at a time ask for something small. They remember who helped.", show: { panel: "favours" } };
    case "mine": return { icon: "⛏️", title: "Send a party down the old mine", hint: "Three people, twelve lamps, and a way down behind the quarry. Turn back before the lamps run out.", show: { game: "mine" } };
    case "find": return { icon: "🌼", title: `Pick up ${add} finds about the town`, hint: "Flowers, finds and leaping fish turn up in the grass and by the bank. Tap one to pick it up. A new one comes every quarter of an hour.", show: { panel: "finds" } };
    case "pen": return { icon: "🦌", title: "Give a rescued animal a home", hint: "One is waiting at the animal park. Pick it in the park's panel and press “Build a home”.", show: { select: "park" } };
    case "fine": {
      const near = nearestStep(s);
      return { icon: "🌹", title: `See homes grow finer, ${add} steps in all`, hint: near ? `Homes improve by themselves when the street has what they want. This one waits for: ${WANTS[near.want].label.toLowerCase()}. ${WANTS[near.want].fix}` : "Some are at it now. Each step takes a town day.", show: near ? wantShow(s, near.b, near.want) ?? { id: near.b.id } : { select: "house" } };
    }
    case "work": {
      const site = s.buildings.find((b) => isWork(b.type) && b.level < WORK_TOP);
      return { icon: "🏛️", title: "Finish a stage of a great work", hint: site ? (site.construction ? "The masons are at work on it." : "Hand over what the stage wants in its panel. The masons do the rest.") : "Mark out a cathedral, a palace or a lighthouse: under Wonders in the Build menu. Marking one out counts.", show: site ? { id: site.id } : { build: "cathedral" } };
    }
  }
}

/** Take a finished job's reward; the next job comes at once. */
export function claimJob(state: GameState, slot: number, now: number): Result {
  const s = advance(state, now), j = s.jobs?.open[slot];
  if (!j) return { ok: false, error: "No such job" };
  const a = analyze(s);
  if (!jobMet(s, a, j)) return { ok: false, error: "Not done yet" };
  const next = structuredClone(s), jobs = next.jobs!;
  for (const [r, v] of Object.entries(jobReward(slot, a.townhallLevel)) as [Resource, number][])
    next.resources[r] = r === "coins" ? next.resources[r] + v : Math.max(next.resources[r], Math.min(a.storage, next.resources[r] + v));
  jobs.done++;
  earnBoost(next, "small");
  if (jobs.done % JOBS_PER_KEYSTONE === 0) {
    if ((next.keystones ?? 0) < KEYSTONE_MAX) next.keystones = (next.keystones ?? 0) + 1;
    else next.resources.coins += YARD_FULL_COINS * a.townhallLevel;
  }
  jobs.open[slot] = pick(next, analyze(next), slot, j.kind);
  return { ok: true, state: next };
}

/** Ask for another job instead. Nothing is lost but the progress. */
export function swapJob(state: GameState, slot: number, now: number): Result {
  const s = advance(state, now), j = s.jobs?.open[slot];
  if (!j) return { ok: false, error: "No such job" };
  const next = structuredClone(s);
  next.jobs!.open[slot] = pick(next, analyze(next), slot, j.kind);
  return { ok: true, state: next };
}
