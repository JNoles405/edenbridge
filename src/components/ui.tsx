"use client";

import { HurryRow, type Hurry } from "./boosts";
import { createContext, useEffect, useMemo, useRef, useState } from "react";
import { FestivalCard } from "./festival";
import { ChainButton } from "./buckets";
import { Glyph, Rich } from "./glyph";
import { LandPicker } from "./towns";
import { ResIcon } from "./goods";
import { AskShort } from "./ask";
import { EnginesView } from "./engines";
import { StreetView } from "./streets";
import { LooksView, FormsView } from "./looks";
import { HomeView } from "./homes";
import { WaterView } from "./water";
import { HerdView } from "./herds";
import { TheatreView } from "./theatre";
import { FieldView } from "./fields";
import { WatchView } from "./watch";
import { ChapelView } from "./weddings";
import { HuntView } from "./hunting";
import { ParkView, WorkView } from "./great";
import { BuildingThumb } from "./thumb";
import {
  BREEDS, petsAt, type AwayNews, nextLevelTime, repairing, nameProblem, NAME_MAX, LEGACY_CAP, LEGACY_COINS, LEGACY_OUTPUT, HEIRLOOMS, heirloomChoices, heirloomsOf, type HeirloomId,
  PATHS,
  nextOrnament, BUILDINGS, BUILD_ORDER, BUILD_GROUPS, DISTRICT_TYPES, REPUTATION_BONUS, REPUTATION_BONUS_CAP, RESOURCE_META, buildTime, canAfford,
  FIRE_RISK, FIREWOOD_PER_HOUSE, careCapacity, floodRisk, riverside, SILT_MULT, SEASONS, wellCovers, SEASON_META, WEATHER_META, weatherAt, breadMult, levelScale, seasonAt, seasonFactor, techBoosts, hasTech, TECHS,
  STRIKE_BELOW, NIGHT_SHIFT_MULT, CONTENT_PER_SHIFT, NIGHT_SHIFT_MOOD_CAP, contentmentOf, type FestPlan, harmonyMult, moodFactors, moodTarget, outputMult, reputationMult, strikePay, workMult,
  HALL_TOWNHALL, queueBlocker, raisesOf, belongs, quarterAt, cardShown, scenarioBan, LANE_SHUT, roadLane, PASTIMES, PASTIME_IDS, WINTER_GAMES, CAPSULE_TOWNHALL, nextRide, rideBlocker, delveBlocker, FORMS, canDress, type Part, type Dress, type Scope, DOINGS, DOING_IDS, thingOpen, type DoingId, type PastimeId, homeLand, loreOf, type LandId, PACE, RUSH_MOOD, RUSH_MOOD_CAP, paceChoices, specChoices, specOf, specBlocker, SPEC_LEVEL, SPEC_COST, type Pace, isWonder, wonderEffect, KEYSTONE_OFF, nextLevelCost, upgradeBlocker, upgradeCost, luxTax as luxTaxOf, treatTax, type Treat, luxuriesOf, isHome, householdOf, homeWants, memberRole, interiorOf, homeHealth, healthWord, CROWD_FROM, wallReport, wallDefence, gateBlocker, GATE_COST, WALLS_FROM, type Analysis, type Building, type BuildingType, type GameState, type Resource,
  type ResourceBag, COURSE_COST, COURSE_MS, SKILL_BONUS, TRADES, TRADE_ORDER, courseBlocker, courseSeats, skillShare, tradeJobs, tradeOf, type Trade,
  SMOKE, SMOKE_RADIUS, smokeMult, WORLD_EVENTS, worldEventAt,
  stockOf, type Stock, type PlayId, type Engine, GRADES, gradeOf, strengthenPlan, strengthenBlocker, shelterOf, MILL_RADIUS, LANDING_RADIUS, MILLED, HAULED, gap, type FieldCrop, type FieldGuard, type HuntPlan, type AnimalId, WORKS, isWork,
  waitingFor, type AdviceFix,
} from "@/game";

/** True for a card opened from its line in the notices: it starts unfolded. */
export const Unfolded = createContext(false);

export function fmt(n: number) {
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (a >= 1e4) return (n / 1e3).toFixed(1) + "k";
  return Math.floor(n).toLocaleString();
}

export function fmtTime(sec: number) {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${s.toString().padStart(2, "0")}s`;
  return `${s}s`;
}

/** Side panel: full width on a phone, a fixed column on wider screens; scrolls when taller than the space. */
export const PANEL = "pointer-events-auto max-h-full w-full overflow-y-auto overscroll-contain frame p-3 text-stone-200 shadow-2xl backdrop-blur-md sm:w-80 sm:p-4";

export function Cost({ cost, have, size = 20 }: { cost: ResourceBag; have: Record<Resource, number>; size?: number }) {
  return (
    <div className="flex flex-wrap gap-x-2 gap-y-1">
      {(Object.entries(cost) as [Resource, number][]).map(([r, v]) => (
        <span key={r} title={`${RESOURCE_META[r].label}: ${have[r] >= v ? "you have" : "you only have"} ${fmt(have[r])}`} className={`flex items-center gap-1 text-xs tabular-nums ${have[r] >= v ? "text-stone-200" : "text-rose-400"}`}>
          <ResIcon r={r} size={size} />{fmt(v)}
        </span>
      ))}
    </div>
  );
}

/** Orders the stores can fill now, the harvest fair's included. */
export const ordersReady = (state: GameState) =>
  (state.orders ?? []).filter((o) => o.order && canAfford(state.resources, o.order.wants)).length + (state.fair?.order && canAfford(state.resources, state.fair.order.wants) ? 1 : 0);

/** Cards in the biggest build group: the bar is always this wide, whichever tab is open. */
const BAR_CARDS = Math.max(...BUILD_GROUPS.map((g) => g.types.length));
// w-32 cards (128 px) with gap-2 (8 px) between them.
const BAR_WIDTH = BAR_CARDS * 128 + (BAR_CARDS - 1) * 8;

/** What a building does, shown while picking a spot for it. */
export function BuildInfo({ state, analysis, type, peek, onAsk, onClose }: {
  /** Ask a neighbour for what it costs and the stores lack. */
  onAsk: (need: ResourceBag) => void;
  /** Shown because the mouse rests on its card, not because it is being placed. */
  peek?: boolean;
  state: GameState; analysis: Analysis; type: BuildingType; onClose: () => void;
}) {
  const def = BUILDINGS[type], own = type === "ornament" && !peek ? nextOrnament(state)?.form : undefined;
  const cost = upgradeCost(type, 1);
  const locked = analysis.townhallLevel < def.unlockAt;
  const built = state.buildings.filter((b) => b.type === type).length;
  const line = (bag: ResourceBag | undefined, sign: string) => Object.entries(bag ?? {}).map(([r, v]) => (
    <span key={r} className="inline-flex items-center gap-1"><ResIcon r={r as Resource} />{sign}{fmt(v as number)}/h</span>
  ));
  const needs = [
    scenarioBan(state, type),
    locked && `Town Hall level ${def.unlockAt}`,
    def.needsRoad && "a road beside it",
    type === "bridge" ? "water, starting from the bank" : def.onWater && "a spot on the riverbank",
    def.limit && `at most ${def.limit} (${built} built)`,
  ].filter(Boolean) as string[];
  return (
    <aside className={`${PANEL} ml-auto`}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-100">{own?.name ?? def.name}</h2>
          <p className="text-xs text-stone-400">{def.size}×{def.size} tiles · builds in {fmtTime(buildTime(state, type, 1))}{def.maxLevel > 1 ? ` · upgrades to level ${def.maxLevel}` : ""}</p>
        </div>
        {!peek && <button onClick={onClose} aria-label="Hide" className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>}
      </div>
      <p className="mt-2 text-sm text-stone-200">{own ? `Yours, waiting for a place. It goes on one tile, with +${def.harmony} harmony within ${def.harmonyRadius} tiles, and there is only one.` : def.blurb}</p>
      <div className="mt-3 space-y-1.5 text-sm">
        <div className="flex items-center justify-between gap-2"><span className="text-stone-400">Costs</span><Cost cost={cost} have={state.resources} /></div>
        {!peek && !locked && <AskShort state={state} townhall={analysis.townhallLevel} cost={cost} onAsk={onAsk} />}
        {def.produces && <div className="flex justify-between gap-2"><span className="text-stone-400">Makes</span><span className="flex flex-wrap justify-end gap-2 text-emerald-300">{line(def.produces, "+")}</span></div>}
        {def.consumes && <div className="flex justify-between gap-2"><span className="text-stone-400">Uses</span><span className="flex flex-wrap justify-end gap-2 text-rose-300">{line(def.consumes, "−")}</span></div>}
        {def.residents && <div className="flex justify-between"><span className="text-stone-400">Homes</span><span>{def.residents} residents</span></div>}
        {def.workers && <div className="flex justify-between"><span className="text-stone-400">Jobs</span><span>{def.workers} workers ({analysis.idle} idle in town)</span></div>}
        {def.storage && type !== "townhall" && <div className="flex justify-between"><span className="text-stone-400">Storage</span><span>+{fmt(def.storage)} of everything</span></div>}
        {def.harmony && <div className="flex justify-between"><span className="text-stone-400">Harmony</span><span>+{def.harmony} within {def.harmonyRadius} tile{def.harmonyRadius === 1 ? "" : "s"}</span></div>}
        {def.likes && <div className="flex justify-between"><span className="text-stone-400">Works best</span><span>next to {def.likes}</span></div>}
        {DISTRICT_TYPES.includes(type) && <div className="flex justify-between"><span className="text-stone-400">Side by side</span><span>+5% per {def.name.toLowerCase()} nearby</span></div>}
        {SMOKE[type] && <div className="flex justify-between"><span className="text-stone-400">Smoke</span><span className="text-stone-300">homes within {SMOKE_RADIUS} tiles pay {SMOKE[type]}% less</span></div>}
        {FIRE_RISK[type] && <div className="flex justify-between"><span className="text-stone-400">Fire</span><span className="text-amber-200">can burn in summer: keep a well near</span></div>}
        {waitingFor(state, type) > 0 && <div className="flex justify-between gap-2"><span className="text-stone-400">Homes</span><span className="text-right text-emerald-300">{waitingFor(state, type)} would grow finer with one nearby</span></div>}
        {needs.length > 0 && <div className="flex justify-between gap-2"><span className="text-stone-400">Needs</span><span className={`text-right ${locked ? "text-rose-300" : ""}`}>{needs.join(", ")}</span></div>}
      </div>
      <p className="mt-3 text-xs text-stone-500">{locked ? "Locked until the Town Hall is upgraded." : peek ? "Click the card, then click the map to place it." : type === "road" ? "Drag across the map to lay road." : type === "bridge" ? "Drag from the bank across the water." : type === "aqueduct" ? "Drag from the river or a pond across the town. The arches step over a road by themselves." : type === "wall" ? "Drag across the map to build a run of wall. Close the ring, and put gates on the roads that cross it." : "Tap the map to place it. Green (blue in colour-blind mode) means it fits."}</p>
    </aside>
  );
}

/** What a watermill or a landing is doing for its neighbours, in one line. */
function RiverView({ state, analysis, building }: { state: GameState; analysis: Analysis; building: Building }) {
  const mill = building.type === "watermill", reach = mill ? MILL_RADIUS : LANDING_RADIUS, kinds = mill ? MILLED : HAULED;
  const near = state.buildings.filter((b) => b.level >= 1 && kinds.includes(b.type) && gap(building, b) < reach);
  const best = Math.max(1, ...near.map((b) => { const r = analysis.reports.get(b.id); return (mill ? r?.mill : r?.barge) ?? 1; }));
  const why = seasonAt(state, state.time).season === "winter" ? "The river is frozen until spring"
    : !mill && state.buildings.filter((b) => b.type === "landing" && b.level >= 1).length < 2 ? "Build a second landing, and working barges carry raw goods between them"
    : !near.length ? `Nothing it can help within ${reach} tiles` : best === 1 ? "It needs workers" : null;
  return (
    <div className="mt-3 rounded-xl bg-sky-500/10 p-3 text-sm text-sky-100">
      {why ?? <><Rich>{mill ? "🎡 Drives" : "🛶 Carries for"}</Rich> {near.length} {near.length === 1 ? "workplace" : "workplaces"} <span className="text-emerald-300">+{Math.round((best - 1) * 100)}%</span></>}
    </div>
  );
}

export function BuildMenu({ state, analysis, active, onPick, onPeek, onHide }: {
  state: GameState; analysis: Analysis; active: BuildingType | null; onPick: (t: BuildingType | null) => void;
  /** The card the mouse rests on, or null when it leaves. */
  onPeek?: (t: BuildingType | null) => void;
  onHide?: () => void;
}) {
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  const peek = (t: BuildingType | null) => { clearTimeout(wait.current); wait.current = setTimeout(() => onPeek?.(t), t ? 180 : 60); };
  useEffect(() => () => clearTimeout(wait.current), []);
  const [tab, setTab] = useState(BUILD_GROUPS[0].id);
  // Placing a building keeps its tab open (also when picked by a shortcut).
  const shown = active ? BUILD_GROUPS.find((g) => g.types.includes(active))!.id : tab;
  const group = BUILD_GROUPS.find((g) => g.id === shown)!;
  const th = analysis.townhallLevel, held = group.types.filter((t) => !cardShown(th, t));
  return (
    <nav className="pointer-events-auto max-w-full frame p-2 shadow-2xl backdrop-blur-md">
      <div className="no-scrollbar mb-2 flex gap-1 overflow-x-auto">
        {BUILD_GROUPS.filter((g) => g.id === shown || g.types.some((t) => cardShown(th, t))).map((g) => (
          <button key={g.id} onClick={() => { setTab(g.id); if (active && !g.types.includes(active)) onPick(null); }}
            aria-pressed={g.id === shown} title={g.name}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${g.id === shown ? "chosen" : "text-stone-300 hover:bg-veil/10"}`}>
            <span className="inline-flex items-center gap-1.5"><Glyph id={GROUP_GLYPH[g.id] ?? g.id} fallback={g.icon} size={17} /><span className={g.id === shown ? "" : "hidden sm:inline"}>{g.name}</span></span>
          </button>
        ))}
        {onHide && <button onClick={onHide} title="Hide the build bar (B)" className="ml-auto shrink-0 rounded-lg px-2.5 py-1 text-xs text-stone-400 hover:bg-veil/10 hover:text-stone-100">Hide ▾</button>}
      </div>
      <div className="no-scrollbar flex max-w-full gap-2 overflow-x-auto" style={{ width: BAR_WIDTH }}>
      {BUILD_ORDER.filter((t) => group.types.includes(t) && !held.includes(t)).map((t) => {
        const def = BUILDINGS[t];
        const barred = scenarioBan(state, t), locked = !!barred || analysis.townhallLevel < def.unlockAt;
        const cost = upgradeCost(t, 1);
        const afford = canAfford(state.resources, cost);
        const sel = active === t;
        return (
          // aria-disabled, not disabled: a locked card still shows what it is when the mouse rests on it.
          <button key={t} aria-disabled={locked} onClick={() => { if (!locked) { clearTimeout(wait.current); onPeek?.(null); onPick(sel ? null : t); } }}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") peek(t); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") peek(null); }}
            className={`flex h-[8rem] w-32 shrink-0 flex-col rounded-xl border px-2 pb-1.5 pt-1 text-left transition
              ${sel ? "border-amber-300 chosen" : "border-veil/5 tile hover:border-veil/20 hover:bg-veil/10"}
              ${locked ? "cursor-not-allowed" : ""}`}>
            {/* Five prices take three lines: the picture gives way, so that the name stays. */}
            <BuildingThumb type={t} w={110} h={Object.keys(cost).length > 4 && !locked ? 40 : 60} className={`mx-auto ${locked ? "opacity-35 grayscale" : ""}`} />
            <span className={`mt-0.5 w-full shrink-0 truncate text-xs font-semibold tracking-tight ${locked ? "text-stone-500" : "text-stone-100"}`}>{def.name}</span>
            {locked ? <span className="mt-0.5 text-[11px] text-stone-400"><Rich>🔒 </Rich>{barred ?? `Town Hall level ${def.unlockAt}`}</span> : (
              <div className={`mt-0.5 ${afford ? "" : "opacity-80"}`}><Cost cost={cost} have={state.resources} size={16} /></div>
            )}
          </button>
        );
      })}
      {held.length > 0 && <p className="flex h-[8rem] w-32 shrink-0 items-center rounded-xl border border-dashed border-veil/10 px-3 text-xs text-stone-400">{held.length} more as the Town Hall grows</p>}
      </div>
    </nav>
  );
}

const GROUP_GLYPH: Record<string, string> = { homes: "home", production: "axe", food: "wheat", crafts: "spool", iron: "anvil", safety: "care", decor: "flower", wonders: "council" };

/** Buildings with a panel of their own (places.tsx). */
export type PlacePanel = "research" | "stables" | "tavern" | "harbour" | "shipyard" | "museum" | "bank" | "army" | "packet" | "favours" | "finds" | "expeditions" | "today" | "quests" | "bounties" | "steward";
/** Those with a button on their building's card made from the list; the others have had one of their own for longer. */
const IN_THE_CARD: readonly DoingId[] = ["court", "under", "dice", "lantern", "sale", "boat"];
const PLACES: Partial<Record<BuildingType, { panel: PlacePanel; label: string }>> = {
  stables: { panel: "stables", label: "🏇 Horses and the race" },
  landing: { panel: "packet", label: "🛶 The river barge" },
  harbour: { panel: "harbour", label: "⛵ Ships and settlers" },
  shipyard: { panel: "shipyard", label: "⛵ Boats and voyages" },
  barracks: { panel: "army", label: "⚔️ The army" },
  range: { panel: "army", label: "⚔️ The army" },
  bank: { panel: "bank", label: "🏦 Borrow and save" },
  museum: { panel: "museum", label: "🏺 The collection" },
  university: { panel: "research", label: "📚 Studies" },
  tavern: { panel: "tavern", label: "🍲 Kitchen and heroes" },
};

/** The cheapest road back to town, its price and the button for it, or what is in the way. */
function LayRoad({ state, id, onLay }: { state: GameState; id: number; onLay: () => void }) {
  // The way depends on what stands where, not on the stores that change every second.
  const { buildings, land, drained } = state, key = useMemo(() => ({ buildings, land, drained }), [buildings, land, drained]);
  const [seen, setSeen] = useState({ key, lane: roadLane(state, id) });
  if (seen.key !== key) setSeen({ key, lane: roadLane(state, id) });
  const lane = seen.lane;
  if (!lane) return <p className="mt-1 text-xs">{LANE_SHUT}.</p>;
  const can = canAfford(state.resources, lane.cost), over = lane.tiles.some((t) => t.type === "bridge");
  return (
    <>
      <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-stone-200">{lane.tiles.length} {lane.tiles.length === 1 ? "square" : "squares"}{over ? ", with a bridge" : ""}: <Cost cost={lane.cost} have={state.resources} size={16} /></p>
      <button disabled={!can} onClick={onLay} className="mt-2 w-full rounded-lg btn-main py-1.5 font-semibold">{can ? "Lay a road to town" : "Not enough resources"}</button>
    </>
  );
}

export function Inspector({ state, analysis, building, now, onAsk, onHurry, onBoosts, onFight, onQueue, onUpgrade, onAssign, onMove, onDemolish, onSettle, onClose, onTrade, onStars, onBand, onThing, onThings, onShift, onPace, onSpec, onCourse, onCancelCourse, onCopy, onGate, onPlace, onStock, onPlay, onEngine, onStrengthen, onPave, onHunt, onPlant, onGuard, onCut, onInside, onHall, onGame, onRide, onCapsule, onMine, onDress, onForm, onLane, onShow, onPen, onGive }: {
  onPen?: (a: AnimalId) => void;
  onGive?: (goods: Resource[]) => void;
  onInside?: () => void;
  /** The Town Hall: furnish its Great Hall (hall.ts). */
  onHall?: () => void;
  /** Lays the road a cut-off building needs. */
  onLane?: () => void;
  onShow?: (f: AdviceFix) => void;
  /** The hands-on game played at this building. */
  onGame?: (id: PastimeId) => void;
  /** The hands-on things found here, and the page with all of them. */
  onThing?: (id: DoingId) => void; onThings?: () => void;
  /** The time capsule, from the Town Hall (capsule.ts). */
  onCapsule?: () => void;
  /** Up in the balloon (balloon.ts). */
  onRide?: () => void;
  /** Down the old mine, behind the quarry (delve.ts). */
  onMine?: () => void;
  /** Paint, banners and doorsteps; and what stands on a plinth (looks.ts). */
  onDress?: (part: Part, want: Dress, scope: Scope) => void;
  onForm?: (form: string) => void;
  onHunt?: (p: HuntPlan) => void;
  /** Farms: what is sown, who guards it, and the harvest (fields.ts). */
  onPlant?: (plan: FieldCrop[], all: boolean) => void;
  onGuard?: (g: FieldGuard) => void;
  onCut?: () => void;
  onPave: (id: number) => void;
  onEngine: (k: Engine) => void;
  onStrengthen: () => void;
  onPlay: (id: PlayId) => void;
  onStock: (k: Stock, n: number) => void;
  onPlace?: (p: PlacePanel) => void;
  onCopy?: () => void; onGate?: () => void;
  state: GameState; analysis: Analysis; building: Building; now: number; onTrade?: () => void; onStars?: () => void; onBand?: () => void; onShift?: (on: boolean) => void; onPace?: (p: Pace | null) => void;
  onSpec?: (spec: string) => void; onHurry?: Hurry; onBoosts?: () => void;
  onCourse?: (t: Trade) => void; onCancelCourse?: () => void;
  /** Calls out a bucket chain. */ onFight?: () => void;
  /** Ask a neighbour for goods the next level needs. */
  onAsk: (need: ResourceBag) => void;
  /** Put the next level on the upgrade list (raise.ts). */
  onQueue: () => void;
  onUpgrade: (keystone: boolean) => void; onAssign: (count: number) => void; onMove: () => void; onDemolish: () => void; onSettle: () => void; onClose: () => void;
}) {
  const def = BUILDINGS[building.type];
  const rep = analysis.reports.get(building.id)!, quarter = quarterAt(state, building);
  const c = building.construction;
  const [useStone, setStone] = useState(false), stone = useStone && !!state.keystones;
  const blocker = upgradeBlocker(state, building.id, stone);
  const nextCost = building.level < def.maxLevel ? nextLevelCost(state, building, stone) : null;
  // What it really turns out now: mood speeds or slows workplaces, a strike stops them.
  const m = outputMult(state, building, now);
  const season = seasonAt(state, now);
  const wm = workMult(contentmentOf(state)), sk = seasonFactor(state, building.type, season.index);
  const boosts = techBoosts(building.type).filter(([id]) => hasTech(state, id));
  const home = isHome(building.type) && rep.active;
  // A cottage eats half bread, half fish when the town has both (see step() in sim.ts).
  // A townhouse pays more taxes the more of its luxuries the town can sell it (see step() in sim.ts).
  const treats = home ? treatTax(rep.treats, state.treats) : 1;
  const luxTax = home ? luxTaxOf(rep.consumes, state.luxury) * treats : 1;
  const fishShare = state.resources.fish >= 1 ? (state.resources.bread >= 1 ? 0.5 : 1) : 0;
  const flows = [
    ...Object.entries(rep.produces).map(([r, v]) => ({ r: r as Resource, v: v * m * (r === "coins" ? luxTax : 1) })),
    ...Object.entries(rep.consumes).flatMap(([r, v]) => {
      const need = v * (home ? (r === "bread" ? breadMult(season.index) : 1) : m);
      if (!home || r !== "bread" || fishShare === 0) return [{ r: r as Resource, v: -need }];
      return [{ r: "bread" as Resource, v: -need * (1 - fishShare) }, { r: "fish" as Resource, v: -need * fishShare }].filter((f) => f.v !== 0);
    }),
  ];
  // Winter: a cottage burns firewood.
  if (home) for (const [g, v] of Object.entries(rep.treats) as [Treat, number][]) if (state.treats?.[g]) flows.push({ r: g, v: -v * state.treats[g] });
  if (home && season.season === "winter") flows.push({ r: "wood", v: -FIREWOOD_PER_HOUSE * levelScale(building.level) });
  const pay = building.strike ? strikePay(analysis, building) : 0;
  return (
    <aside className={`${PANEL} ml-auto`}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">{def.name}</h2>
          <p className="text-xs text-stone-400">{building.type === "wall" ? GRADES[gradeOf(building)].name : isWork(building.type) ? `${Math.max(0, building.level - 1)} of 4 stages finished` : `Level ${building.level} / ${def.maxLevel}`}{building.type === "townhall" && state.path && <> · <Rich>{PATHS[state.path].icon}</Rich> {PATHS[state.path].name}</>}</p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <p className="mt-2 text-sm text-stone-300">{def.blurb}</p>

      {c && (
        <div className="mt-3 rounded-xl bg-amber-400/10 p-3">
          <div className="flex justify-between text-sm">
            <span>{building.level === 0 ? "Constructing" : isWork(building.type) ? `Masons at work: ${WORKS[building.type].stages[building.level - 1].name.toLowerCase()}` : `Upgrading to ${c.toLevel}`}</span>
            <span className="tabular-nums text-amber-200">{fmtTime((c.endsAt - now) / 1000)}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/40">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-200 transition-[width] duration-500"
              style={{ width: `${Math.min(100, ((now - c.startedAt) / (c.endsAt - c.startedAt)) * 100)}%` }} />
          </div>
          {onHurry && onBoosts && <HurryRow state={state} left={c.endsAt - now} at={{ building: building.id }} onHurry={onHurry} onBoosts={onBoosts} />}
        </div>
      )}

      {!rep.connected && (
        <div className="mt-3 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-200">
          Not connected to the Town Hall by road — this building is idle.
          {onLane && <LayRoad state={state} id={building.id} onLay={onLane} />}
        </div>
      )}

      {building.flood && (
        <div className="mt-3 rounded-xl bg-sky-600/20 p-3 text-sm text-sky-100">
          <div className="font-semibold"><Rich>🌊 Flooded · dry in </Rich>{fmtTime((building.flood.endsAt - now) / 1000)}</div>
          <p className="mt-1 opacity-80">
            {building.type === "farm"
              ? "Nothing grows while the water stands, but it leaves rich silt: this farm grows more until autumn."
              : "It makes nothing while the water stands, but loses nothing. A levee within 3 tiles keeps the river out."}
          </p>
        </div>
      )}

      {building.fire && (
        <div className={`mt-3 rounded-xl p-3 text-sm ${building.fire.doused ? "bg-sky-500/15 text-sky-100" : "bg-orange-500/20 text-orange-100"}`}>
          <div className="font-semibold"><Rich>🔥 On fire · out in </Rich>{fmtTime((building.fire.endsAt - now) / 1000)}</div>
          <p className="mt-1 opacity-80">
            {building.fire.doused
              ? "A well is in reach, so the fire is being put out. No harm done."
              : building.level > 1
                ? "No well in reach: when it burns out, it drops a level. Fires can spread to neighbours."
                : "No well in reach. At level 1 it loses nothing, but it makes nothing while it burns, and fire can spread."}
          </p>
          {!building.fire.doused && onFight && <ChainButton state={state} id={building.id} now={now} onFight={onFight} />}
        </div>
      )}

      {building.strike && (
        <div className="mt-3 rounded-xl bg-rose-500/15 p-3 text-sm text-rose-100">
          <div className="font-semibold"><Rich>✊ On strike for </Rich>{fmtTime((now - building.strike.since) / 1000)}</div>
          <p className="mt-1 text-rose-200/80">The town is unhappy and this crew has walked out. They return when contentment is back to 45, or now if paid.</p>
          <button onClick={onSettle} disabled={state.resources.coins < pay}
            className="mt-2 w-full rounded-xl bg-rose-400/25 py-2 font-medium text-rose-50 hover:bg-rose-400/35 disabled:cursor-not-allowed disabled:opacity-50">
            Pay the strikers {fmt(pay)} coins
          </button>
        </div>
      )}

      {(flows.length > 0 || def.likes || isHome(building.type) || (FIRE_RISK[building.type] && rep.active) || riverside(state, building) || building.silt !== undefined) && (
        <div className="mt-3 space-y-1.5 rounded-xl tile p-3 text-sm">
          {flows.map(({ r, v }) => (
            <div key={r + v} className="flex justify-between">
              <span>{RESOURCE_META[r].label}</span>
              <span className={`tabular-nums ${v >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{v >= 0 ? "+" : ""}{fmt(v)}/h</span>
            </div>
          ))}
          {def.workers && !building.strike && wm !== 1 && rep.active && (
            <div className="flex justify-between text-stone-400">
              <span>Town mood</span><span className={`tabular-nums ${wm > 1 ? "text-emerald-300" : "text-rose-300"}`}>×{wm.toFixed(2)} work</span>
            </div>
          )}
          {def.workers && !building.strike && sk !== 1 && rep.active && (
            <div className="flex justify-between text-stone-400">
              <span><Rich>{SEASON_META[season.season].icon}</Rich> {SEASON_META[season.season].label}</span>
              <span className={`tabular-nums ${sk > 1 ? "text-emerald-300" : "text-rose-300"}`}>{sk === 0 ? (building.type === "apiary" ? "the bees sleep" : building.type === "orchard" ? (season.season === "spring" ? "in blossom, no fruit yet" : "the trees rest") : "fields lie fallow") : `×${sk.toFixed(1)}`}</span>
            </div>
          )}
          {rep.active && boosts.map(([id, k]) => (
            <div key={id} className="flex justify-between text-stone-400">
              <span><Rich>📚 </Rich>{TECHS[id].name}</span><span className="tabular-nums text-emerald-300">×{k}</span>
            </div>
          ))}
          {riverside(state, building) && (
            <div className="flex justify-between text-stone-400">
              <span>Floods</span><span className={floodRisk(state, building) ? "text-amber-300" : "text-teal-300"}>{floodRisk(state, building) ? "riverside, no levee" : "a levee holds the river"}</span>
            </div>
          )}
          {building.silt !== undefined && building.silt > state.time && (
            <div className="flex justify-between text-stone-400">
              <span><Rich>🟫 Flood silt</Rich></span><span className="tabular-nums text-emerald-300">×{SILT_MULT} until autumn</span>
            </div>
          )}
          {FIRE_RISK[building.type] && rep.active && (
            <div className="flex justify-between text-stone-400">
              <span>Fire</span><span className={wellCovers(state, building) ? "text-sky-300" : "text-stone-400"}>{wellCovers(state, building) ? "a well is in reach" : "no well in reach"}</span>
            </div>
          )}
          {def.likes && (
            <div className="flex justify-between text-stone-400">
              <span>Nearby {def.likes}</span><span className="tabular-nums">+{Math.round((rep.terrainMult - 1) * 100)}%</span>
            </div>
          )}
          {home && Object.keys(rep.treats).length > 0 && (
            <div className="flex justify-between text-stone-400" title="Homes enjoy fruit, honey and cheese when the town has them, and do not miss them when it has not.">
              <span>Treats {(Object.keys(rep.treats) as Treat[]).map((g) => `${RESOURCE_META[g].label.toLowerCase()} ${Math.round((state.treats?.[g] ?? 0) * 100)}%`).join(" · ")}</span>
              <span className={`tabular-nums ${treats > 1 ? "text-emerald-300" : ""}`}>×{treats.toFixed(2)} taxes</span>
            </div>
          )}
          {(building.type === "apiary" || building.type === "orchard") && rep.active && (
            <div className="flex justify-between text-stone-400">
              <span><Rich>{building.type === "apiary" ? "🌼 Blossom nearby" : "🐝 Bees nearby"}</Rich></span>
              <span className={`tabular-nums ${rep.bloom > 1 ? "text-emerald-300" : ""}`}>{rep.bloom > 1 ? `+${Math.round((rep.bloom - 1) * 100)}%` : building.type === "apiary" ? "plant flowers or an orchard" : "build a Bee Garden within 3 tiles"}</span>
            </div>
          )}
          {DISTRICT_TYPES.includes(building.type) && rep.active && (
            <div className="flex justify-between text-stone-400" title={`Each working ${def.name.toLowerCase()} within 2 tiles adds 5%, up to 3.`}>
              <span>Side by side</span>
              <span className={`tabular-nums ${rep.district > 1 ? "text-emerald-300" : ""}`}>{rep.district > 1 ? `+${Math.round((rep.district - 1) * 100)}%` : `build more ${def.name.toLowerCase()}s nearby`}</span>
            </div>
          )}
          {quarter && (
            <div className="flex justify-between text-stone-400">
              <span>{quarter.name}</span>
              <span className={`tabular-nums ${rep.quarter > 1 ? "text-emerald-300" : ""}`}>{belongs(quarter, building.type) ? (rep.quarter > 1 ? `+${Math.round((rep.quarter - 1) * 100)}%` : "needs another kind beside it") : "does not belong here"}</span>
            </div>
          )}
          {isWonder(building.type) && (
            <div className="flex justify-between text-stone-400">
              <span>Wonder</span>
              <span className="tabular-nums text-amber-200">{building.level >= 1 ? wonderEffect(building.type, building.level) : "not finished"}{building.level < def.maxLevel ? ` → ${wonderEffect(building.type, building.level + 1)}` : ""}</span>
            </div>
          )}
          {building.type === "observatory" && onStars && building.level >= 1 && (
            <button onClick={onStars} className="mt-1 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>🌟 Look at the night sky</Rich></button>
          )}
          {building.type === "tradepost" && onTrade && building.level >= 1 && (
            <button onClick={onTrade} className="mt-1 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>🌉 Neighbours, routes and caravans</Rich></button>
          )}
          {rep.haul > 1 && (
            <div className="flex justify-between text-stone-400"><span><Rich>🐎 Hauled by horses</Rich></span><span className="tabular-nums text-emerald-300">+{Math.round((rep.haul - 1) * 100)}%</span></div>
          )}
          {rep.paving > 1 && (
            <div className="flex justify-between text-stone-400"><span><Rich>🛣️ Paved way to the Town Hall</Rich></span><span className="tabular-nums text-emerald-300">+{((rep.paving - 1) * 100).toFixed(rep.paving < 1.1 ? 1 : 0)}%</span></div>
          )}
          {rep.mill > 1 && (
            <div className="flex justify-between text-stone-400"><span><Rich>🎡 Driven by the watermill</Rich></span><span className="tabular-nums text-emerald-300">+{Math.round((rep.mill - 1) * 100)}%</span></div>
          )}
          {rep.barge > 1 && (
            <div className="flex justify-between text-stone-400"><span><Rich>🛶 Carried off by barge</Rich></span><span className="tabular-nums text-emerald-300">+{Math.round((rep.barge - 1) * 100)}%</span></div>
          )}
          {isHome(building.type) && (
            <div className="flex justify-between text-stone-400">
              <span>Harmony {Math.round(rep.harmony)}</span><span className="tabular-nums">×{harmonyMult(rep.harmony).toFixed(2)} taxes</span>
            </div>
          )}
          {rep.plates > 0 && (
            <div className="flex justify-between text-stone-400"><span><Rich>🏺 Plates from the pottery</Rich></span><span className="tabular-nums text-emerald-300">+{Math.round(rep.plates * 100)}% taxes</span></div>
          )}
          {rep.smoke > 0 && (
            <div className="flex justify-between text-stone-400">
              <span><Rich>💨 Smoke from workshops nearby</Rich></span><span className="tabular-nums text-rose-300">×{smokeMult(rep.smoke).toFixed(2)} taxes</span>
            </div>
          )}
          {home && luxuriesOf(rep.consumes).length > 0 && (() => {
            const lux = luxTax / treats;
            return (
              <div className="flex justify-between text-stone-400">
                <span>Luxuries {luxuriesOf(rep.consumes).map((g) => `${RESOURCE_META[g].label.toLowerCase()} ${Math.round((state.luxury?.[g] ?? 0) * 100)}%`).join(" · ")}</span>
                <span className={`tabular-nums ${lux < 1 ? "text-amber-300" : "text-emerald-300"}`}>×{lux.toFixed(2)} taxes</span>
              </div>
            );
          })()}
        </div>
      )}
      {PLACES[building.type] && onPlace && building.level >= 1 && (
        <button onClick={() => onPlace(PLACES[building.type]!.panel)} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>{PLACES[building.type]!.label}</Rich></button>
      )}
      {onCapsule && building.type === "townhall" && building.level >= CAPSULE_TOWNHALL && <button onClick={onCapsule} className="mt-2 w-full rounded-xl btn-plain py-2 text-sm font-medium"><Rich>⏳ Time capsule</Rich></button>}
      {onThing && DOING_IDS.filter((id) => IN_THE_CARD.includes(id) && DOINGS[id].at!.includes(building.type) && building.level >= 1 && thingOpen(state, analysis, id)).map((id) => <button key={id} onClick={() => onThing(id)} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>{DOINGS[id].icon}</Rich> {DOINGS[id].title}</button>)}
      {onThings && building.type === "townhall" && <button onClick={onThings} className="mt-2 w-full rounded-xl btn-plain py-2 text-sm font-medium"><Rich>🎯</Rich> All things to do</button>}
      {onBand && building.type === "bandstand" && building.level >= 1 && <button onClick={onBand} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>🎻 To the band</Rich></button>}
      {onRide && building.type === "balloon" && building.level >= 1 && (() => { const why = rideBlocker(state, now); return (
        <button disabled={!!why} onClick={onRide} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100 disabled:bg-veil/5 disabled:text-stone-400"><Rich>🎈 </Rich>{!why ? "Go up" : now < nextRide(state) ? `Ready in ${fmtTime((nextRide(state) - now) / 1000)}` : why}</button>
      ); })()}
      {onGame && building.level >= 1 && PASTIME_IDS.filter((g) => PASTIMES[g].building === building.type && (!WINTER_GAMES.includes(g) || seasonAt(state, now).season === "winter")).map((g) => (
        <button key={g} onClick={() => onGame(g)} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>{PASTIMES[g].icon}</Rich> {PASTIMES[g].go}</button>
      ))}
      {onMine && building.level >= 1 && (building.type === "quarry" || building.type === "mine") && !delveBlocker(state, analysis) && (
        <button onClick={onMine} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>⛏️ Explore the old mine</Rich></button>
      )}
      {onForm && building.level >= 1 && FORMS[building.type] && <FormsView state={state} building={building} onForm={onForm} />}
      {onDress && building.level >= 1 && canDress(building.type) && <LooksView key={building.id} state={state} analysis={analysis} building={building} onDress={onDress} />}
      {onHall && building.type === "townhall" && building.level >= HALL_TOWNHALL && (
        <button onClick={onHall} className="mt-2 w-full rounded-xl btn-gold py-2 text-sm font-medium text-amber-100"><Rich>🕯️ Furnish the Great Hall</Rich></button>
      )}
      {onInside && interiorOf(building) && (
        <button onClick={onInside} className="mt-2 w-full rounded-xl btn-plain py-2 text-sm font-medium"><Rich>🚪 Look inside</Rich></button>
      )}
      {onShow && isHome(building.type) && building.level >= 1 && <HomeView state={state} building={building} now={now} onShow={onShow} />}
      {building.type === "road" && building.level >= 1 && <StreetView state={state} analysis={analysis} building={building} onPave={onPave} />}
      {(building.type === "wall" || (building.type === "road" && building.level >= 1)) && <WallView state={state} building={building} onGate={onGate} onStrengthen={onStrengthen} />}
      {(building.type === "aqueduct" || building.type === "fountain" || building.type === "bathhouse") && building.level >= 1 && <WaterView state={state} building={building} />}
      {building.type === "siege" && building.level >= 1 && <EnginesView state={state} now={now} onMake={onEngine} />}
      {building.type === "theatre" && building.level >= 1 && <TheatreView state={state} analysis={analysis} now={now} onPlay={onPlay} />}
      {building.type === "farm" && building.level >= 1 && onPlant && onGuard && onCut && <FieldView key={building.id} state={state} analysis={analysis} building={building} now={now} onPlant={onPlant} onGuard={onGuard} onCut={onCut} />}
      {building.type === "lodge" && building.level >= 1 && <HuntView state={state} now={now} onHunt={onHunt} />}
      {building.type === "park" && building.level >= 1 && onPen && <ParkView state={state} building={building} open={!!analysis.reports.get(building.id)?.connected} onPen={onPen} onExpedition={() => onPlace?.("expeditions")} />}
      {isWork(building.type) && building.level >= 1 && onGive && <WorkView state={state} building={building} onGive={onGive} />}
      {building.type === "chapel" && building.level >= 1 && <ChapelView state={state} building={building} now={now} />}
      {building.type === "watchhouse" && building.level >= 1 && <WatchView state={state} building={building} now={now} />}
      {stockOf(building.type) && building.level >= 1 && <HerdView state={state} kind={stockOf(building.type)!} now={now} onTrade={(n) => onStock(stockOf(building.type)!, n)} />}
      {isHome(building.type) && building.level >= 1 && <FamilyView state={state} analysis={analysis} building={building} now={now} />}

      {(building.type === "watermill" || building.type === "landing") && building.level >= 1 && <RiverView state={state} analysis={analysis} building={building} />}
      {def.heals && rep.active && (
        <div className="mt-3 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-100">
          <div className="flex justify-between">
            <span><Rich>🌿 Tends up to</Rich></span><span className="tabular-nums">{Math.floor(careCapacity(state, analysis))} ill</span>
          </div>
          <div className="mt-1 flex justify-between text-emerald-200/70">
            <span>Ill in town now</span><span className="tabular-nums">{analysis.sick}</span>
          </div>
          <p className="mt-1 text-xs text-emerald-200/60">Tended residents recover about four times as fast. Warm homes in winter keep people from falling ill.</p>
        </div>
      )}

      {def.workers && <Workers building={building} jobs={rep.jobs} staffed={rep.staffed} striking={!!building.strike} idle={analysis.idle} onAssign={onAssign} />}

      {(() => {
        const trade = tradeOf(building.type);
        if (!trade || !rep.active) return null;
        const share = skillShare(state, trade), skilled = state.school?.skilled[trade] ?? 0;
        return (
          <div className="mt-3 flex justify-between rounded-xl tile p-3 text-sm">
            <span><Rich>🎓 Skilled in </Rich>{TRADES[trade].name.toLowerCase()}</span>
            <span className={`tabular-nums ${share > 0 ? "text-emerald-300" : "text-stone-400"}`}>
              {skilled} / {tradeJobs(state, trade)} jobs · +{Math.round(SKILL_BONUS * share * 100)}%
            </span>
          </div>
        );
      })()}

      {building.type === "school" && building.level >= 1 && onCourse && onCancelCourse && (
        <SchoolCard state={state} now={now} onCourse={onCourse} onCancel={onCancelCourse} />
      )}

      {onSpec && specChoices(building.type).length > 0 && (() => {
        const mine = specOf(building);
        if (mine) return (
          <div className="mt-3 rounded-xl bg-amber-300/10 p-3 text-sm">
            <div className="font-semibold text-amber-100"><Rich>{mine.icon}</Rich> {mine.name}</div>
            <p className="mt-1 text-xs text-stone-300">{mine.text}</p>
          </div>
        );
        return (
          <div className="mt-3 rounded-xl tile p-3 text-sm">
            <div className="mb-1"><Rich>🛠️ Specialise </Rich>{building.level < SPEC_LEVEL && <span className="text-xs text-stone-400">from level {SPEC_LEVEL}</span>}</div>
            <p className="mb-2 text-xs text-stone-400">Choose a path for good ({SPEC_COST.coins} coins).</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {specChoices(building.type).map(([id, sp]) => {
                const why = specBlocker(state, building.id, id);
                return (
                  <button key={id} disabled={!!why} onClick={() => onSpec(id)} title={why ?? undefined}
                    className="rounded-lg btn-plain p-2 text-left text-xs disabled:cursor-not-allowed disabled:opacity-50">
                    <div className="font-semibold text-stone-100"><Rich>{sp.icon}</Rich> {sp.name}</div>
                    <div className="mt-0.5 text-stone-300">{sp.text}</div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {onPace && building.level >= 1 && paceChoices(building).length > 0 && (
        <div className="mt-3 rounded-xl tile p-3 text-sm">
          <div className="mb-2"><Rich>⚙️ Pace</Rich></div>
          <div className="grid grid-cols-3 gap-1">
            {(["rush", null, "careful"] as (Pace | null)[]).filter((p) => p === null || paceChoices(building).includes(p)).map((p) => {
              const on = (building.pace ?? null) === p;
              return (
                <button key={p ?? "steady"} onClick={() => !on && onPace(p)} aria-pressed={on}
                  className={`rounded-lg px-2 py-1 text-xs font-medium ${on ? "chosen" : "btn-plain"}`}>
                  <Rich>{p ? `${PACE[p].icon} ${PACE[p].name}` : "⚖️ Steady"}</Rich>
                </button>
              );
            })}
          </div>
          <p className="mt-1 text-xs opacity-70">
            {building.pace === "rush" ? `×${PACE.rush.out} output and inputs, ×${PACE.rush.fire} fire risk, ${RUSH_MOOD} mood for the town (rushed workshops cost up to ${RUSH_MOOD_CAP}).`
              : building.pace === "careful" ? `×${PACE.careful.out} output from ×${PACE.careful.inputs} inputs: each item takes a quarter less.`
              : paceChoices(building).includes("careful") ? "Rush for more output at a price, or work carefully to save inputs." : "Rush for more output, at a price in fire risk and mood."}
          </p>
        </div>
      )}

      {def.workers && def.produces && onShift && building.level >= 1 && (
        <div className={`mt-3 rounded-xl p-3 text-sm ${building.nightShift ? "bg-indigo-500/20 text-indigo-100" : "tile"}`}>
          <div className="flex items-center justify-between gap-2">
            <span><Rich>🌙 Night shift</Rich></span>
            <button onClick={() => onShift(!building.nightShift)}
              className={`rounded-lg px-3 py-1 text-xs font-medium ${building.nightShift ? "bg-indigo-400/40 hover:bg-indigo-400/50" : "btn-plain"}`}>
              {building.nightShift ? "On · stop it" : "Start it"}
            </button>
          </div>
          <p className="mt-1 text-xs opacity-70">Works through the night: ×{NIGHT_SHIFT_MULT} output, but every night shift costs the town {-CONTENT_PER_SHIFT} mood (up to {-NIGHT_SHIFT_MOOD_CAP}).</p>
        </div>
      )}

      {nextCost && !c && def.maxLevel > 1 && !isWork(building.type) && (
        <div className="mt-3 rounded-xl tile p-3">
          <div className="mb-2 flex justify-between text-sm">
            <span>{repairing(building) ? `Repair the fire damage: back to level ${building.level + 1}` : `Upgrade to ${building.level + 1}`}</span>
            <span className="text-stone-400"><Rich>⏱ </Rich>{fmtTime(nextLevelTime(state, building))}</span>
          </div>
          <Cost cost={nextCost} have={state.resources} />
          <AskShort state={state} townhall={analysis.townhallLevel} cost={nextCost} onAsk={onAsk} />
          {!!state.keystones && !repairing(building) && (
            <button aria-pressed={stone} onClick={() => setStone(!stone)} className={`mt-2 w-full rounded-lg px-2 py-1.5 text-xs ${stone ? "bg-amber-300/25 text-amber-100" : "tile text-stone-300 hover:bg-veil/10"}`}>
              {stone ? "✓ Using a keystone" : "Use a keystone"}: {Math.round(KEYSTONE_OFF * 100)}% less material ({state.keystones} left)
            </button>
          )}
          <button onClick={() => { onUpgrade(stone); setStone(false); }} disabled={!!blocker}
            className="mt-3 w-full rounded-xl btn-main py-2 font-semibold transition disabled:cursor-not-allowed">
            {blocker ?? (repairing(building) ? "Repair" : "Upgrade")}
          </button>
          {blocker && !raisesOf(state).includes(building.id) && !queueBlocker(state, building.id) && (
            <button onClick={onQueue} className="mt-2 w-full rounded-xl btn-plain py-2 text-sm">Add to the upgrade list</button>
          )}
          {raisesOf(state).includes(building.id) && <p className="mt-2 text-xs text-sky-200">On the upgrade list: it starts by itself, even while you are away.</p>}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <button onClick={onMove} className="flex-1 rounded-xl tile py-2 text-sm hover:bg-veil/10">Move</button>
        {onCopy && <button onClick={onCopy} title="Build another like this (C)" className="flex-1 rounded-xl tile py-2 text-sm hover:bg-veil/10">Copy</button>}
        {building.type !== "townhall" && (
          <button onClick={onDemolish} className="flex-1 rounded-xl tile py-2 text-sm text-rose-300 hover:bg-rose-500/20">Demolish</button>
        )}
      </div>
    </aside>
  );
}

function Workers({ building, jobs, staffed, striking, idle, onAssign }: {
  building: Building; jobs: number; staffed: number; striking: boolean; idle: number; onAssign: (count: number) => void;
}) {
  const assigned = building.workers ?? 0;
  const btn = "grid h-8 w-8 place-items-center rounded-lg btn-plain text-lg leading-none disabled:cursor-not-allowed disabled:opacity-30";
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-center justify-between">
        <span>Workers</span>
        <span className="tabular-nums text-stone-400">{idle} idle in town</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button aria-label="Remove a worker" className={btn} disabled={assigned === 0} onClick={() => onAssign(assigned - 1)}>−</button>
        <div className="flex flex-1 flex-wrap gap-1">
          {Array.from({ length: jobs }, (_, i) => (
            <span key={i} title={i < staffed ? "Working" : i < assigned ? "Assigned, but nobody to fill it (too few residents, or they are ill)" : "Empty job"}
              className={`h-4 w-4 rounded-full ${i < staffed ? "bg-emerald-400" : i < assigned ? "bg-rose-400/70" : "bg-veil/15"}`} />
          ))}
        </div>
        <button aria-label="Add a worker" className={btn} disabled={assigned >= jobs || idle === 0} onClick={() => onAssign(assigned + 1)}>+</button>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-stone-400">
        <span className="tabular-nums">{striking ? `${staffed} / ${jobs} on strike · no output` : `${staffed} / ${jobs} working · ${jobs ? Math.round((staffed / jobs) * 100) : 0}% output`}</span>
        {assigned < jobs && idle > 0 && (
          <button className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-emerald-200 hover:bg-emerald-500/30"
            onClick={() => onAssign(Math.min(jobs, assigned + idle))}>Fill</button>
        )}
      </div>
    </div>
  );
}

export function AwayModal({ town, seconds, gains, begun, news, onShow, onClose }: { town: string; news: AwayNews[]; onShow: (id: number) => void; seconds: number; gains: ResourceBag; /** Buildings begun from the town plans meanwhile. */ begun?: number; onClose: () => void }) {
  const items = (Object.entries(gains) as [Resource, number][]).filter(([, v]) => Math.abs(v) >= 1);
  const [all, setAll] = useState(false), shown = all ? news : news.slice(0, 5);
  return (
    <div className="pointer-events-auto fixed inset-0 z-20 grid place-items-center bg-black/50 backdrop-blur-sm">
      <div className="max-h-[calc(100dvh-2rem)] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-veil/10 bg-slate-900/95 p-6 text-stone-200 shadow-2xl">
        <h2 className="font-display text-3xl text-amber-100">Welcome back</h2>
        <p className="mt-1 text-sm text-stone-400">{town} kept working for {fmtTime(seconds)} while you were away.</p>
        {shown.length > 0 ? (
          <ul className="mt-3 space-y-1.5 text-sm">
            {shown.map((n) => (
              <li key={n.text} className={`flex min-h-10 items-center gap-2 rounded-xl px-3 py-1.5 ${n.bad ? "bg-rose-500/15 text-rose-50" : "bg-emerald-500/10 text-emerald-50"}`}>
                <span aria-hidden><Rich>{n.icon}</Rich></span><span className="min-w-0 flex-1">{n.text}</span>
                {n.id !== undefined && <button onClick={() => onShow(n.id!)} className="min-h-8 shrink-0 rounded-lg btn-plain px-2.5 text-xs">Show me</button>}
              </li>
            ))}
            {news.length > shown.length && <li><button onClick={() => setAll(true)} className="w-full rounded-lg py-1 text-xs text-stone-300 hover:bg-veil/10">{news.length - shown.length} more</button></li>}
          </ul>
        ) : <p className="mt-2 text-sm text-emerald-300">All was quiet. Nothing went wrong.</p>}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {!!begun && <p className="col-span-2 rounded-xl bg-sky-400/15 px-3 py-2 text-sm text-sky-100"><Rich>📐 The builders began </Rich>{begun} {begun === 1 ? "building" : "buildings"} from your plans.</p>}
          {items.length === 0 && !begun && <p className="col-span-2 text-sm text-stone-400">Nothing changed.</p>}
          {items.map(([r, v]) => (
            <div key={r} className="flex items-center gap-2 rounded-xl tile px-3 py-2">
              <ResIcon r={r} />
              <span className={`tabular-nums ${v >= 0 ? "text-emerald-300" : "text-rose-300"}`}>{v >= 0 ? "+" : ""}{fmt(v)}</span>
            </div>
          ))}
        </div>
        <button onClick={onClose} className="mt-5 w-full rounded-xl btn-main py-2.5 font-semibold">Continue</button>
      </div>
    </div>
  );
}

export function OrdersBoard({ state, now, onDeliver, onDecline, onFair, onClose }: {
  state: GameState; now: number; onDeliver: (slot: number) => void; onDecline: (slot: number) => void; onFair: () => void; onClose: () => void;
}) {
  const fair = state.fair?.order;
  const rep = state.reputation ?? 0;
  const bonus = Math.round((reputationMult(rep) - 1) * 100);
  const maxed = rep * REPUTATION_BONUS >= REPUTATION_BONUS_CAP;
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Orders</h2>
          <p className="text-xs text-stone-400" title="Each delivery earns reputation; every point adds 2% to what new orders pay.">
            Reputation {rep} · {maxed ? "maximum " : ""}+{bonus}% pay
          </p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <p className="mt-2 text-sm text-stone-300">Merchants and neighbours want your goods. Deliver before the order runs out.</p>
      <div className="mt-3 space-y-2">
        {fair && (
          <div className={`rounded-xl bg-gradient-to-br from-orange-500/25 to-amber-600/15 p-3 ring-1 ${canAfford(state.resources, fair.wants) ? "ring-emerald-400/50" : "ring-orange-300/40"}`}>
            <div className="flex items-center justify-between">
              <span className="font-display text-lg text-orange-100"><Rich>🍂 Harvest fair</Rich></span>
              <span className={`text-xs tabular-nums ${(fair.expiresAt - now) / 1000 < 1800 ? "text-rose-300" : "text-orange-200/80"}`}><Rich>⏳ </Rich>{fmtTime((fair.expiresAt - now) / 1000)}</span>
            </div>
            <p className="mt-1 text-xs text-orange-100/70">Once a year, all autumn. Bring the harvest to the fair: it pays handsomely and the town celebrates. Mind the winter stores.</p>
            <div className="mt-2 space-y-1">
              {(Object.entries(fair.wants) as [Resource, number][]).map(([r, v]) => {
                const have = state.resources[r];
                return (
                  <div key={r} className="flex items-center gap-2 text-sm">
                    <ResIcon r={r} />
                    <span className="flex-1">{RESOURCE_META[r].label}</span>
                    <span className={`tabular-nums ${have >= v ? "text-emerald-300" : "text-rose-300"}`}>{fmt(Math.min(have, v))} / {fmt(v)}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-veil/10 pt-2 text-sm">
              <span className="flex items-center gap-1.5">
                <ResIcon r="coins" /><span className="tabular-nums text-amber-200">{fmt(fair.coins)}</span>
                <span className="text-xs text-stone-300">· +{fair.reputation}<Rich> rep · 🎉 festival</Rich></span>
              </span>
              <button onClick={onFair} disabled={!canAfford(state.resources, fair.wants)}
                className="rounded-lg btn-main px-3 py-1 text-xs disabled:cursor-not-allowed">
                Deliver
              </button>
            </div>
          </div>
        )}
        {(state.orders ?? []).map(({ order, readyAt }, i) => {
          if (!order) {
            return (
              <div key={`empty-${i}`} className="rounded-xl border border-dashed border-veil/10 p-3 text-center text-sm text-stone-500">
                New order in <span className="tabular-nums">{fmtTime((readyAt - now) / 1000)}</span>
              </div>
            );
          }
          const can = canAfford(state.resources, order.wants);
          const left = (order.expiresAt - now) / 1000;
          return (
            <div key={`order-${order.id}`} className={`rounded-xl p-3 ${can ? "bg-emerald-500/10 ring-1 ring-emerald-400/30" : "tile"}`}>
              <div className="flex items-center justify-between text-xs text-stone-400">
                <span>Order #{order.id}</span>
                <span className={`tabular-nums ${left < 1800 ? "text-rose-300" : ""}`}><Rich>⏳ </Rich>{fmtTime(left)}</span>
              </div>
              <div className="mt-2 space-y-1">
                {(Object.entries(order.wants) as [Resource, number][]).map(([r, v]) => {
                  const have = state.resources[r];
                  return (
                    <div key={r} className="flex items-center gap-2 text-sm">
                      <ResIcon r={r} />
                      <span className="flex-1">{RESOURCE_META[r].label}</span>
                      <span className={`tabular-nums ${have >= v ? "text-emerald-300" : "text-rose-300"}`}>{fmt(Math.min(have, v))} / {fmt(v)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center justify-between border-t border-veil/5 pt-2 text-sm">
                <span className="flex items-center gap-1.5">
                  <ResIcon r="coins" /><span className="tabular-nums text-amber-200">{fmt(order.coins)}</span>
                  <span className="text-xs text-stone-400">· +{order.reputation} rep</span>
                </span>
                <div className="flex gap-1.5">
                  <button onClick={() => onDecline(i)} title="Turn it down. A new order arrives in 5 minutes."
                    className="rounded-lg px-2 py-1 text-xs text-stone-400 hover:bg-veil/10 hover:text-stone-200">Decline</button>
                  <button onClick={() => onDeliver(i)} disabled={!can}
                    className="rounded-lg btn-main px-3 py-1 text-xs font-semibold disabled:cursor-not-allowed">
                    Deliver
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

export const moodFace = (c: number) => (c >= 60 ? "😄" : c >= 40 ? "🙂" : c >= STRIKE_BELOW ? "😟" : "😠");
export const moodTone = (c: number) =>
  c >= 60 ? "bg-emerald-500/20 text-emerald-100" : c >= 40 ? "tile text-stone-200" : c >= STRIKE_BELOW ? "bg-amber-400/20 text-amber-100" : "bg-rose-500/25 text-rose-100";

export function MoodPanel({ state, analysis, now, onFestival, onSelect, onClose }: {
  state: GameState; analysis: Analysis; now: number; onFestival: (p: FestPlan) => void; onSelect: (id: number) => void; onClose: () => void;
}) {
  const mood = contentmentOf(state);
  const factors = moodFactors(state, analysis, state.fed ?? 1, now, state.warm ?? 1);
  const season = seasonAt(state, now), next = SEASONS[(season.index + 1) % 4];
  const target = moodTarget(factors);
  const speed = workMult(mood);
  const strikers = state.buildings.filter((b) => b.strike);
  const drift = target - mood;
  return (
    <aside className={PANEL}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display text-2xl text-amber-200">Contentment</h2>
          <p className="text-xs text-stone-400">
            <Rich>{moodFace(mood)}</Rich> {Math.round(mood)} / 100 · {Math.abs(drift) < 1 ? "steady" : drift > 0 ? `rising toward ${Math.round(target)}` : `falling toward ${Math.round(target)}`}
          </p>
        </div>
        <button onClick={onClose} className="rounded-lg px-2 text-stone-400 hover:bg-veil/10 hover:text-white">✕</button>
      </div>
      <div className="rule mt-1" />
      <div className="mt-3 rounded-xl tile p-3 text-sm">
        <div className="flex justify-between">
          <span className="font-semibold text-stone-100"><Rich>{SEASON_META[season.season].icon}</Rich> {SEASON_META[season.season].label}, year {season.year}</span>
          <span className="text-xs text-stone-400"><Rich>{SEASON_META[next].icon}</Rich> {SEASON_META[next].label} in {fmtTime((season.endsAt - now) / 1000)}</span>
        </div>
        <p className="mt-1 text-xs text-stone-400">{SEASON_META[season.season].blurb}</p>
        {(() => { const wx = weatherAt(state, now), wm = WEATHER_META[wx.kind]; return <p className="mt-1 text-xs text-sky-200"><Rich>{wm.icon}</Rich> {wm.name} for {fmtTime((wx.endsAt - now) / 1000)}: {wm.effect.toLowerCase()}.</p>; })()}
        {(() => { const we = worldEventAt(now); if (!we) return null; const wd = WORLD_EVENTS[we.id]; return <p className="mt-1 text-xs text-amber-200"><Rich>{wd.icon}</Rich> Across the realm, {wd.name.charAt(0).toLowerCase() + wd.name.slice(1)} for {fmtTime((we.endsAt - now) / 1000)}: {wd.text}</p>; })()}
      </div>
      <div className="relative mt-3 h-2.5 rounded-full bg-gradient-to-r from-rose-500/70 via-stone-400/40 to-emerald-400/70">
        <div className="absolute top-1/2 h-4 w-1 -translate-y-1/2 rounded bg-white shadow" style={{ left: `calc(${mood}% - 2px)` }} title="Now" />
        <div className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-veil/80" style={{ left: `${target}%` }} title="Target" />
      </div>
      <p className="mt-3 text-sm text-stone-300">
        Work speed <span className={`tabular-nums font-semibold ${speed > 1 ? "text-emerald-300" : speed < 1 ? "text-rose-300" : "text-stone-100"}`}>×{speed.toFixed(2)}</span>.
        {" "}Below {STRIKE_BELOW} for a quarter of an hour, the biggest crew goes on strike.
      </p>
      <div className="mt-3 space-y-1.5 rounded-xl tile p-3 text-sm">
        {factors.map((f) => (
          <div key={f.label} className="flex justify-between">
            <span className="text-stone-300">{f.label}</span>
            <span className={`tabular-nums ${f.label === "Base" ? "text-stone-400" : f.value >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
              {f.label === "Base" ? "" : f.value >= 0 ? "+" : ""}{Math.round(f.value)}
            </span>
          </div>
        ))}
        <div className="flex justify-between border-t border-veil/10 pt-1.5 font-semibold">
          <span>Target</span><span className="tabular-nums">{Math.round(target)}</span>
        </div>
      </div>
      {strikers.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {strikers.map((b) => (
            <button key={b.id} onClick={() => onSelect(b.id)}
              className="flex w-full items-center justify-between rounded-xl bg-rose-500/15 px-3 py-2 text-left text-sm text-rose-100 hover:bg-rose-500/25">
              <span><Rich>✊ </Rich>{BUILDINGS[b.type].name} on strike</span>
              <span className="text-xs text-rose-200/80">{fmtTime((now - b.strike!.since) / 1000)} · view</span>
            </button>
          ))}
        </div>
      )}
      <FestivalCard state={state} analysis={analysis} now={now} onFestival={onFestival} />
      <p className="mt-3 text-xs text-stone-500">Keep cottages fed, give homes gardens and fountains, find work for idle hands, and keep wood in store for winter.</p>
    </aside>
  );
}

/** The school's courses: one at a time, each training residents in a trade. */
function SchoolCard({ state, now, onCourse, onCancel }: { state: GameState; now: number; onCourse: (t: Trade) => void; onCancel: () => void }) {
  const c = state.school?.course;
  const seats = courseSeats(state);
  return (
    <div className="mt-3 rounded-xl bg-sky-500/10 p-3 text-sm">
      <div className="flex items-center justify-between">
        <span className="text-sky-100"><Rich>🎓 Courses</Rich></span>
        <span className="text-xs text-stone-400">{seats} residents a course · {Math.round(COURSE_MS / 60_000)} min</span>
      </div>
      {c && (
        <div className="mt-2">
          <div className="flex justify-between text-xs"><span><Rich>{TRADES[c.trade].icon}</Rich> {TRADES[c.trade].name}: {c.seats} learning</span><span className="tabular-nums">{fmtTime((c.endsAt - now) / 1000)}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/40">
            <div className="h-full bg-sky-300" style={{ width: `${Math.min(100, ((now - c.startedAt) / (c.endsAt - c.startedAt)) * 100)}%` }} />
          </div>
          <button onClick={onCancel} className="mt-1 text-xs text-stone-400 underline hover:text-stone-200">Stop the course (half the cost back)</button>
        </div>
      )}
      <ul className="mt-2 space-y-1">
        {TRADE_ORDER.map((t) => {
          const jobs = tradeJobs(state, t), skilled = state.school?.skilled[t] ?? 0;
          const err = courseBlocker(state, t);
          return (
            <li key={t} className="flex items-center justify-between gap-2">
              <span className="text-stone-200"><Rich>{TRADES[t].icon}</Rich> {TRADES[t].name} <span className="text-xs tabular-nums text-stone-400">{skilled}/{jobs}</span></span>
              <button disabled={!!err || !canAfford(state.resources, COURSE_COST)} title={err ?? undefined} onClick={() => onCourse(t)}
                className="rounded-lg btn-main px-2 py-0.5 text-xs font-semibold">Teach</button>
            </li>
          );
        })}
      </ul>
      <div className="mt-2 flex items-center gap-2 text-xs text-stone-400">Each course costs <Cost cost={COURSE_COST} have={state.resources} /></div>
      <p className="mt-1 text-xs text-stone-500">A crew whose every job is held by skilled residents works {Math.round(SKILL_BONUS * 100)}% faster.</p>
    </div>
  );
}
/** Found a daughter town (legacy.ts): the old town is left behind, so offer its save file first. */
export function DaughterTownDialog({ state, onFound, onDownload, onCancel }: {
  state: GameState; onFound: (name: string, land: LandId, heirloom?: HeirloomId) => void; onDownload: () => void; onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const choices = heirloomChoices(state);
  const [heirloom, setHeirloom] = useState<HeirloomId | undefined>(choices[0]);
  const [saved, setSaved] = useState(false);
  const [land, setLand] = useState<LandId>(() => homeLand(state));
  const nameErr = name.trim() ? nameProblem(name) : "Name the new town";
  const gen = (state.legacy?.generation ?? 0) + 1;
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
      <div className="max-h-full w-full max-w-md overflow-y-auto frame p-4 text-stone-200 shadow-2xl">
        <h2 className="font-display text-2xl text-emerald-100"><Rich>🌱 Found a daughter town</Rich></h2>
        <p className="mt-1 text-sm text-stone-300">{state.name ?? "Edenbridge"} has reached the top. Send settlers to start again on new land, richer for what this town learned.</p>
        <ul className="mt-2 space-y-0.5 text-xs text-stone-300">
          <li><Rich>✅ Keeps: honours, reputation and difficulty</Rich></li>
          <li><Rich>✨ Gains: +</Rich>{Math.round(Math.min(LEGACY_CAP, LEGACY_OUTPUT * gen) * 100)}% output from every workplace, for good, and {(LEGACY_COINS * gen).toLocaleString("en")} extra coins</li>
          <li className="text-rose-200"><Rich>⚠️ Leaves behind: every building and all the goods in </Rich>{state.name ?? "this town"}</li>
        </ul>
        <button onClick={() => { onDownload(); setSaved(true); }} className="mt-3 w-full rounded-xl btn-plain py-2 text-sm"><Rich>{saved ? "✅ Saved — download again" : "💾 Keep a save file of this town"}</Rich></button>
        <h3 className="mt-3 text-sm sect">Its land</h3>
        <LandPicker land={land} onPick={setLand} known={loreOf(state)} />
        {choices.length > 0 && (
          <>
            <h3 className="mt-3 text-sm sect">An heirloom to carry</h3>
            <p className="text-[11px] text-stone-400">The settlers can take one thing from the old town. It stays with the family for good.{heirloomsOf(state).length ? ` Already carried: ${heirloomsOf(state).map((h) => HEIRLOOMS[h].icon).join(" ")}` : ""}</p>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              {choices.map((h) => (
                <button key={h} onClick={() => setHeirloom(h)} aria-pressed={heirloom === h}
                  className={`rounded-lg p-2 text-left text-xs ${heirloom === h ? "bg-emerald-400/20 ring-1 ring-emerald-300" : "tile hover:bg-veil/10"}`}>
                  <div className="font-semibold text-stone-100"><Rich>{HEIRLOOMS[h].icon}</Rich> {HEIRLOOMS[h].name}</div>
                  <div className="text-emerald-300">{HEIRLOOMS[h].perkText}</div>
                </button>
              ))}
            </div>
          </>
        )}
        <h3 className="mt-3 text-sm sect">The new town&apos;s name</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_MAX} placeholder="Newbridge"
          className="mt-1 w-full rounded-xl bg-veil/10 px-3 py-2 text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-emerald-300/60" />
        {name.trim() && nameErr && <p className="mt-1 text-[11px] text-rose-300">{nameErr}</p>}
        <div className="mt-4 flex gap-2">
          <button onClick={onCancel} className="flex-1 rounded-xl btn-plain py-2 text-stone-100">Not yet</button>
          <button disabled={!!nameErr} onClick={() => { if (confirm(`Leave ${state.name ?? "this town"} and found ${name.trim()}? This cannot be undone.`)) onFound(name, land, heirloom); }}
            className="flex-1 rounded-xl btn-main py-2 font-semibold disabled:opacity-50">Found it</button>
        </div>
      </div>
    </div>
  );
}

/** The household living in a home (families.ts): names, ages, what each does, and what the home wants next. */
function FamilyView({ state, analysis, building, now }: { state: GameState; analysis: Analysis; building: Building; now: number }) {
  const fam = householdOf(state, building, now);
  const wants = homeWants(state, analysis, building, now);
  const stageIcon = { child: "🧒", worker: "🧑", elder: "🧓" } as const;
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-stone-100"><Rich>👪 The </Rich>{fam.surname}s</span>
        <span className="text-[11px] text-stone-400">{fam.members.length + fam.lodgers} living here</span>
      </div>
      <ul className="mt-1.5 space-y-0.5 text-xs">
        {fam.members.map((m, j) => (
          <li key={j} className="flex justify-between gap-2">
            <span className="text-stone-200"><Rich>{stageIcon[m.stage]}</Rich> {m.name}, {m.age}</span>
            <span className="text-right text-stone-400">{memberRole(state, building, m, j)}</span>
          </li>
        ))}
      </ul>
      {fam.lodgers > 0 && <p className="mt-1 text-[11px] text-stone-400">…and {fam.lodgers} lodger{fam.lodgers === 1 ? "" : "s"}.</p>}
      {petsAt(state, building.id).map((p, i) => <p key={i} className="mt-1 text-xs text-stone-200"><Rich>{BREEDS[p.breed].cat ? "🐈" : "🐕"}</Rich> {p.name}, the {BREEDS[p.breed].name}</p>)}
      <HealthLine state={state} building={building} />
      <p className="mt-2 text-xs"><span className="text-stone-400">Wants next:</span> <span className={wants.startsWith("Nothing") ? "text-emerald-300" : "text-amber-200"}>{wants}</span></p>
    </div>
  );
}

/** Walls and gates (walls.ts): how much of the town the ring closes off, and the gate on a road tile. */
function WallView({ state, building, onGate, onStrengthen }: { state: GameState; building: Building; onGate?: () => void; onStrengthen: () => void }) {
  const plan = strengthenPlan(state), weak = plan && strengthenBlocker(state);
  const w = wallReport(state);
  const th = state.buildings.find((b) => b.type === "townhall")?.level ?? 1;
  const isRoad = building.type === "road";
  if (isRoad && th < WALLS_FROM && !building.gate) return null;
  const why = isRoad ? gateBlocker(state, building.id) : null;
  return (
    <div className="mt-3 rounded-xl tile p-3 text-sm">
      <div className="flex items-baseline justify-between">
        <span className="font-semibold text-stone-100"><Rich>🧱 The town wall</Rich></span>
        <span className="text-[11px] text-stone-400">{w.walls} wall{w.walls === 1 ? "" : "s"} · {w.gates} gate{w.gates === 1 ? "" : "s"}</span>
      </div>
      <p className="mt-1 text-xs text-stone-300">
        {w.total === 0 ? "No one lives in the town yet."
          : w.inside === 0 ? "The ring is open: bandits can reach every home. Close it all the way round, with gates on the roads that cross it."
          : <>{w.inside} of {w.total} people live inside ({Math.round(w.share * 100)}%): <b className="text-emerald-300">+{wallDefence(state)} defence</b>, and they lose {Math.round(shelterOf(state) * 100)}% less to a band that breaks in.{w.outside.length ? ` ${w.outside.length} home${w.outside.length === 1 ? " is" : "s are"} still outside.` : ""}</>}
      </p>
      {plan && (
        <button disabled={!!weak} title={weak ?? undefined} onClick={onStrengthen}
          className="mt-2 flex w-full flex-wrap items-center justify-center gap-x-1 rounded-lg btn-gold py-1.5 text-xs text-amber-100 disabled:cursor-not-allowed disabled:opacity-50">
          {weak && weak !== "Not enough resources" ? weak : <>{GRADES[plan.grade].name} on {plan.n < plan.of ? `${plan.n} of ${plan.of}` : plan.n} piece{plan.n === 1 ? "" : "s"}: <Cost cost={plan.cost} have={state.resources} size={15} /></>}
        </button>
      )}
      {isRoad && onGate && (
        <button disabled={!!why} title={why ?? undefined} onClick={onGate}
          className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg bg-stone-200/15 py-1.5 text-xs text-stone-100 hover:bg-stone-200/25 disabled:text-stone-500">
          {building.gate ? "Take the gate down" : <><Rich>🚪 Hang a gate here: </Rich><Cost cost={GATE_COST} have={state.resources} /></>}
        </button>
      )}
    </div>
  );
}

/** A home's street health (health.ts): crowding, and a well and a drain within reach. */
function HealthLine({ state, building }: { state: GameState; building: Building }) {
  const h = homeHealth(state, building);
  const word = healthWord(h.risk);
  const tick = (ok: boolean, what: string) => <span className={ok ? "text-emerald-300" : "text-rose-300"}>{ok ? "✓" : "✗"} {what}</span>;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs">
      <span className="text-stone-400">Street health:</span>
      <b className={word === "Good" ? "text-emerald-300" : word === "Fair" ? "text-amber-200" : "text-rose-300"}>{word}</b>
      <span className="text-stone-400">{h.crowd} home{h.crowd === 1 ? "" : "s"} close by{h.crowd < CROWD_FROM ? " (not crowded)" : ""}</span>
      {tick(h.well, "well")}{tick(h.drain, "drain")}
    </p>
  );
}
