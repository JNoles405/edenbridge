// A player that tries everything, sensible or not: every command the server
// takes, in towns that are robbed, burned, flooded and left alone for days.
// After each step it checks what must always be true of a town, so a state
// nobody can get out of is found here and not by a player. Pure: no clock.

import {
  ANIMALS, LANDS, DIFFICULTY, siteMarks, BUILDINGS, CENTER, COLONY_TRADES, DELVE_LEADS, RIVERS, MARVELS, journeyAsks, ENGINES, EXPEDITIONS, FEST, FOLK, HEROES, HOLDING_SITES, HUNT_PLANS, LAWS, MAP_SIZE, MERCHANT_GOODS, OUTPOSTS, PARTS, PASTIMES, PLAYS, PREPS,
  RESOURCES, SCOPES, SEATS, SIEGE_PREPS, SKILLS, STOCK, TACTICS, TECHS, TOOLS, TRADES, TROOPS, VALE_TAXES,
  HOLDINGS, bountyBack, perksToPick, perkOffers, STEWARD_PERK_IDS, KITS, buyLand, CHALLENGES, HUES, FLAGS, STEPS, answerAsk, answerDilemma, answerVale, checkPlacement, layLane, settleStrike, MARKETS, PORTS, SPECS, FORMS, DESIGN_SIDE, neighbourTowns, campsAt, LOST_PLACES, buyablePlots, wetPlots, holdingSpot, WORK_TYPES, isHome,
  clockOfTown, dayBoard, workBoard, writeFitted, dayOf, growMaze, mazeOfDay, DOING_IDS, firstTown, BAND_PARTS, bandBlocker, bandOf, tryOuts, caseNow, courtOpen, nightIndex, skyBlocker, skyClear, skyOf, diceBlocker, lastBid, RARITY_IDS, saleOf, UNDER_KIND_IDS, cellBlocker, stairTargets, underOf, athletes, bestTeam, gamesNow, EVENT_IDS, FURNITURE_IDS, hallOf, hallGuest, firstPlace, spare, CROP_LIST, ripeFields, LANTERN_GOODS, lanternTime, lanternStock, GLASS_ORDER, treasureOf, LOANS, NESTS, waitsOf, walkAskOf, walkAsksLeft, advance, advise, analyze, assignWorkers, footprint, inbox, insideOf, isWay, jobsAt, jobsReady, migrate, awaitsJudging, mysteryStep, needsChain, takers, ALL_POTS, DISHES, LARDER, kitchenNews, apprenticeNews, showNews, capsuleNews, KEEPSAKE_IDS, rideBlocker, SPY_IDS, feastBlocker, snowCalls, CROP_IDS, hopefuls, openTrades, BENTS, netRates, newGame, newScenarioTown, onlyOne,
  type BuildingType, type GameState, type Result,
} from "@/game";
import { COMMANDS } from "@/server/commands";
import { extendRoad, findSpot } from "./bot";

export const FUZZ_T0 = 1_760_000_000_000;
const MIN = 60_000, HOUR = 60 * MIN;

/** mulberry32: a run is the same every time for the same seed. */
function dice(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** So that anything which changes the town it was given, and not a copy, fails at once. */
function freeze<T>(o: T): T {
  if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); for (const v of Object.values(o)) freeze(v); }
  return o;
}

/** Everything wrong with a town, in words. */
export function faults(s: GameState): string[] {
  const out: string[] = [];
  const walk = (v: unknown, path: string) => {
    if (typeof v === "number") { if (!Number.isFinite(v)) out.push(`${path} is ${v}`); }
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${path}.${k.replace(/^\d+$/, "#")}`);
  };
  walk(s, "s");
  for (const r of RESOURCES) if (s.resources[r] < -1e-6) out.push(`less than no ${r}`);
  if (s.contentment !== undefined && (s.contentment < 0 || s.contentment > 100)) out.push("mood out of bounds");
  if ((s.sick ?? 0) < 0 || (s.reputation ?? 0) < 0 || (s.keystones ?? 0) < 0 || (s.settlers ?? 0) < 0) out.push("a count below zero");
  const ids = new Set<number>(), tiles = new Map<number, BuildingType>(), t = s.time;
  for (const b of s.buildings) {
    if (ids.has(b.id)) out.push("two buildings with one id");
    ids.add(b.id);
    if (b.id >= s.nextId) out.push("the next id is taken");
    if (b.type !== "wall" && b.level > BUILDINGS[b.type].maxLevel) out.push(`${b.type} above its top level`);
    if (b.level < 1 && !b.construction) out.push(`${b.type} at level ${b.level} that nobody is building`);
    if (b.workers !== undefined && (!Number.isInteger(b.workers) || b.workers < 0 || b.workers > jobsAt(b.type, b.level))) out.push(`${b.type} has ${b.workers} workers for ${jobsAt(b.type, b.level)} jobs`);
    if (b.construction && b.construction.endsAt <= t) out.push(`${b.type} never finished`);
    if (b.fire && b.fire.endsAt <= t) out.push(`${b.type} burns for ever`);
    if (b.flood && b.flood.endsAt <= t) out.push(`${b.type} is flooded for ever`);
    for (const [x, y] of footprint(b)) {
      const i = y * MAP_SIZE + x;
      if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE) out.push(`${b.type} is off the map`);
      if (tiles.has(i)) out.push(`${b.type} stands on ${tiles.get(i)}`);
      tiles.set(i, b.type);
    }
  }
  for (const [name, n] of Object.entries(s.army ?? {})) if (typeof n === "number" && n < 0) out.push(`army ${name} below zero`);
  if (s.raid && s.raid.at <= t) out.push("a raid that never comes");
  if (s.visitor && s.visitor.leavesAt <= t) out.push("a visitor who never leaves");
  if (s.dilemma && s.dilemma.until <= t) out.push("a choice that never lapses");
  if (s.ground && s.ground.until <= t) out.push("labourers who never finish");
  return out;
}

/** Things a player must always be able to do or see. */
export function stuck(s: GameState): string[] {
  const out: string[] = [], a = analyze(s), t = s.time;
  // A dozen of them each time, not the same ones.
  const crewed = s.buildings.filter((b) => b.workers), from = Math.floor(t / MIN) % Math.max(1, crewed.length);
  for (const b of [...crewed.slice(from), ...crewed.slice(0, from)].slice(0, 6)) {
    for (const n of [b.workers! - 1, 0]) { const r = assignWorkers(s, b.id, n, t); if (!r.ok) out.push(`cannot take workers off a ${b.type}: ${r.error}`); }
  }
  // Whoever is asking for something can be answered, by a town with enough of everything.
  const rich = { ...s, resources: Object.fromEntries(RESOURCES.map((k) => [k, 1e7])) as GameState["resources"] };
  for (const b of s.buildings) if (b.strike) { const g = settleStrike(rich, b.id, t); if (!g.ok) out.push(`a strike nobody can settle: ${g.error}`); }
  const any = (what: string, f: (i: number) => Result) => { const g = [0, 1, 2, 3].map(f); if (!g.some((x) => x.ok)) out.push(`${what} that nobody can answer: ${g.map((x) => (x.ok ? "" : x.error)).join(" / ")}`); };
  if (s.dilemma) any("a choice", (i) => answerDilemma(rich, i, t));
  if (s.weds?.ask && t < s.weds.ask.until) any("an invitation", (i) => answerAsk(rich, i, t));
  if (s.vale?.ask && t < s.vale.ask.until) any("a message from the settlement", (i) => answerVale(rich, i, t));
  const m = s.mystery;
  if (m && !m.over) { const step = mysteryStep(s, m); if (step.do === "name" && step.who === null && onlyOne(m) === null && (m.partner === undefined || m.caught?.length)) out.push("a mystery nobody can solve"); }
  inbox(s, a, advise(s, a, netRates(s, a)), t);
  jobsReady(s, a);
  for (const b of s.buildings.filter((x) => !isWay(x.type)).slice(0, 12)) insideOf(s, a, b, t);
  const saved = migrate(JSON.parse(JSON.stringify(s)) as GameState);
  if (JSON.stringify(saved) !== JSON.stringify(s)) out.push("changes when it is saved and opened");
  return out;
}

/** A town of a high level with one of everything it can stand, built in a moment. */
export function grown(seed: number, level: number, start: GameState): GameState {
  let s = structuredClone(start);
  const r = dice(seed ^ 0x5eed), hall = () => s.buildings.find((b) => b.type === "townhall")!;
  hall().level = level;
  const types = (Object.keys(BUILDINGS) as BuildingType[]).filter((t) => !isWay(t) && t !== "townhall" && t !== "wall" && BUILDINGS[t].unlockAt <= level && !["fence", "levee"].includes(t));
  const list = [...Array(10).fill("house"), ...types.map((t) => [r(), t] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])] as BuildingType[];
  // Room for all of it.
  for (const k of RESOURCES) s.resources[k] = 1e6;
  for (let i = 0; i < 24; i++) { const p = buyablePlots(s), got = p.length ? buyLand(s, p[Math.floor(r() * p.length)], s.time) : null; if (got?.ok) s = structuredClone(got.state); }
  for (const t of list) {
    for (const k of RESOURCES) s.resources[k] = 1e6;
    let at = findSpot(s, t);
    for (let i = 0; i < 5 && !at; i++) { s = structuredClone(extendRoad(s, s.time)); for (const b of s.buildings) if (b.construction && b.type === "road") { b.level = 1; delete b.construction; } at = findSpot(s, t); }
    // By the water, or wherever there is room, with a lane of its own to the Town Hall.
    for (let i = 0; i < 400 && !at; i++) { const x = Math.floor(r() * MAP_SIZE), y = Math.floor(r() * MAP_SIZE); if (!checkPlacement(s, t, x, y)) at = { x, y }; }
    const got = at && COMMANDS.place.run(s, [t, at.x, at.y] as never[], s.time);
    if (!got || !got.ok) continue;
    s = structuredClone(got.state);
    const b = s.buildings.at(-1)!;
    b.level = 1 + Math.floor(r() * Math.min(level, BUILDINGS[t].maxLevel));
    delete b.construction;
    if (!analyze(s).reports.get(b.id)?.connected) { const lane = layLane(s, b.id, s.time); if (lane.ok) s = structuredClone(lane.state); }
    if (BUILDINGS[t].workers) s.buildings.find((x) => x.id === b.id)!.workers = Math.min(analyze(s).idle, jobsAt(t, b.level));
  }
  const room = analyze(s).storage;
  for (const k of RESOURCES) s.resources[k] = room;
  return s;
}

/** What a player who reads the notices would do next about a mystery, a pet or a fire. */
function asked(s: GameState, r: () => number): [string, unknown[]] | null {
  if (r() < 0.5 && bountyBack(s, s.time)) return ["hearBounty", []];
  if (r() < 0.3 && s.wager && !s.wager.read && s.wager.state !== "on" && s.wager.state !== "refused") return ["answerWager", [r() < 0.8]];
  if (r() < 0.3 && perksToPick(s)) return ["pickPerk", [perkOffers(s)[0]]];
  const m = s.mystery, p = s.pets, dug = p?.kept.findIndex((k) => k.find !== undefined) ?? -1, burning = needsChain(s, s.time);
  if (burning) return ["fightFire", [burning.id, r() < 0.5 ? 100 : Math.floor(r() * 100)]];
  if (dug >= 0) return ["takeFind", [dug]];
  if (p?.stray) return p.stray.fed ? ["adoptStray", [takers(s)[0]?.id ?? 0, "Moss"]] : ["feedStray", []];
  if (r() < 0.1 && courtOpen(s, analyze(s).townhallLevel) && caseNow(s, s.time)) return r() < 0.6 ? ["lookInto", [Math.floor(r() * 5)]] : ["ruleCase", [["a", "b", "both"][Math.floor(r() * 3)]]];
  if (r() < 0.05 && !bandBlocker(s)) {
    const t = tryOuts(s, s.time), w = t[Math.floor(r() * t.length)];
    return w && r() < 0.6 ? (bandOf(s).owned.includes(w.part) ? ["takeOn", [w.key]] : ["buyInstrument", [w.part]]) : ["giveConcert", [Math.floor(r() * 6), BAND_PARTS.map(() => Math.floor(r() * 256))]];
  }
  if (r() < 0.6 && !skyBlocker(s) && skyClear(s, s.time)) {
    const sky = skyOf(s, nightIndex(s.time)), n = Math.floor(r() * 4), l = sky.figures[n].lines.flatMap(([a, b]) => [a, b].map((i) => sky.stars.findIndex((o) => o.of?.[0] === n && o.of[1] === i)));
    return ["chartStars", [sky.figures[n].id, r() < 0.8 ? l : l.slice(2)]];
  }
  if (r() < 0.25 && !diceBlocker(s, s.time)) {
    const g = s.dice?.live;
    if (!g || g.over) return ["sitDice", []];
    if (g.end) return ["shakeDice", []];
    return g.said.length && r() < 0.4 ? ["callDice", []] : ["bidDice", [(lastBid(g)?.count ?? 0) + 1, 1 + Math.floor(r() * 6)]];
  }
  if (r() < 0.05 && !feastBlocker(s, s.time)) return ["answerFeast", [Math.floor(r() * 2)]];
  if (r() < 0.02) return r() < 0.8 ? ["playTour", [Math.floor(r() * 140)]] : ["claimTour", []];
  if (r() < 0.4 && snowCalls(s, s.time)) return ["playPastime", ["snow", Math.floor(r() * 120)]];
  if (r() < 0.4 && !rideBlocker(s, s.time)) return ["rideBalloon", [SPY_IDS.filter(() => r() < 0.6)]];
  if (r() < 0.3 && ripeFields(s, s.time).length) return ["bringIn", [r() < 0.5 ? 0 : ripeFields(s, s.time)[0].id]];
  if (r() < 0.05) {
    const u = saleOf(s, s.time);
    if (u.own.length && r() < 0.3) return ["standRarity", [u.own[Math.floor(r() * u.own.length)]]];
    return u.live && r() < 0.15 ? ["leaveSale", []] : ["bidSale", [u.live?.lot ?? Math.floor(r() * 3), r() < 0.3]];
  }
  if (r() < 0.05) {
    const c = Math.floor(r() * 24), up = stairTargets(s)[0], u = underOf(s);
    if (u.dig && u.dig.until <= s.time) return ["breakThrough", []];
    if (r() < 0.5 && !cellBlocker(s, c, 8)) return ["digUnder", [c]];
    if (u.dug[c] && r() < 0.5) return ["fitUnder", [c, UNDER_KIND_IDS[Math.floor(r() * 4)], up?.id ?? 0]];
    if (r() < 0.4) return r() < 0.3 ? ["pickBeds", []] : ["stockLarder", [r() < 0.5 ? "bread" : "fish", Math.floor(r() * 300) - 100]];
  }
  if (r() < 0.05) {
    const l = athletes(s, s.time);
    if (l.length > 5) return gamesNow(s, s.time).open && r() < 0.2 ? ["holdGames", [bestTeam(s, s.time), [null, 60, null]]] : ["practise", [l[Math.floor(r() * l.length)].key, EVENT_IDS[Math.floor(r() * 3)]]];
  }
  if (r() < 0.05) {
    const h = hallOf(s), id = FURNITURE_IDS.find((x) => spare(h, x) > 0), at = id && firstPlace(h, id);
    if (hallGuest(s, analyze(s).townhallLevel, s.time) && r() < 0.3) return ["showRound", []];
    return at && r() < 0.5 ? ["arrangeHall", [[...h.out, at]]] : r() < 0.3 ? ["arrangeHall", [h.out.slice(1)]] : ["buyPiece", [FURNITURE_IDS[Math.floor(r() * FURNITURE_IDS.length)]]];
  }
  if (r() < 0.05) { const f = s.buildings.find((b) => b.type === "farm" && b.level >= 1); if (f) return f.field && r() < 0.5 ? ["guardField", [f.id, r() < 0.5 ? "dog" : "scarecrow"]] : ["plantField", [f.id, Array.from({ length: 1 + Math.floor(r() * 3) }, () => CROP_LIST[Math.floor(r() * 4)]), r() < 0.4]]; }
  const errand = walkAskOf(s), wish = s.wishes?.held[0];
  if (r() < 0.04) { const e = lanternTime(s, s.time), g = lanternStock(s).sort(() => r() - 0.5).slice(0, 3); if (e.open && g.length === 3) return ["holdLanterns", [e.night, g, Array.from({ length: 12 }, () => Math.floor(r() * 6))]]; }
  if (wish && r() < 0.05) return [r() < 0.8 ? "keepWish" : "dropWish", [wish.key]];
  if (!wish && r() < 0.05) return ["promiseWish", [r() < 0.5 ? -1 : s.buildings[Math.floor(r() * s.buildings.length)].id, Math.floor(r() * 3)]];
  if (errand && r() < 0.3) return r() < 0.15 ? ["dropWalk", []] : ["finishWalk", [errand.kind === "lost" ? errand.y * MAP_SIZE + errand.x : errand.kind === "word" ? errand.to : 0]];
  if (r() < 0.03) {
    const g = GLASS_ORDER[Math.floor(r() * 3)], all = waitsOf(s, s.time), w = all[Math.floor(r() * all.length)], k = r();
    if (k < 0.15) return ["blowHorn", []];
    if (k < 0.3) return ["ringBell", []];
    if (s.met && k < 0.36) return ["meetThing", [DOING_IDS[Math.floor(r() * DOING_IDS.length)]]];
    return w?.tech ? ["hurryStudy", [w.tech, g]] : ["hurryBuilding", [w?.building ?? s.buildings[0].id, g]];
  }
  if (!errand && r() < 0.1 && walkAsksLeft(s, s.time) > 0) { const at = s.buildings[Math.floor(r() * s.buildings.length)]; return ["answerWalker", [r() < 0.5 ? -1 : at.id, Math.floor(r() * 3), r() < 0.8]]; }
  const boat = r() < 0.5 ? journeyAsks(s, s.time) : null;
  if (boat) return boat === "choice" ? ["chooseJourney", [Math.floor(r() * 3)]] : boat === "end" ? ["searchEnd", []] : boat === "home" ? ["welcomeBoat", []] : ["headHome", [s.upriver!.run!.offer![0] ?? null]];
  const chest = capsuleNews(s, s.time);
  if (chest && r() < 0.4) return chest === "dig" ? ["openCapsule", []] : ["buryCapsule", ["Hello", KEEPSAKE_IDS[Math.floor(r() * 3)]]];
  const show = showNews(s, analyze(s), s.time);
  if (show && r() < 0.6) return show.stage === "enter" ? ["enterShow", [CROP_IDS[Math.floor(r() * 3)]]] : show.stage === "tend" ? ["tendShow", [Math.floor(r() * 3)]] : ["seeShow", []];
  const pupil = apprenticeNews(s, analyze(s), s.time);
  if (pupil && r() < 0.5) { const c = hopefuls(s, s.time)[0], t = openTrades(s, analyze(s)); return pupil.stage === "start" ? ["takeApprentice", [c.home, c.i, t[Math.floor(r() * t.length)]]] : pupil.stage === "lesson" ? ["takeLesson", [BENTS[Math.floor(r() * 3)]]] : ["showMasterpiece", []]; }
  if (r() < 0.3 && kitchenNews(s, analyze(s), s.time)) { const book = s.kitchen?.book ?? []; return book.length && r() < 0.5 ? ["serveDish", [book[Math.floor(r() * book.length)]]] : ["cook", [ALL_POTS[Math.floor(r() * ALL_POTS.length)]]]; }
  if (m && awaitsJudging(m)) return ["judge", [r() < 0.5]];
  if (!m || m.over) return null;
  const step = mysteryStep(s, m);
  return step.do === "search" ? ["searchRoom", [step.building.id]] : step.do === "ask" ? ["askPerson", [step.who]] : ["nameThief", [r() < 0.8 ? step.who ?? m.partner ?? m.thief : Math.floor(r() * 5)]];
}

export interface Find { seed: number; step: number; after: string; fault: string }
export interface FuzzReport { finds: Find[]; ok: Record<string, number>; tried: Record<string, number>; errors: Record<string, Record<string, number>>; end: GameState }

const keys = (o: object) => Object.keys(o);
const SCENES = ["siege", "drowned", "hunger", "fire", "plague", "rival"] as const;

export function fuzz(seed: number, steps: number, stopAt = 5): FuzzReport {
  const r = dice(seed), pick = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)], int = (n: number) => Math.floor(r() * n);
  let s = seed % 4 === 3 ? newScenarioTown(pick(SCENES), FUZZ_T0) : newGame(seed, FUZZ_T0, { island: pick(["river", "coast", "highlands", "shore", "dale", "deepwood", "fen"]) as never, difficulty: pick(["easy", "normal", "hard"]) as never });
  if (seed % 8 === 3) delete s.challenge; // half of them as towns of their own
  if (seed % 3 && !s.challenge) s = grown(seed, 4 + (seed % 7), s);
  if (seed % 4 === 1) s = firstTown(s);
  const report: FuzzReport = { finds: [], ok: {}, tried: {}, errors: {}, end: s }, seen = new Set<string>();
  const note = (step: number, after: string, list: string[]) => { for (const fault of list) if (!seen.has(fault)) { seen.add(fault); report.finds.push({ seed, step, after, fault }); } };

  const arg = (name: string, kind: string, i: number): unknown => {
    switch (kind) {
      case "thing": return pick(DOING_IDS);
      case "ids": return Array.from({ length: 1 + int(4) }, () => pick(s.buildings).id);
      case "glass": return GLASS_ORDER[Math.floor(r() * 3)];
      case "building": return pick(keys(BUILDINGS));
      case "kind": return r() < 0.3 ? null : pick(keys(BUILDINGS));
      case "int": {
        const b = pick(s.buildings), roll = r();
        const from: Record<string, () => number[]> = {
          buildBridge: () => neighbourTowns(s.seed).map((n) => n.id), signAlliance: () => neighbourTowns(s.seed).map((n) => n.id), declareRivalry: () => neighbourTowns(s.seed).map((n) => n.id), holdContest: () => neighbourTowns(s.seed).map((n) => n.id),
          makePeace: () => neighbourTowns(s.seed).map((n) => n.id), setRoute: () => neighbourTowns(s.seed).map((n) => n.id), fulfilQuest: () => neighbourTowns(s.seed).map((n) => n.id), askTown: () => neighbourTowns(s.seed).map((n) => n.id),
          attackCamp: () => campsAt(s, s.time).map((c) => c.id), marchOnCamp: () => campsAt(s, s.time).map((c) => c.id), marchOnPlace: () => LOST_PLACES.map((p) => p.id), explorePlace: () => LOST_PLACES.map((p) => p.id),
          sendCaravan: () => MARKETS.map((m) => m.id), escortCaravan: () => MARKETS.map((m) => m.id), sendBoat: () => (s.fleet ?? []).map((f) => f.id), buyLand: () => buyablePlots(s), drainMarsh: () => wetPlots(s),
          giveToWork: () => s.buildings.filter((x) => (WORK_TYPES as readonly string[]).includes(x.type)).map((x) => x.id), specialise: () => s.buildings.filter((x) => SPECS[x.type]).map((x) => x.id), setForm: () => s.buildings.filter((x) => FORMS[x.type]).map((x) => x.id),
          searchRuin: () => siteMarks(s).filter((k) => k.kind === "ruin").map((k) => k.plot),
          settleStrike: () => s.buildings.filter((x) => x.strike).map((x) => x.id), dressUp: () => s.buildings.filter((x) => isHome(x.type)).map((x) => x.id),
        };
        if (i === 0 && from[name] && roll < 0.95) { const l = from[name](); if (l.length) return pick(l); }
        if (name === "dig") { const m = treasureOf(s).map; if (m && roll < 0.8) return (i ? m.y : m.x) + (roll < 0.4 ? 0 : int(4)); return CENTER - 14 + int(32); }
        if (name === "sendBoat" && i === 1) return pick(PORTS).id;
        if (i > 0 && (name.startsWith("march") || name === "guardVale")) return int(8);
        if (/Hold|Site|holding/i.test(name) && s.colony) { const h = (s.colony as unknown as { buildings?: { id: number }[] }).buildings; if (i === 0 && h?.length) return pick(h).id; return int(24); }
        if (name === "place" || name === "planAt" || name === "stampDesign" || name === "shapeLand" || (name === "move" && i > 0)) return CENTER - 14 + int(32);
        if (i === 0 && ["upgrade", "demolish", "move", "assignWorkers", "settleStrike", "layLane", "rubOut", "dressUp", "setForm", "pave", "toggleGate", "specialise", "setPace", "setShift", "upgradeWithKeystone", "searchRoom", "setRoute"].includes(name) && roll < 0.95) {
          const good = s.buildings.filter((x) => (isWay(x.type) ? ["demolish", "pave", "toggleGate"].includes(name) : true));
          return good.length ? pick(good).id : b.id;
        }
        return roll < 0.75 ? int(6) : roll < 0.9 ? int(60) : roll < 0.96 ? -int(4) : int(100_000);
      }
      case "player": return pick(BAND_PARTS);
      case "plan": return BAND_PARTS.map(() => Math.floor(r() * 256));
      case "lines": return Array.from({ length: Math.floor(r() * 9) }, () => Math.floor(r() * 150));
      case "verdict": return pick(["a", "b", "both"]);
      case "bool": return r() < 0.5;
      case "rarity": return pick(RARITY_IDS);
      case "cellar": return r() < 0.2 ? null : pick(UNDER_KIND_IDS);
      case "food": return r() < 0.5 ? "bread" : "fish";
      case "athlete": { const l = athletes(s, s.time); return l.length ? pick(l).key : "1.0.0"; }
      case "event": return pick(EVENT_IDS);
      case "team": return bestTeam(s, s.time);
      case "marks": return EVENT_IDS.map(() => (r() < 0.3 ? null : int(101)));
      case "piece": return pick(FURNITURE_IDS);
      case "layout": return hallOf(s).out.map((p) => (r() < 0.3 ? { id: p.id, at: [int(6), int(6)], ...(r() < 0.5 ? { turn: true } : {}) } : p));
      case "sowing": return Array.from({ length: 1 + int(3) }, () => pick(CROP_LIST));
      case "watcher": return pick(["scarecrow", "dog"]);
      case "wares": return Array.from({ length: 3 }, () => pick(LANTERN_GOODS));
      case "prices": return Array.from({ length: 12 }, () => int(6));
      case "name": return name === "answerLetter" ? (i ? pick(["home", "on", "help"]) : s.post?.away[0]?.arc ?? "river") : name === "takeLoan" ? pick(keys(LOANS)) : name === "putAway" ? pick(keys(NESTS)) : name === "setForm" ? pick(["rider", "lily", "ram", "lion", "bench", "arch", "dolphins", "plain"]) : pick(["Ashford", "", "  ", "<b>x</b>"]);
      case "dress": return { roof: pick(keys(HUES)), flag: pick(keys(FLAGS)), hue: pick(keys(HUES)), step: pick(keys(STEPS)) };
      case "design": return { name: "Row", w: Math.min(3, DESIGN_SIDE), h: 3, parts: [["road", 0, 0], ["road", 1, 0], ["flowerbed", 0, 1]] };
      case "fest": return pick(keys(FEST[(["food", "music", "games"] as const)[i]]));
      case "pace": return pick([null, "rush", "careful"]);
      case "path": return pick(["trade", "craft", "faith"]);
      case "councillor": return r() < 0.1 ? null : pick(keys(SKILLS));
      case "spec": return pick(Object.values(SPECS).flatMap((o) => keys(o!)));
      case "good": case "resource": return pick(kind === "good" ? RESOURCES : RESOURCES.filter((x) => x !== "coins"));
      case "weekly": return pick(keys(CHALLENGES));
      case "holding": return pick(["road", ...keys(BUILDINGS).filter((k) => /^v[a-z]+$/.test(k) && BUILDINGS[k as BuildingType].unlockAt === 99)]);
      case "part": return pick(PARTS);
      case "scope": return pick(SCOPES);
      case "crop": return pick(CROP_IDS);
      case "bent": return pick(BENTS);
      case "faction": return pick(["farmers", "guilds", "merchants"]);
      case "crest": return { shape: int(4), field: int(9), second: int(9), division: int(6), charge: int(12), tint: int(9) };
      case "clockwork": return pick(["work", "day"]);
      case "fitted": return r() < 0.4 ? writeFitted(workBoard(Math.min(2, clockOfTown(s).works)).way) : r() < 0.6 ? writeFitted(dayBoard(dayOf(s.time, s)).way) : pick(["", "0:0", "1:2,3:1", "9:9"]);
      case "maze": return r() < 0.4 ? mazeOfDay(dayOf(s.time, s)) : r() < 0.4 && s.maze?.plan ? s.maze.plan : pick([growMaze(int(99)), "", "3.zz"]);
      case "stroll": return pick(["day", "friend", "own"]);
      case "note": return pick(["To whoever digs this up", "", "<b>x</b>"]);
      case "keep": return pick(KEEPSAKE_IDS);
      case "spies": return SPY_IDS.filter(() => r() < 0.5);
      case "pot": return [pick(LARDER), pick(LARDER), pick(LARDER)].slice(0, 2 + int(2));
      case "dish": return pick(keys(DISHES));
      case "troop": return pick(TROOPS);
      case "tactic": return pick(TACTICS);
      case "perk": { const o = perkOffers(s); return o.length && r() < 0.9 ? pick(o) : pick(STEWARD_PERK_IDS); }
      case "kits": return KITS.filter(() => r() < 0.3);
    }
    const maps: Record<string, object> = { land: LANDS, hardness: DIFFICULTY, animal: ANIMALS, craft: COLONY_TRADES, lead: DELVE_LEADS, river: RIVERS, curio: MARVELS, engine: ENGINES, expedition: EXPEDITIONS, folk: FOLK, hero: HEROES, site: HOLDING_SITES, hunt: HUNT_PLANS, law: LAWS, material: MERCHANT_GOODS, outpost: OUTPOSTS, pastime: PASTIMES, play: PLAYS, prep: PREPS, seat: SEATS, siege: SIEGE_PREPS, stock: STOCK, tech: TECHS, tool: TOOLS, trade: TRADES, levy: VALE_TAXES };
    return pick(keys(maps[kind]));
  };

  const names = keys(COMMANDS).filter((n) => n !== "foundDaughterTown" && n !== "foundTown" && n !== "giveUpTown" && n !== "demolish");
  for (let step = 0; step < steps && report.finds.length < stopAt; step++) {
    let after = "";
    try {
      // Now and then the town is rich, or poor, or something is set alight.
      const roll = r();
      if (roll < 0.6) { s = structuredClone(s); const room = analyze(s).storage; for (const k of RESOURCES) s.resources[k] = Math.max(s.resources[k], room); s.resources.coins += 50_000;
        if (r() < 0.3) { s.army = { ...s.army, ready: { spear: 12, bow: 12, horse: 12 } }; s.keystones = 2; s.reputation = 500; s.friendship = Object.fromEntries(neighbourTowns(s.seed).map((n) => [n.id, 8])); }
        after = "given goods"; }
      else if (roll < 0.62) { s = structuredClone(s); for (const k of RESOURCES) s.resources[k] = 0; after = "left with nothing"; }
      else if (roll < 0.65) {
        s = structuredClone(s);
        for (const b of s.buildings) if (!isWay(b.type) && b.level >= 1 && !b.fire && r() < 0.2) b.fire = { since: s.time, endsAt: s.time + 5 * MIN, doused: r() < 0.2 };
        after = "set alight";
      }
      // Everyone who can be is put to work, so that every kind of place is open some of the time.
      let filled = 0;
      if (r() < 0.7) for (const b of [...s.buildings].sort(() => r() - 0.5)) {
        const want = BUILDINGS[b.type].workers && b.level >= 1 ? jobsAt(b.type, b.level) - (b.workers ?? 0) : 0;
        if (want <= 0) continue;
        const idle = analyze(s).idle;
        if (!idle) break;
        const got = assignWorkers(s, b.id, (b.workers ?? 0) + Math.min(idle, want, 3), s.time);
        if (got.ok) s = got.state;
        if (++filled > 8) break;
      }
      freeze(s);
      // A step of building in earnest, so that the town grows.
      const tries: [string, unknown[]][] = [];
      const hall = s.buildings.find((b) => b.type === "townhall")!;
      if (r() < 0.6) tries.push(["upgrade", [hall.id]]);
      for (let i = 0; i < 2; i++) {
        const type = pick(keys(BUILDINGS).filter((k) => BUILDINGS[k as BuildingType].unlockAt <= hall.level)) as BuildingType, at = findSpot(s, type);
        if (at) tries.push(["place", [type, at.x, at.y]]);
      }
      if (s.colony) { const t = pick(keys(HOLDINGS)), at = holdingSpot(s, t as never); if (at) tries.push(["buildHolding", [t, at.x, at.y]]); }
      for (let i = 0; i < 45; i++) { const n = r() < 0.02 ? "demolish" : pick(names); tries.push([n, COMMANDS[n].args.map((k, j) => arg(n, k, j))]); }
      const run = (n: string, args: unknown[]) => {
        after = `${n}(${JSON.stringify(args).slice(1, -1)})`;
        report.tried[n] = (report.tried[n] ?? 0) + 1;
        const got: Result = COMMANDS[n].run(s, args as never[], s.time);
        if (!got.ok) { const e = (report.errors[n] ??= {}); e[got.error] = (e[got.error] ?? 0) + 1; return false; }
        report.ok[n] = (report.ok[n] ?? 0) + 1;
        s = freeze(got.state);
        note(step, after, faults(s));
        return true;
      };
      for (const [n, args] of tries) run(n, args);
      // And half the time, whatever the notices ask for, as far as it goes.
      if (r() < 0.5) for (let i = 0; i < 14; i++) { const n = asked(s, r); if (!n || !run(...n)) break; }
      note(step, after, stuck(s));
      if (r() < 0.15) {
        // Watched or not, the same things must happen to the buildings and the people.
        const span = 5 * HOUR, look = (x: GameState) => JSON.stringify(x.buildings.map((b) => [b.id, b.level, b.workers ?? 0, !!b.fire, !!b.flood])), whole = advance(s, s.time + span);
        let bit = s;
        for (let i = 1; i <= 7; i++) bit = advance(bit, s.time + (span * i) / 7);
        if (look(bit) !== look(whole)) note(step, after, ["a town left alone differs from one that was watched"]);
      }
      const wait = pick([MIN, 7 * MIN, 25 * MIN, HOUR, 3 * HOUR, 9 * HOUR, ...(s.buildings.length < 250 ? [30 * HOUR] : [])]);
      after = `waiting ${wait / MIN} minutes`;
      s = freeze(advance(s, s.time + wait));
      note(step, after, faults(s));
      note(step, after, stuck(s));
    } catch (e) {
      const err = e as Error;
      note(step, after, [`throws: ${err.message} ${(err.stack ?? "").split("\n").slice(1, 3).map((l) => l.trim()).join(" ")}`]);
      break;
    }
  }
  report.end = s;
  return report;
}
