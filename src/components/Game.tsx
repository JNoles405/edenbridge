"use client";

import { CrestDesigner } from "./crest";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ANIMALS, SITES, searchRuin, ruinPay, siteAt, type SiteKind, showFor, BASKETS, FINDS, WORKS, STAGE_HOURS, buildPen, doFavour, findsOpen, giveToWork, pickFind, refuseFavour, isWork, buyFromShip, loadCrate, loadShip, welcomeSettlers, isWay, type Who, accuse, answerEnvoy, searchTown, prepareSiege, meetLord, endLord, LORD, LORD_ENDINGS, SIEGE_PREPS, SPY_BOUNTY, ACCUSE_MOOD, hireHero, HEROES, prepareRace, PREPS, horseName, BUILDINGS, CENTER, suggestSpot, backFaction, FACTIONS, toggleGate, tradeStock, STOCK, putOn, PLAYS, foundColony, supplyColony, growColony, retrainColony, makeEngine, ENGINES, strengthenWalls, buySmuggled, gazetteYears, townAtStep, timelapseStep, crestOf, setCrest, newChallengeTown, challengeCurrent, completeStage, chooseEnding, openChapter, wetPlot, drainBlocker, drainMarsh, drainCost, MARSH_MULT, openMidwinterGift, sendFeast, MAP_SIZE, RESOURCES, advance, analyze, assignWorkers, declineOrder, deliverFair, fulfilOrder, holdFestival, settleStrike, migrate, checkPlacement, demolish, terrainOf, move,
  PLOTS_PER_LEVEL, plotsBought, wetPlots, fitClock, hushClock, clockGoing, hoursAt, settleDuel, duelPrize, drawMaze, thankMaze, mazeThanks, walkMaze, mazeOf, bandOf, buyInstrument, giveConcert, partsIn, takeOn, TUNES, chartStars, lookInto, ruleCase, bidDice, callDice, shakeDice, sitDice, bidSale, leaveSale, nextOrnament, standRarity, nextDayIn, setZone, dayLeft, type DayShow, breakThrough, digUnder, fitUnder, pickBeds, stockLarder, holdGames, practise, arrangeHall, buyPiece, hallGuest, showRound, bringIn, guardField, plantField, FIELD_CROPS, holdLanterns, THANKS, dropWish, keepWish, promiseWish, wishPlace, wishesOf, LOST, dropWalk, finishWalk, walkAskOf, walkBlocker, walkPay, foundTown, giveUpTown, goToTown, seeLands, judge, freshPaper, openPaper, type Paper, startJourney, chooseJourney, searchEnd, headHome, welcomeBoat, type MarvelId, buryCapsule, openCapsule, PLOT, plotXY, rideBalloon, rideBlocker, ridePay, balloonField, enterShow, tendShow, seeShow, takeApprentice, takeLesson, showMasterpiece, GIFTS, type Trade, cook, serveDish, DISHES, feedStray, adoptStray, takeFind, fightFire, chainBlocker, awayNews, type AwayNews, searchRoom, askPerson, nameThief, standsFor, type MysteryStep, explorePlace, growOutpost, buildBoat, sendBoat, portById, type OutpostKind, netRates, newGame, seasonAt, setShift, claimJob, swapJob, JOBS_PER_KEYSTONE, setPace, answerDilemma, fulfilQuest, sellFine, FINE_VALUE, choosePath, PATHS, renameTown, foundDaughterTown, LEGACY_TOWNHALL, advise, type AdviceFix, helpFolk, FOLK, claimWeekly, notices, passLaw, LAWS, specialise, specOf, appoint, councillorName, scout, scoutBlocker, scoutCost, SCOUT_MS, attackCamp, signAlliance, declareRivalry, holdContest, makePeace, startExpedition, returnExpedition, EXPEDITIONS, neighbourTowns, DILEMMA_META, startCourse, cancelCourse, TRADES, ACHIEVEMENTS, TITLES, place, upgrade, upgradeCost, canAfford, startResearch, buildBridge, setRoute, cancelResearch, studiesOf, scholarsFree, TECHS, claimGoal, claimDaily, nextClaim, callMilitia, sendCaravan, pave, buyMaterials, weatherAt, MARKETS, buyLand, landCost, landOf, plotOf, RESOURCE_META, type Resource, type Place, currentGoal, acceptVisitor, answerVale, taxVale, guardVale, recallVale, answerAsk, askText, chapelOf, setHunt, HUNT_PLANS, dismissVisitor, VISITOR_META,
  type BuildingType, type GameState, type ResourceBag, type Result, TROOP_META, escortCaravan, marchOnPlace, lostPlace, type Force, type Tactic, bedsOf, dismissTroops, marchOnCamp, setTactic, soldiersOf, trainTroops, type Battle,
  LETTERS_TOWNHALL, answerLetter, type ArcId, clearLoan, putAway, takeLoan, takeOut, dig, frontOf, joinMap, mapClue, treasureOf, type Dug, dropRaise, fillJobs, queueRaises, raiseFirst, raisesOf, RAISES_TOWNHALL, dayOf, ISLE_TOWNHALL, PLANS_TOWNHALL, planAt, planBlocker, planFirst, pausePlans, plansOf, rubOut, dressUp, setForm, keepPrizes, startDelve, delveGo, delveDo, delveHome, opened, type Feature, SEASON_META, householdOf, type Season, SCENARIOS, newScenarioTown, wake, type ScenarioId, layLane, medalOf, pastimeBlocker, playPastime, type PastimeId,
  inbox, asking, todayShare,
  questLog, questsWaiting, type QuestAct, type FolkId, type Metric, answerWager, wagerText, wagerEnds, hearBounty, takeBounty, bountyBack, BOUNTY_GRADES, type BountyTale, pickPerk, perkRank, perksToPick, STEWARD_PERKS, TROPHIES, trophyHall,
  type Made, COPY_SIDE, DESIGN_PARTS, copyStreet, designsOf, dropDesign, fitDesign, keepDesign, stampCorner, stampDesign, turned, type Design,
  QUARTER_MOST, clearQuarter, layQuarter, paintQuarter, quarterKinds, quarterRoom, type QuarterKind,
  SHAPE_TOWNHALL, shapeBlocker, shapeLand, stopGround, type Tool,
  FINE_NAMES,
} from "@/game";
import { Mark, Rich } from "./glyph";
import { centerOn, drawFrame, screenToTile, type Camera, type Ghost } from "@/render/renderer";
import { buildingAt } from "@/render/pick";
import { personAt, placeOf, somebodyOut } from "@/render/folk";
import { thoughtAt } from "@/render/wishers";
import { petAt, strokePet } from "@/render/critters";
import { findAt, lostAt } from "@/render/ages";
import { badgeAt } from "@/render/badges";
import { SiteSheet } from "./badges";
import { Sheet } from "./scenarios";
import { campSpot } from "@/render/siege";
import { LordCard } from "./lord";
import type { ColonyOrder } from "./colony";
import { HoldingVisit } from "./holding";
import { IsleCard, IsleVisit, useIsle } from "./isle";
import { BucketsView, FireCard } from "./buckets";
import { PetCard, PetSheet } from "./pets";
import { KitchenCard } from "./kitchen";
import { BloomCard, BloomSheet } from "./bloom";
import { CapsuleCard, CapsuleSheet } from "./capsule";
import { useTally } from "./tally";
import { TellSheet } from "./tell";
import { MarvelSheet, JourneyCard, JourneySheet } from "./journey";
import { BalloonCard, RideBar, RideSheet, type RideNews } from "./balloon";
import { hideSpies, rideAt, spyAt, type Ride } from "@/render/balloon";
import { ApprenticeCard, ApprenticeSheet, MasterpieceSheet } from "./apprentice";
import { bloomSpot, standing } from "@/render/year";
import { PaperCard, PaperSheet } from "./paper";
import { PastimeView } from "./pastimes";
import { LanternCard, LanternView } from "./lantern";
import { FieldsCard } from "./fields";
import { HallCard, HallView } from "./hall";
import { GamesCard, GamesView } from "./gamesday";
import { UnderCard, UnderView } from "./under";
import { SaleCard, SaleView } from "./saleroom";
import { CourtCard, CourtView } from "./court";
import { DiceCard, DiceView } from "./dice";
import { BandCard, BandView } from "./band";
import { ClockView } from "./clock";
import { MazeView } from "./maze";
import { SkyCard, SkyView } from "./stars";
import { DOING_GLYPH, Menu, ThingsPanel, type MenuItem, type NowItem } from "./menu";
import { TodayCard, dayListOf } from "./today";
import { FeastCard, YearSheet } from "./calendar";
import { TourCard, TourResult, TourSheet, useTour, type TourNews } from "./tour";
import { DelveView } from "./delve";
import { PlanSwitch, PlansCard } from "./plans";
import { Openings } from "./hints";
import { ScenarioCard, ScenarioEnd, ScenarioPicker, prizesWon, keepStars, scenarioKey, todayLink } from "./scenarios";
import { ArmyPanel, BattleView } from "./army";
import { InsideView } from "./inside";
import { MysteryBook, MysteryCard, RoomClue } from "./mystery";
import { PersonCard } from "./person";
import { WalkBar, WalkCard, type Said, type WalkDo } from "./walk";
import { BoostGain, BoostsPanel, type Hurry } from "./boosts";
import { AskPanel } from "./ask";
import { LedgerPanel } from "./ledger";
import { LetterCard, LetterSheet, LettersPanel } from "./letters";
import { Loading } from "./loading";
import { LoadingView } from "./loadingview";
import { BankCard, BankPanel } from "./bank";
import { TreasureCard, TreasureFound, TreasurePanel } from "./treasure";
import { askPlayersFor } from "./together";
import { askTown, cartFrom } from "@/game";
import { DOINGS, DOING_IDS, firstTown, knows, meetThing, newThing, thingOf, thingOpen, thingWhere, type DoingId } from "@/game";
import { BOOSTS, blowHorn, boostsGained, hurryBuilding, hurryStudy, ringBell, type BoostId } from "@/game";
import { MuseumPanel, ShipyardPanel } from "./ventures";
import { PacketPanel } from "./packet";
import { HarbourPanel, StablesPanel, TavernPanel } from "./places";
import { type PlacePanel, AwayModal, BuildInfo, BuildMenu, DaughterTownDialog, Inspector, MoodPanel, OrdersBoard, PANEL, fmt, fmtTime, ordersReady } from "./ui";
import { sound, type AudioSettings } from "@/audio/sound";
import { daylight } from "@/render/daylight";
import { CLOUD, CloudMenu, CloudSync, type CloudStatus } from "./cloud";
import { DEFAULT_PREFS, SettingsPanel, downloadSave, loadPrefs, savePrefs, type Prefs } from "./settings";
import { SocialWatch } from "./together";
import { VisitTown } from "./visit";
import { NeighboursPanel, WorldMapOnline, friendsPage } from "./social";
import { InviteWatch, InvitedCard, catchInvite } from "./invite";
import { WorldMap } from "./worldmap";
import { FirstHint } from "./hints";
import { LandsCard, TownsSheet } from "./towns";
import { PeoplePanel, SeasonPanel, SideMenu, StoresPanel, TopBar, type RailItem } from "./desktop";
import { Inbox, type InboxCards } from "./inbox";
import { ShapeBar } from "./shape";
import { QuarterBar } from "./quarters";
import { readDesign, readMade, readPaper } from "./codes";
import { madeStars, putOnShelf } from "./maker";
import { DesignsSheet, StampBar } from "./designs";
import { PhoneStrip, PhoneTabs, PlacingBar, TownSheet, isPhone, usePhone, type PhoneTab } from "./phone";
import { sendNotices } from "./notify";
import { keepRecord, readRecord } from "./record";
import { townHold, type Hold } from "./onetab";
import { InvitationCard } from "./weddings";
import { ValeCard } from "./vale";
import { JobsCard } from "./jobs";
import { BoardLine, BoardPanel, SpritePic } from "./board";
import { QuestPanel, SmallCard } from "./questlog";
import { PanelHead } from "./places";
import { AdvisorCard, ExpeditionCard, FolkCard, BridgesPanel, ChroniclePanel, DailyCard, DilemmaCard, PathCard, RaidCard, HonoursPanel, GoalCard, ResearchPanel, VisitorCard, LawsPanel, CouncilPanel, CampsCard, NightMarketCard, MidwinterCard, StoryCard, ChallengeCard } from "./research";

const SAVE_KEY = "edenbridge.save.v1";
/** The weekly challenge town saves here, never under SAVE_KEY (challenge.ts). */
const CHALLENGE_KEY = "edenbridge.challenge.v1";
const challengeBest = (week: number): number | null => { const b = readRecord().week; return b?.week === week ? b.ms : null; };
const ZOOM_MIN = 0.22, ZOOM_MAX = 2.6;
const UNDO_MS = 30_000;

/** A phone: only one sheet fits, so opening one closes the other. */
const narrow = isPhone;

/** Where a save that would not load is kept, so it is never overwritten by a new town. */
const RESCUE_PREFIX = "edenbridge.save.rescue.";

type Away = { seconds: number; gains: ResourceBag; begun?: number; news: AwayNews[] };
type Loaded = { state: GameState; away: Away | null } | { broken: string };

function load(): Loaded {
  const now = Date.now();
  const raw = localStorage.getItem(SAVE_KEY);
  try {
    if (raw) {
      const saved = JSON.parse(raw) as GameState;
      if (saved.version === 1) {
        const state = advance(migrate(saved), now);
        const seconds = (now - saved.time) / 1000;
        const gains: ResourceBag = {};
        for (const r of RESOURCES) gains[r] = state.resources[r] - saved.resources[r];
        return { state, away: seconds > 60 ? { seconds, gains, begun: (state.planned ?? 0) - (saved.planned ?? 0), news: awayNews(migrate(saved), state) } : null };
      }
    }
  } catch (e) {
    // The save would not load: perhaps it is damaged, perhaps this version of
    // the game has a bug. Either way, never start a new town over it. Keep a
    // copy aside and let the player decide (see BrokenSave).
    console.error("Edenbridge: the save would not load", e);
    if (raw) {
      const kept = Object.keys(localStorage).some((k) => k.startsWith(RESCUE_PREFIX) && localStorage.getItem(k) === raw);
      try { if (!kept) localStorage.setItem(RESCUE_PREFIX + now, raw); } catch { /* storage full: the save itself is still there */ }
      return { broken: raw };
    }
  }
  return { state: firstTown(newGame(Math.floor(Math.random() * 2 ** 31), now)), away: null };
}

/** Shown instead of the town when the save would not load. The save stays where it is, and a copy is kept aside. */
function BrokenSave({ raw, onNew }: { raw: string; onNew: () => void }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([raw], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "edenbridge-save.json";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="absolute inset-0 grid place-items-center bg-slate-950/90 p-4">
      <div className="max-w-sm rounded-2xl bg-slate-900 p-5 text-sm text-stone-200 shadow-xl ring-1 ring-veil/10">
        <h2 className="font-display text-xl text-amber-100">Your town would not load</h2>
        <p className="mt-2 text-stone-300">Something went wrong reading your save. It is safe: nothing has been changed, and a copy is kept aside. A newer version of the game may fix it.</p>
        <div className="mt-4 flex flex-col gap-2">
          <button onClick={() => location.reload()} className="rounded-xl bg-amber-400/30 py-2 font-semibold text-amber-50 hover:bg-amber-400/40">Try again</button>
          <button onClick={download} className="rounded-xl btn-plain py-2">Download the save</button>
          <button onClick={onNew} className="rounded-xl py-2 text-stone-400 hover:bg-veil/5">Start a new town (the old save stays kept aside)</button>
        </div>
      </div>
    </div>
  );
}

/** Buildings that clink and clatter in the soundscape. */
const WORKSHOPS: BuildingType[] = ["sawmill", "smithy", "weaver", "brewery", "bakery", "glassworks", "jeweller", "printer"];


type Mode = { kind: "none" } | { kind: "build"; type: BuildingType } | { kind: "move"; id: number } | { kind: "land" } | { kind: "dig"; /** Where the walk starts. */ from?: { x: number; y: number; size: number; grid: number } } | { kind: "explore" } | { kind: "shape"; tool: Tool } | { kind: "quarter"; q: QuarterKind } | { kind: "copy" } | { kind: "stamp"; design: Design; /** Where it was tapped, on a touch screen. */ at: { x: number; y: number } | null };
/** The box from one corner to another, no longer than a design may be. */
const boxOf = (a: { x: number; y: number }, b: { x: number; y: number }, side = COPY_SIDE) => {
  const far = (from: number, to: number) => from + Math.max(1 - side, Math.min(side - 1, to - from)), x = far(a.x, b.x), y = far(a.y, b.y);
  return { x0: Math.min(a.x, x), y0: Math.min(a.y, y), x1: Math.max(a.x, x), y1: Math.max(a.y, y) };
};

/** Roads and walls are painted by dragging. */
/** Buildings too low to hide anybody behind them. */
const LOW = new Set<BuildingType>(["garden", "farm", "sheepfarm", "orchard", "drain", "well"]);
const PAINTED = new Set<BuildingType>(["road", "bridge", "wall", "aqueduct"]);

/** Shown instead of the town while another tab is playing it. */
function OtherTab() {
  return (
    <div className="absolute inset-0 grid place-items-center p-4">
      <div className="max-w-sm rounded-2xl bg-slate-900 p-5 text-sm text-stone-200 shadow-xl ring-1 ring-veil/10">
        <h2 className="font-display text-xl text-amber-100">Your town is open in another tab</h2>
        <p className="mt-2 text-stone-300">Only one tab can play at a time, so that nothing you build is lost. Close the other tab and the town opens here, or bring it here now.</p>
        <button autoFocus onClick={() => { townHold().take(); sound.unlock(); }} className="mt-4 w-full rounded-xl bg-amber-400/30 py-2 font-semibold text-amber-50 hover:bg-amber-400/40">Play here</button>
      </div>
    </div>
  );
}

// Kept outside the component: a new subscribe function on each render would let go of the town each time.
const watchHold = (f: () => void) => townHold().subscribe(f);
const readHold = () => townHold().status;
const holdOnServer = (): Hold => "waiting";

/** Only the tab that holds the town mounts it. A paused tab keeps nothing, and loads the save again when it plays. */
export default function Game() {
  const hold = useSyncExternalStore(watchHold, readHold, holdOnServer);
  if (hold === "mine") return <Town />;
  return <div className="fixed inset-0 bg-slate-950">{hold === "other" ? <OtherTab /> : <LoadingView />}</div>;
}

function Town() {
  const [selectedId, selectId] = useState<number | null>(null);
  // Someone tapped on the map, and whether the camera goes with them.
  const [person, setPerson] = useState<Who | null>(null);
  const [follow, setFollow] = useState(false);
  /** Walking the streets (game/walk.ts): the zoom to go back to afterwards, or null. */
  const [walk, setWalk] = useState<number | null>(null);
  const [said, setSaid] = useState<Said | null>(null);
  const setSelectedId = (id: number | null) => { selectId(id); setPerson(null); };
  const [state, setState] = useState<GameState | null>(null);
  /** The raw save, when it would not load: nothing is saved until the player chooses. */
  const [broken, setBroken] = useState<string | null>(null);
  /** Buildings are drawn as plans, not begun at once (plans.ts). */
  const [planOn, setPlanning] = useState(false);
  const [away, setAway] = useState<Away | null>(null);
  const [mode, setMode] = useState<Mode>({ kind: "none" });
  const [towns, setTowns] = useState<"list" | "found" | null>(null);
  const [daughter, setDaughter] = useState(false);
  const [mine, setMine] = useState(false);
  /** "Show me" from a goal or the advisor: open a panel, select a building, or start placing one. */
  const showFix = (f: AdviceFix, more?: number) => {
    if (!state) return;
    if ("panel" in f) {
      if (f.panel === "notices" && !narrow()) { setLeft(null); setMenuOpen(false); setPref({ cardsHidden: false }); }
      else if (left !== f.panel) toggleLeft(f.panel);
      return;
    }
    if (narrow()) setLeft(null);
    if ("game" in f) { setMode({ kind: "none" }); if (f.game === "mine") setMine(true); else setGame({ id: f.game }); return; }
    if ("id" in f) { goTo(f.id); return; }
    if ("select" in f) {
      const b = state.buildings.find((x) => x.type === f.select);
      if (b) goTo(b.id);
      return;
    }
    setSelectedId(null); setInfoHidden(narrow()); setMode({ kind: "build", type: f.build });
    const near = f.near, spot = f.wish === undefined ? suggestSpot(state, f.build, near) : wishPlace(state, f.wish, f.build);
    setSuggest(spot && { x: spot.x, y: spot.y, size: BUILDINGS[f.build].size, type: f.build, near: near ?? f.wish, more });
    if (spot) {
      const c = centerOn(spot.x + BUILDINGS[f.build].size / 2, spot.y + BUILDINGS[f.build].size / 2);
      panTo.current = c;
    }
    const name = BUILDINGS[f.build].name.toLowerCase();
    flash(spot ? (spot.road ? `The gold mark is a good spot for the ${name}: tap it to build` : `The gold mark is a good spot for the ${name}: tap it, and a road is laid to it as well`) : `Tap a green spot to place the ${name}`, true);
  };
  const openLand = () => { setSelectedId(null); setMode({ kind: "land" }); };
  /** Bring a tile to the middle of the screen. */
  const lookAt = (x: number, y: number) => {
    panTo.current = centerOn(x, y);
    if (narrow()) setLeft(null);
  };
  /** Look at a building without opening it, so that what is beside it can be seen. */
  const lookBy = (id: number) => {
    const b = state?.buildings.find((x) => x.id === id);
    if (!b) return;
    selectId(null);
    const half = BUILDINGS[b.type].size / 2 + 0.7;
    lookAt(b.x + half, b.y + half);
  };
  /** Select a building and bring it to the middle of the screen. */
  const goTo = (id: number) => {
    const b = state?.buildings.find((x) => x.id === id);
    if (!b) return;
    setMode({ kind: "none" });
    setSelectedId(id);
    if (narrow()) setLeft(null);
    const half = BUILDINGS[b.type].size / 2;
    panTo.current = centerOn(b.x + half, b.y + half);
  };
  const [visiting, setVisiting] = useState<string | null>(null);
  const endVisit = () => setVisiting(null);
  // "Show me": the steward's suggested spot, shown while building that type.
  // Where the draw loop should move the camera next frame (set by "Show me").
  const panTo = useRef<{ x: number; y: number } | null>(null);
  // How far down (world units) the camera still has to glide.
  const glide = useRef(0);
  const [suggest, setSuggest] = useState<{ x: number; y: number; size: number; type: BuildingType; near?: number; /** How many are wanted; undefined: no end to it. */ more?: number } | null>(null);
  // Only while the hall allows it: a new town starts with the plain way of building.
  const planning = planOn && (state?.buildings.find((b) => b.type === "townhall")?.level ?? 0) >= PLANS_TOWNHALL;
  const shownStart = mode.kind === "dig" ? mode.from ?? null : null;
  const shownSuggest = suggest && mode.kind === "build" && mode.type === suggest.type ? suggest : null;
  useEffect(() => { if (CLOUD) catchInvite(); }, []);
  // Installable and offline-capable in production builds (public/sw.js). Not in dev: it would cache hot-reloaded files.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").then(() => navigator.serviceWorker.ready).then((reg) => {
      const keep = performance.getEntriesByType("resource").map((r) => new URL(r.name)).filter((u) => u.origin === location.origin && u.pathname.startsWith("/_next/static/")).map((u) => u.pathname + u.search);
      reg.active?.postMessage({ keep: [...new Set(keep)] });
    }).catch(() => {});
  }, []);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<{ msg: string; good: boolean } | null>(null);
  // One left-hand panel at a time: the orders board or the contentment panel.
  // On a phone it is the one open sheet, so the tabs' own sheets (build, notices, town, more) count too.
  type LeftPanel = "orders" | "mood" | "research" | "chronicle" | "bridges" | "honours" | "neighbours" | "laws" | "council" | "stores" | "people" | "season" | "boosts" | "ask" | "ledger" | "treasure" | "letters" | "things" | PlacePanel;
  const phone = usePhone();
  /** The port picked on the world map, for the shipyard's panel to start with. */
  const [seaPort, setSeaPort] = useState(1);
  const [leftRaw, setLeft] = useState<LeftPanel | PhoneTab | null>(null);
  const phoneOnly = leftRaw === "build" || leftRaw === "notices" || leftRaw === "town" || leftRaw === "more";
  const left = phoneOnly && !phone ? null : leftRaw;
  const toggleLeft = (p: LeftPanel | PhoneTab) => {
    if (left !== p && narrow()) { setSelectedId(null); setMode({ kind: "none" }); }
    setMenuOpen(false);
    setLeft((v) => (v === p ? null : p));
  };
  const [now, setNow] = useState(0); // set on mount: Date.now() during prerender is an error in Next 16
  /** The goods and amounts the player needs when they go to ask. */
  const [askFor, setAskFor] = useState<ResourceBag>({});
  const openAsk = (want: ResourceBag) => { setAskFor(want); if (left !== "ask") toggleLeft("ask"); };
  const [menuOpen, setMenuOpen] = useState(false);
  /** The building whose room is open. */
  const [insideId, setInsideId] = useState<number | null>(null);
  const [hallOpen, setHallOpen] = useState(false);
  const [saleShown, setSaleShown] = useState(false);
  const [court, setCourt] = useState(false);
  const [dice, setDice] = useState(false), [diceTurns, setDiceTurns] = useState(0), [diceFriends, setDiceFriends] = useState(false);
  const [stars, setStars] = useState(false);
  const [band, setBand] = useState(false), [clockOpen, setClockOpen] = useState(false), [maze, setMaze] = useState<{ host: string | null } | null>(null);
  const [underOpen, setUnderOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  /** The mystery's notebook: open, and whose answer is on the page. */
  const [book, setBook] = useState<{ who: number | null } | null>(null);
  /** A battle being shown, and whether its outcome is news. */
  const [battle, setBattle] = useState<{ b: Battle; fresh: boolean } | null>(null);
  // The info card shown while placing a building; ✕ hides it until another building is picked.
  const [infoHidden, setInfoHidden] = useState(false);
  const [cloud, setCloud] = useState<CloudStatus | null>(null);
  /** Things waiting from other players (together.tsx). */
  const [friends, setFriends] = useState(0);
  const [audio, setAudio] = useState<AudioSettings | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const setPref = (p: Partial<Prefs>) => { const next = { ...prefs, ...p }; setPrefs(next); savePrefs(next); };
  /** The build card the mouse rests on: its details show at the right. */
  const [peek, setPeek] = useState<BuildingType | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [worldOpen, setWorldOpen] = useState(false);
  /** The hands-on games: the list (null) or one of them. */
  const [fighting, setFighting] = useState<number | null>(null), burning = fighting !== null ? state?.buildings.find((b) => b.id === fighting) : undefined;
  const [petSheet, setPetSheet] = useState<false | "any" | number>(false);
  /** The marker that was tapped: a special place, or the visitor over the Town Hall. */
  const [marker, setMarker] = useState<{ plot: number; kind: SiteKind; owned: boolean } | "visitor" | null>(null);
  const [learning, setLearning] = useState(false);
  const [blooming, setBlooming] = useState(false);
  /** Up in the balloon, and what was seen from it. */
  const [ride, setRide] = useState<Ride | null>(null);
  const [capsule, setCapsule] = useState(false);
  const [dug, setDug] = useState<Dug | null>(null);
  const [letter, setLetter] = useState<ArcId | null>(null);
  /** The river boat: its page, and what it has just brought ashore. */
  const [journey, setJourney] = useState(false);
  const [yearOpen, setYearOpen] = useState(false);
  const [contest, setContest] = useState(false), [tourNews, setTourNews] = useState<TourNews | null>(null);
  const [telling, setTelling] = useState(false);
  useTally(state, prefs.count, !!cloud?.signedIn);
  const [ashore, setAshore] = useState<MarvelId | null>(null);
  /** How a bounty went, while it is being told. */
  const [tale, setTale] = useState<BountyTale | null>(null);
  const [rideNews, setRideNews] = useState<RideNews | null>(null);
  const [unveiled, setUnveiled] = useState<Trade | null>(null);
  /** The newspaper on the table, and whether a friend sent it. */
  const [paper, setPaper] = useState<{ page: Paper; from?: boolean } | null>(null);
  const [lantern, setLantern] = useState(false);
  const [game, setGame] = useState<{ id: PastimeId | null } | null>(null);
  /** At the second settlement: the town's own canvas rests meanwhile. */
  const [atHolding, setAtHolding] = useState(false), [atIsle, setAtIsle] = useState(false);
  const elsewhere = useRef(false);
  useEffect(() => { elsewhere.current = atHolding || atIsle || !!visiting; }, [atHolding, atIsle, visiting]);
  const [worldAt, setWorldAt] = useState<string | undefined>();
  /** Photo mode: no interface, a time-of-day slider, and a button to save the picture. */
  const [photo, setPhoto] = useState(false);
  const [photoPhase, setPhotoPhase] = useState<number | null>(null);
  const [photoSeason, setPhotoSeason] = useState<Season | null>(null);
  /** Photo mode's timelapse: how many buildings are shown so far, or null when it is not playing (timelapse.ts). */
  const [lapse, setLapse] = useState<number | null>(null);
  const [crestOpen, setCrestOpen] = useState(false);
  useEffect(() => {
    // The renderer reads window.edenPhase (daylight.ts) to pin the time of day.
    const w = window as { edenPhase?: number };
    if (ride) w.edenPhase = 0.35; // Always by daylight.
    else if (photo && photoPhase !== null) w.edenPhase = photoPhase;
    else delete w.edenPhase;
  }, [photo, photoPhase, ride]);
  const savePhoto = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `${(state?.name ?? "edenbridge").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    a.click();
  };

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const camera = useRef<Camera>({ ...centerOn(CENTER + 1.5, CENTER + 1.5), zoom: 1.1 });
  // What the announcement effects below saw last. They are all reset when the town itself changes
  // (another seed, or into or out of a weekly challenge town), so the new town's old events are not announced again.
  const noticed = useRef<GameState | null>(null);
  const seenLevels = useRef<Map<number, number> | null>(null);
  const seenFine = useRef(new Map<number, number>());
  const seenHonours = useRef<{ title: number; got: number } | null>(null);
  const seenShow = useRef<number | null>(null);
  const seenTheft = useRef<number | null>(null);
  const seenRaid = useRef<{ at?: number; fought?: number } | null>(null);
  const seenCaravan = useRef<number | null | undefined>(undefined);
  const seenAid = useRef<GameState | null>(null);
  const seenFight = useRef<number | null | undefined>(undefined);
  const seenRace = useRef<number | null | undefined>(undefined);
  const seenFestival = useRef<number | null | undefined>(undefined);
  const seenShip = useRef<number | null | undefined>(undefined);
  const seenPacket = useRef<string | undefined>(undefined);
  const seenGazette = useRef<number | undefined>(undefined);
  const seenBolt = useRef<number | null | undefined>(undefined);
  const seenFires = useRef<Set<string> | null>(null);
  const seenFair = useRef<number | null | undefined>(undefined);
  const seenStudies = useRef<number | null>(null);
  const seenSkilled = useRef<number | null>(null);
  const seenVisitor = useRef<number | null | undefined>(undefined);
  const seenFloods = useRef<Set<string> | null>(null);
  const seenBoosts = useRef<GameState | null>(null);
  const [gain, setGain] = useState<[BoostId, number][] | null>(null);
  const seenTown = useRef<string | null>(null);
  useEffect(() => {
    const key = state ? `${state.seed}:${state.challenge ? `${state.challenge.week}:${state.challenge.scenario ? state.challenge.scenario.id : ""}` : "home"}` : null;
    if (seenTown.current !== null && key !== seenTown.current) {
      noticed.current = null;
      seenLevels.current = null;
      seenHonours.current = null;
      seenRaid.current = null;
      seenCaravan.current = undefined;
      seenAid.current = null;
      seenFight.current = undefined;
      seenRace.current = undefined;
      seenShip.current = undefined;
      seenPacket.current = undefined;
      seenGazette.current = undefined;
      seenBolt.current = undefined;
      seenFires.current = null;
      seenFair.current = undefined;
      seenStudies.current = null;
      seenSkilled.current = null;
      seenVisitor.current = undefined;
      seenFloods.current = null;
    }
    seenTown.current = key;
  }, [state]);

  const [scenarios, setScenarios] = useState(false), [sent, setSent] = useState<Made | "bad" | null>(null);
  // Street designs: the drawer, one that is not kept yet, and the corner a box is being dragged from.
  const [designs, setDesigns] = useState(false), [draft, setDraft] = useState<Design | null>(null), [corner, setCorner] = useState<{ x: number; y: number } | null>(null);
  // Load once on the client (localStorage is not available during SSR).
  useEffect(() => {
    const l = load();
    /* eslint-disable react-hooks/set-state-in-effect -- one-time hydration from localStorage */
    if ("broken" in l) { setBroken(l.broken); return; }
    setState(l.state);
    setAway(l.away);
    setNow(Date.now());
    // A friend's result links to the town of the day.
    if (new URLSearchParams(location.search).has("today")) { setScenarios(true); history.replaceState(null, "", location.pathname); }
    const town = new URLSearchParams(location.search).get("scenario");
    if (town) { const m = readMade(town); if (m) putOnShelf(m, false); setSent(m ?? "bad"); setScenarios(true); history.replaceState(null, "", location.pathname); }
    const sheet = new URLSearchParams(location.search).get("paper");
    if (sheet) { const page = readPaper(sheet); if (page) setPaper({ page, from: true }); history.replaceState(null, "", location.pathname); }
    const street = new URLSearchParams(location.search).get("street");
    if (street) { setDraft(readDesign(street)); setDesigns(true); history.replaceState(null, "", location.pathname); }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Clock: settle the simulation once a second and save.
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      // The town's day turns at the player's own midnight, wherever they are playing from (game/day.ts).
      const west = new Date(t).getTimezoneOffset();
      setState((s) => {
        if (!s) return s;
        const next = advance(s, t), set = next.challenge || next.zone?.west === west ? null : setZone(next, west, t);
        return set?.ok ? set.state : next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    // The key comes from the state itself, so a challenge town can never be written over the player's own town.
    // Asked before every save: another tab may have taken the town over (onetab.ts).
    if (state && townHold().owns()) localStorage.setItem(state.challenge?.scenario ? scenarioKey(state.challenge.scenario.id) : state.challenge ? CHALLENGE_KEY : SAVE_KEY, JSON.stringify(state));
  }, [state]);

  const terrain = useMemo(() => (state ? terrainOf(state) : null), [state]);
  const analysis = useMemo(() => (state ? analyze(state) : null), [state]);
  const rates = useMemo(() => (state && analysis ? netRates(state, analysis) : null), [state, analysis]);
  const fresh = useMemo(() => (state ? freshPaper(state) : null), [state]);
  const advice = useMemo(() => (state && analysis && rates ? advise(state, analysis, rates) : []), [state, analysis, rates]);

  const flash = useCallback((msg: string, good = false) => {
    sound.play(good ? "chime" : "error");
    const t = { msg, good };
    setToast(t);
    // Long enough to be read.
    setTimeout(() => setToast((m) => (m === t ? null : m)), Math.min(7000, Math.max(2200, msg.length * 60)));
  }, []);
  // A challenge met: keep the best time for the week.
  const challengeDone = state?.challenge?.doneAt;
  useEffect(() => {
    if (!state?.challenge?.doneAt) return;
    const ms = state.challenge.doneAt - state.challenge.startedAt, best = challengeBest(state.challenge.week);
    if (best === null || ms < best) keepRecord({ week: { week: state.challenge.week, ms } });
    sound.play("fanfare");
    flash(`🏁 Challenge met in ${fmtTime(ms / 1000)}!`, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeDone]);
  /** In another of the player's towns: nothing chosen in the last one means anything here. */
  const arrive = () => { setSelectedId(null); setMode({ kind: "none" }); setLeft(null); setMenuOpen(false); setTowns(null); };
  const enterChallenge = () => {
    const t = Date.now();
    let town: GameState | null = null;
    try {
      const raw = localStorage.getItem(CHALLENGE_KEY);
      const saved = raw ? migrate(JSON.parse(raw) as GameState) : null;
      if (saved && challengeCurrent(saved, t)) town = advance(saved, t);
    } catch { /* a broken challenge town is simply started again */ }
    setSelectedId(null);
    setMode({ kind: "none" });
    setState(town ?? newChallengeTown(t));
    flash(town ? "🏁 Back to the challenge town" : "🏁 A new challenge town: good luck!", true);
  };
  // Scenarios: separate towns too, whose clock stops while the player is away.
  /** Shown once when a scenario ends: whether it beat the best before it. */
  const [ending, setEnding] = useState<{ best: boolean } | null>(null);
  const scenarioOver = state?.challenge?.scenario?.over?.at;
  const scenarioWatched = useRef<ScenarioId | null>(null);
  useEffect(() => {
    const r = state?.challenge?.scenario;
    if (!r) { scenarioWatched.current = null; return; }
    if (!r.over) { scenarioWatched.current = r.id; return; }
    if (scenarioWatched.current !== r.id) return; // it was over already when the town was opened
    scenarioWatched.current = null;
    setEnding({ best: r.made ? madeStars(r.made, r.over.stars) : keepStars(r.id, r.over.stars, r.day, (run) => todayShare(state, analyze(state), run, todayLink())) });
    sound.play(r.over.stars ? "fanfare" : "error");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.challenge?.scenario?.id, state?.challenge?.startedAt, scenarioOver]);
  // What the wind, the cart or the clerk brought.
  const news = state?.challenge?.scenario?.news;
  useEffect(() => {
    if (news && !scenarioOver) flash(news, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [news]);
  const enterScenario = (id: ScenarioId, afresh: boolean, made?: Made) => {
    const t = Date.now();
    let town: GameState | null = null;
    if (!afresh) try {
      const raw = localStorage.getItem(scenarioKey(id));
      if (raw) town = wake(migrate(JSON.parse(raw) as GameState), t);
      if (id === "daily" && town?.challenge?.scenario?.day !== dayOf(t)) town = null; // yesterday's
    } catch { /* a broken scenario town is simply started again */ }
    setScenarios(false);
    setEnding(null);
    setSelectedId(null);
    // The task is on the notices: show them.
    setLeft(phone ? "notices" : null);
    if (prefs.cardsHidden) setPref({ cardsHidden: false });
    setMode({ kind: "none" });
    if (state?.challenge?.scenario?.id === id) scenarioWatched.current = id;
    // One a friend made is kept from the moment it is played.
    if (made) putOnShelf(made, false);
    if (id === "made" && !town && !made) return;
    setState(town ?? newScenarioTown(id, t, made));
    panTo.current = centerOn(CENTER + 1.5, CENTER + 1.5);
    flash(`${SCENARIOS[id].icon} ${made?.name ?? town?.name ?? SCENARIOS[id].name}`, true);
  };
  const leaveChallenge = () => {
    setEnding(null);
    const l = load();
    if ("state" in l) { setSelectedId(null); setMode({ kind: "none" }); setState(l.state); flash("🏠 Home again", true); }
  };

  // Sound: browsers allow audio only after the player touches the page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved audio settings once on the client
    setAudio(sound.settings);
    setPrefs(loadPrefs());
    const unlock = () => sound.unlock();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); sound.hush(); };
  }, []);
  // The soundscape follows the town: season, daylight, fires, rain, work.
  useEffect(() => {
    if (!state || !analysis) return;
    const t = Date.now();
    sound.setScene({
      season: seasonAt(state, t).season,
      sun: daylight(t).sun,
      fires: state.buildings.filter((b) => b.fire).length,
      rain: { rain: 0.6, storm: 1, snow: 0, clear: 0, cloudy: 0 }[weatherAt(state, t).kind],
      woodcutters: state.buildings.filter((b) => b.type === "woodcutter" && (analysis.reports.get(b.id)?.staffed ?? 0) > 0).length,
      sites: state.buildings.filter((b) => b.construction && !isWay(b.type)).length,
      workshops: state.buildings.filter((b) => WORKSHOPS.includes(b.type) && (analysis.reports.get(b.id)?.staffed ?? 0) > 0).length,
      festival: (state.festivalUntil ?? 0) > t,
      phase: daylight(t).phase,
      hour: clockGoing(state) && !state.clock!.hush ? hoursAt(daylight(t).phase) : undefined,
      band: (state.band?.on?.until ?? 0) > t ? { tune: TUNES[state.band!.tune], plan: state.band!.plan, parts: partsIn(bandOf(state)) } : undefined,
    });
  }, [state, analysis]);
  // Notifications while the game is in the background (settings: prefs.notify).
  useEffect(() => {
    if (!state) return;
    const prev = noticed.current;
    noticed.current = state;
    if (prev && prefs.notify && prev.seed === state.seed) void sendNotices(notices(prev, state));
  }, [state, prefs.notify]);
  // A thunk for each new building, a bell for each one finished.
  useEffect(() => {
    if (!state) return;
    const before = seenLevels.current;
    seenLevels.current = new Map(state.buildings.map((b) => [b.id, b.level]));
    if (!before) return;
    let placed = false, done = false;
    for (const b of state.buildings) {
      const l = before.get(b.id);
      if (l === undefined) placed = true;
      else if (b.level > l) done = true;
    }
    const grown = state.buildings.find((b) => (b.fine ?? 0) > (seenFine.current.get(b.id) ?? 9));
    seenFine.current = new Map(state.buildings.map((b) => [b.id, b.fine ?? 0]));
    if (grown) flash(`🌹 A ${BUILDINGS[grown.type].name.toLowerCase()} has grown ${FINE_NAMES[grown.fine!].toLowerCase()}: its street has all it wants`);
    if (done || grown) sound.play("complete");
    else if (placed) sound.play("place");
  }, [state, flash]);

  // Announce new titles and achievements (not ones already in the save on load).
  useEffect(() => {
    if (!state) return;
    const now = { title: state.title ?? 0, got: state.achievements?.length ?? 0 };
    const before = seenHonours.current;
    seenHonours.current = now;
    if (!before) return;
    if (now.title > before.title) {
      sound.play("fanfare");
      flash(`🏰 ${state.name ?? "Edenbridge"} is now a ${TITLES[now.title].name}! The crown sends ${TITLES[now.title].purse.toLocaleString("en")} coins.`, true);
    } else if (now.got > before.got) {
      const a = ACHIEVEMENTS.find((x) => x.id === state.achievements![now.got - 1]);
      sound.play("fanfare");
      flash(`🏅 Achievement: ${a?.name ?? "a new honour"}`, true);
    }
  }, [state, flash]);

  // Say when a thief struck or was caught.
  useEffect(() => {
    const l = state?.lastTheft, before = seenTheft.current;
    if (!state) return;
    seenTheft.current = l?.at ?? 0;
    if (before === null || !l || l.at === before) return;
    const at = state.buildings.find((b) => b.id === l.id);
    flash(l.caught ? `🏮 A thief was caught and fined ${l.n} coins` : `💰 A thief broke into the ${at ? BUILDINGS[at.type].name.toLowerCase() : "stores"} and took ${l.n} ${RESOURCE_META[l.res].label.toLowerCase()}`, l.caught);
  }, [state, flash]);

  // Say when the curtain falls.
  useEffect(() => {
    const l = state?.theatre?.last, before = seenShow.current;
    if (!state) return;
    seenShow.current = l?.at ?? 0;
    if (before !== null && l && l.at !== before) flash(`🎭 The curtain fell on ${PLAYS[l.play].name}: ${l.coins} coins${l.reputation ? `, +${l.reputation} reputation` : ""}`, true);
  }, [state, flash]);

  // Say when bandits are sighted and how the fight went (not for ones already in the save on load).
  useEffect(() => {
    if (!state) return;
    const now = { at: state.raid?.at, fought: state.lastRaid?.at };
    const before = seenRaid.current;
    seenRaid.current = now;
    if (!before) return;
    let msg = "", good = false, horn = false;
    if (now.fought !== before.fought && state.lastRaid) {
      const r = state.lastRaid;
      good = r.held;
      msg = r.held ? `🛡️ The bandits were driven off! Bounty: ${r.bounty} coins`
        : `🗡️ Bandits raided the stores and took ${Object.values(r.lost ?? {}).reduce((x, y) => x + (y ?? 0), 0).toLocaleString("en")} goods`;
    } else if (now.at && now.at !== before.at) {
      msg = `🗡️ Bandits sighted on the road, ${state.raid!.strength} strong!`;
      horn = true;
    }
    if (!msg) return;
    // A horn from the camps when a band sets out; fanfare or thunder for how the fight went.
    sound.play(horn ? "horn" : good ? "fanfare" : "thunder");
    flash(msg, good);
  }, [state, flash]);

  // Say what the rival lord does next, and how his siege went.
  const seenLord = useRef<{ stage?: string; fought?: number } | null>(null);
  useEffect(() => {
    if (!state) return;
    const l = state.lord, before = seenLord.current;
    seenLord.current = { stage: l?.stage, fought: l?.last?.at };
    if (!before || !l) return;
    if (l.last && l.last.at !== before.fought) {
      sound.play(l.last.held ? "fanfare" : "thunder");
      flash(l.last.held ? `🦅 ${LORD.name}'s army is broken! +5 reputation` : `🦅 ${LORD.name} carried off ${Object.values(l.last.lost ?? {}).reduce((x, y) => x + (y ?? 0), 0).toLocaleString("en")} goods`, l.last.held);
    } else if (l.stage !== before.stage && (l.stage === "envoy" || l.stage === "spy" || l.stage === "march")) {
      sound.play("horn");
      flash(l.stage === "envoy" ? `🦅 An envoy from ${LORD.hold} is at the gate` : l.stage === "spy" ? "🦅 There is a spy in town" : `🦅 ${LORD.name} has camped in sight of the town`, false);
    }
  }, [state, flash]);

  // Say how soldiers far from home fared. The army panel can play the battle.
  useEffect(() => {
    if (!state) return;
    const b = state.lastBattle, at = b?.at ?? null, before = seenFight.current;
    seenFight.current = at;
    if (before === undefined || at === before || !b || (b.foe !== "place" && b.foe !== "road" && b.foe !== "vale")) return;
    const where = b.foe === "vale" ? state.colony?.name : b.foe === "place" ? lostPlace(b.where ?? 0)?.name.replace(/^The /, "the ") : `the ${MARKETS.find((m) => m.id === b.where)?.name} road`;
    sound.play(b.won ? "fanfare" : "thunder");
    flash(b.won ? `⚔️ Your soldiers won at ${where}` : `⚔️ Your soldiers were beaten at ${where}`, b.won);
  }, [state, flash]);

  // Say when a caravan comes home (not for ones already home when the page loads).
  useEffect(() => {
    if (!state) return;
    const id = state.lastCaravan?.id ?? null;
    const before = seenCaravan.current;
    seenCaravan.current = id;
    if (before === undefined || id === before || !state.lastCaravan) return;
    const c = state.lastCaravan, m = MARKETS.find((x) => x.id === c.market);
    sound.play(c.robbed ? "thunder" : "fanfare");
    flash(c.robbed ? `🗡️ Robbers waylaid the caravan from ${m?.name}: only ${c.coins.toLocaleString("en")} coins came home` : `🐪 The caravan is home from ${m?.name} with ${c.coins.toLocaleString("en")} coins`, !c.robbed);
  }, [state, flash]);

  // A cart asked of a neighbour arrives.
  useEffect(() => {
    const before = seenAid.current;
    seenAid.current = state;
    if (!state?.aid || !before || state.seed !== before.seed || state.aid === before.aid) return;
    for (const t of neighbourTowns(state.seed)) {
      const was = cartFrom(before, t.id), is = state.aid[t.id];
      if (!was || is?.at !== was.at || is.got === undefined) continue;
      sound.play("coin");
      flash(`🛒 ${is.got.toLocaleString("en")} ${RESOURCE_META[is.good].label.toLowerCase()} came from ${t.name}${is.got < is.amount ? ". There was no room for the rest" : ""}`, true);
    }
  }, [state, flash]);

  // A festival you planned ends and its guests go home.
  useEffect(() => {
    if (!state) return;
    const at = state.lastFestival?.at ?? null, before = seenFestival.current;
    seenFestival.current = at;
    if (before === undefined || at === before || !state.lastFestival) return;
    const f = state.lastFestival;
    flash(`🎉 The festival is over. ${f.guests ? `${f.guests} guests left ${f.coins.toLocaleString("en")} coins` : "Only the town came"}${f.reputation ? `, +${f.reputation} ⭐` : ""}`, true);
  }, [state, flash]);

  // The midsummer race (not one run before the page loaded).
  useEffect(() => {
    if (!state) return;
    const at = state.lastRace?.at ?? null, before = seenRace.current;
    seenRace.current = at;
    if (before === undefined || at === before || !state.lastRace) return;
    const r = state.lastRace;
    sound.play(r.place === 1 ? "fanfare" : "horn");
    flash(r.place === 1 ? `🏆 ${horseName(state)} wins the midsummer race: +${r.coins.toLocaleString("en")} coins!` : `🏇 ${r.runners[0].name} wins the midsummer race. ${horseName(state)} comes in number ${r.place}`, r.place <= 2);
  }, [state, flash]);

  // The packet barge comes home.
  useEffect(() => {
    if (!state) return;
    const p = state.packet, key = p ? `${p.slot}${p.home ? " home" : ""}` : "", before = seenPacket.current;
    seenPacket.current = key;
    if (before === undefined || key === before || !p?.home || !p.crates.some((c) => c.full)) return;
    sound.play(p.home.keystone ? "fanfare" : "horn");
    flash(p.home.keystone ? "🛶 The barge is home with building materials and a keystone" : "🛶 The barge is home with building materials", true);
  }, [state, flash]);

  // A ship comes in (not one that was already here on load).
  useEffect(() => {
    if (!state) return;
    const at = state.ship?.arrivedAt ?? null, before = seenShip.current;
    seenShip.current = at;
    if (before === undefined || at === before || !state.ship) return;
    sound.play("horn");
    flash(`⛵ ${state.ship.name} sails in from ${state.ship.port}`, true);
  }, [state, flash]);

  // The crier rings when a year's gazette is printed (not for ones already out on load).
  useEffect(() => {
    if (!state) return;
    const n = gazetteYears(state).length, before = seenGazette.current;
    seenGazette.current = n;
    if (before === undefined || n <= before) return;
    sound.play("gazette");
    flash("📰 The year's gazette is out: read it in the Chronicle", true);
  }, [state, flash]);

  // Say when lightning strikes (not for a strike already in the save on load).
  useEffect(() => {
    if (!state) return;
    const at = state.lightning?.at ?? null, before = seenBolt.current;
    seenBolt.current = at;
    if (before === undefined || at === before || !state.lightning) return;
    const b = state.buildings.find((x) => x.id === state.lightning!.id);
    sound.play("thunder");
    flash(`⚡ Lightning struck the ${b ? BUILDINGS[b.type].name.toLowerCase() : "town"}!`, false);
  }, [state, flash]);

  // Say when a fire breaks out (not for fires already burning when the page loads).
  useEffect(() => {
    if (!state) return;
    const now = new Set(state.buildings.filter((b) => b.fire).map((b) => `${b.id}:${b.fire!.since}`));
    const before = seenFires.current;
    seenFires.current = now;
    if (!before) return;
    const fresh = state.buildings.filter((b) => b.fire && !before.has(`${b.id}:${b.fire.since}`));
    if (fresh.length) {
      const b = fresh[0];
      flash(`🔥 Fire at the ${BUILDINGS[b.type].name}!${b.fire!.doused ? " The well is close, so it will be out soon." : " Open it to call out a bucket chain."}`);
    }
  }, [state, flash]);

  // Announce the harvest fair when it opens (not one already open in the save on load).
  useEffect(() => {
    if (!state) return;
    const id = state.fair?.order?.id ?? null;
    const before = seenFair.current;
    seenFair.current = id;
    if (before !== undefined && id !== null && id !== before) flash("🍂 The harvest fair has come to town! It wants your grain and bread. See the board.", true);
  }, [state, flash]);

  // Announce a finished study (not ones already finished in the save on load).
  useEffect(() => {
    if (!state) return;
    const done = state.research?.done ?? [];
    const before = seenStudies.current;
    seenStudies.current = done.length;
    if (before !== null && done.length > before) flash(`📚 Research complete: ${TECHS[done[done.length - 1]].name}. ${TECHS[done[done.length - 1]].blurb}`, true);
  }, [state, flash]);

  // Announce a finished course (by the total of skilled residents; not on load).
  useEffect(() => {
    if (!state) return;
    const n = Object.values(state.school?.skilled ?? {}).reduce((x, y) => x + (y ?? 0), 0);
    const before = seenSkilled.current;
    seenSkilled.current = n;
    if (before !== null && n > before) flash(`🎓 ${n - before} residents finished their course and work faster now`, true);
  }, [state, flash]);

  // Announce a visitor when they arrive (not one already there in the save on load).
  useEffect(() => {
    if (!state) return;
    const at = state.visitor?.arrivedAt ?? null;
    const before = seenVisitor.current;
    seenVisitor.current = at;
    if (before !== undefined && at !== null && at !== before) {
      const m = VISITOR_META[state.visitor!.kind];
      flash(`${m.icon} ${m.name} ${m.text}`, state.visitor!.kind !== "wolves");
    }
  }, [state, flash]);

  // A torn piece of a map turned up (treasure.ts): said after whatever brought it has had its say.
  const seenPieces = useRef<{ seed: number; got: number } | null>(null);
  useEffect(() => {
    if (!state || state.challenge) return;
    const was = seenPieces.current, t = treasureOf(state);
    seenPieces.current = { seed: state.seed, got: t.got };
    if (!was || was.seed !== state.seed || t.got <= was.got) return;
    const say = setTimeout(() => flash(t.pieces >= 3 && !t.map ? "🧩 A torn piece of a map: that makes three. Join them under Notices" : "🧩 A torn piece of a map! Three of them show where something is buried", true), 4200);
    return () => clearTimeout(say);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.treasure?.got, state?.seed]);

  // Show what was just earned: an hourglass or a power-up.
  useEffect(() => {
    const before = seenBoosts.current;
    seenBoosts.current = state;
    if (!state || !before || state.seed !== before.seed || !!state.challenge !== !!before.challenge || state.boosts === before.boosts) return;
    const got = boostsGained(before, state);
    if (got.length) setGain(got);
  }, [state]);
  useEffect(() => {
    if (!gain) return;
    const t = setTimeout(() => setGain(null), 4500);
    return () => clearTimeout(t);
  }, [gain]);

  // Tell the player when the river rises (not for floods already in the save on load).
  useEffect(() => {
    if (!state) return;
    const now = new Set(state.buildings.filter((b) => b.flood).map((b) => `${b.id}:${b.flood!.since}`));
    const before = seenFloods.current;
    seenFloods.current = now;
    if (!before) return;
    const fresh = state.buildings.filter((b) => b.flood && !before.has(`${b.id}:${b.flood.since}`));
    if (fresh.length) flash(`🌊 The river has burst its banks: ${fresh.length > 1 ? `${fresh.length} buildings are` : `the ${BUILDINGS[fresh[0].type].name} is`} flooded. Levees hold it back.`);
  }, [state, flash]);

  // Undo: the state before the last placement, move or demolition (UNDO_MS to change your mind).
  // Undoing re-runs the town from that state to now, so time's production is kept.
  const [undo, setUndo] = useState<{ before: GameState; label: string; at: number } | null>(null);
  const apply = useCallback((r: Result, quiet = false) => {
    if (r.ok) { setState(r.state); setUndo(null); }
    else if (!quiet) flash(r.error);
    return r.ok;
  }, [flash]);

  /** Apply a command to the latest state (for async results such as the social panel). */
  const latestRef = useRef(state);
  useEffect(() => { latestRef.current = state; }, [state]);
  const applyWith = useCallback((f: (s: GameState) => Result) => {
    const s = latestRef.current;
    if (!s) return false;
    const r = f(s);
    if (r.ok) { latestRef.current = r.state; setState(r.state); setUndo(null); } else flash(r.error);
    return r.ok;
  }, [flash]);
  const online = CLOUD && !!cloud?.signedIn, tour = useTour(state, online, applyWith, setTourNews), isle = useIsle(state, online, applyWith, flash, atIsle);
  const goIsle = () => { setWorldOpen(false); setWorldAt(undefined); setLeft(null); setSelectedId(null); setMode({ kind: "none" }); setAtIsle(true); };
  const islePage = () => { setSelectedId(null); friendsPage("isle"); setLeft("neighbours"); };

  // Ghost footprint follows the cursor, centred on it.
  const ghostAt = useCallback((hover: { x: number; y: number } | null): Ghost | null => {
    if (!state || !hover) return null;
    const type = mode.kind === "build" ? mode.type : mode.kind === "move" ? state.buildings.find((b) => b.id === mode.id)?.type : undefined;
    if (!type) return null;
    const off = Math.floor((BUILDINGS[type].size - 1) / 2);
    let x = hover.x - off, y = hover.y - off;
    // A tap anywhere on the steward's gold mark builds exactly there (its middle is a tile corner).
    const g = shownSuggest;
    if (g && mode.kind === "build" && hover.x >= g.x && hover.x < g.x + g.size && hover.y >= g.y && hover.y < g.y + g.size) { x = g.x; y = g.y; }
    let valid: boolean;
    if (mode.kind === "build" && planning) return { type, x, y, valid: planBlocker(state, type, x, y) === null, plan: true };
    if (mode.kind === "move") {
      const without = { ...state, buildings: state.buildings.filter((b) => b.id !== mode.id) };
      valid = checkPlacement(without, type, x, y) === null;
    } else {
      valid = checkPlacement(state, type, x, y) === null && canAfford(state.resources, upgradeCost(type, 1));
    }
    return { type, x, y, valid };
  }, [state, mode, shownSuggest, planning]);
  const ghost = useMemo(() => ghostAt(hover), [ghostAt, hover]);
  const stampAt = mode.kind === "stamp" ? mode.at ?? hover : null;
  const stamp = useMemo(() => {
    if (!state || mode.kind !== "stamp" || !stampAt) return null;
    const c = stampCorner(mode.design, stampAt), fit = fitDesign(state, mode.design, c.x, c.y);
    return mode.design.parts.map(([type, dx, dy], i) => ({ type, x: c.x + dx, y: c.y + dy, ok: fit[i] === "fits" || fit[i] === "there" }));
  }, [state, mode, stampAt]);

  // The timelapse steps through the town's buildings in build order, then holds the full town for a moment.
  const lapseTotal = state?.buildings.length ?? 0, lapseStep = state ? timelapseStep(state) : 1;
  useEffect(() => {
    if (lapse === null) return;
    const id = setTimeout(() => setLapse((n) => (n === null ? null : n >= lapseTotal ? null : n + lapseStep)), lapse >= lapseTotal ? 1500 : 110);
    return () => clearTimeout(id);
  }, [lapse, lapseTotal, lapseStep]);
  const lapseState = useMemo(() => (state && lapse !== null ? townAtStep(state, lapse) : null), [state, lapse]);
  const lapseAnalysis = useMemo(() => (lapseState ? analyze(lapseState) : null), [lapseState]);

  // One finger (or the mouse) dragging, and the two-finger gesture if there is one.
  const drag = useRef<{ sx: number; sy: number; cx: number; cy: number; moved: boolean; painting: boolean; last: string } | null>(null);
  const pinch = useRef<{ dist: number; mx: number; my: number } | null>(null);

  // Render loop reads the latest values through a ref.
  const bagText = (bag: ResourceBag) => Object.entries(bag).map(([r, v]) => `${fmt(v as number)} ${RESOURCE_META[r as Resource].label.toLowerCase()}`).join(", ");
  const landLeft = state && analysis && mode.kind === "land" ? analysis.townhallLevel * PLOTS_PER_LEVEL - plotsBought(state) : 0;
  const bogs = state && mode.kind === "land" && wetPlots(state).some((p) => landOf(state).includes(p)) ? bagText(drainCost(state)) : null;
  /** Nothing of this size fits anywhere on the town's land any more. */
  const noSpot = useMemo(() => !!state && mode.kind === "build" && !planning && BUILDINGS[mode.type].size > 1 && !suggestSpot(state, mode.type), [state, mode, planning]);
  const landPrice = state && mode.kind === "land" ? bagText(landCost(state)) : null;
  // Buying land: far enough back to see the plots for sale round the town.
  useEffect(() => { if (mode.kind === "land") camera.current.zoom = Math.min(camera.current.zoom, narrow() ? 0.4 : 0.55); }, [mode.kind]);
  const frame = useRef({ state, analysis, terrain, ghost, stamp, box: null as ReturnType<typeof boxOf> | null, marked: false, hover, selectedId, movingId: null as number | null, landMode: null as { price: string; drain: string } | null, exploreMode: false, person, follow, prefs, suggest: null as { x: number; y: number; size: number; grid?: number } | null, photo: null as { season: Season | null } | null, ride: null as Ride | null, saying: null as Said | null, walking: false });
  useEffect(() => {
    frame.current = { state: lapseState ?? state, analysis: lapseAnalysis ?? analysis, terrain, ghost, stamp, box: corner && hover && (mode.kind === "copy" || mode.kind === "quarter") ? boxOf(corner, hover, mode.kind === "quarter" ? QUARTER_MOST : undefined) : null, marked: mode.kind === "quarter", hover: photo || ride || walk !== null ? null : hover, selectedId: photo || ride ? null : selectedId, movingId: mode.kind === "move" ? mode.id : null, landMode: landPrice ? { price: fmt(landCost(state!).coins!), drain: fmt(drainCost(state!).coins!) } : null, exploreMode: mode.kind === "explore", person: photo ? null : person, follow, prefs, suggest: photo ? null : shownStart ?? shownSuggest, photo: photo ? { season: photoSeason } : null, ride, saying: walk !== null ? said : null, walking: walk !== null };
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    let raf = 0;
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
    };
    resize();
    window.addEventListener("resize", resize);
    const loop = () => {
      const f = frame.current;
      if (panTo.current) { camera.current.x = panTo.current.x; camera.current.y = panTo.current.y; panTo.current = null; }
      if (glide.current) {
        const step = Math.abs(glide.current) < 0.5 ? glide.current : glide.current * 0.18;
        camera.current.y += step;
        glide.current -= step;
      }
      // Up in the balloon it goes where the wind does.
      if (f.ride && f.state) { const at = centerOn(...rideAt(f.state, f.ride, Date.now())), k = 0.12; camera.current.x += (at.x - camera.current.x) * k; camera.current.y += (at.y - camera.current.y) * k; }
      // The camera goes with whoever is followed, easing after them; it waits while they are indoors.
      if (f.person && f.follow && !drag.current && !pinch.current) {
        const at = placeOf(f.person), k = 0.08, sheet = canvas.clientWidth < 640 ? canvas.clientHeight * 0.2 / camera.current.zoom : 0;
        if (at) { camera.current.x += (at[0] - camera.current.x) * k; camera.current.y += (at[1] + sheet - camera.current.y) * k; }
      }
      if (f.state && f.analysis && f.terrain && !elsewhere.current) {
        drawFrame(ctx, {
          state: f.state, analysis: f.analysis, terrain: f.terrain, now: Date.now(), camera: camera.current,
          hover: f.hover, ghost: f.ghost, stamp: f.stamp, box: f.box, marked: f.marked, selectedId: f.selectedId, movingId: f.movingId, landMode: f.landMode, exploreMode: f.exploreMode, suggest: f.suggest, photo: f.photo, ride: f.ride, person: f.person, saying: f.saying, walking: f.walking, weatherFx: f.prefs.weatherFx, colourBlind: f.prefs.colourBlind, villagers: f.prefs.villagers,
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // ------------------------------------------------------------------ input

  const tileAt = (e: { clientX: number; clientY: number }) => {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return screenToTile(camera.current, r.width, r.height, e.clientX - r.left, e.clientY - r.top);
  };

  const paintRoad = (x: number, y: number) => {
    if (mode.kind === "copy" || mode.kind === "quarter") return;
    if (mode.kind === "shape") {
      const { tool } = mode;
      setState((s) => { if (!s) return s; const r = shapeLand(s, tool, x, y, Date.now()); return r.ok ? r.state : s; });
      return;
    }
    const type = mode.kind === "build" && PAINTED.has(mode.type) ? mode.type : "road";
    setState((s) => {
      if (!s) return s;
      const r = planning ? planAt(s, type, x, y, Date.now()) : place(s, type, x, y, Date.now());
      return r.ok ? r.state : s;
    });
  };

  // Every finger currently on the canvas, and the two-finger gesture if there is one.
  const pointers = useRef(new Map<number, { x: number; y: number }>());

  /** Zoom by `factor`, keeping the world point under screen offset (mx, my) from the canvas centre fixed. */
  const zoomAt = (mx: number, my: number, factor: number) => {
    const cam = camera.current;
    const wx = mx / cam.zoom + cam.x, wy = my / cam.zoom + cam.y;
    cam.zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, cam.zoom * factor));
    cam.x = wx - mx / cam.zoom;
    cam.y = wy - my / cam.zoom;
  };

  const twoFingers = () => {
    const [a, b] = [...pointers.current.values()];
    const r = canvasRef.current!.getBoundingClientRect();
    return {
      dist: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      mx: (a.x + b.x) / 2 - r.left - r.width / 2,
      my: (a.y + b.y) / 2 - r.top - r.height / 2,
    };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (ride) {
      const r = canvasRef.current!.getBoundingClientRect(), z = camera.current.zoom;
      const id = spyAt(ride, (e.clientX - r.left - r.width / 2) / z + camera.current.x, (e.clientY - r.top - r.height / 2) / z + camera.current.y, Math.max(26, 34 / z));
      if (id) { sound.play("coin"); setRide((v) => v && (v.found.includes(id) ? v : { ...v, found: [...v.found, id] })); }
      return;
    }
    if (e.button === 2) {
      setMode({ kind: "none" });
      return;
    }
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    glide.current = 0;
    if (pointers.current.size >= 2) {
      // A second finger turns the gesture into a pinch: whatever the first
      // finger started (a pan, a tap, road painting) is dropped.
      drag.current = null;
      pinch.current = pointers.current.size === 2 ? twoFingers() : pinch.current;
      return;
    }
    const boxing = mode.kind === "copy" || mode.kind === "quarter";
    if (boxing) setCorner(tileAt(e));
    const painting = mode.kind === "shape" || boxing || (mode.kind === "build" && PAINTED.has(mode.type));
    const t = tileAt(e);
    setHover(t);
    drag.current = { sx: e.clientX, sy: e.clientY, cx: camera.current.x, cy: camera.current.y, moved: false, painting, last: `${t.x},${t.y}` };
    if (mode.kind === "shape") {
      if (!state) return;
      const why = shapeBlocker(state, mode.tool, t.x, t.y);
      if (why) flash(why); else { setUndo({ before: state, label: "the marks", at: Date.now() }); sound.play("place"); paintRoad(t.x, t.y); }
    } else if (painting && !boxing) { if (state) setUndo({ before: state, label: mode.kind === "build" && mode.type === "wall" ? "the walls" : mode.type === "aqueduct" ? "the aqueduct" : mode.type === "bridge" ? "the bridge" : "the roads", at: Date.now() }); paintRoad(t.x, t.y); }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const p = pinch.current;
    if (p && pointers.current.size >= 2) {
      const n = twoFingers();
      zoomAt(n.mx, n.my, n.dist / p.dist);
      // Two fingers moving together pan the map.
      camera.current.x -= (n.mx - p.mx) / camera.current.zoom;
      camera.current.y -= (n.my - p.my) / camera.current.zoom;
      pinch.current = n;
      return;
    }
    const t = tileAt(e);
    setHover((h) => (h && h.x === t.x && h.y === t.y ? h : t));
    const d = drag.current;
    if (!d) return;
    if (d.painting) {
      // Pointer events skip tiles when the mouse moves fast: walk a 4-connected
      // path from the last painted tile so the road never has gaps.
      let [lx, ly] = d.last.split(",").map(Number);
      while (lx !== t.x || ly !== t.y) {
        if (Math.abs(t.x - lx) >= Math.abs(t.y - ly)) lx += Math.sign(t.x - lx);
        else ly += Math.sign(t.y - ly);
        paintRoad(lx, ly);
      }
      d.last = `${t.x},${t.y}`;
      return;
    }
    const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    // Fingers wobble more than a mouse: a tap must not turn into a tiny pan.
    if (!d.moved && Math.hypot(dx, dy) > (e.pointerType === "touch" ? 10 : 5)) d.moved = true;
    if (d.moved) {
      if (follow) setFollow(false); // dragging the map lets them go on alone
      camera.current.x = d.cx - dx / camera.current.zoom;
      camera.current.y = d.cy - dy / camera.current.zoom;
    }
  };

  const endPointer = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (!pinch.current) return false;
    if (pointers.current.size < 2) {
      pinch.current = null;
      // The finger still down carries on panning, but can no longer tap.
      const [rest] = [...pointers.current.values()];
      drag.current = rest
        ? { sx: rest.x, sy: rest.y, cx: camera.current.x, cy: camera.current.y, moved: true, painting: false, last: "" }
        : null;
    } else {
      pinch.current = twoFingers();
    }
    return true;
  };

  const onPointerCancel = (e: React.PointerEvent) => {
    if (!endPointer(e)) drag.current = null;
  };

  /** Close up, and along with somebody. */
  const goWalking = (with_: Who | null) => {
    if (prefs.villagers === false) return flash("Townsfolk are turned off: Settings, Display");
    setMode({ kind: "none" }); setSelectedId(null); setLeft(null); setMenuOpen(false);
    if (walk === null) setWalk(camera.current.zoom);
    camera.current.zoom = Math.max(camera.current.zoom, phone ? 2 : 2.4);
    setPerson(with_ ?? somebodyOut(person));
    setFollow(true);
  };
  const endWalk = () => { if (walk !== null) camera.current.zoom = walk; setWalk(null); setSaid(null); setPerson(null); setFollow(false); };
  /** A favour asked in the street is done. `at`: what was tapped. */
  /** Bring in a ripe field, or all of them with 0. */
  const cutField = (id: number) => {
    if (!state) return;
    const r = bringIn(state, id, Date.now());
    if (apply(r) && r.ok) { sound.play("coin"); flash(r.grain ? `🌾 The harvest is in: +${fmt(r.grain)} grain` : r.lost ? "🌾 The harvest is in, but the stores had no room for more grain" : "🌾 The field is cut, but an idle farm brings in nothing: it needs a road and workers", !!r.grain); }
  };
  const favour = (at: number) => {
    const k = state && walkAskOf(state);
    if (!state || !analysis || !k) return;
    const r = finishWalk(state, at, Date.now());
    if (!apply(r) || !r.ok) return;
    sound.play("coin");
    flash(`${k.kind === "lost" ? `You found ${LOST[k.id].one}! ` : ""}${k.name} thanks you: +${walkPay(analysis)} coins, +1 mood`, true);
  };
  const walkDo: WalkDo = {
    done: () => favour(0),
    drop: () => { if (state) apply(dropWalk(state)); },
    show: (k) => {
      if (k.kind === "pretty") { endWalk(); showFix({ build: "garden", near: k.home }); return; }
      setFollow(false);
      const b = state?.buildings.find((x) => x.id === (k.kind === "word" ? k.to : k.kind === "lost" ? k.by : 0));
      if (b) lookAt(b.x + BUILDINGS[b.type].size / 2, b.y + BUILDINGS[b.type].size / 2);
    },
  };

  const pickUp = (n: number) => {
    if (!state) return;
    const r = pickFind(state, n, Date.now());
    if (!apply(r) || !r.picked) return;
    const p = r.picked, set = p.basket ?? p.gold;
    sound.play(set ? "fanfare" : "coin");
    flash(p.basket ? `${BASKETS[p.basket].icon} The ${BASKETS[p.basket].name.toLowerCase()} is full! ${BASKETS[p.basket].perkText}, for good. +${fmt(p.coins)} coins${p.keystone ? " and a keystone" : ""}`
      : p.gold ? `🎀 A gold ribbon for the ${BASKETS[p.gold].name.toLowerCase()}! +${fmt(p.coins)} coins`
      : `${p.fresh ? "New for the basket" : "You picked up"}: ${FINDS[p.find].one}. +${fmt(p.coins)} coins`, true);
  };

  const putStreet = (t: { x: number; y: number }) => {
    if (mode.kind !== "stamp" || !state) return;
    const c = stampCorner(mode.design, t), r = stampDesign(state, mode.design, c.x, c.y, Date.now());
    if (!apply(r)) return;
    setUndo({ before: state, label: "the street", at: Date.now() });
    setMode({ kind: "none" });
    sound.play("place");
    flash(`📐 ${mode.design.name} is drawn${r.out ? `, but for ${r.out} that did not fit` : ""}. The builders start when goods allow`, true);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (endPointer(e)) return;
    const d = drag.current;
    drag.current = null;
    if (mode.kind === "quarter" && corner && state) {
      const r = layQuarter(state, mode.q, boxOf(corner, tileAt(e), QUARTER_MOST), Date.now());
      setCorner(null);
      if (!apply(r) || !r.ok) return;
      setUndo({ before: state, label: "the district", at: Date.now() });
      sound.play("fanfare");
      const q = r.state.quarters!.at(-1)!, n = quarterKinds(r.state, q).length;
      flash(`${q.name} is laid out: ${n ? `${n} ${n === 1 ? "kind" : "kinds"} of building belong there already` : "now build in it"}`, true);
      return;
    }
    if (mode.kind === "copy" && corner && state) {
      const b = boxOf(corner, tileAt(e)), got = copyStreet(state, b.x0, b.y0, b.x1, b.y1, `Street ${designsOf(state).length + 1}`);
      setCorner(null);
      if (!got) return flash("Nothing stands in that box: drag from one end of the street to the other");
      if (got.parts.length > DESIGN_PARTS) return flash(`That is ${got.parts.length} pieces, and a design holds ${DESIGN_PARTS}: take a smaller box`);
      setMode({ kind: "none" }); setDraft(got); setDesigns(true); sound.play("click");
      return;
    }
    if (!d || d.moved || d.painting || !state || !analysis) return;
    const t = tileAt(e);
    // Use the release point, not the hover state: a tap on a touchscreen has no hover.
    const ghost = ghostAt(t);
    if (mode.kind === "stamp") { if (e.pointerType === "mouse") putStreet(t); else setMode({ ...mode, at: t }); return; }
    if (mode.kind === "build" && ghost && planning) {
      // Tapping a plan of the same kind rubs it out.
      const old = plansOf(state).find((p) => p.type === mode.type && t.x >= p.x && t.y >= p.y && t.x < p.x + BUILDINGS[p.type].size && t.y < p.y + BUILDINGS[p.type].size);
      if (old) { if (apply(rubOut(state, old.id, null, Date.now()))) sound.play("click"); }
      else if (apply(planAt(state, mode.type, ghost.x, ghost.y, Date.now()))) { sound.play("place"); setUndo({ before: state, label: `the plan for a ${BUILDINGS[mode.type].name.toLowerCase()}`, at: Date.now() }); }
      return;
    }
    if (mode.kind === "build" && ghost) {
      // Build mode stays on after placing, so repeats are one click each.
      const put = place(state, mode.type, ghost.x, ghost.y, Date.now());
      // The steward's own spot gets its road with it.
      const g = shownSuggest, marked = !!g && ghost.x === g.x && ghost.y === g.y, lane = marked && put.ok && BUILDINGS[mode.type].needsRoad ? layLane(put.state, put.state.buildings.at(-1)!.id, Date.now()) : null;
      const r = lane?.ok ? lane : put;
      if (apply(r)) {
        setUndo({ before: state, label: BUILDINGS[mode.type].name, at: Date.now() });
        // There is only one of a thing that was won: once it stands, the placing is over.
        if (mode.type === "ornament" && nextOrnament(state)) { setMode({ kind: "none" }); return; }
        // The gold mark moves on to the next good spot, if the steward was showing one.
        if (shownSuggest && r.ok) {
          // Something a neighbour asked for is wanted once: no second mark.
          const more = shownSuggest.more === undefined ? undefined : shownSuggest.more - 1;
          const next = shownSuggest.near === undefined && more !== 0 ? suggestSpot(r.state, mode.type) : null;
          setSuggest(next && { x: next.x, y: next.y, size: BUILDINGS[mode.type].size, type: mode.type, more });
          if (more === 0) setMode({ kind: "none" });
          if (lane?.ok) flash("🛤️ Built, with a road to the town", true);
          else if (lane?.error === "Not enough resources") flash("It still needs a road, once there are coins for one");
        }
      }
      return;
    }
    if (mode.kind === "move" && ghost) {
      if (apply(move(state, mode.id, ghost.x, ghost.y, Date.now()))) { setMode({ kind: "none" }); setUndo({ before: state, label: "the move", at: Date.now() }); }
      return;
    }
    const inside = t.x >= 0 && t.y >= 0 && t.x < MAP_SIZE && t.y < MAP_SIZE;
    if (mode.kind === "explore") {
      if (!inside) return;
      const p = plotOf(t.x, t.y);
      const why = scoutBlocker(state, p);
      if (why) { flash(why); return; }
      if (apply(scout(state, p, Date.now()))) { sound.play("place"); flash(`🧭 The scouts set out: back in ${Math.round(SCOUT_MS / 60_000)} minutes`, true); setMode({ kind: "none" }); }
      return;
    }
    if (mode.kind === "dig") {
      if (!inside) return;
      const r = dig(state, t.x, t.y, Date.now());
      if (!r.ok) { flash(r.error); return; }
      apply(r);
      if (r.dug!.found) { flash("🧩 The spade hit something!", true); sound.play("fanfare"); setMode({ kind: "none" }); setLeft(null); setDug(r.dug!); return; }
      sound.play("hammer");
      flash(`🧩 Nothing here. The treasure is ${r.dug!.off} ${r.dug!.off === 1 ? "tile" : "tiles"} from this hole`, true);
      return;
    }
    if (mode.kind === "land") {
      if (!inside) return;
      const p = plotOf(t.x, t.y);
      if (landOf(state).includes(p)) {
        // Owned marsh: tap to drain it.
        if (!wetPlot(state, p)) return;
        const why = drainBlocker(state, p);
        if (why) { flash(why); return; }
        if (apply(drainMarsh(state, p, Date.now()))) { sound.play("hammer"); flash(`💧 The marsh is drained: farms here yield ${Math.round((MARSH_MULT - 1) * 100)}% more`, true); }
        return;
      }
      if (apply(buyLand(state, p, Date.now()))) { sound.play("fanfare"); flash(wetPlot(state, p) ? "🗺️ New land, but it is marsh: tap it again to drain it before building" : (() => { const k = siteAt(state.seed, p); return k ? `${SITES[k].icon} New land, and it holds ${/^[aeiou]/i.test(SITES[k].name) ? "an" : "a"} ${SITES[k].name.toLowerCase()}! Tap its marker to see what it does` : "🗺️ New land! Build on it right away"; })(), true); }
      return;
    }
    // A flower or a fish waiting to be picked up is small: it goes before everything.
    {
      const box = canvasRef.current!.getBoundingClientRect(), cam = camera.current;
      const n = findAt(state, (e.clientX - box.left - box.width / 2) / cam.zoom + cam.x, (e.clientY - box.top - box.height / 2) / cam.zoom + cam.y, e.pointerType === "touch" ? 6 / cam.zoom : 0);
      if (n !== null) { pickUp(n); return; }
    }
    // What somebody lost, and the door a message is for (walk.ts).
    {
      const box = canvasRef.current!.getBoundingClientRect(), cam = camera.current;
      const at = lostAt(state, (e.clientX - box.left - box.width / 2) / cam.zoom + cam.x, (e.clientY - box.top - box.height / 2) / cam.zoom + cam.y, e.pointerType === "touch" ? 6 / cam.zoom : 0);
      if (at !== null) { favour(at); return; }
    }
    // Badges float over everything else, and each says what it means.
    if (!ride && walk === null) {
      const box = canvasRef.current!.getBoundingClientRect(), cam = camera.current;
      const hit = badgeAt(state, analysis, Date.now(), (e.clientX - box.left - box.width / 2) / cam.zoom + cam.x, (e.clientY - box.top - box.height / 2) / cam.zoom + cam.y, cam.zoom, e.pointerType === "touch" ? 5 / cam.zoom : 0);
      if (hit) {
        sound.play("click");
        setMenuOpen(false);
        if ("plot" in hit) setMarker({ plot: hit.plot, kind: hit.site, owned: hit.owned });
        else if (hit.kind === "visitor" || hit.kind === "wolves") setMarker("visitor");
        else if (hit.kind === "ripe") cutField(hit.building.id);
        else {
          if (hit.kind === "theft") flash(`💰 A thief got into the ${BUILDINGS[hit.building.type].name.toLowerCase()} and away. A watch house nearby makes that less likely`);
          setSelectedId(hit.building.id);
          if (narrow()) setLeft(null);
        }
        return;
      }
    }
    // Pets and people stand in front of buildings, so they are asked first.
    if (prefs.villagers !== false) {
      const c = canvasRef.current!, box = c.getBoundingClientRect(), cam = camera.current;
      // Somebody behind a building cannot be seen, so a tap there means the building.
      const hidden = (x: number, y: number) => [0.6, 1.2, 1.8, 2.4].some((k) => {
        const id = analysis.occupancy[Math.floor(y + k) * MAP_SIZE + Math.floor(x + k)], b = id ? state.buildings.find((o) => o.id === id) : null;
        return !!b && !isWay(b.type) && !LOW.has(b.type) && id !== analysis.occupancy[Math.floor(y) * MAP_SIZE + Math.floor(x)];
      });
      const pet = petAt((e.clientX - box.left - box.width / 2) / cam.zoom + cam.x, (e.clientY - box.top - box.height / 2) / cam.zoom + cam.y, e.pointerType === "touch" ? 6 / cam.zoom : 0, hidden);
      if (pet) {
        if (pet.stray || (pet.kept !== undefined && state.pets?.kept[pet.kept]?.find !== undefined)) { sound.play("click"); setPetSheet(pet.stray ? "any" : pet.kept!); return; }
        const home = state.buildings.find((b) => b.id === pet.home);
        strokePet(pet);
        sound.play("chime");
        flash(`${pet.cat ? "🐈" : "🐕"} ${pet.name}, the ${pet.coat}${home ? ` of the ${householdOf(state, home, Date.now()).surname} home` : ""}: ${pet.cat ? "purrs at you" : "wags at you"}`, true);
        return;
      }
      const wx = (e.clientX - box.left - box.width / 2) / cam.zoom + cam.x, wy = (e.clientY - box.top - box.height / 2) / cam.zoom + cam.y, slack = e.pointerType === "touch" ? 5 / cam.zoom : 0;
      const hit = thoughtAt(wx, wy, slack) ?? personAt(wx, wy, slack, hidden);
      if (hit) {
        selectId(null);
        setPerson(hit);
        setFollow(true);
        setMenuOpen(false);
        if (narrow()) setLeft(null);
        return;
      }
    }
    const view = canvasRef.current!.getBoundingClientRect(), eye = camera.current;
    const id = buildingAt(state.buildings, inside ? analysis.occupancy[t.y * MAP_SIZE + t.x] : 0, (e.clientX - view.left - view.width / 2) / eye.zoom + eye.x, (e.clientY - view.top - view.height / 2) / eye.zoom + eye.y);
    if (id && walkAskOf(state)?.kind === "word" && !walkBlocker(state, id)) { favour(id); return; }
    if (walk !== null) return;
    setSelectedId(id || null);
    setMenuOpen(false);
    if (narrow()) {
      // Tapping the map closes whatever sheet is open; a building low on the screen slides up, clear of its own sheet.
      setLeft(null);
      const h = canvasRef.current!.clientHeight, w = canvasRef.current!.clientWidth;
      if (id && h > w && e.clientY > h * 0.42) glide.current = (e.clientY - h * 0.28) / camera.current.zoom;
    }
  };

  const onWheel = (e: React.WheelEvent) => {
    if (ride) return;
    const r = canvasRef.current!.getBoundingClientRect();
    zoomAt(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2, Math.exp(-e.deltaY * 0.0015));
  };

  const goUp = () => {
    if (!state || !analysis || !terrain) return;
    const why = rideBlocker(state, Date.now());
    if (why) return flash(why);
    setMode({ kind: "none" }); setSelectedId(null); setLeft(null); setPerson(null); setMenuOpen(false);
    camera.current.zoom = phone ? 1.15 : 1.5;
    setRide({ start: Date.now(), spies: hideSpies(state, analysis, terrain), found: [] });
    sound.play("place");
  };
  const comeDown = () => {
    if (!ride || !state) return;
    setRide(null);
    const r = rideBalloon(state, ride.found, Date.now());
    if (apply(r) && r.ok) setRideNews({ found: ride.found, pay: ridePay(state, ride.found), land: (r.state.explored?.length ?? 0) > (state.explored?.length ?? 0) });
  };
  const selected = state?.buildings.find((b) => b.id === selectedId) ?? null;
  const roomBuilding = insideId === null ? null : state?.buildings.find((b) => b.id === insideId) ?? null;
  // Not what was done in another town, before going to this one.
  const undoFresh = !!undo && now - undo.at < UNDO_MS && undo.before.seed === state?.seed && undo.before.challenge?.startedAt === state?.challenge?.startedAt;
  const doUndo = () => {
    if (!undo || !undoFresh || Date.now() - undo.at > UNDO_MS) return;
    setState(advance(undo.before, Date.now()));
    setUndo(null);
    flash(`↩ Undid ${undo.label}`, true);
  };
  const copySelected = () => {
    if (!selected || selected.type === "townhall") return;
    setMode({ kind: "build", type: selected.type });
    setSelectedId(null);
  };

  // Keyboard shortcuts. The handler is refreshed every render (keyRef) so it sees the latest state.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  const onShortcut = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "Escape") {
      // One thing at a time, the topmost first.
      if (walk !== null) endWalk();
      else if (mode.kind !== "none") setMode({ kind: "none" });
      else if (menuOpen) setMenuOpen(false);
      else if (selectedId || person) setSelectedId(null);
      else setLeft(null);
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); doUndo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || walk !== null) return;
    const k = e.key.toLowerCase();
    if (k === "c") copySelected();
    else if (k === "r") { setSelectedId(null); setMode({ kind: "build", type: "road" }); }
    else if (k === "l") openLand();
    else if (k === "e") { setSelectedId(null); setMode({ kind: "explore" }); }
    else if (k === "g" && state && !state.challenge && analysis && analysis.townhallLevel >= SHAPE_TOWNHALL) { setSelectedId(null); setMode({ kind: "shape", tool: "plant" }); }
    else if (k === "b") setPref({ buildHidden: !prefs.buildHidden });
    else if (k === "g") toggleLeft("stores");
    else if (k === "o") toggleLeft("orders");
    else if (k === "t") toggleLeft("research");
    else if (k === "m") setWorldOpen(true);
    else if (e.key === "?") flash("⌨️ B build bar · G goods · O orders · T research · M map · Ctrl+Z undo · C copy · R roads · L land · E explore · Esc stop", true);
  };
  useEffect(() => { keyRef.current = onShortcut; });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // Text size (settings): scale the root font, which every rem in the interface follows.
  useEffect(() => { document.documentElement.style.fontSize = `${16 * (prefs.textSize ?? 1)}px`; }, [prefs.textSize]);

  /** Parts of the interface come in one by one in a new town (game/opening.ts). */
  const show = (f: Feature) => !state || !analysis || opened(state, analysis.townhallLevel, f);

  const drawPlans = () => { setPlanning(true); setSelectedId(null); setMenuOpen(false); if (phone) setLeft(null); setPref({ buildHidden: false }); setMode({ kind: "build", type: mode.kind === "build" ? mode.type : "road" }); };
  const canPlan = !!analysis && analysis.townhallLevel >= PLANS_TOWNHALL;
  // The menu: a list on the desktop, a grid in groups on a phone. Choosing anything closes it.
  const openBoosts = () => { if (left !== "boosts") toggleLeft("boosts"); };
  const hurry: Hurry = (glass, at) => {
    if (!state) return;
    const t = Date.now(), r = at.tech ? hurryStudy(state, at.tech, glass, t) : hurryBuilding(state, at.building ?? -1, glass, t);
    if (!apply(r)) return;
    sound.play("coin");
    flash(`⏳ You used a ${BOOSTS[glass].name}`, true);
  };
  const orderColony = (o: ColonyOrder) => {
    if (!state) return;
    const at = Date.now();
    if (!apply(o.do === "found" ? foundColony(state, o.name, o.trade, at) : o.do === "supply" ? supplyColony(state, at) : o.do === "grow" ? growColony(state, at) : o.do === "tax" ? taxVale(state, o.tax, at) : o.do === "guard" ? guardVale(state, o.send, o.tactic, at) : o.do === "recall" ? recallVale(state, at) : retrainColony(state, o.trade, at))) return;
    sound.play(o.do === "guard" || o.do === "recall" ? "horn" : o.do === "found" || o.do === "grow" ? "fanfare" : "coin");
  };
  const fill = () => {
    if (!state || !analysis) return;
    const r = fillJobs(state, Date.now());
    if (!apply(r) || !r.ok) return;
    const n = analysis.idle - analyze(r.state).idle;
    sound.play("place");
    flash(`👷 ${n} ${n === 1 ? "person has" : "people have"} gone to work`, true);
  };
  const join = () => { if (state && apply(joinMap(state, Date.now()))) { sound.play("place"); if (left !== "treasure") toggleLeft("treasure"); } };
  const queue = (ids: number[]) => {
    if (!state) return;
    const r = queueRaises(state, ids, Date.now());
    if (!apply(r) || !r.ok) return;
    const waiting = raisesOf(r.state).length;
    sound.play("place");
    flash(waiting ? `🔨 On the list: ${waiting} ${waiting === 1 ? "upgrade waits" : "upgrades wait"} for goods or a builder` : "🔨 The builders have started", true);
  };
  const hasArmy = !!state && (soldiersOf(state) > 0 || bedsOf(state) > 0);
  const tips = show("advice") ? advice : [];
  const openFriends = () => { setFriends(0); toggleLeft("neighbours"); };
  /** Opens one of the hands-on things (game/things.ts). A new town has then heard of it. */
  const openThing = (id: DoingId) => {
    if (!state) return;
    if (!knows(state, id)) apply(meetThing(state, id, Date.now()));
    setSelectedId(null); setMenuOpen(false); setMode({ kind: "none" });
    if (id === "treasure") { setLeft("treasure"); return; }
    setLeft(null);
    if (id === "walk") goWalking(null); else if (id === "play") setGame({ id: null }); else if (id === "contest") setContest(true); else if (id === "ofday") setScenarios(true); else if (id === "challenge") enterChallenge();
    else if (id === "court") setCourt(true); else if (id === "mine") setMine(true); else if (id === "lantern") setLantern(true); else if (id === "games") setGamesOpen(true); else if (id === "dice") setDice(true);
    else if (id === "boat") setJourney(true); else if (id === "band") setBand(true); else if (id === "maze") setMaze({ host: null }); else if (id === "clock") setClockOpen(true); else if (id === "under") setUnderOpen(true); else if (id === "sale") setSaleShown(true); else setStars(true);
  };
  const th = analysis?.townhallLevel ?? 1, home = !!state && !state.challenge;
  const menuItems: MenuItem[] = [
    { id: "quests", needs: "town", group: "town", glyph: "quests", icon: "📖", label: "Quests", hint: "Everything you are asked to do", rail: true, run: () => toggleLeft("quests") },
    { id: "council", needs: "council", group: "town", glyph: "council", icon: "🏛️", label: "Council", hint: "Seats, factions and the yearly vote", rail: true, run: () => toggleLeft("council") },
    { id: "laws", needs: "council", group: "town", glyph: "scales", icon: "⚖️", label: "Laws", hint: "Rules that help in one way and cost in another", run: () => toggleLeft("laws") },
    ...(th >= RAISES_TOWNHALL ? [{ id: "ledger", group: "town", glyph: "list", icon: "📋", label: "Town ledger", hint: "Every building in one list: fill jobs, line up upgrades", short: "Ledger", run: () => toggleLeft("ledger") } as MenuItem] : []),
    ...(home ? [{ id: "boosts", needs: "research", group: "town", glyph: "hourglass", icon: "⏳", label: "Power-ups", hint: "Hourglasses to speed up building and research, a horn and a bell", run: () => toggleLeft("boosts") } as MenuItem] : []),
    ...(state && findsOpen(state, th) ? [{ id: "board", group: "town", glyph: "hands", icon: "🤝", label: "Town board", hint: "Favours for the neighbours, and the seasonal baskets", short: "Board", run: () => toggleLeft(th >= 3 ? "favours" : "finds") } as MenuItem] : []),
    ...(home && th >= LETTERS_TOWNHALL ? [{ id: "letters", group: "town", glyph: "letter", icon: "💌", label: "Letters home", hint: "Those who left, and what they write", short: "Letters", run: () => toggleLeft("letters") } as MenuItem] : []),
    ...(home ? [{ id: "calendar", needs: "town", group: "town", glyph: "flower", icon: "💐", label: "Calendar", hint: "The feasts of the year: when they are, and what they leave", run: () => { setLeft(null); setYearOpen(true); } } as MenuItem] : []),
    { id: "chronicle", needs: "town", group: "town", glyph: "book", icon: "📖", label: "Town chronicle", hint: "The town's story so far, and its yearly figures", short: "Chronicle", run: () => toggleLeft("chronicle") },
    { id: "honours", needs: "town", group: "town", glyph: "medal", icon: "🏅", label: "Honours", hint: "Titles, achievements and weekly challenges", run: () => toggleLeft("honours") },

    { id: "land", needs: "world", group: "land", glyph: "land", icon: "🗺️", label: "Buy land", hint: "Make the town's land bigger", run: openLand },
    { id: "explore", needs: "world", group: "land", glyph: "telescope", icon: "🔭", label: "Explore land", hint: "Send scouts beyond the borders", short: "Explore", run: () => { setSelectedId(null); setMode({ kind: "explore" }); } },
    ...(home && th >= SHAPE_TOWNHALL ? [{ id: "shape", group: "land", glyph: "tree", icon: "🌲", label: "Shape the land", hint: "Plant or fell trees, break rock, dig ponds and canals (G)", short: "Shape", run: () => { setSelectedId(null); setMode({ kind: "shape", tool: "plant" }); } } as MenuItem] : []),
    ...(canPlan ? [{ id: "plans", group: "land", glyph: "square", icon: "📐", label: "Town plans", hint: "Draw a street now, and let the builders raise it as goods come in", short: "Plans", run: drawPlans } as MenuItem] : []),
    ...(canPlan && !state?.challenge ? [{ id: "designs", group: "land", glyph: "streets", icon: "📋", label: "Street designs", hint: "Copy a street, draw it again elsewhere, or send it to a friend", short: "Streets", run: () => { setSelectedId(null); setDesigns(true); } } as MenuItem] : []),
    ...(state && home && quarterRoom(state) ? [{ id: "districts", group: "land", glyph: "square", icon: "🏘️", label: "Town districts", hint: "Give an area to market, crafts, farms or fine houses", short: "Districts", run: () => { setSelectedId(null); setMode({ kind: "quarter", q: "market" }); } } as MenuItem] : []),

    { id: "map", needs: "world", group: "world", glyph: "map", icon: "🧭", label: "World map", hint: "Every town on the continent", rail: true, short: "Map", run: () => setWorldOpen(true) },
    { id: "trade", needs: "council", group: "world", glyph: "trade", icon: "🌉", label: "Trade", hint: "Neighbour towns, bridges and caravans", rail: true, run: () => toggleLeft("bridges") },
    ...(hasArmy ? [{ id: "army", group: "world", glyph: "army", icon: "⚔️", label: "Army", hint: "Soldiers, standing orders and marches", rail: true, run: () => toggleLeft("army") } as MenuItem] : []),
    ...(CLOUD && cloud?.signedIn ? [{ id: "friends", group: "world", glyph: "houses", icon: "🏘️", label: "Friends", hint: "Other players' towns, guilds, fairs and the market", rail: true, badge: friends, run: openFriends } as MenuItem] : []),
    ...(state?.colony ? [{ id: "colony", group: "world", glyph: "houses", icon: "🏘️", label: state.colony.name, hint: "Go to your settlement and build there", short: "Settlement", run: () => { setSelectedId(null); setMode({ kind: "none" }); setAtHolding(true); } } as MenuItem] : []),
    ...(CLOUD && cloud?.signedIn && home && th >= ISLE_TOWNHALL ? [{ id: "isle", group: "world", glyph: "anchor", icon: "🏝️", label: state.isle?.name ?? "Island for two", hint: state.isle?.name ? "Go to the island you build on with a friend" : "Build an island together with a friend", short: "Island", run: state.isle?.name ? goIsle : islePage } as MenuItem] : []),
    ...(home ? [{ id: "towns", group: "world", glyph: "hammer", icon: "🏘️", label: "Your towns", hint: "Found another in a different land, and go back and forth", short: "Towns", run: () => setTowns("list") } as MenuItem] : []),
    ...(home && th >= LEGACY_TOWNHALL ? [{ id: "daughter", group: "world", glyph: "sprout", icon: "🌱", label: "Found a daughter town", hint: "Start again, with lasting gifts from this town", short: "Daughter town", run: () => setDaughter(true) } as MenuItem] : []),

    ...(state?.challenge ? [{ id: "leave", group: "game", glyph: "home", icon: "🏠", label: "Back to my town", hint: "It has been waiting for you", short: "Go home", run: leaveChallenge } as MenuItem] : []),
    { id: "settings", group: "game", glyph: "settings", icon: "⚙️", label: `Settings${audio && !audio.music && !audio.sound ? " (muted)" : ""}`, hint: "Sound, text size, save files", run: () => setSettingsOpen(true) },
    { id: "crest", group: "game", glyph: "shield", icon: "🛡️", label: "Town crest", hint: "Design the town's banner", short: "Crest", run: () => setCrestOpen(true) },
    { id: "photo", group: "game", glyph: "camera", icon: "📷", label: "Photo mode", hint: "Hide everything and take a picture", short: "Photo", run: () => { setPhoto(true); setSelectedId(null); setMenuOpen(false); setLeft(null); setMode({ kind: "none" }); } },
    ...(CLOUD ? [{ id: "tell", group: "game", glyph: "bubble", icon: "💬", label: "Tell us", hint: "Report a problem or send an idea to the maker of the game", run: () => setTelling(true) } as MenuItem] : []),

    ...(state && analysis ? DOING_IDS.filter((id) => thingOpen(state, analysis, id)).map((id): MenuItem => ({ id: `do-${id}`, group: "things", glyph: DOING_GLYPH[id], icon: DOINGS[id].icon, label: DOINGS[id].title, short: DOINGS[id].short, thing: id })) : []),
  ];

  const account = (
    <>
          {CLOUD ? <CloudMenu status={cloud} now={now} /> : (
            <div className="mb-2 rounded-xl bg-sky-400/10 px-3 py-2 text-xs text-sky-100">
              <Rich>☁️ </Rich><b>Accounts are coming.</b> Signing in will save your town online and put it on the world map for others to visit. Until then it saves in this browser: use Settings → Save file to move it.
            </div>
          )}
    </>
  );
  const pins = prefs.pins.filter((r) => RESOURCES.includes(r));
  const noticesOn = left === null && !menuOpen && !prefs.cardsHidden;
  const inboxItems = state && analysis ? inbox(state, analysis, tips, now) : [], asked = asking(inboxItems);
  // What waits in the quest log and is not already in the notices.
  const log = state && analysis ? questLog(state, analysis, now) : [], quests = state && show("town") ? questsWaiting(state, log, now) : 0;
  const more = state && show("town") ? log.filter((q) => q.ready && (q.group === "week" || q.id.startsWith("town") || q.id.startsWith("favour"))).length + (perksToPick(state) > 0 ? 1 : 0) : 0;
  const day = state && analysis ? dayListOf(state, analysis, now) : [], toDo = day.filter((d) => d.left > 0);
  /** The first few things worth doing this minute, the ones that pay out first. */
  const nows: NowItem[] = !state || !analysis ? [] : [
    ...(quests > 0 ? [{ id: "quests", icon: "📖", label: "Quest reward" }] : []),
    ...(show("orders") && ordersReady(state) > 0 ? [{ id: "orders", icon: "📜", label: ordersReady(state) === 1 ? "Fill an order" : `Fill ${ordersReady(state)} orders` }] : []),
    ...(show("research") && scholarsFree(state, analysis.townhallLevel) ? [{ id: "research", icon: "📚", label: "Pick a study" }] : []),
    ...toDo.map((d) => ({ id: d.id, icon: d.icon, label: d.title, day: d.show })),
  ];
  const rail: RailItem[] = !state || !analysis ? [] : [
    { id: "notices", icon: "📋", label: "Notices", tip: "Your goal, and whatever wants an answer. The number is how many are waiting for you", badge: asked, on: noticesOn,
      run: () => { setMenuOpen(false); setLeft(null); setPref({ cardsHidden: noticesOn }); } },
    { needs: "town", id: "quests", icon: "📖", label: "Quests", tip: "Everything you are asked to do, with its steps and reward. The bounty board and your steward are here too", badge: quests, on: left === "today" || left === "quests" || left === "bounties" || left === "steward", run: () => toggleLeft("quests") },
    { needs: "orders", id: "orders", icon: state.fair?.order ? "🍂" : "📜", label: state.fair?.order ? "Fair" : "Orders", tip: "Deliver goods for coins and reputation. The number is how many you can fill now. (O)", badge: ordersReady(state), tone: "bg-emerald-500", on: left === "orders", run: () => toggleLeft("orders") },
    { needs: "research", id: "research", icon: "📚", label: "Research", tip: studiesOf(state).length ? `Studying ${studiesOf(state).map((x) => `${TECHS[x.id].name}, ${fmtTime((x.endsAt - now) / 1000)} left`).join("; ")}${scholarsFree(state, analysis.townhallLevel) ? ". The university is free for another" : ""}` : "Nothing is being studied: pick something. (T)", badge: scholarsFree(state, analysis.townhallLevel) ? 1 : 0, tone: "bg-wine", on: left === "research", run: () => toggleLeft("research") },
    { needs: "council", id: "trade", icon: "🌉", label: "Trade", tip: "Neighbour towns, bridges and caravans", on: left === "bridges", run: () => toggleLeft("bridges") },
    { needs: "council", id: "council", icon: "🏛️", label: "Council", tip: "Seats, factions and the yearly vote", on: left === "council", run: () => toggleLeft("council") },
    ...(hasArmy ? [{ id: "army", icon: "⚔️", label: "Army", tip: "Soldiers, standing orders and marches", on: left === "army", run: () => toggleLeft("army") }] : []),
    ...(CLOUD && cloud?.signedIn && !state.challenge ? [{ id: "houses", icon: "🏘️", label: "Friends", tip: "Other players' towns, guilds, requests, fairs and the market. The number is how many things are waiting", badge: friends, on: left === "neighbours", run: openFriends }] : []),
    { needs: "world", id: "map", icon: "🧭", label: "Map", tip: "Every town on the continent (M)", on: worldOpen, run: () => { setMenuOpen(false); setWorldOpen(true); } },
    { id: "menu", icon: "☰", label: "Menu", tip: "Laws, honours, land, photos, settings and more", on: menuOpen, run: () => { setLeft(null); setMenuOpen((v) => !v); } },
  ];
  // The pieces both layouts share: the desktop puts them around the map, a phone in one sheet at a time.
  const ready = state && analysis && rates;
  const expeditions = (always: boolean) => ready && (
              <ExpeditionCard state={state} analysis={analysis} now={now} always={always}
                onSend={(k) => { if (apply(startExpedition(state, k, Date.now()))) flash(`${EXPEDITIONS[k].icon} The ${EXPEDITIONS[k].name.toLowerCase()} sets out`, true); }}
                onReturn={() => {
                  const r = returnExpedition(state, Date.now());
                  if (!apply(r) || !r.ok) return;
                  sound.play("fanfare");
                  const told = (r.state.chronicle ?? []).slice(-1 - (r.relic ? 1 : 0) - (r.animal ? 1 : 0)).map((c) => c.text).join(" ");
                  flash(`${r.animal ? ANIMALS[r.animal].icon : "🗺️"} ${told}${r.animal && !state.buildings.some((b) => b.type === "park") ? " Build an animal park for it: it is under Decor." : ""}`, true);
                }} />
  );
  // What finishes a quest, from its own card or from the quest log.
  const did = {
    goal: () => { const g = state && currentGoal(state); if (g && apply(claimGoal(state, Date.now()))) flash(`🎯 Goal done: ${g.title}. Reward collected!`, true); },
    stage: () => { if (state && apply(completeStage(state, Date.now()))) { sound.play("place"); flash("📜 The story goes on…", true); } },
    ending: (i: number) => { const c = state && openChapter(state); if (c && apply(chooseEnding(state, i, Date.now()))) { sound.play("fanfare"); flash(`📜 ${c.title}: ${c.endings[i].perkText}`, true); } },
    folk: (id: FolkId) => {
      if (!state || !apply(helpFolk(state, id, Date.now()))) return;
      const f = FOLK[id], last = (state.folk?.[id]?.step ?? 0) + 1 >= f.steps.length;
      flash(last ? `${f.icon} ${f.perk.text}` : `${f.icon} ${f.name} thanks you`, true);
    },
    favour: (i: number) => {
      if (!state) return;
      const who = state.favours?.slots[i]?.favour, r = doFavour(state, i, Date.now());
      if (!apply(r) || !who) return;
      sound.play(r.friends ? "fanfare" : "coin");
      flash(r.friends ? `🤝 The ${who.surname}s are friends of the town now: +1 mood, for good` : `🤝 ${who.name} ${who.surname} will remember that`, true);
    },
    wish: (key: number) => {
      if (!state) return;
      const w = wishesOf(state).held.find((x) => x.key === key), r = keepWish(state, key, Date.now());
      if (!apply(r) || !w) return;
      sound.play("fanfare");
      flash(`💛 ${w.name}: “${THANKS[w.kind]}”`, true);
    },
    job: (i: number) => {
      if (!state) return;
      const r = claimJob(state, i, Date.now());
      if (!apply(r) || !r.ok) return;
      sound.play("coin");
      const n = r.state.jobs!.done;
      flash(n % JOBS_PER_KEYSTONE === 0 ? `🎯 ${n} jobs done: ${(r.state.keystones ?? 0) > (state.keystones ?? 0) ? "the masons cut you a keystone!" : "your yard is full of keystones, so here is a purse instead"}` : "🎯 Job done. The steward has another", true);
    },
    week: (m: Metric) => { if (state && apply(claimWeekly(state, m, Date.now()))) { sound.play("fanfare"); flash("Weekly challenge met!", true); } },
    town: (id: number) => { if (state && apply(fulfilQuest(state, id, Date.now()))) { sound.play("coin"); flash(`🌉 ${neighbourTowns(state.seed).find((t) => t.id === id)?.name} thanks you`, true); } },
    wager: (take: boolean) => {
      const w = state?.wager;
      if (!state || !w || !apply(answerWager(state, take, Date.now()))) return;
      if (w.state === "offered") { sound.play(take ? "horn" : "place"); flash(take ? `🎲 The bet is on: ${wagerText(state, w).task.toLowerCase()}` : "🎲 You let the letter go unanswered", take); }
    },
    bounty: () => {
      if (!state) return;
      const r = hearBounty(state, Date.now());
      if (!apply(r) || !r.tale) return;
      sound.play(r.tale.won ? "fanfare" : "thunder");
      setTale(r.tale);
    },
  };
  const claimGift = () => { if (!state) return; const c = nextClaim(state, Date.now()); if (apply(claimDaily(state, Date.now()))) { sound.play("fanfare"); flash(c.index === 6 ? "👑 The crown's weekly gift! Seven days in a row." : `🎁 Day ${c.streak} gift collected`, true); } };
  const doQuest = (a: QuestAct) => {
    if (!state) return;
    if (a.do === "goal") did.goal(); else if (a.do === "stage") did.stage(); else if (a.do === "ending") did.ending(a.pick); else if (a.do === "folk") did.folk(a.id);
    else if (a.do === "favour") did.favour(a.slot); else if (a.do === "refuse") apply(refuseFavour(state, a.slot, Date.now())); else if (a.do === "town") did.town(a.id);
    else if (a.do === "job") did.job(a.slot); else if (a.do === "swap") apply(swapJob(state, a.slot, Date.now())); else if (a.do === "week") did.week(a.id);
    else if (a.do === "wish") did.wish(a.key); else if (a.do === "unwish") apply(dropWish(state, a.key, Date.now())); else did.wager(a.take);
  };
  /** Go to something on the list of the day. */
  const doDay = (d: DayShow) => {
    if (!("open" in d)) { showFix(d); return; }
    if (d.open === "gift") { claimGift(); return; }
    setSelectedId(null);
    if (d.open === "midwinter") { if (phone) setLeft("notices"); else { setLeft(null); setPref({ cardsHidden: false }); } return; }
    setLeft(null);
    if (d.open === "feast") setYearOpen(true); else if (d.open === "lantern") setLantern(true); else if (d.open === "court") setCourt(true); else if (d.open === "dice") setDice(true); else if (d.open === "stars") setStars(true); else if (d.open === "band") setBand(true); else if (d.open === "maze") setMaze({ host: null }); else if (d.open === "clock") setClockOpen(true); else if (d.open === "walk") goWalking(null);
    else if (d.open === "contest") setContest(true); else setScenarios(true);
  };
  const pickMenu = (i: MenuItem) => { setMenuOpen(false); if (phone) setLeft(null); if (i.thing) openThing(i.thing); else i.run?.(); };
  const goNow = (n: NowItem) => { setMenuOpen(false); if (phone) setLeft(null); if (n.day) doDay(n.day); else setLeft(n.id as LeftPanel); };
  const menu = (
    <Menu show={show} phone={phone} items={menuItems} now={nows} onNow={goNow} left={toDo.filter((d) => thingOf(d.id)).length} favs={prefs.favs} onFavs={(favs) => setPref({ favs })} onPick={pickMenu}
      onThings={() => { setMenuOpen(false); setLeft("things"); }} onZoom={phone ? (f) => zoomAt(0, 0, f) : undefined} onClose={() => { if (phone) setLeft(null); else setMenuOpen(false); }}
      account={<>{account}{!phone && <p className="text-xs text-stone-500">{cloud?.signedIn ? "Your city is saved in this browser and in the cloud." : "Your city is saved in this browser."}</p>}</>} />
  );
  const talkTo = (i: number) => {
    const m = state?.mystery;
    if (!state || !m || !apply(askPerson(state, i, Date.now()))) return;
    goTo(standsFor(state, m.cast[i].at).id);
    setBook({ who: i });
  };
  const mysteryGo = (step: MysteryStep) => {
    if (step.do === "search") { setBook(null); goTo(step.building.id); setInsideId(step.building.id); }
    else if (step.do === "ask") talkTo(step.who);
    else setBook({ who: null });
  };
  const unheard = state && analysis ? newThing(state, analysis, now) : null;
  const cards: InboxCards | false | null | undefined = ready && {
    expeditions: expeditions(false),
    plans: (
              <PlansCard state={state} analysis={analysis} onDraw={drawPlans} onPause={(on) => { apply(pausePlans(state, on, Date.now())); }}
                onRub={(type) => { if (apply(rubOut(state, 0, type, Date.now()))) { sound.play("click"); setUndo({ before: state, label: "rubbing out", at: Date.now() }); } }} onFirst={(type) => { apply(planFirst(state, type, Date.now())); }} />
    ),
    scenario: (
              <ScenarioCard state={state} analysis={analysis} now={now} onLeave={leaveChallenge} />
    ),
    advice: (
              <AdvisorCard advice={advice} onFix={showFix} />
    ),
    lord: (
              <LordCard state={state} analysis={analysis} now={now}
                onEnvoy={(give) => { if (apply(answerEnvoy(state, give, Date.now()))) flash(give ? "🦅 The envoy rides home with a full purse" : "🦅 The envoy rides home with empty hands", true); }}
                onSearch={() => { if (apply(searchTown(state, Date.now()))) flash("🔦 The spy ran for the hills", true); }}
                onPrep={(p) => { if (apply(prepareSiege(state, p, Date.now()))) { sound.play("place"); flash(`${SIEGE_PREPS[p].icon} ${SIEGE_PREPS[p].text}`, true); } }}
                onMeet={() => { const r = meetLord(state, Date.now()); if (apply(r) && r.ok && r.state.lastBattle) setBattle({ b: r.state.lastBattle, fresh: false }); }}
                onSeen={() => {
                  // Near them, not at them: a few steps off, a different way each time.
                  const p = state.lord?.spy === undefined ? null : placeOf({ road: state.lord.spy });
                  if (!p) { flash("Nobody has seen them for a while. Ask again soon.", false); return; }
                  const way = Date.now() / 300, [tx, ty] = [p[0] / 64 + p[1] / 32, p[1] / 32 - p[0] / 64];
                  lookAt(tx + Math.cos(way) * 1.6, ty + Math.sin(way) * 1.6);
                  flash("👀 Somewhere around here. Tap people and listen.", true);
                }}
                onEnd={(i) => { if (apply(endLord(state, i, Date.now()))) flash(`🦅 ${LORD_ENDINGS[i].perkText}`, true); }}
                onLook={() => { const c = terrain && campSpot(state, analysis, terrain); if (c) lookAt(c.x + 2.5, c.y + 2.5); }} />
    ),
    paper: state && fresh && <PaperCard paper={fresh} onOpen={() => { setPaper({ page: fresh }); apply(openPaper(state, Date.now())); }} />,
    pets: state && <PetCard state={state} onOpen={() => setPetSheet("any")} onGo={lookBy} />,
    snow: state && (
      <div className="pointer-events-auto w-full rounded-xl border border-sky-200/40 card px-3 py-2 text-stone-200 shadow-xl backdrop-blur-md sm:w-72">
        <div className="text-sm font-semibold text-stone-100"><Mark e="❄️" /> The children want a snowball fight</div>
        <p className="mt-1 text-xs text-stone-300">Three of them have built walls in the square, and there is one more wall, for you.</p>
        <button onClick={() => setGame({ id: "snow" })} className="mt-2 min-h-9 w-full rounded-lg btn-main px-2 py-1 text-xs font-semibold">Go out and play</button>
        <div className="mt-1.5 flex gap-1.5">
          <button onClick={() => setGame({ id: "sled" })} className="min-h-9 flex-1 rounded-lg btn-plain px-2 py-1 text-xs">Take the sledge out</button>
          {!pastimeBlocker(state, "skate", now) && <button onClick={() => setGame({ id: "skate" })} className="min-h-9 flex-1 rounded-lg btn-plain px-2 py-1 text-xs">Skate on the river</button>}
        </div>
      </div>
    ),
    new: state && unheard && (
      <SmallCard icon={DOINGS[unheard].icon} title={`New in town: ${DOINGS[unheard].title}`} foot={<>
        <button onClick={() => apply(meetThing(state, unheard, Date.now()))} className="min-h-9 flex-1 rounded-lg btn-plain px-2 py-1 text-xs">Later</button>
        <button onClick={() => openThing(unheard)} className="min-h-9 flex-1 rounded-lg btn-main px-2 py-1 text-xs font-semibold">Have a look</button></>}>
        {DOINGS[unheard].what}. {thingWhere(state, unheard)}, or in {phone ? "More" : "the Menu"} under Things to do.
      </SmallCard>
    ),
    today: state && analysis && <TodayCard state={state} analysis={analysis} now={now} onOpen={() => { if (left !== "today") toggleLeft("today"); }} />,
    letter: state && <LetterCard state={state} now={now} onOpen={setLetter} />,
    band: state && <BandCard state={state} now={now} onOpen={() => { selectId(null); setBand(true); }} />,
    stars: state && <SkyCard state={state} now={now} onOpen={() => { selectId(null); setStars(true); }} />,
    dice: state && <DiceCard state={state} now={now} onOpen={() => { selectId(null); setDice(true); }} />,
    court: state && analysis && <CourtCard state={state} analysis={analysis} now={now} onOpen={() => { selectId(null); setCourt(true); }} />,
    sale: state && analysis && <SaleCard state={state} analysis={analysis} now={now} onOpen={() => { selectId(null); setSaleShown(true); }} />,
    under: state && analysis && <UnderCard state={state} analysis={analysis} now={now} onOpen={() => { selectId(null); setUnderOpen(true); }} />,
    games: state && <GamesCard state={state} now={now} onOpen={() => { selectId(null); setGamesOpen(true); }} />,
    hall: state && analysis && <HallCard state={state} analysis={analysis} now={now} onOpen={() => { selectId(null); setHallOpen(true); }} />,
    fields: state && analysis && <FieldsCard state={state} analysis={analysis} now={now} onCut={() => cutField(0)} onChoose={goTo} />,
    lantern: state && <LanternCard state={state} now={now} onOpen={() => setLantern(true)} />,
    bank: state && <BankCard state={state} now={now} onOpen={() => { selectId(null); setLeft("bank"); }} />,
    treasure: state && <TreasureCard state={state} onJoin={join} onOpen={() => { if (left !== "treasure") toggleLeft("treasure"); }} />,
    capsule: state && <CapsuleCard state={state} now={now} onOpen={() => setCapsule(true)} />,
    isle: state && <IsleCard state={state} now={now} onAnswer={islePage} onBoat={async () => { if (await isle.boat()) sound.play("coin"); }} />,
    feast: state && <FeastCard state={state} now={now} onOpen={() => setYearOpen(true)} />,
    tour: state && <TourCard state={state} now={now} onOpen={() => setContest(true)} />,
    journey: state && <JourneyCard state={state} now={now} onOpen={() => setJourney(true)} />,
    balloon: state && <BalloonCard onRide={goUp} onGo={() => { const b = balloonField(state); if (b) lookAt(b.x + 1, b.y + 1); }} />,
    bloom: state && analysis && terrain && <BloomCard state={state} analysis={analysis} now={now} onOpen={() => setBlooming(true)} onGo={() => { const at = bloomSpot(state, analysis, terrain, now); if (at) lookAt(at[0] + 0.5, at[1] + 0.5); }} />,
    apprentice: state && analysis && <ApprenticeCard state={state} analysis={analysis} now={now} onOpen={() => setLearning(true)} onGo={lookBy} />,
    kitchen: state && analysis && <KitchenCard state={state} analysis={analysis} now={now} onOpen={() => { selectId(null); setLeft("tavern"); }} />,
    mystery: state && <MysteryCard state={state} onGo={mysteryGo} onBook={() => setBook({ who: null })} />,
    folk: (
              <FolkCard state={state} now={now} onShow={showFix} onHelp={did.folk} />
    ),
    path: (
              <PathCard state={state} analysis={analysis}
                onChoose={(p) => { if (apply(choosePath(state, p, Date.now()))) { sound.play("fanfare"); flash(`${PATHS[p].icon} The town takes the ${PATHS[p].name}`, true); } }} />
    ),
    family: (
              <InvitationCard state={state} now={now}
                onAnswer={(i) => {
                  const ask = state.weds?.ask, r = answerAsk(state, i, Date.now());
                  if (!ask || !apply(r) || !r.ok) return;
                  if (ask.kind === "wedding") {
                    const c = chapelOf(state);
                    sound.play("fanfare");
                    if (c) lookAt(c.x + 1, c.y + 1.6);
                  }
                  flash(`${askText(ask).icon} ${(r.state.chronicle ?? []).at(-1)?.text ?? ""}`, true);
                }} />
    ),
    vale: (
              <ValeCard state={state} now={now} onMap={() => { setWorldAt("colony"); setWorldOpen(true); }}
                onAnswer={(i) => { const r = answerVale(state, i, Date.now()); if (apply(r) && r.ok) flash(`🏘️ ${(r.state.chronicle ?? []).at(-1)?.text ?? ""}`, true); }} />
    ),
    dilemma: (
              <DilemmaCard state={state} now={now}
                onChoose={(i) => { const d = state.dilemma; if (d && apply(answerDilemma(state, i, Date.now()))) flash(`${DILEMMA_META[d.kind].icon} ${d.options[i].outcome}`, true); }} />
    ),
    visitor: (
              <VisitorCard state={state} storage={analysis.storage} now={now}
                onAccept={() => { const v = state.visitor; if (v && apply(acceptVisitor(state, Date.now()))) flash(`${VISITOR_META[v.kind].icon} ${v.kind === "wolves" ? "The hunters drive the wolves away." : v.kind === "inspector" ? "The inspector is impressed! A purse and +2 reputation." : v.kind === "bard" ? "The bard strikes up: an hour of festival!" : v.kind === "pilgrims" ? "The pilgrims bless the town: +2 reputation." : "A good bargain."}`, true); }}
                onDismiss={() => apply(dismissVisitor(state, Date.now()))} />
    ),
    camps: (
              <CampsCard state={state} now={now} onPlan={hasArmy ? () => toggleLeft("army") : undefined}
                onAttack={(id) => { const r = attackCamp(state, id, Date.now()); if (apply(r) && r.ok) { const l = r.state.lastCamp; if (l?.won) { sound.play("fanfare"); flash(`⛺ The camp is burned! +${l.coins} coins, +2 reputation`, true); } else flash("⛺ The militia was beaten back"); } }} />
    ),
    fire: (
              <FireCard state={state} now={now} onFight={setFighting} onGo={goTo} />
    ),
    raid: (
              <RaidCard state={state} analysis={analysis} now={now}
                onMilitia={() => { if (apply(callMilitia(state, Date.now()))) flash("🛡️ The militia takes up arms", true); }} />
    ),
    night: (
              <NightMarketCard state={state} now={now}
                onBuy={(i) => {
                  const r = buySmuggled(state, i, Date.now());
                  if (!apply(r) || !r.ok) return;
                  const d = r.state.lastSmuggle!;
                  if (d.caught) { sound.play("error"); flash(`🚨 The watch caught the deal: the ${RESOURCE_META[d.res].label.toLowerCase()} were seized, and the town's name suffers`); }
                  else { sound.play("coin"); flash(`🌙 +${d.amount} ${RESOURCE_META[d.res].label.toLowerCase()} from the smuggler, and nobody saw`, true); }
                }} />
    ),
    midwinter: (
              <MidwinterCard state={state} now={now}
                onGift={() => { if (apply(openMidwinterGift(state, Date.now()))) { sound.play("bells"); flash("🎁 A Midwinter gift!", true); } }}
                onFeast={() => { if (apply(sendFeast(state, Date.now()))) { sound.play("bells"); flash("🍖 The feast is sent: songs in the hall tonight!", true); } }} />
    ),
    challenge: (
              <ChallengeCard state={state} analysis={analysis} now={now} best={state.challenge ? challengeBest(state.challenge.week) : null} onLeave={leaveChallenge} />
    ),
    story: (
              <StoryCard state={state} analysis={analysis} onShow={showFix}
                onStage={did.stage} onEnding={did.ending} />
    ),
    daily: (
              <DailyCard state={state} analysis={analysis} now={now}
                onClaim={claimGift} />
    ),
    goal: (
              <GoalCard state={state} analysis={analysis} now={now}
                onClaim={did.goal}
                onShow={(show) => { const g = currentGoal(state), now = g && showFor(state, analysis, g); showFix(now?.show ?? show, now?.left); if (now?.say) flash(now.say, true); }} />
    ),
    jobs: (
              <JobsCard state={state} analysis={analysis} onShow={showFix}
                onClaim={did.job}
                onSwap={(i) => apply(swapJob(state, i, Date.now()))} />
    ),
    bounty: state && <SmallCard icon="🎒" title="The bounty party is back" foot={<button onClick={did.bounty} className="rounded-lg btn-main px-3 py-1 text-xs font-semibold">Hear how it went</button>}>Muddy boots in the hall, and everybody talking at once.</SmallCard>,
    walk: state && analysis && walkAskOf(state) && <WalkCard state={state} analysis={analysis} act={walkDo} />,
    lands: state && <LandsCard state={state} onLater={() => apply(seeLands(state))} onSee={() => { apply(seeLands(state)); setTowns("found"); }} />,
    invited: state?.invited && <InvitedCard state={state} signedIn={!!cloud?.signedIn} apply={applyWith} flash={flash} onVisit={setVisiting} />,
    wager: state?.wager && (
      <SmallCard icon="🎲" title={`A letter from ${wagerText(state, state.wager).name}`} foot={<><button onClick={() => did.wager(false)} className="rounded-lg btn-plain px-3 py-1 text-xs">No, thank you</button><button onClick={() => did.wager(true)} disabled={state.resources.coins < state.wager.stake} className="rounded-lg btn-main px-3 py-1 text-xs font-semibold disabled:opacity-40">Take the bet</button></>}>
        <p>“{wagerText(state, state.wager).taunt}”</p>
        <p className="mt-1 text-stone-100">{wagerText(state, state.wager).task} within {fmtTime((wagerEnds(state, now) - now) / 1000)}. The loser pays {state.wager.stake.toLocaleString("en")} coins.</p>
      </SmallCard>
    ),
  };
  const noticeList = ready && cards && <Inbox items={inboxItems} cards={cards} foot={<BoardLine state={state} analysis={analysis} now={now} quests={show("town") ? quests : null} onOpen={toggleLeft} />} />;
  const panels = ready && (
    <>
            {left === "mood" && (
              <MoodPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
                onFestival={(p) => { if (apply(holdFestival(state, Date.now(), p))) { sound.play("fanfare"); flash("Festival! The square will fill over the next quarter of an hour", true); } }}
                onSelect={(id) => { setSelectedId(id); if (narrow()) setLeft(null); }} />
            )}
            {left === "stores" && (
              <StoresPanel state={state} analysis={analysis} rates={rates} pins={pins} onPins={(p) => setPref({ pins: p })} onClose={() => setLeft(null)}
                onBuilding={(t) => {
                  const own = state.buildings.find((b) => b.type === t);
                  if (own) goTo(own.id);
                  else if (analysis.townhallLevel < BUILDINGS[t].unlockAt) flash(`The ${BUILDINGS[t].name.toLowerCase()} opens at Town Hall level ${BUILDINGS[t].unlockAt}`);
                  else showFix({ build: t });
                }} />
            )}
            {left === "people" && <PeoplePanel state={state} analysis={analysis} now={now} onFill={fill} onLedger={() => setLeft("ledger")} onSelect={goTo} onClose={() => setLeft(null)} />}
            {left === "letters" && <LettersPanel state={state} now={now} onOpen={setLetter} onClose={() => setLeft(null)} />}
            {left === "treasure" && terrain && (
              <TreasurePanel state={state} terrain={terrain} onJoin={join} onClose={() => setLeft(null)}
                onStart={(id) => {
                  const b = state.buildings.find((x) => x.id === id);
                  if (!b) return;
                  const [x, y] = frontOf(b);
                  setSelectedId(null);
                  if (phone) setLeft(null);
                  setMode({ kind: "dig", from: { x, y, size: 1, grid: 12 } });
                  lookAt(x + 0.5, y + 0.5);
                }}
                onDig={() => { setSelectedId(null); if (phone) setLeft(null); setMode({ kind: "dig" }); }} />
            )}
            {left === "things" && <ThingsPanel state={state} analysis={analysis} day={day} onToday={() => setLeft("today")} onOpen={openThing} onWhere={(id) => { if (phone) setLeft(null); goTo(id); }} onClose={() => setLeft(null)} />}
            {left === "ledger" && (
              <LedgerPanel state={state} analysis={analysis} onFill={fill} onRaise={queue} onSelect={goTo} onClose={() => setLeft(null)}
                onFirst={(at) => { apply(raiseFirst(state, at, Date.now())); }} onDrop={(at) => { if (apply(dropRaise(state, at, Date.now()))) sound.play("click"); }} />
            )}
            {left === "season" && <SeasonPanel state={state} now={now} onClose={() => setLeft(null)} />}
            {left === "bridges" && (
              <BridgesPanel state={state} analysis={analysis} now={now} onAsk={() => openAsk({})} onClose={() => setLeft(null)}
                onSellFine={() => { const n = Math.floor(state.resources.fine); if (apply(sellFine(state, Date.now()))) flash(`✦ Sold ${n} fine goods for ${(n * FINE_VALUE).toLocaleString("en")} coins`, true); }}
                onQuest={(id) => { const t = neighbourTowns(state.seed).find((x) => x.id === id); if (apply(fulfilQuest(state, id, Date.now()))) { sound.play("fanfare"); flash(`📜 Delivered to ${t?.name}. They won't forget it.`, true); } }}
                onDiplo={(kind, id) => {
                  const t = neighbourTowns(state.seed).find((x) => x.id === id)?.name;
                  const now2 = Date.now();
                  const r = kind === "ally" ? signAlliance(state, id, now2) : kind === "rival" ? declareRivalry(state, id, now2) : kind === "contest" ? holdContest(state, id, now2) : makePeace(state, id, now2);
                  if (!apply(r) || !r.ok) return;
                  if (kind === "ally") { sound.play("fanfare"); flash(`🤝 An alliance with ${t}!`, true); }
                  else if (kind === "rival") flash(`⚔️ ${t} are your rivals now`, true);
                  else if (kind === "peace") flash(`🕊️ Peace with ${t}`, true);
                  else { const c = r.state.lastContest; if (c?.won) { sound.play("fanfare"); flash(`🏆 You beat ${t}, ${c.ours} to ${c.theirs}: +${c.coins} coins, +3 reputation`, true); } else if (c) flash(`${t} won the day, ${c.theirs} to ${c.ours}`); }
                }}
                onMaterials={(g) => { apply(buyMaterials(state, g, Date.now())); }}
                onSend={(m, g, n, gd, e) => { if (apply(e ? escortCaravan(state, m, g, n, e.force, e.tactic, Date.now()) : sendCaravan(state, m, g, n, gd, Date.now()))) flash(`🐪 The caravan sets off for ${MARKETS.find((x) => x.id === m)?.name}`, true); }}
                onBuild={(id) => { if (apply(buildBridge(state, id, Date.now()))) flash("🌉 The bridge is built: goods start moving within the hour", true); }}
                onRoute={(id, v) => apply(setRoute(state, id, v, Date.now()))} />
            )}
            {(left === "favours" || left === "finds") && (
              <BoardPanel state={state} analysis={analysis} now={now} tab={left} onTab={setLeft} onShow={showFix} onClose={() => setLeft(null)}
                onDo={did.favour}
                onRefuse={(i) => apply(refuseFavour(state, i, Date.now()))}
                onLook={(x, y, f) => { lookAt(x, y); flash(`Tap ${FINDS[f].one} to pick it up`, true); }} />
            )}
            {(left === "today" || left === "quests" || left === "bounties" || left === "steward") && (
              <QuestPanel onDay={doDay} state={state} analysis={analysis} now={now} apply={apply} tab={left} onTab={setLeft} onClose={() => setLeft(null)} onAct={doQuest} onShow={showFix}
                badges={{ today: dayLeft(dayListOf(state, analysis, now)), quests: log.filter((q) => q.ready || q.open).length, bounties: bountyBack(state, now) ? 1 : 0, steward: perksToPick(state) }}
                onStep={(s) => { if (s.show) showFix(s.show, s.left); if (s.say) flash(s.say, true); }}
                onTake={(g, kits) => { if (apply(takeBounty(state, g, kits, Date.now()))) { sound.play("horn"); flash("🎒 The party sets out", true); } }} onHear={did.bounty}
                onPick={(p) => { if (apply(pickPerk(state, p, Date.now()))) { sound.play("fanfare"); flash(`👑 ${STEWARD_PERKS[p].name}: ${STEWARD_PERKS[p].text(perkRank(state, p) + 1).toLowerCase()}`, true); } }} />
            )}
            {left === "expeditions" && <aside className={PANEL}><PanelHead title="Expeditions" onClose={() => setLeft(null)} /><div className="mt-3">{expeditions(true)}</div></aside>}
            {left === "neighbours" && CLOUD && cloud?.signedIn && (
              <NeighboursPanel dice={diceTurns} onDice={() => { setLeft(null); setDiceFriends(true); setDice(true); }} state={state} townhall={analysis.townhallLevel} isle={isle} onIsle={goIsle} apply={applyWith} flash={flash} onVisit={setVisiting} onClose={() => setLeft(null)} />
            )}
            {left === "chronicle" && <ChroniclePanel state={state} onClose={() => setLeft(null)} />}
            {left === "ask" && <AskPanel key={JSON.stringify(askFor)} state={state} analysis={analysis} now={now} want={askFor} onClose={() => setLeft(null)}
              onAsk={(id, good) => { const r = askTown(state, id, good, Date.now()); if (apply(r)) { sound.play("place"); flash(`🛒 A cart sets out from ${neighbourTowns(state.seed).find((t) => t.id === id)?.name}`, true); } }}
              onPlayers={CLOUD && cloud?.signedIn ? (good, amount) => { askPlayersFor(good, amount); friendsPage("requests"); setLeft("neighbours"); } : undefined} />}
            {left === "boosts" && <BoostsPanel state={state} now={now} onHurry={hurry} onShow={showFix} onClose={() => setLeft(null)}
              onHorn={() => { if (apply(blowHorn(state, Date.now()))) { sound.play("horn"); flash("📣 The horn sounds: every wait is half as long", true); } }}
              onBell={() => { if (apply(ringBell(state, Date.now()))) { sound.play("fanfare"); flash("🔔 The bell rings: every workplace hurries for 20 minutes", true); } }} />}
            {left === "honours" && <HonoursPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onClaimWeekly={did.week} />}
            {left === "packet" && <PacketPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onLoad={(i) => { if (apply(loadCrate(state, i, Date.now()))) sound.play("place"); }} />}
            {left === "harbour" && <HarbourPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onBuy={(i) => { if (apply(buyFromShip(state, i, Date.now()))) sound.play("coin"); }}
              onLoad={(i) => { if (apply(loadShip(state, i, Date.now()))) sound.play("coin"); }}
              onWelcome={() => { const n = state.ship?.settlers ?? 0; if (apply(welcomeSettlers(state, Date.now()))) { sound.play("fanfare"); flash(`🧳 ${n} settlers make their home by the harbour`, true); } }} />}
            {left === "shipyard" && <ShipyardPanel key={seaPort} state={state} analysis={analysis} now={now} port={seaPort} onClose={() => setLeft(null)}
              onBuild={() => { if (apply(buildBoat(state, Date.now()))) flash("⛵ The shipwrights lay the keel. She will be ready in an hour", true); }}
              onSail={(b, p, good, n, pilot) => { if (apply(sendBoat(state, b, p, good, n, pilot, Date.now()))) { sound.play("coin"); flash(`⛵ Fair winds! She sails for ${portById(p)?.name}`, true); } }} />}
            {left === "army" && <ArmyPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onTrain={(t, n) => { if (apply(trainTroops(state, t, n, Date.now()))) { sound.play("place"); flash(`${TROOP_META[t].icon} ${n === 1 ? `A ${TROOP_META[t].one.toLowerCase()}` : `${n} ${TROOP_META[t].name.toLowerCase()}`} in training`, true); } }}
              onDismiss={(t) => apply(dismissTroops(state, t, 1, Date.now()))}
              onTactic={(t) => apply(setTactic(state, t, Date.now()))}
              onMarch={(id, send, tactic, militia, cats) => { const r = marchOnCamp(state, id, send, tactic, militia, Date.now(), cats); if (apply(r) && r.ok) { sound.play("horn"); setBattle({ b: r.state.lastBattle!, fresh: true }); } }}
              onWatch={(b) => setBattle({ b, fresh: false })} />}
            {left === "bank" && (
              <BankPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
                onLoan={(id) => { if (apply(takeLoan(state, id, Date.now()))) sound.play("coin"); }} onClear={() => { if (apply(clearLoan(state, Date.now()))) sound.play("coin"); }}
                onSave={(id, n) => { if (apply(putAway(state, id, n, Date.now()))) sound.play("coin"); }} onOut={() => { if (apply(takeOut(state, Date.now()))) sound.play("coin"); }} />
            )}
            {left === "museum" && <MuseumPanel state={state} onClose={() => setLeft(null)} />}
            {left === "tavern" && <TavernPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onCook={(pot) => { const r = cook(state, pot, Date.now()); if (apply(r)) sound.play(!r.dish ? "error" : r.fresh ? "fanfare" : "place"); return r; }}
              onServe={(d) => { if (apply(serveDish(state, d, Date.now()))) { sound.play("coin"); flash(`🍲 ${DISHES[d].name} for everybody: ${DISHES[d].good}`, true); } }}
              onHire={(id, days) => { if (apply(hireHero(state, id, days, Date.now()))) { sound.play("coin"); flash(`🍺 ${HEROES[id].name} joins the town for ${days === 1 ? "a day" : `${days} days`}`, true); } }} />}
            {left === "stables" && <StablesPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onPrepare={(p) => { if (apply(prepareRace(state, p, Date.now()))) flash(`${PREPS[p].icon} ${horseName(state)} is in better form`, true); }} />}
            {left === "council" && <CouncilPanel state={state} analysis={analysis} now={now} onClose={() => setLeft(null)}
              onBack={(f) => { if (apply(backFaction(state, f, Date.now()))) flash(`🗳️ The town backs the ${FACTIONS[f].name.toLowerCase()} in this year's vote`, true); }}
              onAppoint={(seat, who) => { if (apply(appoint(state, seat, who, Date.now()))) flash(who ? `${councillorName(who)} takes a seat on the council` : "The seat stands empty", true); }} />}
            {left === "laws" && <LawsPanel state={state} now={now} onClose={() => setLeft(null)}
              onPass={(id) => { if (apply(passLaw(state, id, Date.now()))) { sound.play("fanfare"); flash(`${LAWS[id].icon} ${LAWS[id].name} is now the law`, true); } }} />}
            {left === "research" && (
              <ResearchPanel state={state} analysis={analysis} now={now} onAsk={openAsk} onClose={() => setLeft(null)}
                onStudy={(id) => { if (apply(startResearch(state, id, Date.now()))) flash(`📚 The scholars begin ${TECHS[id].name}`, true); }}
                onHurry={hurry} onBoosts={openBoosts}
                onCancel={(id) => apply(cancelResearch(state, Date.now(), id))} />
            )}
            {left === "orders" && (
              <OrdersBoard state={state} now={now} onClose={() => setLeft(null)}
                onDecline={(i) => apply(declineOrder(state, i, Date.now()))}
                onFair={() => {
                  const o = state.fair?.order;
                  if (o && apply(deliverFair(state, Date.now()))) { sound.play("coin"); flash(`The harvest fair! +${fmt(o.coins)} coins, +${o.reputation} reputation, and the town celebrates`, true); }
                }}
                onDeliver={(i) => {
                  const o = state.orders?.[i]?.order;
                  if (o && apply(fulfilOrder(state, i, Date.now()))) { sound.play("coin"); flash(`Delivered: +${fmt(o.coins)} coins, +${o.reputation} reputation`, true); }
                }} />
            )}
    </>
  );
  const inspector = ready && (
    <>
            {person && !selected && mode.kind === "none" && (
              <PersonCard state={state} analysis={analysis} who={person} now={now} onWalk={() => goWalking(person)} onGo={(f) => { setPerson(null); showFix(f); }} onKeep={did.wish}
                onPromise={() => { if (apply("at" in person ? promiseWish(state, person.at, person.i, Date.now()) : promiseWish(state, -1, person.road, Date.now()))) { sound.play("place"); flash("💛 Promised. It is in your Quests until you keep it", true); } }}
                onAccuse={(road) => {
                  const r = accuse(state, road, Date.now());
                  if (!apply(r) || !r.ok) return;
                  const got = r.state.lord?.spied === "caught";
                  sound.play(got ? "fanfare" : "thunder");
                  flash(got ? `🦅 The spy is caught! +${SPY_BOUNTY} coins, +2 reputation` : `They were honest. People are upset: −${ACCUSE_MOOD} mood`, got);
                  setPerson(null);
                }} onShow={goTo} onClose={() => setPerson(null)} />
            )}
            {selected && mode.kind === "none" && (
              <Inspector state={state} analysis={analysis} building={selected} now={now} onAsk={openAsk} onHurry={hurry} onBoosts={openBoosts} onShow={showFix} onInside={() => setInsideId(selected.id)} onHall={() => setHallOpen(true)} onLane={() => { if (apply(layLane(state, selected.id, Date.now()))) { sound.play("place"); flash("🛤️ The road reaches the town", true); } }} onMine={state.challenge ? undefined : () => openThing("mine")} onCapsule={state.challenge ? undefined : () => setCapsule(true)} onRide={goUp} onGame={state.challenge ? undefined : (id) => setGame({ id })}
                onPen={(a) => { if (apply(buildPen(state, a, Date.now()))) { sound.play("fanfare"); flash(`${ANIMALS[a].icon} ${ANIMALS[a].names[0]} has moved in`, true); } }}
                onGive={(goods) => {
                  let s = state, started = false;
                  for (const g of goods) { const r = giveToWork(s, selected.id, g, Date.now()); if (!apply(r) || !r.ok) return; s = r.state; started = !!r.started; }
                  sound.play(started ? "fanfare" : "place");
                  if (started && isWork(selected.type)) flash(`${WORKS[selected.type].icon} The masons begin: ${WORKS[selected.type].stages[selected.level - 1].name.toLowerCase()}, ready in ${STAGE_HOURS[selected.level - 1]} hours`, true);
                }}
                onPlant={(plan, all) => { if (apply(plantField(state, selected.id, plan, all, Date.now()))) { sound.play("place"); flash(`${FIELD_CROPS[plan[0]].icon} ${plan.map((c) => FIELD_CROPS[c].name).join(", then ")}`, true); } }}
                onGuard={(g) => { if (apply(guardField(state, selected.id, g, Date.now()))) { sound.play("place"); flash(g === "dog" ? "🐕 The dog has already seen a crow" : "🧥 The scarecrow is up", true); } }}
                onCut={() => cutField(selected.id)}
                onHunt={(p) => { if (apply(setHunt(state, p, Date.now()))) flash(`${HUNT_PLANS[p].icon} ${HUNT_PLANS[p].text}`, true); }}
                onPlace={(p) => { toggleLeft(p); if (narrow()) setSelectedId(null); }}
                onThing={openThing} onThings={home ? () => { setSelectedId(null); setLeft("things"); } : undefined}
                onBand={() => openThing("band")}
                onStars={() => openThing("stars")}
                onTrade={() => { toggleLeft("bridges"); if (narrow()) setSelectedId(null); }}
                onFight={() => setFighting(selected.id)}
                onQueue={() => queue([selected.id])}
                onUpgrade={(stone) => apply(upgrade(state, selected.id, Date.now(), stone))}
                onAssign={(n) => apply(assignWorkers(state, selected.id, n, Date.now()))}
                onCourse={(t) => { if (apply(startCourse(state, t, Date.now()))) flash(`🎓 A course in ${TRADES[t].name.toLowerCase()} has begun`, true); }}
                onCancelCourse={() => { if (apply(cancelCourse(state, Date.now()))) flash("The course was stopped", true); }}
                onSpec={(sp) => { if (apply(specialise(state, selected.id, sp, Date.now()))) { sound.play("complete"); flash(`${specOf({ ...selected, spec: sp })?.icon} It is a ${specOf({ ...selected, spec: sp })?.name.toLowerCase()} now`, true); } }}
                onPace={(p) => { if (apply(setPace(state, selected.id, p, Date.now()))) flash(p === "rush" ? "🔥 The crew is pushed hard" : p === "careful" ? "🪶 The crew works carefully, sparing materials" : "⚖️ Back to a steady pace", true); }}
                onShift={(on) => { if (apply(setShift(state, selected.id, on, Date.now()))) flash(on ? "🌙 The crew will work through the night" : "☀️ Back to day work only", true); }}
                onMove={() => setMode({ kind: "move", id: selected.id })}
                onCopy={BUILDINGS[selected.type].limit === 1 ? undefined : copySelected}
                onGate={() => { const was = selected.gate; if (apply(toggleGate(state, selected.id, Date.now()))) { sound.play("place"); flash(was ? "The gate is down" : "🚪 A gate hangs on the road: carts pass, bandits do not", true); } }}
                onDemolish={() => {
                  if (confirm(`Demolish this ${BUILDINGS[selected.type].name}? Nothing is refunded.`)) {
                    if (apply(demolish(state, selected.id, Date.now()))) { setSelectedId(null); setUndo({ before: state, label: "the demolition", at: Date.now() }); }
                  }
                }}
                onEngine={(k) => { if (apply(makeEngine(state, k, Date.now()))) { sound.play("place"); flash(`${ENGINES[k].icon} Work on a ${ENGINES[k].name.toLowerCase()} has begun`, true); } }}
                onDress={(part, want, scope) => { if (apply(dressUp(state, selected.id, part, want, scope, Date.now()))) sound.play(part === "roof" ? "complete" : "place"); }}
                onForm={(form) => { if (apply(setForm(keepPrizes(state, prizesWon()), selected.id, form, Date.now()))) sound.play("complete"); }}
                onPave={(id) => { if (apply(pave(state, id, Date.now()))) { sound.play("complete"); flash("🛣️ New stones underfoot", true); } }}
                onStrengthen={() => { if (apply(strengthenWalls(state, Date.now()))) { sound.play("complete"); flash("🧱 The wall is stronger", true); } }}
                onPlay={(id) => { if (apply(putOn(state, id, Date.now()))) { sound.play("fanfare"); flash(`${PLAYS[id].icon} The curtain rises on ${PLAYS[id].name}`, true); } }}
                onStock={(k, n) => { if (apply(tradeStock(state, k, n, Date.now()))) flash(`${STOCK[k].icon} ${n > 0 ? "Bought" : "Sold"} ${Math.abs(n)} ${Math.abs(n) === 1 ? STOCK[k].name : STOCK[k].many}`, true); }}
                onSettle={() => { if (apply(settleStrike(state, selected.id, Date.now()))) flash("The strikers are back at work", true); }}
                onClose={() => setSelectedId(null)} />
            )}
    </>
  );
  const undoButton = (
    <>
              {undoFresh && (
                <button onClick={doUndo} title="Ctrl+Z"
                  className="pointer-events-auto rounded-full bg-slate-950/80 px-3 py-1.5 text-sm text-stone-100 backdrop-blur hover:bg-slate-900">↩ Undo {undo!.label}</button>
              )}
    </>
  );
  const shapeBar = state && mode.kind === "shape" && (
    <ShapeBar state={state} tool={mode.tool} now={now} onTool={(tool) => setMode({ kind: "shape", tool })} onDone={() => setMode({ kind: "none" })}
      onStop={() => { if (apply(stopGround(state, Date.now()))) flash("👷 The labourers finish this square and go home. The rest is paid back", true); }} />
  );
  const quarterBar = state && mode.kind === "quarter" && (
    <QuarterBar state={state} kind={mode.q} onKind={(q) => setMode({ kind: "quarter", q })} onDone={() => setMode({ kind: "none" })}
      onShow={(q) => lookAt((q.x0 + q.x1 + 1) / 2, (q.y0 + q.y1 + 1) / 2)}
      onPaint={(id, on) => apply(paintQuarter(state, id, on, Date.now()))} onClear={(id) => { if (apply(clearQuarter(state, id, Date.now()))) setUndo({ before: state, label: "removing the district", at: Date.now() }); }} />
  );
  const stampBar = mode.kind === "stamp" && (
    <StampBar design={mode.design} out={stamp?.filter((p) => !p.ok).length ?? 0} placed={!!mode.at} onTurn={() => setMode({ ...mode, design: turned(mode.design) })} onPlace={() => { if (mode.at) putStreet(mode.at); }} onDone={() => setMode({ kind: "none" })} />
  );
  const modeHint = state && (
    <>
                    {mode.kind === "build" && planning ? (PAINTED.has(mode.type) ? `Drag to plan ${mode.type === "road" ? "roads" : BUILDINGS[mode.type].name.toLowerCase()}` : `Planning: tap to draw a ${BUILDINGS[mode.type].name.toLowerCase()}, tap it again to rub it out`)
                      : noSpot && mode.kind === "build" ? <>No open spot for a {BUILDINGS[mode.type].name.toLowerCase()} on your land. <button onClick={openLand} className="pointer-events-auto min-h-8 rounded-lg btn-main px-2 py-0.5 text-xs font-semibold">Buy land</button></>
                      : mode.kind === "build"
                      ? mode.type === "road" ? "Drag to paint roads" : mode.type === "bridge" ? "Drag from the bank across the water" : mode.type === "aqueduct" ? "Drag from the water across the town" : mode.type === "wall" ? "Drag to build a run of wall · gates go on roads (tap a road)" : `Placing ${(mode.type === "ornament" && state && nextOrnament(state)?.form.name.replace(/^The/, "the")) || BUILDINGS[mode.type].name} — tap to build`
                      : mode.kind === "copy" ? "Drag a box round the street to copy"
                      : mode.kind === "land" ? landLeft > 0 ? `Tap a glowing plot to buy it: ${landPrice}. ${landLeft === 1 ? "One more plot" : `${landLeft} more plots`} at this Town Hall${bogs ? `. 💧 Drain your marsh: ${bogs}` : ""}` : `You own all the land this Town Hall allows: raise it for ${PLOTS_PER_LEVEL} more plots${bogs ? `. 💧 Drain your marsh: ${bogs}` : ""}`
                      : mode.kind === "dig" ? (state.treasure?.map?.kind === "steps" ? mapClue(state, state.treasure.map).lines.slice(1, -1).join(" ") : "Tap where the map says to dig")
                      : mode.kind === "explore" ? (state.scouting ? `Scouts are out: back in ${fmtTime((state.scouting.back - now) / 1000)}` : `Tap a blue plot to scout it (${scoutCost(state).coins} coins, ${scoutCost(state).bread} bread)`)
                      : "Tap a new spot to move it"}
    </>
  );

  return (
    <div className="relative h-dvh w-full select-none overflow-hidden bg-slate-950">
      <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full touch-none ${mode.kind !== "none" ? "cursor-crosshair" : "cursor-grab active:cursor-grabbing"}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel} onPointerLeave={() => setHover(null)} onWheel={onWheel} onContextMenu={(e) => e.preventDefault()} />

      {!broken && <Loading />}
      {broken && <BrokenSave raw={broken} onNew={() => {
        const fresh = firstTown(newGame(Math.floor(Math.random() * 2 ** 31), Date.now()));
        setBroken(null);
        setState(fresh);
        setNow(Date.now());
      }} />}

      {photo && (
        <div className="absolute inset-x-0 bottom-2 flex justify-center px-2 sm:bottom-4">
          <div className="flex max-w-xl flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-2xl bg-slate-950/70 px-3 py-2 text-sm text-stone-200 shadow-xl ring-1 ring-veil/10 backdrop-blur">
            <div role="group" aria-label="Season" className="flex gap-1">
              {([null, "spring", "summer", "autumn", "winter"] as const).map((s) => (
                <button key={s ?? "now"} onClick={() => setPhotoSeason(s)} aria-pressed={photoSeason === s} title={s ? SEASON_META[s].label : "The season it is now"}
                  className={`h-9 rounded-lg px-2.5 ${photoSeason === s ? "bg-amber-400/30 text-amber-50" : "btn-plain"}`}><Rich>{s ? SEASON_META[s].icon : "Now"}</Rich></button>
              ))}
            </div>
            <label className="flex items-center gap-2">
              <span aria-hidden><Rich>🌅</Rich></span>
              <input type="range" min={0} max={0.999} step={0.005} value={photoPhase ?? 0.35} aria-label="Time of day"
                onChange={(e) => setPhotoPhase(Number(e.target.value))} className="w-32 accent-amber-300" />
              <span aria-hidden><Rich>🌙</Rich></span>
              <button onClick={() => setPhotoPhase(null)} aria-pressed={photoPhase === null} className={`h-9 rounded-lg px-2.5 ${photoPhase === null ? "bg-amber-400/30 text-amber-50" : "btn-plain"}`}>Now</button>
            </label>
            <div className="flex gap-2">
              <button onClick={() => setLapse((n) => (n === null ? 1 : null))} className="h-9 rounded-lg btn-plain px-3 tabular-nums">
                {lapse === null ? "▶ Timelapse" : `⏹ ${Math.min(lapse, lapseTotal)} / ${lapseTotal}`}
              </button>
              <button onClick={savePhoto} className="h-9 rounded-lg btn-main px-3 font-semibold"><Rich>📷 Save</Rich></button>
              <button onClick={() => { setPhoto(false); setPhotoPhase(null); setPhotoSeason(null); setLapse(null); }} aria-label="Leave photo mode" className="h-9 rounded-lg btn-plain px-3">✕</button>
            </div>
          </div>
        </div>
      )}

      {ride && <RideBar start={ride.start} found={ride.found} there={ride.spies.map((v) => v.id)} onDown={comeDown} />}
      {walk !== null && state && analysis && <WalkBar key={JSON.stringify(person)} state={state} analysis={analysis} who={person} now={now} following={follow} act={walkDo} onSaid={setSaid} onInside={setInsideId}
        onBack={() => setFollow(true)} onNext={() => goWalking(null)} onAnswer={(yes, r) => { if (apply(r)) sound.play(yes ? "chime" : "click"); }} onClose={endWalk} />}
      {phone && state && analysis && rates && !photo && !ride && walk === null && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center gap-1.5 p-1.5">
          <PhoneStrip state={state} analysis={analysis} rates={rates} onOpen={() => toggleLeft("town")} />
          <div className="flex min-h-0 w-full flex-1 items-end justify-center landscape:justify-start">
            {/* One sheet at a time, never more than half the screen, so the town stays in view above it. */}
            <div className="flex max-h-[50dvh] min-h-0 w-full flex-col landscape:max-h-full landscape:w-auto landscape:max-w-full">
              {left === "build" && mode.kind === "none" && (
                <BuildMenu state={state} analysis={analysis} active={null}
                  onPick={(t) => { if (t) { setSelectedId(null); setInfoHidden(true); setLeft(null); setMode({ kind: "build", type: t }); } }} />
              )}
              {left === "notices" && (
                <div className="no-scrollbar pointer-events-auto flex w-full flex-col gap-1.5 overflow-y-auto overscroll-contain *:shrink-0">
                  {noticeList}
                </div>
              )}
              {left === "town" && <TownSheet state={state} analysis={analysis} rates={rates} now={now} onMood={() => toggleLeft("mood")} onResearch={() => toggleLeft("research")} onClose={() => setLeft(null)} />}
              {left === "more" && menu}
              {panels}
              {mode.kind === "build" && !infoHidden && <BuildInfo onAsk={openAsk} state={state} analysis={analysis} type={mode.type} onClose={() => setInfoHidden(true)} />}
              {inspector}
            </div>
          </div>
          {left === null && !selected && undoButton}
          {mode.kind === "build" ? (
            <PlacingBar plan={canPlan ? <PlanSwitch on={planning} onChange={setPlanning} /> : null} state={state} type={mode.type} full={noSpot ? modeHint : null} details={!infoHidden} onDetails={() => setInfoHidden((v) => !v)} onDone={() => setMode({ kind: "none" })} />
          ) : mode.kind === "shape" ? shapeBar : mode.kind === "quarter" ? quarterBar : mode.kind === "stamp" ? stampBar : mode.kind !== "none" ? (
            <div className="pointer-events-auto flex w-full items-center justify-between gap-2 rounded-2xl bg-slate-950/80 px-3 py-2 text-xs text-stone-200 shadow-2xl backdrop-blur-md">
              <span>{modeHint}</span>
              <button onClick={() => setMode({ kind: "none" })} className="h-8 shrink-0 rounded-lg btn-main px-3 text-xs font-semibold">Done</button>
            </div>
          ) : (
            <PhoneTabs state={state} analysis={analysis} asked={asked + more} onTab={toggleLeft}
              open={left === "build" || left === "orders" || left === "notices" || left === "town" || left === "more" ? left : null} />
          )}
        </div>
      )}

      {band && state && analysis && <BandView state={state} analysis={analysis} now={now} onClose={() => setBand(false)}
        onBuy={(p) => { if (apply(buyInstrument(state, p, Date.now()))) sound.play("coin"); }} onTake={(k) => { if (apply(takeOn(state, k, Date.now()))) sound.play("chime"); }}
        onConcert={(tune, plan) => { const r = giveConcert(state, tune, plan, Date.now()); return apply(r) && r.ok ? r.concert! : null; }} />}
      {stars && state && analysis && <SkyView state={state} analysis={analysis} now={now} onClose={() => setStars(false)}
        onChart={(id, pairs) => { const r = chartStars(state, id, pairs, Date.now()); if (!apply(r) || !r.ok) return null; sound.play("fanfare"); return r.charted!; }} />}
      {dice && state && analysis && <DiceView state={state} analysis={analysis} now={now} waiting={diceFriends ? Math.max(1, diceTurns) : diceTurns} flash={flash} onClose={() => { setDice(false); setDiceFriends(false); }}
        onPrize={(won) => { if (apply(settleDuel(state, won, Date.now()))) { sound.play(won ? "fanfare" : "coin"); flash(`🪙 +${duelPrize(analysis.townhallLevel, won)}`, true); } }} onNote={(n) => sound.play(n === "bid" ? "click" : "place")}
        onSit={() => { if (apply(sitDice(state, Date.now()))) sound.play("place"); }}
        onBid={(c, f) => { if (apply(bidDice(state, c, f, Date.now()))) sound.play("click"); }}
        onCall={() => { if (apply(callDice(state, Date.now()))) sound.play("place"); }}
        onShake={() => { const r = shakeDice(state, Date.now()); if (apply(r)) sound.play(r.ok && r.won ? "fanfare" : "place"); }} />}
      {court && state && analysis && <CourtView state={state} now={now} onClose={() => setCourt(false)}
        onLook={(i) => { if (apply(lookInto(state, i, Date.now()))) sound.play("click"); }}
        onRule={(v) => { const r = ruleCase(state, v, Date.now()); if (!apply(r) || !r.ok || !r.ruled) return null; sound.play(r.ruled.right ? "fanfare" : "place"); return r.ruled; }} />}
      {saleShown && state && analysis && <SaleView state={state} analysis={analysis} now={now} onClose={() => setSaleShown(false)}
        onBid={(lot, bold) => { const r = bidSale(state, lot, bold, Date.now()); if (!apply(r) || !r.ok) return null; sound.play(r.won ? "fanfare" : "click"); return { won: r.won, paid: r.paid }; }}
        onLeave={() => { if (apply(leaveSale(state, Date.now()))) sound.play("click"); }}
        onStand={(id) => { if (!apply(standRarity(state, id, Date.now()))) return; setSaleShown(false); setLeft(null); selectId(null); setMode({ kind: "build", type: "ornament" }); flash("Tap a free tile to stand it there", true); }} />}
      {underOpen && state && analysis && <UnderView state={state} analysis={analysis} now={now} onClose={() => setUnderOpen(false)}
        onDig={(c) => { if (apply(digUnder(state, c, Date.now()))) sound.play("chop"); }}
        onThrough={() => { const r = breakThrough(state, Date.now()); if (!apply(r) || !r.ok) return null; sound.play(r.found ? "fanfare" : "place"); return { found: r.found, coins: r.coins ?? 0 }; }}
        onFit={(c, kind, to) => { const ok = apply(fitUnder(state, c, kind, to, Date.now())); if (ok) sound.play("place"); return ok; }}
        onStock={(g, n) => { if (apply(stockLarder(state, g, n, Date.now()))) sound.play("place"); }}
        onPickBeds={() => { if (apply(pickBeds(state, Date.now()))) sound.play("coin"); }} />}
      {gamesOpen && state && analysis && <GamesView state={state} analysis={analysis} now={now} onClose={() => setGamesOpen(false)}
        onPractise={(who, e) => { if (apply(practise(state, who, e, Date.now()))) sound.play("place"); }}
        onHeard={(n) => sound.play(n === "good" ? "coin" : n === "bad" ? "error" : n === "loose" ? "click" : n === "thud" ? "chop" : "place", 0.8)}
        onHold={(team, marks) => { const r = holdGames(state, team, marks, Date.now()); if (!apply(r) || !r.ok || !r.marks) return null; if (r.won) sound.play("fanfare"); return { marks: r.marks, won: !!r.won, coins: r.coins ?? 0 }; }} />}
      {hallOpen && state && analysis && <HallView state={state} analysis={analysis} now={now} onClose={() => setHallOpen(false)}
        onBuy={(id) => { if (apply(buyPiece(state, id, Date.now()))) sound.play("place"); }}
        onArrange={(out) => { const done = apply(arrangeHall(state, out, Date.now())); if (done) sound.play("place"); return done; }}
        onRound={() => { const g = hallGuest(state, analysis.townhallLevel, Date.now()), r = showRound(state, Date.now()); if (apply(r) && r.ok && g) { sound.play("coin"); flash(`🕯️ ${g.name}: “${r.glad ? g.glad : g.sorry}”`, true); } }} />}
      {roomBuilding && state && analysis && <InsideView key={roomBuilding.id} state={state} analysis={analysis} building={roomBuilding} now={now} onClose={() => setInsideId(null)}>
        <RoomClue state={state} building={roomBuilding.id} onSearch={() => { if (apply(searchRoom(state, roomBuilding.id, Date.now()))) sound.play("place"); }} onBook={() => { setInsideId(null); setBook({ who: null }); }} />
      </InsideView>}
      {tale && (
        <div role="dialog" aria-modal="true" aria-label="The bounty" className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm" onClick={() => setTale(null)}>
          <div className="w-full max-w-sm frame p-5 text-center text-stone-200 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="text-xs text-stone-400">{BOUNTY_GRADES[tale.grade]} bounty</div>
            <h2 className="font-display text-xl text-amber-100">{tale.def.title}</h2>
            <p className="mt-3 text-sm">{tale.won ? tale.def.won : tale.def.lost}</p>
            {tale.won ? <p className="mt-3 text-sm font-semibold text-emerald-300">+{tale.coins.toLocaleString("en")} coins{tale.reputation ? `, +${tale.reputation} reputation` : ""}</p> : <p className="mt-3 text-sm text-stone-400">No purse this time. There are new jobs {nextDayIn(now, state ?? undefined)}.</p>}
            {tale.trophy && <div className="mt-3 flex flex-col items-center gap-1"><SpritePic name={`trophy_${tale.trophy}`} size={120} /><p className="text-sm text-amber-200">{TROPHIES[tale.trophy].name}{state && trophyHall(state) ? " hangs in the trophy hall now" : ", for a trophy hall"}</p></div>}
            <button onClick={() => setTale(null)} className="mt-4 rounded-xl btn-main px-6 py-2 text-sm font-semibold">{tale.won ? "Well done" : "Never mind"}</button>
          </div>
        </div>
      )}
      {book && state?.mystery && <MysteryBook state={state} talking={book.who} onGo={mysteryGo} onAsk={talkTo} onClose={() => setBook(null)}
        onJudge={(mercy) => { if (apply(judge(state, mercy, Date.now()))) sound.play("bells"); }}
        onName={(i) => {
          const r = nameThief(state, i, Date.now());
          if (!apply(r) || !r.ok) return;
          const got = r.state.mystery?.over === "solved";
          sound.play(got ? "fanfare" : r.state.mystery?.caught?.includes(i) ? "chime" : "thunder");
          if (!got && r.state.mystery?.caught?.includes(i)) flash(`${state.mystery!.cast[i].name} owns up, but will not say who the other was`, true);
          else if (!got) flash(`${state.mystery!.cast[i].name} did not do it. People are upset`, false);
        }} />}
      {battle && <BattleView key={battle.b.at} battle={battle.b} onOver={battle.fresh ? (won) => sound.play(won ? "fanfare" : "thunder") : undefined} onClose={() => setBattle(null)} />}

      {!phone && state && analysis && rates && !photo && !ride && walk === null && (
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
          <TopBar state={state} analysis={analysis} rates={rates} now={now} pins={pins} open={left} onOpen={toggleLeft} />

          {/* min-h-0 lets a tall panel scroll inside this row instead of pushing the build bar off the screen. */}
          <div className="flex min-h-0 flex-1 items-start gap-2 py-2">
            <SideMenu show={show} items={rail} onZoom={(f) => zoomAt(0, 0, f)} />
            {menuOpen ? (
              menu
            ) : panels}
            {noticesOn && (
              <div className="no-scrollbar pointer-events-auto flex max-h-full w-72 shrink-0 flex-col gap-2 overflow-y-auto *:shrink-0">
                {noticeList}
              </div>
            )}
            {peek && !(mode.kind === "build" && mode.type === peek) ? <BuildInfo peek onAsk={openAsk} state={state} analysis={analysis} type={peek} onClose={() => setPeek(null)} />
              : mode.kind === "build" && !infoHidden ? <BuildInfo onAsk={openAsk} state={state} analysis={analysis} type={mode.type} onClose={() => setInfoHidden(true)} />
              : inspector}
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="flex items-center gap-2">
              {undoButton}
              {mode.kind === "shape" ? shapeBar : mode.kind === "quarter" ? quarterBar : mode.kind === "stamp" ? stampBar : mode.kind !== "none" && (
                <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-slate-950/80 py-1 pl-4 pr-1 text-sm text-stone-200 backdrop-blur">
                  {mode.kind === "build" && canPlan && <PlanSwitch on={planning} onChange={setPlanning} />}
                  <span>{modeHint}<span className="text-stone-400"> · Esc or right-click to stop</span></span>
                  <button onClick={() => setMode({ kind: "none" })}
                    className="rounded-full btn-plain px-3 py-1 text-stone-100">Done</button>
                </div>
              )}
            </div>
            {prefs.buildHidden && mode.kind !== "build" ? (
              <button onClick={() => setPref({ buildHidden: false })} title="Show the build bar (B)"
                className="pointer-events-auto frame px-6 py-2 font-semibold text-amber-100 shadow-2xl backdrop-blur-md hover:bg-slate-900"><Rich>🔨 Build</Rich></button>
            ) : <BuildMenu state={state} analysis={analysis} active={mode.kind === "build" ? mode.type : null}
              onPeek={setPeek} onHide={() => { setPeek(null); setPref({ buildHidden: true }); }}
              onPick={(t) => { setSelectedId(null); setInfoHidden(false); setMode(t ? { kind: "build", type: t } : { kind: "none" }); }} />}
          </div>
        </div>
      )}

      {state && analysis && <Openings state={state} townhall={analysis.townhallLevel} onNews={(text) => { flash(text, true); sound.play("chime"); }} />}
      {designs && state && <DesignsSheet state={state} draft={draft} onDraft={setDraft} onClose={() => { setDesigns(false); setDraft(null); }}
        onCopy={() => { setDesigns(false); setCorner(null); setMode({ kind: "copy" }); }}
        onKeep={(d) => { if (apply(keepDesign(state, d, Date.now()))) { setDraft(null); sound.play("place"); } }}
        onDrop={(n) => { if (apply(dropDesign(state, n, Date.now()))) setUndo({ before: state, label: "throwing it away", at: Date.now() }); }}
        onUse={(design) => { setDesigns(false); setDraft(null); setHover(null); setMode({ kind: "stamp", design, at: null }); }} />}
      {scenarios && state && <ScenarioPicker here={state.challenge?.scenario?.id ?? null} hereMade={state.challenge?.scenario?.made} sent={sent} onStart={(id, m) => { setSent(null); enterScenario(id, true, m); }} onResume={(id) => enterScenario(id, false)} onClose={() => { setScenarios(false); setSent(null); }} />}
      {ending && state && analysis && <ScenarioEnd state={state} analysis={analysis} best={ending.best} onAgain={() => { const r = state.challenge?.scenario; if (r) enterScenario(r.id, true, r.made); }} onLeave={leaveChallenge} onClose={() => setEnding(null)} />}
      {mine && state && <DelveView state={state} now={now} onClose={() => setMine(false)} onStart={(l) => { if (apply(startDelve(state, l, Date.now()))) sound.play("horn"); }}
        onGo={(i) => { const r = delveGo(state, i, Date.now()); if (apply(r)) sound.play(r.ok && r.state.delve?.run?.end ? "error" : "click"); }}
        onDo={(i) => { const r = delveDo(state, i, Date.now()); if (apply(r) && r.ok) { const l = r.state.delve?.run?.luck ?? 0; sound.play(l < 0 ? "error" : l > 0 ? "coin" : "click"); } }}
        onHome={() => { const r = delveHome(state, Date.now()); if (apply(r) && r.ok) sound.play(r.state.delve?.run?.end === "home" ? "fanfare" : "error"); }} />}
      {paper && <PaperSheet paper={paper.page} from={paper.from} onClose={() => setPaper(null)} />}
      {letter && state && <LetterSheet key={letter} state={state} now={now} arc={letter} onClose={() => setLetter(null)}
        onAnswer={(arc, way) => { const r = answerLetter(state, arc, way, Date.now()); if (!apply(r) || !r.ok) return null; sound.play(r.ending ? "fanfare" : "place"); return r.ending ?? "sent"; }} />}
      {dug && <TreasureFound dug={dug} onClose={() => setDug(null)} />}
      {capsule && state && terrain && <CapsuleSheet key={state.capsule?.openedAt ?? 0} state={state} terrain={terrain} now={now} onClose={() => setCapsule(false)}
        onBury={(note, keep) => { if (apply(buryCapsule(state, note, keep, Date.now()))) sound.play("place"); }}
        onShow={() => { const at = analysis && standing(state, analysis, terrain).find((o) => o.key === "capsule_stone"); setCapsule(false); if (at) lookAt(at.x + 0.5, at.y + 0.5); }}
        onDig={() => { if (apply(openCapsule(state, Date.now()))) sound.play("fanfare"); }} />}
      {telling && state && <TellSheet state={state} onClose={() => setTelling(false)} flash={flash} />}
      {yearOpen && state && <YearSheet state={state} now={now} apply={applyWith} onClose={() => setYearOpen(false)} onAnswer={(last) => sound.play(last ? "fanfare" : "coin")} onPlace={() => { setYearOpen(false); showFix({ build: "ornament" }); }} />}
      {contest && state && !tourNews && <TourSheet state={state} now={now} online={online} book={tour.book} onRefresh={tour.refresh} onSend={tour.send} apply={applyWith} onNews={(n) => { sound.play("fanfare"); setTourNews(n); }} onClose={() => setContest(false)}
        onHeard={(n) => sound.play(n === "good" ? "coin" : n === "bad" ? "error" : n === "bite" ? "chime" : n === "loose" ? "click" : n === "thud" ? "chop" : "place", 0.8)} />}
      {tourNews && state && <TourResult news={tourNews} state={state} onClose={() => { setTourNews(null); setContest(false); }} onPlace={() => { setTourNews(null); setContest(false); showFix({ build: "ornament" }); }} />}
      {journey && state && <JourneySheet state={state} now={now} onClose={() => setJourney(false)}
        onStart={(r) => { if (apply(startJourney(state, r, Date.now()))) sound.play("horn"); }}
        onChoose={(i) => { const r = chooseJourney(state, i, Date.now()); if (apply(r) && r.ok) sound.play(r.state.upriver?.run?.well ? "chime" : "error"); }}
        onSearch={() => { const r = searchEnd(state, Date.now()); if (apply(r) && r.ok) sound.play(r.state.upriver?.run?.offer?.length ? "fanfare" : "click"); }}
        onLoad={(c) => { if (apply(headHome(state, c, Date.now()))) sound.play("place"); }}
        onHome={() => { const got = state.upriver?.run?.got ?? null; if (apply(welcomeBoat(state, Date.now()))) { sound.play(got ? "fanfare" : "coin"); if (got) { setJourney(false); setAshore(got); } } }} />}
      {ashore && state && <MarvelSheet id={ashore} onClose={() => setAshore(null)} onPlace={() => { setAshore(null); showFix({ build: "ornament" }); }} />}
      {rideNews && <RideSheet news={rideNews} onClose={() => setRideNews(null)} onMap={() => { setRideNews(null); const p = state?.explored?.at(-1); if (p !== undefined) { const { px, py } = plotXY(p); lookAt((px + 0.5) * PLOT, (py + 0.5) * PLOT); } }} />}
      {blooming && state && analysis && <BloomSheet state={state} analysis={analysis} now={now} onClose={() => setBlooming(false)}
        onEnter={(c) => { if (apply(enterShow(state, c, Date.now()))) sound.play("place"); }}
        onTend={(w) => { if (apply(tendShow(state, w, Date.now()))) sound.play(w === 0 ? "chime" : w === 1 ? "place" : "error"); }}
        onSeen={() => { apply(seeShow(state, Date.now())); setBlooming(false); }} />}
      {learning && state && analysis && <ApprenticeSheet state={state} analysis={analysis} now={now} onClose={() => setLearning(false)}
        onTake={(home, i, trade) => { if (apply(takeApprentice(state, home, i, trade, Date.now()))) sound.play("place"); }}
        onLesson={(b) => { const r = takeLesson(state, b, Date.now()); if (apply(r)) { sound.play("chime"); setLearning(false); flash(`${GIFTS[b].icon} ${state.learning!.now!.name} will remember that`, true); } }}
        onShow={() => { const trade = state.learning!.now!.trade; if (apply(showMasterpiece(state, Date.now()))) { sound.play("fanfare"); setLearning(false); setUnveiled(trade); } }} />}
      {unveiled && state && analysis && terrain && <MasterpieceSheet state={state} trade={unveiled} onClose={() => setUnveiled(null)}
        onLook={() => { const at = standing(state, analysis, terrain).find((o) => o.key === `mp_${unveiled}`); setUnveiled(null); if (at) lookAt(at.x + 0.5, at.y + 0.5); }} />}
      {marker === "visitor" && state?.visitor && now < state.visitor.leavesAt && cards && <Sheet label={VISITOR_META[state.visitor.kind].name} onClose={() => setMarker(null)}>
        <div className="flex justify-center">{cards.visitor}</div>
        <button onClick={() => setMarker(null)} className="mt-3 w-full rounded-lg btn-plain py-2 text-sm">Close</button>
      </Sheet>}
      {marker && marker !== "visitor" && state && <SiteSheet state={state} {...marker} onClose={() => setMarker(null)}
        onBuild={(b) => {
          const spot = suggestSpot(state, b, undefined, marker.plot), size = BUILDINGS[b].size;
          if (!spot) return;
          setMarker(null); setSelectedId(null); setInfoHidden(true); setLeft(null); setMode({ kind: "build", type: b });
          setSuggest({ x: spot.x, y: spot.y, size, type: b, more: 1 });
          lookAt(spot.x + size / 2, spot.y + size / 2);
          flash(`${SITES[marker.kind].icon} Tap the gold mark: the ${BUILDINGS[b].name.toLowerCase()} gets the bonus there${spot.road ? "" : ", and a road is laid to it"}`, true);
        }}
        onLand={() => { const { px, py } = plotXY(marker.plot); setMarker(null); setSelectedId(null); setMode({ kind: "land" }); lookAt(px * PLOT + PLOT / 2, py * PLOT + PLOT / 2); }}
        onSearch={() => { const n = ruinPay(state); if (apply(searchRuin(state, marker.plot, Date.now()))) { sound.play("coin"); setMarker(null); flash(`🏚️ The ruin held ${n} coins`, true); } }} />}
      {petSheet !== false && state && (state.pets?.stray || state.pets?.kept.some((k) => k.find !== undefined)) && <PetSheet key={petSheet === "any" && state.pets.stray ? "stray" : `find${petSheet}`} which={petSheet === "any" ? undefined : petSheet} state={state} now={now} onClose={() => setPetSheet(false)}
        onFeed={() => { if (apply(feedStray(state, Date.now()))) sound.play("place"); }}
        onAdopt={(home, name) => { const r = adoptStray(state, home, name, Date.now()); if (apply(r)) { sound.play("fanfare"); setPetSheet(false); flash(`❤️ ${name.trim()} has a home`, true); lookBy(home); } }}
        onFind={(i) => { if (apply(takeFind(state, i, Date.now()))) { sound.play("coin"); setPetSheet(false); } }} />}
      {burning && state && <BucketsView key={burning.id} building={burning} onClose={() => setFighting(null)}
        onHeard={(n) => sound.play(n === "good" ? "coin" : n === "bad" ? "error" : n === "bite" ? "chime" : n === "loose" ? "click" : n === "thud" ? "chop" : "place", 0.8)}
        onDone={(score) => { if (chainBlocker(state, burning.id, Date.now())) return false; const ok = apply(fightFire(state, burning.id, score, Date.now())); if (ok) sound.play(score === 100 ? "fanfare" : "error"); return !!ok; }} />}
      {lantern && state && <LanternView state={state} now={now} onClose={() => setLantern(false)} onHeard={(n) => sound.play(n === "bell" ? "chime" : n === "coin" ? "coin" : "error", 0.8)}
        onHold={(night, goods, prices) => { const ok = apply(holdLanterns(state, night, goods, prices, Date.now())); if (ok) sound.play("fanfare"); return !!ok; }} />}
      {game && state && analysis && <PastimeView state={state} analysis={analysis} now={now} id={game.id} onPick={(id) => setGame({ id })} onClose={() => setGame(null)}
        onHeard={(n) => sound.play(n === "good" ? "coin" : n === "bad" ? "error" : n === "bite" ? "chime" : n === "loose" ? "click" : n === "thud" ? "chop" : "place", 0.8)}
        onDone={(id, score) => { if (pastimeBlocker(state, id, Date.now())) return false; const r = playPastime(state, id, score, Date.now()); if (r.ok && medalOf(id, score) === 3) sound.play("fanfare"); return apply(r); }} />}
      {clockOpen && state && analysis && <ClockView state={state} analysis={analysis} now={now} onClose={() => setClockOpen(false)} onHeard={(n) => sound.play(n === "good" ? "chime" : n === "bad" ? "error" : "place", 0.8)}
        onHush={(h) => { if (apply(hushClock(state, h, Date.now())) && !h) sound.strike(1); }}
        onFit={(kind, fitted) => { const r = fitClock(state, kind, fitted, Date.now()), ok = !!apply(r); if (ok) sound.play("coin"); if (ok && r.ok && kind === "work" && clockGoing(r.state)) sound.strike(3); return ok; }} />}
      {maze && state && analysis && <MazeView state={state} analysis={analysis} now={now} host={maze.host} flash={flash} onClose={() => setMaze(null)}
        onHeard={(n) => sound.play(n === "good" ? "fanfare" : "place", 0.8)} onDraw={(plan) => { const ok = apply(drawMaze(state, plan, Date.now())); if (ok) sound.play("place"); return !!ok; }}
        onWalk={(kind, plan, ms) => !!apply(walkMaze(state, kind, plan, ms, Date.now()))}
        onThanks={(n) => { const was = mazeOf(state).visitors, r = thankMaze(state, n, Date.now()); if (apply(r) && r.ok) { sound.play("coin"); flash(`${n === 1 ? "A visitor" : `${n} visitors`} left ${mazeThanks(n, analysis.townhallLevel)} coins${was ? "" : ": your first"}`, true); } }} />}
      {atIsle && state && analysis && <IsleVisit hook={isle} state={state} analysis={analysis} now={now} say={flash} sound={(n) => sound.play(n)} onClose={() => setAtIsle(false)} weatherFx={prefs.weatherFx} villagers={prefs.villagers} colourBlind={prefs.colourBlind} />}
      {atHolding && state?.colony && analysis && <HoldingVisit state={state} analysis={analysis} now={now} apply={apply} say={flash} sound={(n) => sound.play(n)} onColony={orderColony} onClose={() => setAtHolding(false)} weatherFx={prefs.weatherFx} villagers={prefs.villagers} colourBlind={prefs.colourBlind} />}

      {gain && !photo && !ride && <BoostGain got={gain} />}
      {toast && !photo && !ride && (
        <div className={`pointer-events-none z-40 absolute left-1/2 top-12 w-max max-w-[90vw] -translate-x-1/2 rounded-2xl text-center sm:top-20 sm:max-w-[min(34rem,42vw)] px-4 py-2 text-sm font-medium text-white shadow-lg ${toast.good ? "bg-emerald-600/90" : "bg-rose-600/90"}`}>
          <Rich>{toast.msg}</Rich>
        </div>
      )}

      {worldOpen && state && analysis && (() => {
        const props = {
          state, analysis, townhall: analysis.townhallLevel, now, weatherFx: prefs.weatherFx,
          onExplore: (id: number) => { if (apply(explorePlace(state, id, Date.now()))) sound.play("coin"); },
          onMarch: (id: number, send: Force, tactic: Tactic, cats: number) => { if (apply(marchOnPlace(state, id, send, tactic, Date.now(), cats))) { sound.play("horn"); flash("⚔️ The army marches", true); } },
          onOutpost: (kind: OutpostKind) => { if (apply(growOutpost(state, kind, Date.now()))) sound.play("fanfare"); },
          onVisit: () => { setWorldOpen(false); setWorldAt(undefined); setSelectedId(null); setMode({ kind: "none" }); setAtHolding(true); },
          onColony: orderColony,
          focus: worldAt,
          onClose: () => { setWorldOpen(false); setWorldAt(undefined); },
          onPlace: (p: Place) => {
            setWorldOpen(false);
            setWorldAt(undefined);
            if (p.kind === "isle") goIsle();
            else if (p.kind === "player") setVisiting(String(p.id));
            else if (p.kind === "gwonder" || p.kind === "hall") { setSelectedId(null); friendsPage(p.kind === "hall" ? "guild" : "wonder"); setLeft("neighbours"); }
            else if (p.kind === "port") { setSelectedId(null); setSeaPort(Number(p.id)); setLeft("shipyard"); }
            else { setSelectedId(null); setLeft("bridges"); }
          },
        };
        return CLOUD && cloud?.signedIn ? <WorldMapOnline {...props} /> : <WorldMap {...props} others={[]} me={null} />;
      })()}
      {settingsOpen && state && <SettingsPanel onRename={(n) => { if (apply(renameTown(state, n, Date.now()))) flash(`🏷️ The town is now called ${n.trim()}`, true); }} state={state} flash={flash} onLoad={(s) => { setSelectedId(null); setState(s); }} prefs={prefs} onPrefs={(p) => { setPrefs(p); savePrefs(p); }} onClose={() => { setSettingsOpen(false); setAudio(sound.settings); }} />}

      <FirstHint id={visiting ? null : worldOpen ? "world" : left ?? (selected && mode.kind === "none" && BUILDINGS[selected.type].workers ? "inspect" : null)} />
      {crestOpen && state && (
        <CrestDesigner crest={crestOf(state)} townName={state.name ?? "Edenbridge"} onCancel={() => setCrestOpen(false)}
          onSave={(c) => { if (apply(setCrest(state, c))) { sound.play("fanfare"); flash("🛡️ The new banner is raised", true); setCrestOpen(false); } }} />
      )}
      {daughter && state && (
        <DaughterTownDialog state={state} onCancel={() => setDaughter(false)} onDownload={() => downloadSave(state)}
          onFound={(name, land, heirloom) => {
            if (apply(foundDaughterTown(state, Math.floor(Math.random() * 2 ** 31), name, Date.now(), heirloom, land))) {
              sound.play("fanfare");
              flash(`🌱 ${name.trim()} is founded`, true);
              setSelectedId(null);
              setDaughter(false);
            }
          }} />
      )}
      {towns && state && (
        <TownsSheet state={state} now={now} founding={towns === "found"} onClose={() => setTowns(null)}
          onGiveUp={(i) => { const n = state.others?.[i]?.name; if (apply(giveUpTown(state, i))) flash(`${n} is given up`); }}
          onGo={(i) => { const n = state.others?.[i]?.name; if (apply(goToTown(state, i, Date.now()))) { arrive(); flash(`Back in ${n}`, true); } }}
          onFound={(land, difficulty, name) => { if (apply(foundTown(state, Math.floor(Math.random() * 2 ** 31), land, difficulty, name, Date.now()))) { arrive(); sound.play("fanfare"); flash(`${name.trim()} is founded`, true); } }} />
      )}

      {visiting && state && <VisitTown onMaze={() => setMaze({ host: visiting })} owner={visiting} state={state} apply={applyWith} flash={flash} onClose={endVisit} weatherFx={prefs.weatherFx} villagers={prefs.villagers} colourBlind={prefs.colourBlind} />}
      {CLOUD && state && !state.challenge && <InviteWatch state={state} signedIn={!!cloud?.signedIn} apply={applyWith} flash={flash} />}
      {CLOUD && cloud?.signedIn && state && !state.challenge && <SocialWatch apply={applyWith} flash={flash} open={left === "neighbours"} onCount={setFriends} onDice={setDiceTurns} />}
      {CLOUD && <CloudSync state={state?.challenge ? null : state} replace={setState} flash={flash} onStatus={setCloud} />}
      {away && <AwayModal town={state?.name ?? "Edenbridge"} seconds={away.seconds} gains={away.gains} begun={away.begun} news={away.news} onShow={(id) => { setAway(null); goTo(id); }} onClose={() => setAway(null)} />}
    </div>
  );
}
