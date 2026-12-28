import {
  ADJACENCY_BONUS, ADJACENCY_CAP, SMOKE, SMOKE_RADIUS, SMOKE_TAX_CAP, BASE_STORAGE, DISTRICT_BONUS, DISTRICT_CAP, DISTRICT_TYPES, BUILDINGS, MAP_SIZE, RESOURCES, RESOURCE_META, START_RESOURCES,
  BLOOM_BONUS, BLOOM_CAP, BLOOM_RADIUS, BLOOM_TYPES, POLLINATION, TREATS, TREAT_GOODS, TREAT_TAX, type Treat, isWay, CONTENTMENT_START, CLASSES, LUXURIES, luxTax, UNFED_HOUSE_FACTOR, isHome, levelScale, type BuildingType, type Resource, type ResourceBag,
} from "./config";
import { outputMult, stepMood } from "./mood";
import type { Legacy } from "./legacy";
import type { FolkId, FolkState } from "./townsfolk";
import type { Expedition } from "./expeditions";
import { breadMult, firewoodNeed, nextSeasonChange, seasonAt } from "./seasons";
import { nextShip, resolveShips, settlerRoom, type Ship } from "./ships";
import { GOAL_SET, goalsNow } from "./goals";
import type { Pastimes } from "./pastimes";
import type { Delve } from "./delve";
import { nextPacket, resolvePacket, type Packet } from "./packet";
import { RELIC_COINS, addRelic, keepsakeOf, relicTaxMult, type RelicId } from "./relics";
import { nextWilds, resolveWilds, type Outpost, type Survey, type SurveyResult } from "./wilds";
import { nextFleet, resolveFleet, type Boat, type VoyageResult } from "./fleet";
import { resolveHeroes, type Hired } from "./heroes";
import { bargeMult, millMult, type RiverWorks } from "./river";
import { HAULED, haulMult, nextRace, resolveRace, stableLevel, type RaceResult, type Racing } from "./stables";
import { fireSeason, gap, nextFireTick, resolveFires, type Fire } from "./fire";
import { nextMarch, resolveMarches, type MarchResult } from "./marches";
import { feedArmy, nextArmy, rationsOf, resolveArmy, soldiersOf } from "./army";
import { resolveSickness, sicknessSeason } from "./sickness";
import { floodSeason, resolveFloods, type Flood } from "./floods";
import { ordersDue, refreshOrders, type Fair, type OrderSlot } from "./orders";
import { CENTER, terrainOf, terrainAt, type Island, type TerrainMap } from "./terrain";
import { DIFFICULTY, type Difficulty } from "./difficulty";
import { PAVE_HAUL, PAVING, doorstep, pavedOf } from "./streets";
import { fineMult, nextHomes, resolveHomes, watchHomes } from "./homes";
import { waterworks } from "./waterworks";
import { huntMult, nextWoods, resolveWoods, type Woods } from "./hunting";
import { nextWeds, resolveWeds, type Weds } from "./weddings";
import { STAIR_GAIN, eatFromLarder, stairsTo, underStorage, type Under } from "./under";
import { TECHS, type Research, hasTech, haulBonus, materialMult, relicPayMult, resolveResearch, smokeTechMult, storageMult, streetHarmony, studiesOf, techIncome, techTaxMult } from "./research";
import { nextLord, resolveLord } from "./warlord";
import { feedHerds, hayNeed, keepHerds, resolveStock } from "./livestock";
import { PLAYS, nextCurtain, resolveShow, type Theatre } from "./theatre";
import { nextVale, resolveVale, type Vale } from "./vale";
import { nextColony, resolveColony, type Colony } from "./colony";
import { nextHolding, resolveHolding } from "./holding";
import { nextEngine, resolveEngines, type Engines } from "./engines";
import { nextTheftTick, resolveThefts, type Theft } from "./watch";
import type { HomeFair } from "./fairs";
import { resolveFestival, type Festival, type FestivalResult } from "./festival";
import { nextVisitTick, resolveVisitors, type Visitor } from "./visitors";
import { chronicle, type ChronicleEntry } from "./chronicle";
import { activeRoutes, type BridgeState } from "./bridges";
import { resolveHonours } from "./achievements";
import { TRADES, resolveSchool, type School } from "./school";
import { resolveFamilies } from "./families";
import { resolveCouncilXp } from "./council";
import { resolveChallenge } from "./challenge";
import { nextScenario, resolveScenario } from "./scenarios";
import { nextGround, resolveGround } from "./shape";
import { nextMystery, resolveMystery } from "./mystery";
import { nextPets, resolvePets } from "./pets";
import { nextMenu } from "./kitchen";
import { nextBloom, resolveBloom } from "./bloom";
import { nextCapsule } from "./capsule";
import { nextPlan, workPlans } from "./plans";
import { resolveTreasure } from "./treasure";
import { nextBank, resolveBank } from "./bank";
import { nextField, resolveFields } from "./fields";
import { nextPost, resolvePost } from "./letters";
import { POT_REACH, potTax, potteries } from "./crafts";
import { nextRaise, workRaises } from "./raise";
import { mayorTaxMult, resolveElection, type Faction } from "./factions";
import type { Daily } from "./daily";
import { earnBoost } from "./boosts";
import { wonderTaxMult } from "./wonders";
import { specOf } from "./specs";
import { councilTaxMult, councilWage, type Councillor, type Seat } from "./council";
import { resolveScouting } from "./explore";
import { resolveDiplomacy, type Rival } from "./diplomacy";
import { recordHistory, type Sample } from "./history";
import { lawBreadMult, lawTaxMult, type LawId } from "./laws";
import { guildTaxMult, type GuildInfo } from "./social";
import type { Invited } from "./invites";
import { paceOf, type Pace } from "./pace";
import { fineShare } from "./fine";
import type { TownPath } from "./paths";
import { resolveQuests, type QuestSlot } from "./quests";
import { nextAid, resolveAid, type Aid } from "./aid";
import { resolveJobs, type Jobs } from "./jobs";
import { resolveFavours, type Favours } from "./favours";
import { stewardTax, type StewardPerk } from "./steward";
import { quarterBonuses } from "./quarters";
import { ROUND_MS, nextChores, workChores } from "./chores";
import { resolveWager, type Wager, type WagerTally } from "./wager";
import type { Bounties } from "./bounties";
import { resolveFinds, type Finds } from "./finds";
import { parkMult, type Park } from "./animals";
import { isWork, workFinished, worksTaxMult, type Work } from "./works";
import { nextDilemmaTick, resolveDilemmas, type Dilemma, type Modifier } from "./dilemmas";
import { nextWeatherChange } from "./weather";
import { nextOmenChange } from "./omens";
import { nextWorldEventChange } from "./worldevents";
import { rollWeek, type Weekly } from "./weekly";
import { MARKETS, resolveCaravans, type Caravan, type CaravanResult } from "./caravans";
import { RAID_WARN_MS, nextRaidTick, resolveRaids, type Raid, type RaidResult } from "./raids";

export interface Construction {
  toLevel: number;
  startedAt: number; // ms
  endsAt: number; // ms
}

export interface Building {
  id: number;
  type: BuildingType;
  /** 0 while the first construction is running. */
  level: number;
  x: number;
  y: number;
  construction?: Construction;
  /** Residents assigned to work here (workplaces only). Missing in old saves: see migrate(). */
  workers?: number;
  /** Set while the crew is on strike: the building produces nothing. */
  strike?: { since: number };
  /** Roads with a gate: how strong the gate is, 1 (or absent) to 3. */
  gateLevel?: number;
  /** Roads only: the surface, 2 cobbles or 3 flagstones; packed earth without it (streets.ts). */
  paved?: number;
  /** Homes only: how fine the street has made it, 1 to 3, and the step it is taking now (homes.ts). */
  fine?: number;
  grow?: { to: number; at: number };
  /** Roads only: a gate in the town wall (walls.ts). */
  gate?: boolean;
  /** Set while it burns: it produces nothing (see fire.ts). */
  fire?: Fire;
  /** The level it had before a fire: up to there, building is a repair (buckets.ts). */
  burned?: number;
  /** Set while flood water stands in it: it produces nothing (see floods.ts). */
  flood?: Flood;
  /** A flooded farm's fertile silt lasts until this time (output × SILT_MULT). */
  silt?: number;
  /** Farms the mayor has taken in hand: what is sown, and the state of the ground (fields.ts). */
  field?: import("./fields").Field;
  /** The crew works through the night: more output, less mood (see mood.ts). */
  nightShift?: boolean;
  /** Rushed or careful work (see pace.ts); missing: steady. */
  pace?: Pace;
  /** A specialisation chosen from level 5 (see specs.ts). */
  spec?: string;
  /** Paint, banner and doorstep (looks.ts). */
  dress?: import("./looks").Dress;
  /** Statues, fountains and ornaments: which one stands here (looks.ts). */
  form?: string;
  /** The sprite it is drawn with, in place of its type's own (holding.ts). */
  look?: string;
}

export interface GameState {
  version: 1;
  seed: number;
  /** Simulation clock, ms since epoch. Everything before it is settled. */
  time: number;
  resources: Record<Resource, number>;
  buildings: Building[];
  nextId: number;
  /** The orders board. Missing in old saves: advance() fills it. */
  orders?: OrderSlot[];
  /** The autumn harvest fair (see orders.ts). */
  fair?: Fair;
  /** Orders posted so far; seeds the next one. */
  orderSeq?: number;
  /** The finest step any home has reached (homes.ts). */
  finest?: number;
  /** Earned by delivering orders; raises what orders pay. */
  reputation?: number;
  /** The games day: who has practised what, and how it went (gamesday.ts). */
  games?: import("./gamesday").GamesDay;
  /** What has been dug out under the town (under.ts). */
  under?: Under;
  /** The season's lots, and what has been won (saleroom.ts). */
  sale?: import("./saleroom").Sale;
  /** The mayor's court: the quarrel being heard, and how the last ones went (court.ts). */
  court?: import("./court").Court;
  /** The hedge maze (maze.ts). */
  maze?: import("./maze").Maze;
  /** The town clock (clock.ts). */
  clock?: import("./clock").Clock;
  /** The town band (band.ts). */
  band?: import("./band").Band;
  /** What a new town has been told of so far (things.ts). None: it knows them all. */
  met?: { ids: import("./things").DoingId[]; at: number };
  /** The star book, and what was charted today (night.ts). */
  stars?: import("./night").NightBook;
  /** Dice at the tavern: the game on the table, and what is known of the regulars (dice.ts). */
  dice?: import("./dice").Dice;
  /** The Great Hall, once anything in it has been bought or moved (hall.ts). */
  hall?: import("./hall").GreatHall;
  /** The smuggler's night market (smugglers.ts): lots bought tonight, and how the last deal went. */
  smuggler?: { night: number; bought: number[] };
  /** Evenings held at the lantern market (lantern.ts). */
  lanterns?: import("./lantern").Lanterns;
  lastSmuggle?: { at: number; caught: boolean; res: Resource; amount: number };
  /** Town mood, 0..100. Missing in old saves: CONTENTMENT_START. */
  contentment?: number;
  /** Ms the mood has spent below STRIKE_BELOW since the last strike. */
  grievance?: number;
  /** A festival raises the mood target until this time. */
  festivalUntil?: number;
  /** The planned festival under way, and how the last one went (see festival.ts). */
  festival?: Festival;
  /** Soldiers and their standing orders, and the last battle fought (see army.ts). */
  army?: import("./army").Army;
  lastBattle?: import("./army").Battle;
  /** The rival lord's story (see warlord.ts). */
  lord?: import("./warlord").RivalLord;
  lastFestival?: FestivalResult;
  /** Cottages ate both bread and fish in the last step (a varied diet lifts the mood). */
  varied?: boolean;
  /** Share of the bread need met in the last step (for the HUD). */
  fed?: number;
  /** Share of the luxuries the upper classes want met in the last step, per good (for the HUD). */
  luxury?: Partial<Record<Resource, number>>;
  /** Cows and sheep (livestock.ts), the hay they wanted and got this winter, and what last spring brought. */
  herds?: { cow?: number; sheep?: number };
  hay?: { need: number; got: number };
  spring?: import("./livestock").Spring;
  /** Share of the fruit and honey the homes would like that the town had for them in the last step. */
  treats?: Partial<Record<Treat, number>>;
  /** Start of the city's first spring. Missing in old saves: advance() sets it. */
  seasonEpoch?: number;
  /** Share of the winter firewood need met in the last step (for the HUD). */
  warm?: number;
  /** Bridges to neighbouring towns and their trade routes (see bridges.ts). */
  bridges?: BridgeState;
  /** One sample per season, for the graphs and the yearly gazette (see history.ts). */
  history?: Sample[];
  /** Allied and rival neighbours (see diplomacy.ts), and the last contest, for the toast. */
  allies?: number[];
  rivals?: Rival[];
  lastContest?: { id: number; won: boolean; ours: number; theirs: number; coins: number };
  /** Bandit camps cleared (tick ids, see camps.ts) and the last attack's outcome, for the toast. */
  campsCleared?: number[];
  lastCamp?: { id: number; won: boolean; coins: number };
  /** Plots scouted (see explore.ts), and the party out now. */
  explored?: number[];
  scouting?: { plot: number; back: number };
  /** Who sits in each council seat (see council.ts). */
  council?: Partial<Record<Seat, Councillor>>;
  /** This year's mayor and the faction the town backed for the next vote (factions.ts). */
  mayor?: { faction: Faction; year: number };
  backing?: { faction: Faction; year: number };
  /** Laws passed, in order (see laws.ts). */
  laws?: { id: LawId; at: number }[];
  /** The town's history (see chronicle.ts). */
  chronicle?: ChronicleEntry[];
  /** The best town title earned (index into TITLES; see achievements.ts). */
  title?: number;
  /** Achievement ids earned. */
  achievements?: string[];
  /** An event waiting for the player's choice, and timed effects of past choices (see dilemmas.ts). */
  dilemma?: Dilemma;
  /** The town's name, chosen by the player (see renameTown). Missing: "Edenbridge". */
  name?: string;
  /** When this town was founded (missing: seasonEpoch). */
  foundedAt?: number;
  /** Towns founded before this one (legacy.ts). */
  legacy?: Legacy;
  /** Named townsfolk's stories (townsfolk.ts). */
  folk?: Partial<Record<FolkId, FolkState>>;
  /** The party out on an expedition, if any (expeditions.ts). */
  expedition?: Expedition;
  expeditionSeq?: number;
  /** This week's challenge snapshot (weekly.ts). Missing in old saves: advance() sets it. */
  weekly?: Weekly;
  /** Map fragments found, toward a ruin; and ruins found. */
  fragments?: number;
  ruins?: number;
  /** The town's path, chosen once at Town Hall 5 (see paths.ts). */
  path?: TownPath;
  /** Neighbour requests and friendship, by neighbour id (see quests.ts). */
  quests?: Record<number, QuestSlot>;
  friendship?: Record<number, number>;
  modifiers?: Modifier[];
  /** Whoever is visiting the town (see visitors.ts). */
  visitor?: Visitor;
  /** Index of the guided goal the town is working on (see goals.ts); past the end when all are done. */
  goal?: number;
  /** Which list of goals that counts in (goals.ts). */
  goalSet?: number;
  /** Orders delivered since the town was founded. */
  filled?: number;
  /** The steward's three open jobs, which follow the guided goals (see jobs.ts). */
  jobs?: Jobs;
  /** What the neighbours ask for, and who remembers it (favours.ts). */
  favours?: Favours;
  /** The perks the steward has picked, one a level (steward.ts). */
  steward?: StewardPerk[];
  /** Districts laid out by the player (quarters.ts). */
  quarters?: import("./quarters").Quarter[];
  /** What the steward sees to unasked, and the rules for it (chores.ts). */
  chores?: import("./chores").Chores;
  /** Parties sent on bounties, and what they won (bounties.ts). */
  bounties?: Bounties;
  /** This season's bet with a neighbouring lord, and how the others went (wager.ts). */
  wager?: Wager;
  wagers?: WagerTally;
  /** The four seasonal baskets (finds.ts). */
  finds?: Finds;
  /** Rescued animals and their homes (animals.ts). */
  park?: Park;
  /** Goods handed over for the stage each great work is on (works.ts). */
  works?: Partial<Record<Work, ResourceBag>>;
  /** The tech tree: finished studies and the one under way (see research.ts). */
  research?: Research;
  /** Bandits on their way, and how the last raid went (see raids.ts). */
  raid?: Raid;
  lastRaid?: RaidResult;
  /** The last thief who tried (watch.ts), and how many were caught. */
  lastTheft?: Theft;
  thievesCaught?: number;
  /** The second settlement (colony.ts). */
  colony?: Colony;
  /** The hands-on games played today, and the best scores (pastimes.ts). */
  pastimes?: Pastimes;
  /** The old mine: trips made, and the party below (delve.ts). */
  delve?: Delve;
  /** Weddings and the families followed (weddings.ts). */
  weds?: Weds;
  /** How the second settlement fares (vale.ts). */
  vale?: Vale;
  /** The deer, boar and wolves (hunting.ts). */
  woods?: Woods;
  /** Catapults and ballistas (engines.ts). */
  engines?: Engines;
  /** The play that is on, and those seen before (theatre.ts). */
  theatre?: Theatre;
  raidsHeld?: number;
  /** The last guild war week whose prize was claimed (see rivalry.ts). */
  warClaimed?: number;
  /** Marsh plots the town has drained (see marsh.ts). */
  drained?: number[];
  /** Hours each councillor has served (see council.ts RANKS). */
  /** Story chapters: which is open, its stage, and the endings chosen (see story.ts). */
  story?: import("./story").Story;
  /** Set only on a weekly challenge town (challenge.ts), which saves under its own key. */
  challenge?: import("./challenge").Challenge;
  /** The town crest's six-character code (crest.ts); a crest from the seed when unset. */
  crest?: string;
  councilXp?: Partial<Record<import("./council").Councillor, number>>;
  /** Squares of ground the labourers have changed, and what they still have to do; `until` is when the first is done (shape.ts). */
  shaped?: import("./terrain").Shaped;
  ground?: { jobs: import("./shape").Groundwork[]; until: number };
  /** The season of the last newspaper read (paper.ts), counted from the first spring. */
  paperRead?: number;
  /** The stray about town, and the pets families have taken in (pets.ts). */
  pets?: import("./pets").TownPets;
  /** This year's entry at the flower and produce show, and the blue ribbons won (bloom.ts). */
  bloom?: import("./bloom").Bloom;
  ribbons?: number;
  /** The time capsule in the ground, or the last one dug up (capsule.ts). */
  capsule?: import("./capsule").Capsule;
  /** This weekend's contest, and the cups won in all of them (tour.ts). */
  tour?: import("./tour").Tour;
  cups?: Partial<Record<import("./tour").ContestId, number>>;
  /** The shared island as last heard of, and boats that have come home from it (isle.ts). */
  isle?: import("./isle").IsleNote;
  isleBoats?: number;
  /** Favours asked in the street, and the one being done (walk.ts). */
  walks?: import("./walk").Walks;
  /** Hourglasses and power-ups the player has put by (boosts.ts). Unset: the starter set. */
  boosts?: import("./boosts").Boosts;
  /** The last cart asked of each neighbour town, by its id (see aid.ts). */
  aid?: Record<number, Aid>;
  /** This player's other towns, put by whole (towns.ts), what all of them have learned (lands.ts), and whether the notice about it was seen. */
  others?: import("./towns").PutBy[];
  lore?: import("./lands").LandId[];
  landsSeen?: true;
  /** The feast of the year being kept, and the year each keepsake came (calendar.ts). */
  feast?: import("./calendar").HeldFeast;
  keepsakes?: Partial<Record<import("./calendar").FeastId, number>>;
  /** Journeys upriver, and what they brought home (journey.ts). */
  upriver?: import("./journey").Upriver;
  /** Rides in the balloon (balloon.ts). */
  balloon?: { flownAt: number; rides: number; best: number };
  /** The last snowball fight with the children, and whether the mayor won (pastimes.ts). */
  snowfight?: { at: number; won: boolean };
  /** Who is learning a trade, and those who have finished (apprentice.ts). `kitchen`: the tavern's cookbook, and what is on the menu today (kitchen.ts). */
  learning?: import("./apprentice").Apprentices;
  kitchen?: import("./kitchen").Kitchen;
  /** What is missing this season, what went missing last, and how many have been solved (mystery.ts). */
  mystery?: import("./mystery").Mystery;
  lastMissing?: number;
  /** The kind of case it was, and the feathers that lead to the Magpie. */
  lastCase?: "plain" | "lie" | "pair";
  magpie?: import("./mystery").Magpie;
  solved?: number;
  /** Streets kept to draw again (designs.ts). */
  designs?: import("./designs").Design[];
  /** Drawn on the ground and not yet begun, in order; whether the builders are told to wait; how many they have begun (plans.ts). */
  plans?: import("./plans").Plan[];
  plansPaused?: boolean;
  /** Buildings waiting to be raised a level, in order; one id may stand here more than once (raise.ts). */
  raises?: number[];
  /** Torn pieces of maps, the map being followed and what was dug up (treasure.ts). */
  treasure?: import("./treasure").Treasure;
  /** What the town owes the bank, and what the bank keeps for it (bank.ts). */
  bank?: import("./bank").Bank;
  /** What villagers were promised, and who is thankful (wishes.ts). */
  wishes?: import("./wishes").Wishes;
  /** Those who left and write home (letters.ts). */
  post?: import("./letters").Post;
  planned?: number;
  /** Scenarios won, whose prizes may stand in this town (looks.ts). */
  prizes?: import("./scenarios").ScenarioId[];
  /** This year's Midwinter festival: gifts opened and feasts sent (see midwinter.ts). */
  midwinter?: import("./midwinter").Midwinter;
  /** Caravans on the road to distant markets, and the last one home (see caravans.ts). */
  caravans?: Caravan[];
  caravanSeq?: number;
  /** Lots bought from the builders' merchant since prices last changed (merchant.ts). */
  merchant?: { slot: number; bought: Partial<Record<Resource, number>> };
  /** The ship at the harbour, or the last one that called, and the settlers ships have brought (see ships.ts). */
  ship?: Ship;
  settlers?: number;
  /** The packet barge of this season (or the last one), full barges towards the next keystone, and keystones kept (packet.ts). */
  packet?: Packet;
  fullBarges?: number;
  keystones?: number;
  /** Pieces found for the museum (relics.ts). */
  relics?: RelicId[];
  /** Lost places explored on the world map, the explorers out now, and what they last found (wilds.ts). */
  found?: number[];
  survey?: Survey;
  lastSurvey?: SurveyResult;
  /** Lost places whose bands the army drove out, and its last march (marches.ts). */
  cleared?: number[];
  lastMarch?: MarchResult;
  /** Camps out in the country that send goods home (wilds.ts). */
  outposts?: Outpost[];
  /** The town's own boats, voyages so far, and the last one home (fleet.ts). */
  fleet?: Boat[];
  voyageSeq?: number;
  voyagesDone?: number;
  lastVoyage?: VoyageResult;
  /** Heroes in the town's service (see heroes.ts). */
  heroes?: Hired[];
  /** The town's race horse and the last midsummer race (see stables.ts). */
  racing?: Racing;
  lastRace?: RaceResult;
  caravansDone?: number;
  lastCaravan?: CaravanResult;
  /** A caravan came home safe from the farthest market. */
  farthest?: boolean;
  /** The player's guild, as last told by the server (see social.ts). */
  guild?: GuildInfo;
  /** Whose link brought the player here (see invites.ts). */
  invited?: Invited;
  /** A fair this town is holding, as last told by the server, and the ribbons from walking round fairs (see fairs.ts). */
  guestFair?: HomeFair;
  fairWalks?: { count: number; last: number[] };
  /** The last lightning strike (see weather.ts), for the UI. */
  lightning?: { id: number; at: number };
  /** The island the town was founded on, and how hard the game is (missing: river valley, normal). */
  island?: Island;
  difficulty?: Difficulty;
  /** Plots the town owns (see land.ts). Missing in old saves: landOf() derives it. */
  land?: number[];
  /** How many minutes west of Greenwich the player is, and when that was last set (day.ts). */
  zone?: { west: number; at: number };
  /** The daily gift streak (see daily.ts). */
  daily?: Daily;
  /** Skilled workers and the course under way (see school.ts). */
  school?: School;
  /** Residents ill with winter sickness: they cannot work (see sickness.ts). */
  sick?: number;
}

export const MAX_BUILDERS = 2;
/** Crews of builders the town has: a third with the Builders' Guild (research.ts). */
export const buildersOf = (s: GameState) => MAX_BUILDERS + (hasTech(s, "builders_guild") ? 1 : 0);

export function newGame(seed: number, now: number, opts: { island?: Island; difficulty?: Difficulty } = {}): GameState {
  const buildings: Building[] = [{ id: 1, type: "townhall", level: 1, x: CENTER, y: CENTER }];
  let id = 2;
  // A starter road ring around the town hall.
  for (let i = -1; i <= 3; i++) {
    for (const [x, y] of [[CENTER + i, CENTER - 1], [CENTER + i, CENTER + 3], [CENTER - 1, CENTER + i], [CENTER + 3, CENTER + i]]) {
      if (!buildings.some((b) => b.x === x && b.y === y)) buildings.push({ id: id++, type: "road", level: 1, x, y });
    }
  }
  const k = DIFFICULTY[opts.difficulty ?? "normal"].start;
  const resources = Object.fromEntries(Object.entries(START_RESOURCES).map(([r, v]) => [r, Math.round(v * k)])) as GameState["resources"];
  const s: GameState = { version: 1, seed, time: now, resources, buildings, nextId: id, contentment: CONTENTMENT_START, seasonEpoch: now, goalSet: GOAL_SET };
  if (opts.island && opts.island !== "river") s.island = opts.island;
  if (opts.difficulty && opts.difficulty !== "normal") s.difficulty = opts.difficulty;
  refreshOrders(s, analyze(s), now);
  return s;
}

// ---------------------------------------------------------------------------
// Analysis: everything derived from the layout. Recomputed only when the layout
// or a level changes, never per tick.
// ---------------------------------------------------------------------------

export interface BuildingReport {
  id: number;
  active: boolean;
  connected: boolean;
  /** District multiplier: neighbours of the same kind (1 = none). */
  district: number;
  /** The district it belongs in (quarters.ts; 1 = none). */
  quarter: number;
  /** Bees and blossom: flowers near a hive, or a hive near an orchard (1 = none). */
  bloom: number;
  /** Horses hauling raw goods (1 = no stables, or not a hauled good). */
  haul: number;
  /** What a paved way to the Town Hall adds to its output (streets.ts); 1 on packed earth. */
  paving: number;
  /** Driven by a watermill (1 = none). See river.ts. */
  mill: number;
  /** Goods carried off by barge (1 = none). */
  barge: number;
  /** Terrain adjacency multiplier (1 = no bonus). */
  terrainMult: number;
  /** Harmony at the building's footprint (houses use it). */
  harmony: number;
  /** What crockery from a pottery near by adds to a home's taxes. */
  plates: number;
  /** Smoke from nearby workshops at a home's footprint (0 elsewhere): taxes drop by this many percent, up to SMOKE_TAX_CAP. */
  smoke: number;
  /** Jobs at this building's level (0 if it is not a workplace). */
  jobs: number;
  /** Workers actually on the job: assigned, capped by jobs and by residents. */
  staffed: number;
  /** Per-hour flows at full input supply, after staffing and bonuses. */
  produces: Partial<Record<Resource, number>>;
  consumes: Partial<Record<Resource, number>>;
  /** Fruit and honey this home would enjoy, per hour. */
  treats: Partial<Record<Treat, number>>;
}

export interface Analysis {
  occupancy: Int32Array; // building id per tile, 0 = empty
  reports: Map<number, BuildingReport>;
  residents: number;
  /** Total jobs across active workplaces. */
  workersNeeded: number;
  /** Residents assigned to some workplace. */
  assigned: number;
  /** Residents with no job, free to assign. */
  idle: number;
  /** Residents too ill to work (counted in residents, never staffed). */
  sick: number;
  /** Residents under arms (counted in residents, never staffed). */
  soldiers: number;
  /** Share of active jobs filled, 0..1 (HUD summary). */
  workforce: number;
  storage: number;
  townhallLevel: number;
  buildersBusy: number;
  /** The level of the best working stables (0 = none; see stables.ts). */
  horses: number;
}

export const harmonyMult = (h: number) => 1 + Math.min(h, 100) / 100;
/** What fruit and honey add to a home's taxes, from what it would like and the share of each it gets. */
export const treatTax = (wants: Partial<Record<Treat, number>>, shares: Partial<Record<Treat, number>> | undefined) =>
  1 + TREAT_TAX * (Object.keys(wants) as Treat[]).reduce((n, g) => n + (shares?.[g] ?? 0), 0);
export const smokeMult = (smoke: number) => 1 - Math.min(SMOKE_TAX_CAP, smoke / 100);

/** Sends home whoever has no job left at a workplace, as when a fire has cost it a level. */
export function trimCrew(b: Building) {
  if (b.workers && b.workers > jobsAt(b.type, b.level)) b.workers = jobsAt(b.type, b.level);
}

/** Jobs a building offers at a level (construction sites plan for level 1). */
export function jobsAt(type: BuildingType, level: number) {
  return Math.round((BUILDINGS[type].workers ?? 0) * levelScale(Math.max(1, level)));
}

export function footprint(b: { type: BuildingType; x: number; y: number }) {
  const s = BUILDINGS[b.type].size;
  const tiles: [number, number][] = [];
  for (let dy = 0; dy < s; dy++) for (let dx = 0; dx < s; dx++) tiles.push([b.x + dx, b.y + dy]);
  return tiles;
}

export function analyze(state: GameState, terrain: TerrainMap = terrainOf(state)): Analysis {
  const n = MAP_SIZE;
  const occupancy = new Int32Array(n * n);
  const byId = new Map<number, Building>();
  for (const b of state.buildings) {
    byId.set(b.id, b);
    for (const [x, y] of footprint(b)) occupancy[y * n + x] = b.id;
  }
  const th = state.buildings.find((b) => b.type === "townhall");
  const townhallLevel = th?.level ?? 0;

  // Road network reachable from the town hall (flood fill over finished roads).
  const connectedRoad = new Uint8Array(n * n);
  // Nearest first, so each tile also learns its way back to the Town Hall and how well it is paved.
  const ways = { steps: new Int16Array(n * n).fill(-1), paving: new Int16Array(n * n) };
  if (th) {
    const queue: number[] = [];
    const s = BUILDINGS.townhall.size;
    for (let i = -1; i <= s; i++)
      for (const [x, y] of [[th.x + i, th.y - 1], [th.x + i, th.y + s], [th.x - 1, th.y + i], [th.x + s, th.y + i]]) {
        if (x < 0 || y < 0 || x >= n || y >= n) continue;
        const ob = byId.get(occupancy[y * n + x]);
        if (ob && isWay(ob.type) && ob.level > 0 && !connectedRoad[y * n + x]) {
          connectedRoad[y * n + x] = 1;
          ways.steps[y * n + x] = 0;
          ways.paving[y * n + x] = pavedOf(ob) - 1;
          queue.push(y * n + x);
        }
      }
    for (let head = 0; head < queue.length; head++) {
      const i = queue[head];
      const x = i % n, y = (i / n) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
        const j = ny * n + nx;
        if (connectedRoad[j]) continue;
        const ob = byId.get(occupancy[j]);
        if (ob && isWay(ob.type) && ob.level > 0) {
          connectedRoad[j] = 1;
          ways.steps[j] = ways.steps[i] + 1;
          ways.paving[j] = ways.paving[i] + pavedOf(ob) - 1;
          queue.push(j);
        }
      }
    }
  }

  const touchesRoad = (b: Building) => {
    const s = BUILDINGS[b.type].size;
    for (let i = 0; i < s; i++)
      for (const [x, y] of [[b.x + i, b.y - 1], [b.x + i, b.y + s], [b.x - 1, b.y + i], [b.x + s, b.y + i]]) {
        if (x >= 0 && y >= 0 && x < n && y < n && connectedRoad[y * n + x]) return true;
      }
    return false;
  };

  // Harmony field.
  const harmonyField = new Float32Array(n * n);
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type];
    if (!def.harmony || b.level < 1) continue;
    const s = def.size, r = def.harmonyRadius ?? 0, amount = def.harmony * levelScale(b.level);
    for (let y = b.y - r; y < b.y + s + r; y++)
      for (let x = b.x - r; x < b.x + s + r; x++) {
        if (x >= 0 && y >= 0 && x < n && y < n) harmonyField[y * n + x] += amount;
      }
  }

  // Smoke field.
  const smokeField = new Float32Array(n * n);
  for (const b of state.buildings) {
    const amount = (SMOKE[b.type] ?? 0) * smokeTechMult(state);
    if (!amount || b.level < 1) continue;
    const s = BUILDINGS[b.type].size, r = SMOKE_RADIUS;
    for (let y = b.y - r; y < b.y + s + r; y++)
      for (let x = b.x - r; x < b.x + s + r; x++) {
        if (x >= 0 && y >= 0 && x < n && y < n) smokeField[y * n + x] += amount;
      }
  }

  let residents = 0, workersNeeded = 0, assigned = 0, buildersBusy = 0;
  const pre: { b: Building; connected: boolean; active: boolean }[] = [];
  for (const b of state.buildings) {
    const def = BUILDINGS[b.type];
    // The masons of a great work are its own.
    if (b.construction && !isWay(b.type) && !(isWork(b.type) && b.level > 0)) buildersBusy++;
    const connected = !def.needsRoad || touchesRoad(b);
    const active = b.level >= 1 && connected;
    pre.push({ b, connected, active });
    assigned += b.workers ?? 0;
    if (!active) continue;
    residents += Math.round((def.residents ?? 0) * levelScale(b.level));
    if (b.type === "harbour") residents += Math.min(state.settlers ?? 0, settlerRoom(b.level));
    workersNeeded += jobsAt(b.type, b.level);
  }
  // Assigned workers turn up in building order until the residents run out
  // (a demolished cottage can leave more assignments than people).
  const staffedById = new Map<number, number>();
  // The sick stay home: the last workplaces in building order go short.
  const sick = Math.min(residents, state.sick ?? 0);
  // Nor do soldiers work.
  const soldiers = Math.min(residents, soldiersOf(state));
  let present = Math.max(0, residents - sick - soldiers), staffedTotal = 0;
  for (const { b, active } of pre) {
    if (!BUILDINGS[b.type].workers) continue;
    const n = active ? Math.min(b.workers ?? 0, jobsAt(b.type, b.level), present) : 0;
    present -= n;
    staffedTotal += n;
    staffedById.set(b.id, n);
  }
  const workforce = workersNeeded === 0 ? 1 : staffedTotal / workersNeeded;
  const idle = Math.max(0, residents - assigned - soldiers);
  let storage = BASE_STORAGE;

  const activeIds = new Set(pre.filter((o) => o.active).map((o) => o.b.id));
  const horses = stableLevel(state, (b) => activeIds.has(b.id));
  // The river freezes in winter: no wheel turns and no barge runs.
  const river: RiverWorks[] = seasonAt(state, state.time).season === "winter" ? [] : pre
    .filter(({ b, active }) => active && (b.type === "watermill" || b.type === "landing") && !b.strike && !b.fire && !b.flood)
    .map(({ b }) => ({ b, crew: (staffedById.get(b.id) ?? 0) / jobsAt(b.type, b.level) }));
  const pavedAt = (i: number) => pavedOf(byId.get(occupancy[i]) ?? {});
  const { fed } = waterworks(state), pots = potteries(state);
  const reports = new Map<number, BuildingReport>(), quarters = quarterBonuses(state), below = stairsTo(state);
  for (const { b, connected, active } of pre) {
    const def = BUILDINGS[b.type];
    let terrainMult = 1;
    if (def.likes) {
      let count = 0;
      const s = def.size;
      for (let y = b.y - 2; y < b.y + s + 2; y++)
        for (let x = b.x - 2; x < b.x + s + 2; x++) if (terrainAt(terrain, x, y) === def.likes && !occupancy[y * n + x]) count++; // not what a road has cut away
      terrainMult = 1 + Math.min(ADJACENCY_CAP, count * ADJACENCY_BONUS);
    }
    const step = doorstep(ways, pavedAt, b.x, b.y, def.size), paving = def.workers ? 1 + PAVE_HAUL * step.way : 1;
    let harmony = 0;
    for (const [x, y] of footprint(b)) harmony = Math.max(harmony, harmonyField[y * n + x]);
    if (isHome(b.type)) harmony += streetHarmony(state) + (PAVING[step.door + 1]?.harmony ?? 0);
    let smoke = 0;
    if (isHome(b.type) && b.type !== "townhall") for (const [x, y] of footprint(b)) smoke = Math.max(smoke, smokeField[y * n + x]);
    const jobs = def.workers ? jobsAt(b.type, b.level) : 0;
    const staffed = staffedById.get(b.id) ?? 0;
    const haul = HAULED.includes(b.type) ? haulMult(horses, haulBonus(state)) : 1;
    const mill = millMult(river, b), barge = bargeMult(river, b);
    let district = 1, bloom = 1;
    const plates = isHome(b.type) ? pots.reduce((m, o) => (gap(o, b) <= POT_REACH ? Math.max(m, potTax(o.level)) : m), 0) : 0;
    const quarter = quarters.get(b.id) ?? 1;
    const treats: BuildingReport["treats"] = {};
    const produces: BuildingReport["produces"] = {};
    const consumes: BuildingReport["consumes"] = {};
    if (active) {
      const ls = levelScale(b.level);
      // A bathhouse with no water stays shut.
      const work = b.type === "bathhouse" && !fed.has(b.id) ? 0 : (def.workers ? staffed / jobs : 1) * (b.type === "lodge" ? huntMult(state) : b.type === "park" ? parkMult(state) : 1);
      storage += Math.round((def.storage ?? 0) * ls * work * quarter);
      if (active && DISTRICT_TYPES.includes(b.type)) {
      const near = pre.filter((o) => o.active && o.b !== b && o.b.type === b.type && gap(o.b, b) <= 2).length;
      district = 1 + Math.min(DISTRICT_CAP, near) * DISTRICT_BONUS;
    }
    if (b.type === "apiary") bloom = 1 + BLOOM_BONUS * Math.min(BLOOM_CAP, pre.filter((o) => o.active && BLOOM_TYPES.includes(o.b.type) && gap(o.b, b) <= BLOOM_RADIUS).length);
    if (b.type === "orchard" && pre.some((o) => o.active && o.b.type === "apiary" && gap(o.b, b) <= BLOOM_RADIUS)) bloom = 1 + POLLINATION;
    for (const [g, v] of Object.entries(TREATS[b.type] ?? {}) as [Treat, number][]) treats[g] = v * ls;
    const out = ls * work * terrainMult * district * quarter * bloom * haul * paving * mill * barge * (below.has(b.id) ? 1 + STAIR_GAIN : 1) * (isHome(b.type) ? harmonyMult(harmony) * smokeMult(smoke) * fineMult(b) * (1 + plates) : 1);
      const pace = paceOf(b);
      const spec = specOf(b);
      for (const [r, v] of Object.entries(def.produces ?? {}) as [Resource, number][]) produces[r] = v * out * (pace?.out ?? 1) * (spec?.out ?? 1);
      for (const [r, v] of Object.entries(def.consumes ?? {}) as [Resource, number][]) consumes[r] = v * ls * work * (pace?.inputs ?? 1) * materialMult(state, b.type);
      // Visitors pay to see each piece on show.
      if (b.type === "museum") produces.coins = (produces.coins ?? 0) + (state.relics?.length ?? 0) * RELIC_COINS * relicPayMult(state) * out;
      const fine = fineShare(state, b);
      if (fine) produces.fine = Object.entries(produces).reduce((n, [r, v]) => n + (r === "coins" ? 0 : v ?? 0), 0) * fine;
      for (const [r, v] of Object.entries(spec?.extra ?? {}) as [Resource, number][]) produces[r] = (produces[r] ?? 0) + v * out;
    }
    reports.set(b.id, { id: b.id, active, connected, district, quarter, terrainMult, harmony, smoke, jobs, staffed, produces, consumes, bloom, haul, paving, mill, barge, treats, plates });
  }

  storage = Math.round(storage * storageMult(state) * underStorage(state));
  return {
    occupancy, reports, residents, workersNeeded, assigned, idle, sick, soldiers, workforce, storage, townhallLevel, buildersBusy, horses,
  };
}

// ---------------------------------------------------------------------------
// Simulation
// ---------------------------------------------------------------------------

const HOUR = 3_600_000;
/** Coins are a currency, not a good: not limited by storage. */
const UNCAPPED: Resource[] = ["coins"];

function capAdd(res: Record<Resource, number>, r: Resource, amount: number, cap: number) {
  if (UNCAPPED.includes(r)) res[r] += amount;
  else if (res[r] < cap) res[r] = Math.min(cap, res[r] + amount);
}

/** Simulate `dtMs` of production with a fixed layout. Mutates `res`. */
function step(state: GameState, a: Analysis, res: Record<Resource, number>, t: number, dtMs: number) {
  const primaries: [BuildingReport, number][] = [], converters: [BuildingReport, number][] = [], houses: [BuildingReport, number][] = [];
  for (const b of state.buildings) {
    const r = a.reports.get(b.id)!;
    if (!r.active) continue;
    // Mood speeds or slows workplaces; strikers make nothing. Read at the start of the step.
    const m = outputMult(state, b, t);
    if (isHome(b.type)) houses.push([r, m]);
    else if (Object.keys(r.consumes).length) converters.push([r, m]);
    else primaries.push([r, m]);
  }
  const h = dtMs / HOUR;
  // The herds get their hay before the bakers and brewers get at the grain.
  feedHerds(state, res, t, h);
  for (const [r, m] of primaries)
    for (const [k, v] of Object.entries(r.produces) as [Resource, number][]) capAdd(res, k, v * h * m, a.storage);
  // Winter: cottages burn wood before any sawmill gets it (homes come first).
  const season = seasonAt(state, t).index;
  const woodNeed = firewoodNeed(state, a, season) * h;
  const warm = woodNeed > 0 ? Math.min(1, res.wood / woodNeed) : 1;
  res.wood = Math.max(0, res.wood - woodNeed * warm);
  for (const [r, m] of converters) {
    let f = m;
    for (const [k, v] of Object.entries(r.consumes) as [Resource, number][]) if (v > 0) f = Math.min(f, res[k] / (v * h));
    f = Math.max(0, f);
    for (const [k, v] of Object.entries(r.consumes) as [Resource, number][]) res[k] = Math.max(0, res[k] - v * h * f);
    for (const [k, v] of Object.entries(r.produces) as [Resource, number][]) capAdd(res, k, v * h * f, a.storage);
  }
  // Trade routes: send what the neighbour wants, as far as the store allows, and get paid in kind.
  for (const { nb, send, get } of activeRoutes(state, a)) {
    const f = Math.max(0, Math.min(1, res[nb.wants] / (send * h)));
    res[nb.wants] = Math.max(0, res[nb.wants] - send * h * f);
    capAdd(res, nb.sells, get * h * f, a.storage);
  }
  // Houses share the food evenly (winter appetites are bigger): half bread and
  // half fish when there is both; whichever is left makes up a shortfall.
  const breadNeed = houses.reduce((s, [r]) => s + (r.consumes.bread ?? 0) * h, 0) * breadMult(season) * lawBreadMult(state);
  let ateBread = Math.min(res.bread, breadNeed / 2);
  let ateFish = Math.min(res.fish, breadNeed / 2);
  ateBread += Math.min(res.bread - ateBread, breadNeed - ateBread - ateFish);
  ateFish += Math.min(res.fish - ateFish, breadNeed - ateBread - ateFish);
  res.bread -= ateBread;
  res.fish -= ateFish;
  // Bare shelves upstairs: the larders under the town.
  const laidBy = eatFromLarder(state, breadNeed - ateBread - ateFish);
  ateBread += laidBy.bread;
  ateFish += laidBy.fish;
  feedArmy(state, res, h);
  const fed = breadNeed > 0 ? (ateBread + ateFish) / breadNeed : 1;
  if (state.challenge?.scenario && fed < 0.95) state.challenge.scenario.hungry += h * 3_600_000;
  if (breadNeed > 0) state.varied = ateBread > 0 && ateFish > 0;
  const factor = fed + (1 - fed) * UNFED_HOUSE_FACTOR;
  // Townhouses buy luxuries, shared evenly; each one supplied raises their taxes.
  const luxury: Partial<Record<Resource, number>> = {};
  for (const g of LUXURIES) {
    const need = houses.reduce((s, [r]) => s + (r.consumes[g] ?? 0) * h, 0);
    if (need <= 0) continue;
    const ate = Math.min(res[g], need);
    res[g] -= ate;
    luxury[g] = ate / need;
  }
  if (Object.keys(luxury).length) state.luxury = luxury;
  // Fruit and honey, shared evenly among the homes that like them. No one misses them when there are none.
  const treats: Partial<Record<Treat, number>> = {};
  for (const g of TREAT_GOODS) {
    const need = houses.reduce((s, [r]) => s + (r.treats[g] ?? 0) * h, 0), ate = Math.min(res[g], need);
    if (ate <= 0) continue;
    res[g] -= ate;
    treats[g] = ate / need;
  }
  if (state.treats || Object.keys(treats).length) state.treats = treats;
  // A burning cottage pays no taxes (m is 0).
  const taxWonder = taxMult(state);
  // The council's wages (council.ts), paid as the hours pass.
  res.coins = Math.max(0, res.coins - councilWage(state) * h) + techIncome(state, res.coins) * h;
  for (const [r, m] of houses) {
    const lux = luxTax(r.consumes, luxury) * treatTax(r.treats, treats);
    capAdd(res, "coins", (r.produces.coins ?? 0) * h * factor * m * lux * taxWonder, a.storage);
  }
  stepMood(state, a, fed, t, dtMs, warm);
}

/** Residents of each class in working homes, as `analyze` counts them (the Town Hall's own are cottagers). */
export function classCounts(state: GameState, a: Analysis = analyze(state)) {
  return CLASSES.map((c) => ({
    ...c,
    n: state.buildings.filter((b) => (b.type === c.home || (c.home === "house" && b.type === "townhall")) && a.reports.get(b.id)?.active)
      .reduce((s, b) => s + Math.round((BUILDINGS[b.type].residents ?? 0) * levelScale(b.level)), 0),
  }));
}

/** Longest real time we catch up on after an absence. */
export const MAX_OFFLINE_MS = 7 * 24 * HOUR;

/**
 * Bring the state forward to `now`, applying production and finishing any
 * construction whose time has come, in order. Pure: returns a new state.
 */
/** The layout, worked out only if somebody looks at it. Most of what `advance` checks for is not due, and a large town is slow to study a dozen times a second. */
const whenAsked = (s: GameState): Analysis => {
  let a: Analysis | undefined;
  return new Proxy({} as Analysis, { get: (_, key) => (a ??= analyze(s))[key as keyof Analysis] });
};
/** As `analyze` gives it. */
const townhallOf = (s: GameState) => s.buildings.find((b) => b.type === "townhall")?.level ?? 0;

export function advance(state: GameState, now: number): GameState {
  if (now <= state.time) return state;
  const s: GameState = structuredClone(state);
  s.seasonEpoch ??= s.time;
  // Saves from before a resource existed (fish) hold none of it.
  for (const r of RESOURCES) s.resources[r] ??= 0;
  keepHerds(s);
  watchHomes(s, Math.max(s.time, now - MAX_OFFLINE_MS));
  let t = Math.max(s.time, now - MAX_OFFLINE_MS);
  while (t < now) {
    const a = analyze(s);
    // Seasons change output and needs, so a season change ends a span too.
    let nextEvent = Math.min(now, nextSeasonChange(s, t));
    // Fires start and spread on fire ticks, and burn out at their own times.
    // Fires and sickness both move on town ticks.
    if (fireSeason(s, t) || sicknessSeason(s, t) || floodSeason(s, t)) nextEvent = Math.min(nextEvent, nextFireTick(s, t));
    for (const b of s.buildings) if (b.fire && b.fire.endsAt > t) nextEvent = Math.min(nextEvent, b.fire.endsAt);
    // Silt ends with summer, a season change, so it needs no event of its own.
    for (const b of s.buildings) if (b.flood && b.flood.endsAt > t) nextEvent = Math.min(nextEvent, b.flood.endsAt);
    for (const b of s.buildings) if (b.construction && b.construction.endsAt > t) nextEvent = Math.min(nextEvent, b.construction.endsAt);
    // A disaster striking or ending changes output.
    nextEvent = Math.min(nextEvent, nextOmenChange(s, t), nextWorldEventChange(t));
    // Visitors may arrive every half hour; wolves change output while they stay.
    nextEvent = Math.min(nextEvent, nextVisitTick(s, t));
    if (s.visitor && s.visitor.leavesAt > t) nextEvent = Math.min(nextEvent, s.visitor.leavesAt);
    // Dilemmas may come every few hours, run out, and their effects end.
    nextEvent = Math.min(nextEvent, nextDilemmaTick(s, t));
    if (s.dilemma && s.dilemma.until > t) nextEvent = Math.min(nextEvent, s.dilemma.until);
    for (const m of s.modifiers ?? []) if (m.until > t) nextEvent = Math.min(nextEvent, m.until);
    // Bandits may be sighted on a raid tick, and fight when they arrive.
    nextEvent = Math.min(nextEvent, nextRaidTick(s, t), nextTheftTick(s, t), nextCurtain(s, t), nextEngine(s, t), nextColony(s, t), nextHolding(s, t), nextWeds(s, t), nextWoods(s, t), nextVale(s, t));
    nextEvent = Math.min(nextEvent, nextScenario(s, t), nextPlan(s, t), nextRaise(s, t), nextBank(s, t), nextField(s, t), nextPost(s, t), nextGround(s, t), nextMystery(s, t), nextPets(s, t), nextMenu(s, t), nextBloom(s, t), nextCapsule(s, t), nextChores(s, t), nextHomes(s, t));
    if (s.raid && s.raid.at > t) nextEvent = Math.min(nextEvent, s.raid.at);
    // The weather changes output, and a storm may strike as it begins.
    nextEvent = Math.min(nextEvent, nextWeatherChange(s, t));
    // Caravans pay out when they come home.
    for (const c of s.caravans ?? []) if (c.returns > t) nextEvent = Math.min(nextEvent, c.returns);
    // A neighbour's cart arrives.
    if (s.aid) nextEvent = Math.min(nextEvent, nextAid(s, t));
    // Explorers, outpost wagons and boats come home.
    nextEvent = Math.min(nextEvent, nextWilds(s, t), nextFleet(s, t));
    // A planned festival ends: its guests pay up.
    if (s.guestFair) for (const at of [s.guestFair.opensAt, s.guestFair.endsAt]) if (at > t) nextEvent = Math.min(nextEvent, at);
    if (s.festival && (s.festivalUntil ?? 0) > t) nextEvent = Math.min(nextEvent, s.festivalUntil!);
    // The rival lord's next move.
    nextEvent = Math.min(nextEvent, nextLord(s, t));
    // Soldiers finish training, and the wounded get up.
    nextEvent = Math.min(nextEvent, nextArmy(s, t), nextMarch(s, t));
    // Hired heroes move on.
    for (const h of s.heroes ?? []) if (h.until > t) nextEvent = Math.min(nextEvent, h.until);
    // A ship is due at the harbour.
    if (s.buildings.some((b) => b.type === "harbour")) nextEvent = Math.min(nextEvent, nextShip(s, t));
    // The packet barge's timetable.
    nextEvent = Math.min(nextEvent, nextPacket(s, t));
    // The midsummer race.
    if (s.buildings.some((b) => b.type === "stables")) nextEvent = Math.min(nextEvent, nextRace(s, t).at);
    // A finished study changes rates from that moment.
    for (const study of studiesOf(s)) if (study.endsAt > t) nextEvent = Math.min(nextEvent, study.endsAt);
    // So does a finished course.
    const course = s.school?.course;
    if (course && course.endsAt > t) nextEvent = Math.min(nextEvent, course.endsAt);
    const span = nextEvent - t;
    const stepMs = Math.max(60_000, span / 500);
    for (let done = 0; done < span; ) {
      const dt = Math.min(stepMs, span - done);
      step(s, a, s.resources, t + done, dt);
      done += dt;
    }
    t = nextEvent;
    const finished: Building[] = [];
    for (const b of s.buildings) {
      if (b.construction && b.construction.endsAt <= t) {
        b.level = b.construction.toLevel;
        delete b.construction;
        if (b.burned && b.level >= b.burned) delete b.burned;
        finished.push(b);
        workFinished(s, b, t);
        if (b.type === "townhall") { earnBoost(s, "gold"); earnBoost(s, "horn"); }
      }
    }
    workPlans(s, t);
    workRaises(s, t);
    resolveBank(s, t);
    resolveFields(s, t);
    resolvePost(s, t);
    resolveHomes(s, t);
    for (const id of resolveResearch(s, t)) chronicle(s, t, `The scholars completed ${TECHS[id].name}.`);
    if (s.army) resolveMarches(s, whenAsked(s), t);
    for (const c of resolveCaravans(s, t)) {
      const m = MARKETS.find((x) => x.id === c.market);
      chronicle(s, t, c.robbed
        ? `Robbers waylaid the caravan back from ${m?.name}: it brought home only ${c.coins.toLocaleString("en")} coins.`
        : `The caravan came home from ${m?.name} with ${c.coins.toLocaleString("en")} coins.`);
    }
    if (s.aid) resolveAid(s, whenAsked(s), t);
    if (s.buildings.some((b) => b.type === "stables")) {
      const at = whenAsked(s);
      resolveRace(s, at.horses, at.townhallLevel, t);
    }
    for (const h of s.heroes ?? []) if (h.until <= t) addRelic(s, keepsakeOf(h.id), t);
    resolveHeroes(s, t);
    resolveFestival(s, t);
    if (s.survey || s.outposts || s.fleet) {
      const at = whenAsked(s);
      resolveWilds(s, at, t);
      resolveFleet(s, at, t);
    }
    if (s.buildings.some((b) => b.type === "harbour")) resolveShips(s, whenAsked(s), t);
    if (s.packet || s.buildings.some((b) => b.type === "landing")) resolvePacket(s, whenAsked(s), t);
    const taught = resolveSchool(s, t);
    if (taught) chronicle(s, t, `${taught.seats} residents finished a course in ${TRADES[taught.trade].name.toLowerCase()}.`);
    for (const b of finished) if (b.type === "townhall") chronicle(s, t, `The Town Hall rose to level ${b.level}.`);
    const sz = seasonAt(s, t);
    if (sz.index === 0 && sz.startsAt === t && sz.year > 1) chronicle(s, t, `Spring came, and with it year ${sz.year}.`);
    for (const b of resolveFires(s, t)) {
      trimCrew(b);
      chronicle(s, t, `Fire! The ${BUILDINGS[b.type].name.toLowerCase()} burned and fell to level ${b.level}.`);
    }
    const flooded = resolveFloods(s, t);
    if (flooded.length) chronicle(s, t, `The river burst its banks and flooded ${flooded.length === 1 ? `the ${BUILDINGS[flooded[0].type].name.toLowerCase()}` : `${flooded.length} buildings`}.`);
    resolveSickness(s, whenAsked(s), t);
    resolveStock(s, finished, t, (s.heroes ?? []).some((h) => h.id === "ranger"));
    resolveVisitors(s, whenAsked(s), t);
    const choice = resolveDilemmas(s, whenAsked(s), t);
    if (choice) chronicle(s, t, `${choice} (No answer was given in time.)`);
    resolveArmy(s, t);
    resolveGround(s, t);
    resolveMystery(s, t);
    resolvePets(s, t);
    resolveBloom(s, t);
    const fought = resolveRaids(s, whenAsked(s), t);
    if (fought) chronicle(s, t, fought.held
      ? `Bandits came, ${fought.strength} strong, and were driven off by ${fought.defence} defenders. The town paid a bounty of ${fought.bounty} coins.`
      : `Bandits, ${fought.strength} strong, overran ${fought.defence} defenders and made off with ${Object.values(fought.lost ?? {}).reduce((x, y) => x + (y ?? 0), 0).toLocaleString("en")} goods.`);
    if (s.challenge?.scenario) resolveScenario(s, whenAsked(s), t, fought?.held);
    if (s.raid && s.raid.at === t + RAID_WARN_MS) chronicle(s, t, `Bandits were sighted on the road, ${s.raid.strength} strong.`);
    resolveEngines(s, t);
    resolveHolding(s, t);
    if (s.colony && s.colony.next <= t) resolveColony(s, whenAsked(s), t);
    if (s.colony) resolveVale(s, whenAsked(s), t);
    resolveWoods(s, townhallOf(s), t, (s.heroes ?? []).some((h) => h.id === "ranger"));
    resolveWeds(s, townhallOf(s), t);
    const played = resolveShow(s, t);
    if (played) chronicle(s, t, `The curtain fell on “${PLAYS[played.play].name}”: ${played.coins} coins at the door.`);
    const theft = resolveThefts(s, t), robbed = theft && s.buildings.find((b) => b.id === theft.id);
    if (theft && robbed) chronicle(s, t, theft.caught
      ? `A thief was caught at the ${BUILDINGS[robbed.type].name.toLowerCase()} and fined ${theft.n} coins.`
      : `A thief broke into the ${BUILDINGS[robbed.type].name.toLowerCase()} and got away with ${theft.n} ${RESOURCE_META[theft.res].label.toLowerCase()}.`);
    resolveLord(s, whenAsked(s), t);
    // A finished workplace takes on idle residents, up to its new job count.
    if (finished.some((b) => BUILDINGS[b.type].workers)) {
      let idle = analyze(s).idle;
      for (const b of finished) {
        const take = Math.min(idle, jobsAt(b.type, b.level) - (b.workers ?? 0));
        if (take > 0) {
          b.workers = (b.workers ?? 0) + take;
          idle -= take;
        }
      }
    }
    // The steward's round (chores.ts).
    if (s.chores?.on.length && t % ROUND_MS === 0) workChores(s, t);
  }
  s.time = now;
  if (ordersDue(s, now)) refreshOrders(s, whenAsked(s), now);
  for (const name of resolveQuests(s, townhallOf(s), now)) chronicle(s, now, `${name} gave up waiting for their delivery, and thought a little less of the town.`);
  // Titles and achievements are checked once, at the end: they only ever add coins and reputation.
  resolveHonours(s, analyze(s), now);
  rollWeek(s, now);
  resolveScouting(s, now);
  resolveDiplomacy(s, now);
  recordHistory(s, now);
  resolveFamilies(s, state.time, now);
  resolveCouncilXp(s, state.time, now);
  resolveChallenge(s, now);
  resolveElection(s, state.time, now);
  resolveFinds(s, now);
  resolveTreasure(s);
  resolveFavours(s, now);
  resolveJobs(s);
  resolveWager(s, now);
  workPlans(s, now);
  workRaises(s, now);
  return s;
}

/**
 * Saves from before worker assignment have no `workers` on buildings. Staff
 * them as the old rules did in effect: everyone works, in building order.
 * Pure; returns the input untouched when there is nothing to do.
 */
export function migrate(state: GameState): GameState {
  // Fires used to take a level and leave its workers behind.
  if (state.buildings.some((b) => (b.workers ?? 0) > jobsAt(b.type, b.level))) { state = structuredClone(state); state.buildings.forEach(trimCrew); }
  if (state.goalSet !== GOAL_SET) state = { ...state, goalSet: GOAL_SET, ...(state.goal === undefined ? {} : { goal: goalsNow(state.goal) }) };
  const missing = RESOURCES.some((r) => state.resources[r] === undefined);
  if (!missing && !state.buildings.some((b) => BUILDINGS[b.type].workers && b.workers === undefined)) return state;
  const s = structuredClone(state);
  for (const r of RESOURCES) s.resources[r] ??= 0;
  let free = analyze(s).idle;
  for (const b of s.buildings) {
    if (!BUILDINGS[b.type].workers || b.workers !== undefined) continue;
    b.workers = b.level >= 1 ? Math.min(free, jobsAt(b.type, b.level)) : 0;
    free -= b.workers;
  }
  return s;
}

/** Net per-hour rates at full supply, for the HUD. */
/** Every town-wide multiplier on home taxes: wonders, the guild, laws, the council and the mayor. */
export const taxMult = (state: GameState) => wonderTaxMult(state) * guildTaxMult(state) * lawTaxMult(state) * councilTaxMult(state) * mayorTaxMult(state) * relicTaxMult(state) * techTaxMult(state) * worksTaxMult(state) * stewardTax(state);

export function netRates(state: GameState, a: Analysis = analyze(state)) {
  const net = Object.fromEntries(RESOURCES.map((r) => [r, 0])) as Record<Resource, number>;
  const season = seasonAt(state, state.time).index, bread = breadMult(season);
  let food = 0;
  for (const b of state.buildings) {
    const r = a.reports.get(b.id);
    if (!r) continue;
    const m = outputMult(state, b);
    // Home taxes also carry the town-wide tax multipliers, as the simulation applies them.
    const tax = isHome(b.type) ? taxMult(state) : 1;
    for (const [k, v] of Object.entries(r.produces) as [Resource, number][]) net[k] += v * m * (k === "coins" ? tax : 1);
    if (isHome(b.type)) {
      food += (r.consumes.bread ?? 0) * bread;
      for (const g of LUXURIES) net[g] -= r.consumes[g] ?? 0;
    } else for (const [k, v] of Object.entries(r.consumes) as [Resource, number][]) net[k] -= v * m;
  }
  for (const g of TREAT_GOODS) {
    const need = [...a.reports.values()].reduce((n, r) => n + (r.treats[g] ?? 0), 0);
    net[g] -= state.resources[g] >= 1 ? need : Math.min(need, net[g]);
  }
  net.coins += techIncome(state, state.resources.coins) - councilWage(state);
  for (const { nb, send, get } of activeRoutes(state, a)) {
    net[nb.wants] -= send;
    net[nb.sells] += get;
  }
  // Cottages eat half bread, half fish when there is both, else whichever there is.
  const hasBread = state.resources.bread >= 1 || net.bread > 0, hasFish = state.resources.fish >= 1 || net.fish > 0;
  const fishShare = hasFish ? (hasBread ? 0.5 : 1) : 0;
  net.bread -= food * (1 - fishShare);
  net.fish -= food * fishShare;
  net.bread -= rationsOf(state);
  net.wood -= firewoodNeed(state, a, season);
  net.grain -= hayNeed(state, state.time);
  return net;
}
