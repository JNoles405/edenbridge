// Server-authoritative play (docs/SERVER_PLAN.md, phase 2): the client sends a
// command by name with its arguments, and the server runs the same rule code
// with its own clock. Every argument is checked here before it reaches the
// rules, because it arrives from the network.

import {
  BUILDINGS, TECHS, acceptVisitor, assignWorkers, buildBridge, cancelResearch, claimGoal, declineOrder, deliverFair,
  VALE_TAXES, answerVale, taxVale, guardVale, recallVale, type ValeTax, HUNT_PLANS, setHunt, type HuntPlan, answerAsk, pave, MERCHANT_GOODS, buyMaterials, type MerchantGood, COLONY_TRADES, foundColony, growColony, supplyColony, retrainColony, type ColonyTrade, ENGINES, makeEngine, strengthenWalls, toggleGate, STOCK, tradeStock, PLAYS, putOn, type Engine, type Stock, type PlayId,
  TACTICS, TROOPS, dismissTroops, escortCaravan, marchOnCamp, marchOnPlace, setTactic, trainTroops, type Tactic, type Troop,
  answerEnvoy, accuse, searchTown, prepareSiege, meetLord, endLord, SIEGE_PREPS, type SiegePrep, FEST, FEST_PARTS, type FestFood, type FestGame, type FestMusic, demolish, dismissVisitor, fulfilOrder, startCourse, cancelCourse, claimDaily, callMilitia, sendCaravan, prepareRace, explorePlace, growOutpost, OUTPOSTS, type OutpostKind, buildBoat, sendBoat, buyFromShip, loadShip, welcomeSettlers, hireHero, HEROES, type HeroId, PREPS, type Prep, buyLand, RESOURCES, type Resource, TRADES, type Trade, holdFestival, move, place, setRoute, setShift, setPace, type Pace, answerDilemma, fulfilQuest, sellFine, choosePath, renameTown, foundDaughterTown, helpFolk, FOLK, type FolkId, startExpedition, returnExpedition, EXPEDITIONS, type ExpeditionKind, CHALLENGES, claimWeekly, type Metric, LAWS, passLaw, type LawId, specialise, SEATS, SKILLS, appoint, type Seat, type Councillor, scout, attackCamp, signAlliance, declareRivalry, holdContest, makePeace, type TownPath, settleStrike, startResearch, upgrade,
  loadCrate, upgradeWithKeystone, claimJob, swapJob, doFavour, refuseFavour, pickFind, buildPen, giveToWork, ANIMALS, type AnimalId, completeStage, chooseEnding,
  type BuildingType, type GameState, type Result, type TechId,
} from "../game";

type Arg = "animal" | "good" | "levy" | "hunt" | "material" | "craft" | "engine" | "stock" | "play" | "troop" | "tactic" | "int" | "building" | "tech" | "bool" | "trade" | "resource" | "pace" | "path" | "name" | "folk" | "expedition" | "weekly" | "law" | "spec" | "seat" | "councillor" | "prep" | "hero" | "outpost" | "fest" | "siege";
interface Spec {
  args: Arg[];
  run: (s: GameState, a: never[], now: number) => Result;
}

const isInt = (v: unknown) => Number.isInteger(v) && Math.abs(v as number) < 1e6;
const check: Record<Arg, (v: unknown) => boolean> = {
  levy: (v) => typeof v === "string" && Object.hasOwn(VALE_TAXES, v),
  hunt: (v) => typeof v === "string" && Object.hasOwn(HUNT_PLANS, v),
  material: (v) => typeof v === "string" && Object.hasOwn(MERCHANT_GOODS, v),
  craft: (v) => typeof v === "string" && Object.hasOwn(COLONY_TRADES, v),
  engine: (v) => typeof v === "string" && Object.hasOwn(ENGINES, v),
  stock: (v) => typeof v === "string" && Object.hasOwn(STOCK, v),
  play: (v) => typeof v === "string" && Object.hasOwn(PLAYS, v),
  troop: (v) => TROOPS.includes(v as Troop),
  tactic: (v) => TACTICS.includes(v as Tactic),
  int: isInt,
  building: (v) => typeof v === "string" && Object.hasOwn(BUILDINGS, v),
  tech: (v) => typeof v === "string" && Object.hasOwn(TECHS, v),
  bool: (v) => typeof v === "boolean",
  trade: (v) => typeof v === "string" && Object.hasOwn(TRADES, v),
  animal: (v) => typeof v === "string" && Object.hasOwn(ANIMALS, v),
  good: (v) => typeof v === "string" && (RESOURCES as readonly string[]).includes(v),
  resource: (v) => typeof v === "string" && (RESOURCES as readonly string[]).includes(v) && v !== "coins",
  pace: (v) => v === null || v === "rush" || v === "careful",
  path: (v) => v === "trade" || v === "craft" || v === "faith",
  name: (v) => typeof v === "string" && v.length <= 64,
  expedition: (v) => typeof v === "string" && Object.hasOwn(EXPEDITIONS, v),
  weekly: (v) => typeof v === "string" && Object.hasOwn(CHALLENGES, v),
  law: (v) => typeof v === "string" && Object.hasOwn(LAWS, v),
  seat: (v) => typeof v === "string" && Object.hasOwn(SEATS, v),
  councillor: (v) => v === null || (typeof v === "string" && Object.hasOwn(SKILLS, v)),
  spec: (v) => typeof v === "string" && v.length <= 24 && /^[a-z]+$/.test(v),
  prep: (v) => typeof v === "string" && Object.hasOwn(PREPS, v),
  outpost: (v) => typeof v === "string" && Object.hasOwn(OUTPOSTS, v),
  siege: (v) => typeof v === "string" && Object.hasOwn(SIEGE_PREPS, v),
  fest: (v) => typeof v === "string" && FEST_PARTS.some((k) => Object.hasOwn(FEST[k], v)),
  hero: (v) => typeof v === "string" && Object.hasOwn(HEROES, v),
  folk: (v) => typeof v === "string" && Object.hasOwn(FOLK, v),
};

const spec = <A extends unknown[]>(args: Arg[], run: (s: GameState, a: A, now: number) => Result): Spec =>
  ({ args, run: run as unknown as Spec["run"] });

/** Every command a player may send, and the arguments each takes. */
export const COMMANDS: Record<string, Spec> = {
  place: spec<[BuildingType, number, number]>(["building", "int", "int"], (s, [t, x, y], n) => place(s, t, x, y, n)),
  upgrade: spec<[number]>(["int"], (s, [id], n) => upgrade(s, id, n)),
  demolish: spec<[number]>(["int"], (s, [id], n) => demolish(s, id, n)),
  move: spec<[number, number, number]>(["int", "int", "int"], (s, [id, x, y], n) => move(s, id, x, y, n)),
  assignWorkers: spec<[number, number]>(["int", "int"], (s, [id, c], n) => assignWorkers(s, id, c, n)),
  fulfilOrder: spec<[number]>(["int"], (s, [i], n) => fulfilOrder(s, i, n)),
  declineOrder: spec<[number]>(["int"], (s, [i], n) => declineOrder(s, i, n)),
  deliverFair: spec<[]>([], (s, _, n) => deliverFair(s, n)),
  settleStrike: spec<[number]>(["int"], (s, [id], n) => settleStrike(s, id, n)),
  holdFestival: spec<[FestFood, FestMusic, FestGame]>(["fest", "fest", "fest"], (s, [food, music, games], n) => holdFestival(s, n, { food, music, games })),
  answerEnvoy: spec<[boolean]>(["bool"], (s, [give], n) => answerEnvoy(s, give, n)),
  accuse: spec<[number]>(["int"], (s, [road], n) => accuse(s, road, n)),
  searchTown: spec<[]>([], (s, _, n) => searchTown(s, n)),
  prepareSiege: spec<[SiegePrep]>(["siege"], (s, [p], n) => prepareSiege(s, p, n)),
  meetLord: spec<[]>([], (s, _, n) => meetLord(s, n)),
  endLord: spec<[number]>(["int"], (s, [pick], n) => endLord(s, pick, n)),
  startResearch: spec<[TechId]>(["tech"], (s, [id], n) => startResearch(s, id, n)),
  cancelResearch: spec<[TechId]>(["tech"], (s, [id], n) => cancelResearch(s, n, id)),
  claimGoal: spec<[]>([], (s, _, n) => claimGoal(s, n)),
  claimJob: spec<[number]>(["int"], (s, [i], n) => claimJob(s, i, n)),
  doFavour: spec<[number]>(["int"], (s, [i], n) => doFavour(s, i, n)),
  refuseFavour: spec<[number]>(["int"], (s, [i], n) => refuseFavour(s, i, n)),
  pickFind: spec<[number]>(["int"], (s, [i], n) => pickFind(s, i, n)),
  buildPen: spec<[AnimalId]>(["animal"], (s, [a], n) => buildPen(s, a, n)),
  giveToWork: spec<[number, Resource]>(["int", "good"], (s, [id, r], n) => giveToWork(s, id, r, n)),
  swapJob: spec<[number]>(["int"], (s, [i], n) => swapJob(s, i, n)),
  completeStage: spec<[]>([], (s, _, n) => completeStage(s, n)),
  chooseEnding: spec<[number]>(["int"], (s, [i], n) => chooseEnding(s, i, n)),
  acceptVisitor: spec<[]>([], (s, _, n) => acceptVisitor(s, n)),
  dismissVisitor: spec<[]>([], (s, _, n) => dismissVisitor(s, n)),
  buildBridge: spec<[number]>(["int"], (s, [id], n) => buildBridge(s, id, n)),
  renameTown: spec<[string]>(["name"], (s, [nm], n) => renameTown(s, nm, n)),
  startExpedition: spec<[ExpeditionKind]>(["expedition"], (s, [k], n) => startExpedition(s, k, n)),
  returnExpedition: spec<[]>([], (s, _a, n) => returnExpedition(s, n)),
  claimWeekly: spec<[Metric]>(["weekly"], (s, [m], n) => claimWeekly(s, m, n)),
  passLaw: spec<[LawId]>(["law"], (s, [l], n) => passLaw(s, l, n)),
  scout: spec<[number]>(["int"], (s, [p], n) => scout(s, p, n)),
  trainTroops: spec<[Troop, number]>(["troop", "int"], (s, [t, k], n) => trainTroops(s, t, k, n)),
  dismissTroops: spec<[Troop, number]>(["troop", "int"], (s, [t, k], n) => dismissTroops(s, t, k, n)),
  setTactic: spec<[Tactic]>(["tactic"], (s, [t], n) => setTactic(s, t, n)),
  marchOnCamp: spec<[number, number, number, number, Tactic, boolean, number]>(["int", "int", "int", "int", "tactic", "bool", "int"], (s, [id, spear, bow, horse, t, m, cats], n) => marchOnCamp(s, id, { spear, bow, horse }, t, m, n, cats)),
  marchOnPlace: spec<[number, number, number, number, Tactic, number]>(["int", "int", "int", "int", "tactic", "int"], (s, [id, spear, bow, horse, t, cats], n) => marchOnPlace(s, id, { spear, bow, horse }, t, n, cats)),
  escortCaravan: spec<[number, Resource, number, number, number, number, Tactic]>(["int", "resource", "int", "int", "int", "int", "tactic"], (s, [m, g, amt, spear, bow, horse, t], n) => escortCaravan(s, m, g, amt, { spear, bow, horse }, t, n)),
  foundColony: spec<[string, ColonyTrade]>(["name", "craft"], (s, [nm, t], n) => foundColony(s, nm, t, n)),
  growColony: spec<[]>([], (s, _, n) => growColony(s, n)),
  supplyColony: spec<[]>([], (s, _, n) => supplyColony(s, n)),
  retrainColony: spec<[ColonyTrade]>(["craft"], (s, [t], n) => retrainColony(s, t, n)),
  makeEngine: spec<[Engine]>(["engine"], (s, [k], n) => makeEngine(s, k, n)),
  pave: spec<[number]>(["int"], (s, [id], n) => pave(s, id, n)),
  strengthenWalls: spec<[]>([], (s, _, n) => strengthenWalls(s, n)),
  toggleGate: spec<[number]>(["int"], (s, [id], n) => toggleGate(s, id, n)),
  tradeStock: spec<[Stock, number]>(["stock", "int"], (s, [k, m], n) => tradeStock(s, k, m, n)),
  putOn: spec<[PlayId]>(["play"], (s, [p], n) => putOn(s, p, n)),
  attackCamp: spec<[number]>(["int"], (s, [id], n) => attackCamp(s, id, n)),
  signAlliance: spec<[number]>(["int"], (s, [id], n) => signAlliance(s, id, n)),
  declareRivalry: spec<[number]>(["int"], (s, [id], n) => declareRivalry(s, id, n)),
  holdContest: spec<[number]>(["int"], (s, [id], n) => holdContest(s, id, n)),
  makePeace: spec<[number]>(["int"], (s, [id], n) => makePeace(s, id, n)),
  appoint: spec<[Seat, Councillor | null]>(["seat", "councillor"], (s, [seat, who], n) => appoint(s, seat, who, n)),
  specialise: spec<[number, string]>(["int", "spec"], (s, [id, p], n) => specialise(s, id, p, n)),
  answerVale: spec<[number]>(["int"], (s, [i], n) => answerVale(s, i, n)),
  taxVale: spec<[ValeTax]>(["levy"], (s, [t], n) => taxVale(s, t, n)),
  guardVale: spec<[number, number, number, Tactic]>(["int", "int", "int", "tactic"], (s, [spear, bow, horse, t], n) => guardVale(s, { spear, bow, horse }, t, n)),
  recallVale: spec<[]>([], (s, _, n) => recallVale(s, n)),
  setHunt: spec<[HuntPlan]>(["hunt"], (s, [p], n) => setHunt(s, p, n)),
  answerAsk: spec<[number]>(["int"], (s, [i], n) => answerAsk(s, i, n)),
  helpFolk: spec<[FolkId]>(["folk"], (s, [id], n) => helpFolk(s, id, n)),
  foundDaughterTown: spec<[number, string]>(["int", "name"], (s, [seed, nm], n) => foundDaughterTown(s, seed, nm, n)),
  choosePath: spec<[TownPath]>(["path"], (s, [p], n) => choosePath(s, p, n)),
  sellFine: spec<[]>([], (s, [], n) => sellFine(s, n)),
  fulfilQuest: spec<[number]>(["int"], (s, [i], n) => fulfilQuest(s, i, n)),
  answerDilemma: spec<[number]>(["int"], (s, [i], n) => answerDilemma(s, i, n)),
  setPace: spec<[number, Pace | null]>(["int", "pace"], (s, [id, p], n) => setPace(s, id, p, n)),
  setShift: spec<[number, boolean]>(["int", "bool"], (s, [id, on], n) => setShift(s, id, on, n)),
  claimDaily: spec<[]>([], (s, _, n) => claimDaily(s, n)),
  callMilitia: spec<[]>([], (s, _, n) => callMilitia(s, n)),
  buyLand: spec<[number]>(["int"], (s, [p], n) => buyLand(s, p, n)),
  buyMaterials: spec<[MerchantGood]>(["material"], (s, [g], n) => buyMaterials(s, g, n)),
  sendCaravan: spec<[number, Resource, number, boolean]>(["int", "resource", "int", "bool"], (s, [m, g, amt, gd], n) => sendCaravan(s, m, g, amt, gd, n)),
  hireHero: spec<[HeroId, number]>(["hero", "int"], (s, [h, d], n) => hireHero(s, h, d, n)),
  explorePlace: spec<[number]>(["int"], (s, [id], n) => explorePlace(s, id, n)),
  growOutpost: spec<[OutpostKind]>(["outpost"], (s, [k], n) => growOutpost(s, k, n)),
  buildBoat: spec<[]>([], (s, _a, n) => buildBoat(s, n)),
  sendBoat: spec<[number, number, Resource, number, boolean]>(["int", "int", "resource", "int", "bool"], (s, [b, p, g, amt, pl], n) => sendBoat(s, b, p, g, amt, pl, n)),
  buyFromShip: spec<[number]>(["int"], (s, [i], n) => buyFromShip(s, i, n)),
  loadCrate: spec<[number]>(["int"], (s, [i], n) => loadCrate(s, i, n)),
  upgradeWithKeystone: spec<[number]>(["int"], (s, [id], n) => upgradeWithKeystone(s, id, n)),
  loadShip: spec<[number]>(["int"], (s, [i], n) => loadShip(s, i, n)),
  welcomeSettlers: spec<[]>([], (s, _a, n) => welcomeSettlers(s, n)),
  prepareRace: spec<[Prep]>(["prep"], (s, [p], n) => prepareRace(s, p, n)),
  startCourse: spec<[Trade]>(["trade"], (s, [t], n) => startCourse(s, t, n)),
  cancelCourse: spec<[]>([], (s, _, n) => cancelCourse(s, n)),
  setRoute: spec<[number, number]>(["int", "int"], (s, [id, v], n) => setRoute(s, id, v, n)),
};

/** Run one command sent over the network. Never throws on bad input. */
export function runCommand(state: GameState, name: unknown, args: unknown, now: number): Result {
  if (typeof name !== "string" || !Object.hasOwn(COMMANDS, name)) return { ok: false, error: "Unknown command" };
  const c = COMMANDS[name];
  if (!Array.isArray(args) || args.length !== c.args.length || !c.args.every((t, i) => check[t](args[i])))
    return { ok: false, error: "Bad arguments" };
  return c.run(state, args as never[], now);
}
