import { REPAIR_TIME, repairCost, repairing } from "./buckets";
import { nextOrnament } from "./looks";
import { marshBlocker } from "./marsh";
import { midwinterTreeAllowed } from "./midwinter";
import { PATHS, PATH_TOWNHALL, pathCost, type TownPath } from "./paths";
import { FINE_VALUE } from "./fine";
import { deliverQuest, questsOf } from "./quests";
import { applyOption, canChoose } from "./dilemmas";
import { paceChoices, type Pace } from "./pace";
import { GOALS, goalIndex } from "./goals";
import { BARD_MS, BUILDINGS, FESTIVAL_MS, MAP_SIZE, ORDER_REFILL_MS, buildSeconds, upgradeCost, type BuildingType, type Resource, type ResourceBag } from "./config";
import { type Building, buildersOf, advance, analyze, footprint, jobsAt, type GameState } from "./sim";
import { strikePay } from "./mood";
import { PLAIN_FESTIVAL, festivalCost, openFestival, validPlan, type FestPlan } from "./festival";
import { squareKey, terrainOf, terrainAt } from "./terrain";
import { RIVER_ONLY, onBank } from "./floods";
import { bridgeBlocker, wheelSide } from "./river";
import { scenarioBan } from "./scenarios";
import { ROAD_CUT, roadCostOn } from "./roadcost";
import { TECHS, buildTechMult, researchBlocker, studiesOf, universityStudyMult, type Study, type TechId } from "./research";
import { currentGoal, goalMet } from "./goals";
import { INSPECTOR_MOOD } from "./visitors";
import { contentmentOf } from "./mood";
import { chronicle } from "./chronicle";
import { MAX_VOLUME, neighbourTowns } from "./bridges";
import { resolveHonours } from "./achievements";
import { dayOf, giftFor, nextClaim } from "./daily";
import { DAILY_BOOSTS, ORDERS_PER_GLASS, earnBoost } from "./boosts";
import { militiaCost, militiaSize } from "./raids";
import { seasonAt } from "./seasons";
import { printStudyMult, wonderStudyMult } from "./wonders";
import { isWork } from "./works";
import { stewardStudy } from "./steward";
import { landBlocker, landCost, landOf, plotOf } from "./land";
import { caravanBlocker, guardCost, marketById, marketPrice, tripTime } from "./caravans";
import { keystoneCost, packetIn } from "./packet";
import { SHIP_REPUTATION, applyCurio, settlersCost, shipBonus, shipIn } from "./ships";
import { DAY, HEROES, HERO_BUILD, HERO_STUDY, heroBlocker, heroCost, heroHere, type HeroId } from "./heroes";
import { PREPS, nextRace, prepsFor, type Prep } from "./stables";
import { COURSE_COST, COURSE_MS, TRADES, courseBlocker, courseSeats, tradeJobs, type Trade } from "./school";

/**
 * Every player action is a command: (state, args, now) -> result.
 * Commands advance the clock first, validate, and never mutate their input.
 * The same functions will run on the server to validate client actions.
 */
export type Result = { ok: true; state: GameState } | { ok: false; error: string };

export function canAfford(res: Record<Resource, number>, cost: ResourceBag) {
  return (Object.entries(cost) as [Resource, number][]).every(([r, v]) => res[r] >= v);
}

export function pay(state: GameState, cost: ResourceBag) {
  for (const [r, v] of Object.entries(cost) as [Resource, number][]) state.resources[r] -= v;
}

export function checkPlacement(state: GameState, type: BuildingType, x: number, y: number): string | null {
  const def = BUILDINGS[type];
  const terrain = terrainOf(state);
  // Not analyze(): this is asked for every tile a spot is looked for on.
  if ((state.buildings.find((b) => b.type === "townhall")?.level ?? 0) < def.unlockAt) return `Needs Town Hall level ${def.unlockAt}`;
  if (def.limit && state.buildings.filter((b) => b.type === type).length >= def.limit) return "Limit reached";
  if (type === "midwinter" && !midwinterTreeAllowed(seasonAt(state, state.time).season === "winter", state.time)) return "Only in winter (or during the Midwinter festival): the midwinter tree goes up when the snow comes";
  const barred = scenarioBan(state, type);
  if (barred) return barred;
  const own = new Set(landOf(state));
  const wet = marshBlocker(state, footprint({ type, x, y }));
  if (wet) return wet;
  for (const [tx, ty] of footprint({ type, x, y })) {
    if (tx < 0 || ty < 0 || tx >= MAP_SIZE || ty >= MAP_SIZE) return "Out of bounds";
    const t = terrainAt(terrain, tx, ty);
    if (type === "bridge") {
      const why = bridgeBlocker(state, tx, ty);
      if (why) return why;
    } else if (t !== "grass" && !(type === "road" && ROAD_CUT[t!])) return t === "water" && type === "road" ? "Roads need a bridge to cross water" : `Blocked by ${t}`;
    if (state.ground?.jobs.some((j) => j.n === squareKey(tx, ty))) return "The labourers are at work there";
    if (!own.has(plotOf(tx, ty))) return "Outside your land: buy that plot first";
    if (state.buildings.some((b) => tx >= b.x && ty >= b.y && tx < b.x + BUILDINGS[b.type].size && ty < b.y + BUILDINGS[b.type].size)) return "Tile occupied";
  }
  if (def.onWater && !onBank(state, { id: 0, type, level: 1, x, y })) return RIVER_ONLY.includes(type) ? "Must be built on the river, where ships can reach it" : "Must be built on the riverbank";
  if (type === "watermill" && !wheelSide(terrain, x, y)) return "The river must run past its front left or right side, to turn the wheel";
  return null;
}

/** While the town is still being shown the ropes, nobody waits: new buildings and second levels take this long at most. */
export const LESSON_SECONDS = 5;
const inLessons = (s: GameState, level: number) => level <= 2 && !s.challenge && goalIndex(s) < GOALS.length && s.buildings.some((b) => b.type === "townhall" && b.level <= 2);
/** Seconds a level takes to build now: a giant on the crew speeds it up. */
export const buildTime = (s: GameState, type: BuildingType, level: number) => {
  const secs = Math.round(buildSeconds(type, level) * buildTechMult(s) * (heroHere(s, "barbarian") ? HERO_BUILD : 1));
  return inLessons(s, level) ? Math.min(LESSON_SECONDS, secs) : secs;
};

/** What a new building costs on this ground: roads are dearer through forest and rock. */
export const placeCost = (s: GameState, type: BuildingType, x: number, y: number) => (type === "road" ? roadCostOn(terrainAt(terrainOf(s), x, y)) : upgradeCost(type, 1));

/** Pay for a building and mark out its ground. Changes `s`: the caller has checked everything. */
export function breakGround(s: GameState, type: BuildingType, x: number, y: number, now: number) {
  const secs = buildTime(s, type, 1), staff = BUILDINGS[type].workers ? { workers: 0 } : {}, id = s.nextId++;
  pay(s, placeCost(s, type, x, y));
  s.buildings.push(secs > 0 ? { id, type, level: 0, x, y, ...staff, construction: { toLevel: 1, startedAt: now, endsAt: now + secs * 1000 } } : { id, type, level: 1, x, y, ...staff });
  // Won in the saleroom or fresh off the river boat: the next ornament is that (looks.ts).
  const own = type === "ornament" ? nextOrnament(s) : null;
  if (own) { s.buildings.at(-1)!.form = own.id; if (s.sale?.fresh) delete s.sale.fresh; else delete s.upriver!.fresh; }
}

export function place(state: GameState, type: BuildingType, x: number, y: number, now: number): Result {
  const s = advance(state, now);
  const err = checkPlacement(s, type, x, y);
  if (err) return { ok: false, error: err };
  if (!canAfford(s.resources, placeCost(s, type, x, y))) return { ok: false, error: "Not enough resources" };
  if (buildTime(s, type, 1) > 0 && analyze(s).buildersBusy >= buildersOf(s)) return { ok: false, error: "All builders are busy" };
  const next = structuredClone(s);
  breakGround(next, type, x, y, now);
  return { ok: true, state: next };
}

/** What the next level costs here, with a keystone or without. */
export function nextLevelCost(state: GameState, b: Building, keystone = false) {
  const cost = pathCost(state, upgradeCost(b.type, b.level + 1));
  if (repairing(b)) return repairCost(cost);
  return keystone ? keystoneCost(cost) : cost;
}

/** How long it takes, in seconds. */
export const nextLevelTime = (s: GameState, b: Building) => Math.round(buildTime(s, b.type, b.level + 1) * (repairing(b) ? REPAIR_TIME : 1));

export function upgradeBlocker(state: GameState, id: number, keystone = false): string | null {
  const b = state.buildings.find((x) => x.id === id);
  if (!b) return "No such building";
  const def = BUILDINGS[b.type];
  if (isWork(b.type)) return "Raised in stages: hand over what it wants";
  if (b.construction) return "Already under construction";
  if (b.fire) return "Wait until the fire is out";
  if (b.flood) return "Wait until the water goes down";
  if (b.level >= def.maxLevel) return "Max level";
  if (keystone && repairing(b)) return "A repair needs no keystone";
  if (keystone && !state.keystones) return "No keystone in the yard";
  const th = state.buildings.find((x) => x.type === "townhall")!;
  if (b.type !== "townhall" && b.level >= th.level) return `Town Hall must reach level ${b.level + 1}`;
  if (!canAfford(state.resources, nextLevelCost(state, b, keystone))) return "Not enough resources";
  if (analyze(state).buildersBusy >= buildersOf(state)) return "All builders are busy";
  return null;
}

export function upgrade(state: GameState, id: number, now: number, keystone = false): Result {
  const s = advance(state, now);
  const err = upgradeBlocker(s, id, keystone);
  if (err) return { ok: false, error: err };
  const next = structuredClone(s);
  const b = next.buildings.find((x) => x.id === id)!;
  pay(next, nextLevelCost(next, b, keystone));
  if (keystone) next.keystones = next.keystones! - 1;
  b.construction = { toLevel: b.level + 1, startedAt: now, endsAt: now + nextLevelTime(s, b) * 1000 };
  return { ok: true, state: next };
}

/** Upgrade with a keystone, which is used up. */
export const upgradeWithKeystone = (state: GameState, id: number, now: number) => upgrade(state, id, now, true);

export function demolish(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  const b = s.buildings.find((x) => x.id === id);
  if (!b) return { ok: false, error: "No such building" };
  if (b.type === "townhall") return { ok: false, error: "The Town Hall cannot be demolished" };
  const next = structuredClone(s);
  next.buildings = next.buildings.filter((x) => x.id !== id);
  return { ok: true, state: next };
}

/** Move an existing building (free) — rearranging should never be a chore. */
export function move(state: GameState, id: number, x: number, y: number, now: number): Result {
  const s = advance(state, now);
  const b = s.buildings.find((v) => v.id === id);
  if (!b) return { ok: false, error: "No such building" };
  const without = { ...s, land: landOf(s), buildings: s.buildings.filter((v) => v.id !== id) };
  const err = checkPlacement(without, b.type, x, y);
  if (err) return { ok: false, error: err };
  const next = structuredClone(s);
  const nb = next.buildings.find((v) => v.id === id)!;
  nb.x = x;
  nb.y = y;
  return { ok: true, state: next };
}

/** Set how many residents work at a building. Freed workers become idle. */
export function assignWorkers(state: GameState, id: number, count: number, now: number): Result {
  const s = advance(state, now);
  const b = s.buildings.find((v) => v.id === id);
  if (!b) return { ok: false, error: "No such building" };
  if (!BUILDINGS[b.type].workers) return { ok: false, error: "Nobody works here" };
  if (!Number.isInteger(count) || count < 0) return { ok: false, error: "Invalid worker count" };
  const jobs = jobsAt(b.type, b.level);
  // Sending people home always works, even from a place with more of them than jobs.
  if (count < (b.workers ?? 0)) count = Math.min(count, jobs);
  if (count > jobs) return { ok: false, error: `Only ${jobs} jobs here` };
  const extra = count - (b.workers ?? 0);
  if (extra > analyze(s).idle) return { ok: false, error: "No idle residents: build cottages" };
  const next = structuredClone(s);
  next.buildings.find((v) => v.id === id)!.workers = count;
  return { ok: true, state: next };
}

/** Put a workplace on the night shift, or back to days only. */
export function setShift(state: GameState, id: number, on: boolean, now: number): Result {
  const s = advance(state, now);
  const b = s.buildings.find((v) => v.id === id);
  if (!b) return { ok: false, error: "No such building" };
  const def = BUILDINGS[b.type];
  if (!def.workers || !def.produces) return { ok: false, error: "Only workshops and fields can work at night" };
  if (!!b.nightShift === on) return { ok: false, error: on ? "Already on the night shift" : "Already working days only" };
  const next = structuredClone(s);
  const nb = next.buildings.find((v) => v.id === id)!;
  if (on) nb.nightShift = true;
  else delete nb.nightShift;
  return { ok: true, state: next };
}

/** Longest a town name may be. */
export const NAME_MAX = 24;
/** Why a town name will not do, or null. Letters (any language), digits, spaces and ' - . only. */
export function nameProblem(name: string): string | null {
  const n = name.trim().replace(/\s+/g, " ");
  if (n.length < 2) return "A name needs at least 2 letters";
  if (n.length > NAME_MAX) return `At most ${NAME_MAX} letters`;
  if (!/^[\p{L}\p{N}][\p{L}\p{N} '\-.]*$/u.test(n)) return "Letters, numbers, spaces and ' - . only";
  return null;
}

/** Name (or rename) the town. */
export function renameTown(state: GameState, name: string, now: number): Result {
  const problem = nameProblem(name);
  if (problem) return { ok: false, error: problem };
  const next = structuredClone(advance(state, now));
  const n = name.trim().replace(/\s+/g, " ");
  if (next.name === n) return { ok: false, error: "That is already its name" };
  const before = next.name;
  next.name = n;
  chronicle(next, now, before ? `The town of ${before} took a new name: ${n}.` : `The townsfolk named their town ${n}.`);
  return { ok: true, state: next };
}

/** Choose the town's path, once, from Town Hall 5 (paths.ts). */
export function choosePath(state: GameState, path: TownPath, now: number): Result {
  const s = advance(state, now);
  if (s.path) return { ok: false, error: "The town has already chosen its path" };
  if (!PATHS[path]) return { ok: false, error: "No such path" };
  if (analyze(s).townhallLevel < PATH_TOWNHALL) return { ok: false, error: `Needs Town Hall level ${PATH_TOWNHALL}` };
  const next = structuredClone(s);
  next.path = path;
  chronicle(next, now, `The town took the ${PATHS[path].name}.`);
  return { ok: true, state: next };
}

/** Sell all fine goods to the city merchants, FINE_VALUE coins each (fine.ts). */
export function sellFine(state: GameState, now: number): Result {
  const s = advance(state, now);
  const n = Math.floor(s.resources.fine);
  if (n < 1) return { ok: false, error: "No fine goods to sell" };
  const next = structuredClone(s);
  next.resources.fine -= n;
  next.resources.coins += n * FINE_VALUE;
  return { ok: true, state: next };
}

/** Deliver the goods a neighbour asked for (quests.ts). */
export function fulfilQuest(state: GameState, townId: number, now: number): Result {
  const s = advance(state, now);
  const q = questsOf(s, analyze(s).townhallLevel).find((x) => x.town.id === townId);
  if (!q) return { ok: false, error: "No request from that town" };
  if (s.resources[q.good] < q.amount) return { ok: false, error: "Not enough goods" };
  const next = structuredClone(s);
  deliverQuest(next, q, now);
  earnBoost(next, "silver");
  chronicle(next, now, `The town delivered ${q.amount} ${q.good} to ${q.town.name}.`);
  return { ok: true, state: next };
}

/** Answer the waiting dilemma with option `index` (see dilemmas.ts). */
export function answerDilemma(state: GameState, index: number, now: number): Result {
  const s = advance(state, now);
  const d = s.dilemma;
  if (!d) return { ok: false, error: "Nothing to answer" };
  const o = d.options[index];
  if (!o) return { ok: false, error: "No such choice" };
  if (!canChoose(s, o)) return { ok: false, error: "Not enough goods for that" };
  const next = structuredClone(s);
  const line = applyOption(next, d, index, now, analyze(next).storage);
  chronicle(next, now, line);
  return { ok: true, state: next };
}

/** Set a workshop's pace (null: steady). See pace.ts. */
export function setPace(state: GameState, id: number, pace: Pace | null, now: number): Result {
  const s = advance(state, now);
  const b = s.buildings.find((v) => v.id === id);
  if (!b) return { ok: false, error: "No such building" };
  if (pace && !paceChoices(b).includes(pace)) return { ok: false, error: pace === "careful" ? "Only workshops with inputs can work carefully" : "Only workshops and fields can be rushed" };
  if ((b.pace ?? null) === pace) return { ok: false, error: "Already working at that pace" };
  const next = structuredClone(s);
  const nb = next.buildings.find((v) => v.id === id)!;
  if (pace) nb.pace = pace;
  else delete nb.pace;
  return { ok: true, state: next };
}

/** Deliver the order in a board slot: pay its goods, collect coins and reputation. */
export function fulfilOrder(state: GameState, slot: number, now: number): Result {
  const s = advance(state, now);
  const o = s.orders?.[slot]?.order;
  if (!o) return { ok: false, error: "No order here" };
  if (!canAfford(s.resources, o.wants)) return { ok: false, error: "Not enough goods for this order" };
  const next = structuredClone(s);
  pay(next, o.wants);
  next.resources.coins += o.coins;
  next.reputation = (next.reputation ?? 0) + o.reputation;
  next.orders![slot] = { readyAt: now + ORDER_REFILL_MS };
  next.filled = (next.filled ?? 0) + 1;
  if (next.filled % ORDERS_PER_GLASS === 0) earnBoost(next, "silver");
  return { ok: true, state: next };
}

/** Deliver the harvest fair: its goods for coins, reputation and a free festival. */
export function deliverFair(state: GameState, now: number): Result {
  const s = advance(state, now);
  const o = s.fair?.order;
  if (!o) return { ok: false, error: "There is no fair on" };
  if (!canAfford(s.resources, o.wants)) return { ok: false, error: "Not enough goods for the fair" };
  const next = structuredClone(s);
  pay(next, o.wants);
  next.resources.coins += o.coins;
  next.reputation = (next.reputation ?? 0) + o.reputation;
  next.festivalUntil = Math.max(next.festivalUntil ?? 0, now) + FESTIVAL_MS;
  next.fair = { year: next.fair!.year, delivered: true };
  chronicle(next, now, "The town brought its harvest to the autumn fair.");
  return { ok: true, state: next };
}

/** Turn an order down. The slot gets a new one after the usual wait. */
export function declineOrder(state: GameState, slot: number, now: number): Result {
  const s = advance(state, now);
  if (!s.orders?.[slot]?.order) return { ok: false, error: "No order here" };
  const next = structuredClone(s);
  next.orders![slot] = { readyAt: now + ORDER_REFILL_MS };
  return { ok: true, state: next };
}

/** Pay a striking crew to go back to work now. The town's grievance starts over. */
export function settleStrike(state: GameState, id: number, now: number): Result {
  const s = advance(state, now);
  const b = s.buildings.find((v) => v.id === id);
  if (!b?.strike) return { ok: false, error: "No strike here" };
  const cost = { coins: strikePay(analyze(s), b) };
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough coins to pay the strikers" };
  const next = structuredClone(s);
  pay(next, cost);
  delete next.buildings.find((v) => v.id === id)!.strike;
  next.grievance = 0;
  return { ok: true, state: next };
}

/** Hold the festival you planned: its goods for two hours of better mood, and guests. One at a time. */
export function holdFestival(state: GameState, now: number, plan: FestPlan = PLAIN_FESTIVAL): Result {
  if (!validPlan(plan)) return { ok: false, error: "Choose the food, the music and the games" };
  const s = advance(state, now);
  if ((s.festivalUntil ?? 0) > now) return { ok: false, error: "A festival is already on" };
  const a = analyze(s), cost = festivalCost(a, plan);
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough goods for this festival" };
  const next = structuredClone(s);
  pay(next, cost);
  openFestival(next, a, plan, now);
  return { ok: true, state: next };
}

/** How long a study takes this town now, in ms. */
export const studyTime = (s: GameState, id: TechId) =>
  Math.round(TECHS[id].minutes * 60_000 * wonderStudyMult(s) * printStudyMult(s) * universityStudyMult(s) * stewardStudy(s) * (heroHere(s, "mage", s.time) ? HERO_STUDY : 1));

/** Begin a study at the Town Hall: pays its cost now; it finishes on its own. */
export function startResearch(state: GameState, id: TechId, now: number): Result {
  const s = advance(state, now);
  const err = researchBlocker(s, id, analyze(s).townhallLevel);
  if (err) return { ok: false, error: err };
  const t = TECHS[id];
  if (!canAfford(s.resources, t.cost)) return { ok: false, error: "Not enough resources" };
  const next = structuredClone(s);
  pay(next, t.cost);
  const study: Study = { id, startedAt: now, endsAt: now + studyTime(s, id) };
  const r = next.research;
  next.research = { done: r?.done ?? [], current: r?.current ?? study, ...(r?.current ? { second: study } : {}) };
  return { ok: true, state: next };
}

/** Stop a study under way (the Town Hall's, unless told which). Half its cost comes back; storage limits still apply. */
export function cancelResearch(state: GameState, now: number, id?: TechId): Result {
  const s = advance(state, now);
  const c = studiesOf(s).find((x) => !id || x.id === id);
  if (!c) return { ok: false, error: "Nothing is being studied" };
  const next = structuredClone(s);
  const cap = analyze(next).storage;
  for (const [r, v] of Object.entries(TECHS[c.id].cost) as [Resource, number][]) {
    const back = Math.floor(v / 2);
    next.resources[r] = r === "coins" ? next.resources[r] + back : Math.max(next.resources[r], Math.min(cap, next.resources[r] + back));
  }
  const [left] = studiesOf(s).filter((x) => x !== c);
  next.research = { done: next.research!.done, ...(left ? { current: left } : {}) };
  return { ok: true, state: next };
}

/** Begin a course at the school: pays now; the residents are skilled when it ends. */
export function startCourse(state: GameState, trade: Trade, now: number): Result {
  const s = advance(state, now);
  if (!Object.hasOwn(TRADES, trade)) return { ok: false, error: "No such trade" };
  const err = courseBlocker(s, trade);
  if (err) return { ok: false, error: err };
  if (!canAfford(s.resources, COURSE_COST)) return { ok: false, error: "Not enough resources" };
  const next = structuredClone(s);
  pay(next, COURSE_COST);
  // Never train more than the trade has jobs for.
  const seats = Math.min(courseSeats(next), tradeJobs(next, trade) - (next.school?.skilled[trade] ?? 0));
  next.school = { skilled: next.school?.skilled ?? {}, course: { trade, seats, startedAt: now, endsAt: now + COURSE_MS } };
  return { ok: true, state: next };
}

/** Stop the course under way. Half its cost comes back. */
export function cancelCourse(state: GameState, now: number): Result {
  const s = advance(state, now);
  if (!s.school?.course) return { ok: false, error: "No course is under way" };
  const next = structuredClone(s);
  const cap = analyze(next).storage;
  for (const [r, v] of Object.entries(COURSE_COST) as [Resource, number][]) {
    const back = Math.floor(v / 2);
    next.resources[r] = r === "coins" ? next.resources[r] + back : Math.max(next.resources[r], Math.min(cap, next.resources[r] + back));
  }
  next.school = { skilled: next.school!.skilled };
  return { ok: true, state: next };
}

/** Call out the militia against the bandits on their way: costs bread, adds defenders. */
export function callMilitia(state: GameState, now: number): Result {
  const s = advance(state, now);
  if (!s.raid) return { ok: false, error: "No bandits are coming" };
  if (s.raid.militia) return { ok: false, error: "The militia is already out" };
  const a = analyze(s);
  const size = militiaSize(a);
  if (size < 1) return { ok: false, error: "Not enough residents for a militia" };
  const cost = militiaCost(a);
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough bread to feed the militia" };
  const next = structuredClone(s);
  pay(next, cost);
  next.raid = { ...s.raid, militia: size };
  return { ok: true, state: next };
}

/** Claim today's gift. Consecutive days build the streak; storage limits apply to goods. */
export function claimDaily(state: GameState, now: number): Result {
  const s = advance(state, now);
  const c = nextClaim(s, now);
  if (!c.available) return { ok: false, error: "Today's gift is already claimed" };
  const a = analyze(s);
  const g = giftFor(c.index, a.townhallLevel);
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(g.bag) as [Resource, number][])
    next.resources[r] = r === "coins" ? next.resources[r] + v : Math.max(next.resources[r], Math.min(a.storage, next.resources[r] + v));
  if (g.reputation) next.reputation = (next.reputation ?? 0) + g.reputation;
  next.daily = { streak: c.streak, last: dayOf(now, s) };
  earnBoost(next, DAILY_BOOSTS[c.index]);
  if (c.index === 6) chronicle(next, now, `A seventh day in a row: the crown's weekly gift arrived (a streak of ${c.streak} days).`);
  resolveHonours(next, analyze(next), now);
  return { ok: true, state: next };
}

/** Claim the reward for the current guided goal and move on to the next. */
export function claimGoal(state: GameState, now: number): Result {
  const s = advance(state, now);
  const g = currentGoal(s);
  if (!g) return { ok: false, error: "Every goal is done" };
  const a = analyze(s);
  if (!goalMet(s, a)) return { ok: false, error: "Not done yet" };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(g.reward) as [Resource, number][])
    next.resources[r] = r === "coins" ? next.resources[r] + v : Math.max(next.resources[r], Math.min(a.storage, next.resources[r] + v));
  next.goal = (next.goal ?? 0) + 1;
  return { ok: true, state: next };
}

/** Take up the visitor's offer: buy, listen, impress, hunt or feed. */
export function acceptVisitor(state: GameState, now: number): Result {
  const s = advance(state, now);
  const v = s.visitor;
  if (!v || now >= v.leavesAt) return { ok: false, error: "Nobody is visiting" };
  if (v.wants && !canAfford(s.resources, v.wants)) return { ok: false, error: "Not enough resources" };
  if (v.kind === "inspector" && contentmentOf(s) < INSPECTOR_MOOD) return { ok: false, error: `The town is too gloomy to impress the inspector (mood ${INSPECTOR_MOOD} needed)` };
  const cap = analyze(s).storage;
  if (v.kind === "merchant" && Object.keys(v.gives ?? {}).every((r) => s.resources[r as Resource] >= cap - 0.5)) return { ok: false, error: "No room in storage for the goods" };
  const next = structuredClone(s);
  if (v.wants) pay(next, v.wants);
  for (const [r, n] of Object.entries(v.gives ?? {}) as [Resource, number][])
    next.resources[r] = r === "coins" ? next.resources[r] + n : Math.max(next.resources[r], Math.min(cap, next.resources[r] + n));
  if (v.kind === "bard") next.festivalUntil = Math.max(next.festivalUntil ?? 0, now) + BARD_MS;
  if (v.kind === "inspector" || v.kind === "pilgrims") next.reputation = (next.reputation ?? 0) + 2;
  const story: Record<typeof v.kind, string> = {
    merchant: "A travelling merchant sold the town rare goods.",
    bard: "A wandering bard played in the square, and the town danced.",
    inspector: "The royal inspector found the town content, and left a purse.",
    wolves: "Hunters drove the wolves from the forest edge.",
    pilgrims: "The town fed a band of hungry pilgrims.",
  };
  chronicle(next, now, story[v.kind]);
  delete next.visitor;
  return { ok: true, state: next };
}

/** Send the visitor on their way (wolves cannot be sent away, only hunted). */
export function dismissVisitor(state: GameState, now: number): Result {
  const s = advance(state, now);
  if (!s.visitor) return { ok: false, error: "Nobody is visiting" };
  if (s.visitor.kind === "wolves") return { ok: false, error: "Wolves do not leave when asked" };
  const next = structuredClone(s);
  delete next.visitor;
  return { ok: true, state: next };
}

/** Pay for a bridge to a neighbouring town. Needs a finished Trading Post. */
export function buildBridge(state: GameState, neighbourId: number, now: number): Result {
  const s = advance(state, now);
  const nb = neighbourTowns(s.seed).find((n) => n.id === neighbourId);
  if (!nb) return { ok: false, error: "No such town" };
  if (!s.buildings.some((b) => b.type === "tradepost" && b.level >= 1)) return { ok: false, error: "Build a Trading Post first" };
  if (s.bridges?.open.includes(nb.id)) return { ok: false, error: "The bridge is already built" };
  if (!canAfford(s.resources, nb.cost)) return { ok: false, error: "Not enough resources" };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(nb.cost) as [Resource, number][]) next.resources[r] -= v;
  next.bridges = { open: [...(s.bridges?.open ?? []), nb.id], volume: { ...(s.bridges?.volume ?? {}), [nb.id]: 1 } };
  chronicle(next, now, `A bridge was built to ${nb.name}, ${nb.blurb}.`);
  return { ok: true, state: next };
}

/** Set how many loads a trade route carries each hour (0 closes it). */
export function setRoute(state: GameState, neighbourId: number, volume: number, now: number): Result {
  const s = advance(state, now);
  if (!s.bridges?.open.includes(neighbourId)) return { ok: false, error: "There is no bridge to that town" };
  if (!Number.isInteger(volume) || volume < 0 || volume > MAX_VOLUME) return { ok: false, error: `Between 0 and ${MAX_VOLUME} loads` };
  const next = structuredClone(s);
  next.bridges = { open: [...s.bridges.open], volume: { ...s.bridges.volume, [neighbourId]: volume } };
  return { ok: true, state: next };
}

/** Send a caravan of one good to a distant market, at today's price, optionally with hired guards. */
/** Buy one of the ship's lots (0, 1), or its curiosity (2). */
export function buyFromShip(state: GameState, i: number, now: number): Result {
  const s = advance(state, now), ship = shipIn(s, now);
  if (!ship) return { ok: false, error: "No ship is in the harbour" };
  const lot = i === 2 ? null : ship.sells[i];
  if (i !== 2 && !lot) return { ok: false, error: "The ship has no such thing" };
  if ((lot ?? ship.curio).done) return { ok: false, error: "Already bought" };
  const cost = { coins: (lot ?? ship.curio).coins };
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough coins" };
  if (lot && s.resources[lot.good] + lot.amount > analyze(s).storage) return { ok: false, error: "The stores have no room for it" };
  const next = structuredClone(s);
  pay(next, cost);
  if (lot) {
    next.resources[lot.good] += lot.amount;
    next.ship!.sells[i].done = true;
  } else {
    next.ship!.curio.done = true;
    applyCurio(next, ship.curio.id, now);
  }
  return { ok: true, state: next };
}

/** Load one line of the ship's order: it pays at once, and the last one brings the bonus. */
export function loadShip(state: GameState, i: number, now: number): Result {
  const s = advance(state, now), ship = shipIn(s, now), lot = ship?.wants[i];
  if (!ship || !lot) return { ok: false, error: ship ? "The ship wants no such thing" : "No ship is in the harbour" };
  if (lot.done) return { ok: false, error: "Already aboard" };
  if (!canAfford(s.resources, { [lot.good]: lot.amount })) return { ok: false, error: "Not enough goods" };
  const next = structuredClone(s);
  pay(next, { [lot.good]: lot.amount });
  next.resources.coins += lot.coins;
  next.ship!.wants[i].done = true;
  if (next.ship!.wants.every((l) => l.done)) {
    next.resources.coins += shipBonus(ship);
    next.reputation = (next.reputation ?? 0) + SHIP_REPUTATION;
    chronicle(next, now, `${ship.name} took on its whole cargo at the harbour.`);
  }
  return { ok: true, state: next };
}

/** Fill one of the packet barge's crates. */
export function loadCrate(state: GameState, i: number, now: number): Result {
  const s = advance(state, now), crate = packetIn(s, now)?.crates[i];
  if (!crate) return { ok: false, error: "The barge is not at the landing" };
  if (crate.full) return { ok: false, error: "That crate is full" };
  if (s.resources[crate.good] < crate.amount) return { ok: false, error: "Not enough goods in store" };
  const next = structuredClone(s);
  next.resources[crate.good] -= crate.amount;
  next.packet!.crates[i].full = true;
  return { ok: true, state: next };
}

/** Give the ship's settlers a home by the quay. */
export function welcomeSettlers(state: GameState, now: number): Result {
  const s = advance(state, now), ship = shipIn(s, now);
  if (!ship) return { ok: false, error: "No ship is in the harbour" };
  if (!ship.settlers) return { ok: false, error: "Nobody aboard is looking for a home" };
  const cost = settlersCost(ship.settlers);
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough bread or coins" };
  const next = structuredClone(s);
  pay(next, cost);
  next.settlers = (next.settlers ?? 0) + ship.settlers;
  next.ship!.settlers = 0;
  chronicle(next, now, `${ship.settlers} settlers from ${ship.port} made their home by the harbour.`);
  return { ok: true, state: next };
}

/** Take a hero from the tavern into the town's service. */
export function hireHero(state: GameState, id: HeroId, days: number, now: number): Result {
  const s = advance(state, now), a = analyze(s);
  const why = heroBlocker(s, a, id, days, now);
  if (why) return { ok: false, error: why };
  const next = structuredClone(s);
  pay(next, heroCost(id, days, a.townhallLevel));
  next.heroes = [...(next.heroes ?? []), { id, until: now + days * DAY }];
  chronicle(next, now, `${HEROES[id].name}, ${HEROES[id].title}, entered the town's service.`);
  return { ok: true, state: next };
}

/** Ready the town's horse for the next midsummer race. */
export function prepareRace(state: GameState, prep: Prep, now: number): Result {
  const s = advance(state, now);
  if (!Object.hasOwn(PREPS, prep)) return { ok: false, error: "There is no such preparation" };
  if (analyze(s).horses <= 0) return { ok: false, error: "Working stables with grain are needed first" };
  const { year } = nextRace(s, now), done = prepsFor(s, year);
  if (done.includes(prep)) return { ok: false, error: "That is done already" };
  if (!canAfford(s.resources, PREPS[prep].cost)) return { ok: false, error: "Not enough resources" };
  const next = structuredClone(s);
  for (const [r, v] of Object.entries(PREPS[prep].cost) as [Resource, number][]) next.resources[r] -= v;
  next.racing = { runs: 0, wins: 0, ...s.racing, year, preps: [...done, prep] };
  return { ok: true, state: next };
}

export function sendCaravan(state: GameState, marketId: number, good: Resource, amount: number, guarded: boolean, now: number): Result {
  const s = advance(state, now);
  const a = analyze(s);
  const m = marketById(marketId);
  const why = caravanBlocker(s, a, m, good, amount);
  if (why) return { ok: false, error: why };
  const coins = Math.round(marketPrice(s, m!, good, now) * amount);
  const guards = guarded && !heroHere(s, "rogue") ? guardCost(coins) : 0;
  if (s.resources.coins < guards) return { ok: false, error: "Not enough coins to hire guards" };
  const next = structuredClone(s);
  next.resources[good] -= amount;
  next.resources.coins -= guards;
  const id = (s.caravanSeq ?? 0) + 1;
  next.caravanSeq = id;
  next.caravans = [...(s.caravans ?? []), { id, market: m!.id, good, amount, coins, departs: now, returns: now + tripTime(m!, a.horses), guarded: guarded || heroHere(s, "rogue") }];
  chronicle(next, now, `A caravan left for ${m!.name} with ${amount.toLocaleString("en")} ${good}${guarded ? ", under guard" : ""}.`);
  return { ok: true, state: next };
}


/** Buy a plot of land next to the town's own. */
export function buyLand(state: GameState, plot: number, now: number): Result {
  const s = advance(state, now);
  const a = analyze(s);
  const why = landBlocker(s, a.townhallLevel, plot);
  if (why) return { ok: false, error: why };
  const cost = landCost(s);
  if (!canAfford(s.resources, cost)) return { ok: false, error: "Not enough resources" };
  const next = structuredClone(s);
  pay(next, cost);
  next.land = [...landOf(s), plot].sort((x, y) => x - y);
  chronicle(next, now, "The town bought a new plot of land.");
  return { ok: true, state: next };
}
