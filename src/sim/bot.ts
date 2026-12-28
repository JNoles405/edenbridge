// A simple player for balance runs: every hour it claims finished goals,
// settles strikes, puts idle residents to work, and builds or upgrades by a
// fixed list of priorities (bread first, then homes, then raw materials, then
// the Town Hall). It plays like a steady, not clever, player, so the numbers
// it reports are what a new player could expect. Pure: no clock, no DOM.

import {
  clockBlocker, clockGoing, clockLeft, clockOfTown, dayBoard, fitClock, workBoard, writeFitted, dayOf, mazeBlocker, mazeLeft, mazeOfDay, parOf, readMaze, walkMaze, LEAST_PLAYERS, bandBlocker, bandOf, buyInstrument, concertLeft, giveConcert, partsIn, takeOn, tryOuts, chartStars, chartsLeft, nightBook, nightIndex, skyBlocker, skyClear, skyOf, bidDice, callDice, decide, diceBlocker, diceLeft, lastBid, shakeDice, sitDice, caseNow, courtOpen, lookInto, partings, ruleCase, truthOf, bidSale, leaveSale, mindAt, saleOf, saleOpen, saleView, UNDER_KIND_IDS, breakThrough, cellBlocker, digPlan, digUnder, fitUnder, hollow, larderFood, larders, LARDER_ROOM, oldRooms, pickBeds, stairTargets, stockLarder, underOf, EVENT_IDS, bestTeam, gamesNow, holdGames, practise, FURNITURE_IDS, FURNITURE, buyPiece, hallGuest, hallOf, showRound, BELLS, plantField, guardField, bringIn, ripeFields, ORDER_VALUE, holdLanterns, lanternBlocker, lanternStock, lanternTime, talkOf, answerLetter, bankOf, lettersHere, loanBlocker, loanOffer, nestBlocker, putAway, takeLoan, takeOut,
  AID_GOODS, GLASS_MS, GLASS_ORDER, aidBlocker, aidOffer, askTown, blowHorn, boostCount, claimDaily, hurryBuilding, hurryStudy, neighbourTowns, ringBell, waitsOf,
  BUILDINGS, CENTER, MAP_SIZE, START_HI, START_LO, plotXY, buyLand, buyablePlots, RESOURCES, advance, startJourney, chooseJourney, searchEnd, headHome, welcomeBoat, journeyAsks, journeyBlocker, journeyChoices, journeyCost, stillThere, RIVER_IDS, analyze, assignWorkers, checkPlacement, claimGoal, playPastime, startDelve, delveGo, delveDo, delveHome, delveChoices, delveBlocker, tripsLeft, climb, TRIPS_A_DAY, claimJob, currentGoal,
  pave, MERCHANT_GOODS, buyMaterials, merchantBlocker, merchantLot, TECHS, fulfilOrder, openStudies, scholarsFree, startResearch, jobsAt, netRates, upgradeCost, place, settleStrike, upgrade, upgradeBlocker,
  COLONY_TOP, chooseSite, holdingNext, holdingSpot, holdingCost, joinHolding, raiseHolding, buildHolding, TROOP_META, answerAsk, answerVale, armyPower, askOptions, bedsOf, colonyBlocker, COLONY_TIERS, foundColony, gameShare, growColony, guardVale, planOf, readyForce, recallVale, setHunt, sizeOf, soldiersOf, supplyColony, supplyOf, trainBlocker, trainTroops, valeMilitia, valeOptions, valeThreat,
  takeBounty, hearBounty, bountyBlocker, perkOffers, perksToPick, pickPerk, answerWager, loadCrate, packetIn, upgradeWithKeystone, pickFind, doFavour, favourMet, startExpedition, returnExpedition, expeditionBlocker, buildPen, homeless, penBlocker, rescued, ANIMALS, EXPEDITIONS, suggestSpot,
  wetPlots, landOf, drainMarsh, drainCost, WORK_TYPES, stillWanted, giveToWork, buildersOf,
  type Analysis, type BuildingType, type GameState, type HuntPlan, type Resource, type ResourceBag,
} from "@/game";

export const HOUR = 3_600_000;
/** The starter road ring sits on lines CENTER-1 and CENTER+3: the bot's road grid lines up with it. */
const GRID0 = CENTER - 1;

const ok = (r: { ok: boolean; state?: GameState }, s: GameState) => (r.ok ? r.state! : s);

/** Tiles of connected roads. */
function roadTiles(s: GameState, a: Analysis) {
  return s.buildings.filter((b) => b.type === "road" && b.level > 0 && a.reports.get(b.id)?.connected !== false).map((b) => [b.x, b.y] as const);
}

const onGridLine = (v: number) => (((v - GRID0) % 4) + 4) % 4 === 0;
/** True when a building's footprint would sit on a road line of the grid (those stay free for roads). */
const crossesGrid = (x: number, y: number, n: number) => {
  for (let i = 0; i < n; i++) if (onGridLine(x + i) || onGridLine(y + i)) return true;
  return false;
};

/** A free spot for a building touching a road, nearest the middle first. */
export function findSpot(s: GameState, type: BuildingType): { x: number; y: number } | null {
  const a = analyze(s), n = BUILDINGS[type].size, mid = CENTER + 1;
  const seen = new Set<string>(), spots: { x: number; y: number; d: number }[] = [];
  for (const [rx, ry] of roadTiles(s, a)) {
    for (let x = rx - n; x <= rx + 1; x++) for (let y = ry - n; y <= ry + 1; y++) {
      const touches = (x + n === rx || x === rx + 1) ? ry >= y && ry < y + n : (y + n === ry || y === ry + 1) ? rx >= x && rx < x + n : false;
      if (!touches) continue;
      const k = `${x},${y}`;
      if (seen.has(k)) continue;
      seen.add(k);
      if (type !== "road" && crossesGrid(x, y, n)) continue;
      if (checkPlacement(s, type, x, y)) continue;
      spots.push({ x, y, d: Math.abs(x + n / 2 - mid) + Math.abs(y + n / 2 - mid) });
    }
  }
  spots.sort((p, q) => p.d - q.d);
  return spots[0] ?? null;
}

/** Lay one road tile reaching away from the middle, to open new frontage. */
export function extendRoad(s: GameState, now: number): GameState {
  const a = analyze(s), mid = CENTER + 1;
  const options: { x: number; y: number; d: number }[] = [];
  for (const [rx, ry] of roadTiles(s, a)) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = rx + dx, y = ry + dy;
      // Roads only on a grid every 4 tiles, so 3x3 blocks stay free between them.
      const onGrid = onGridLine(x) || onGridLine(y);
      if (onGrid && !checkPlacement(s, "road", x, y)) options.push({ x, y, d: Math.abs(x - mid) + Math.abs(y - mid) });
    }
  }
  if (!options.length) return s;
  // Grow outward but not too far: the nearest few, chosen by a stable rule.
  options.sort((p, q) => p.d - q.d || p.x - q.x || p.y - q.y);
  const pick = options[Math.min(options.length - 1, (s.buildings.length * 7) % Math.min(6, options.length))];
  return ok(place(s, "road", pick.x, pick.y, now), s);
}

/** Buy the nearest plot that can be bought (it costs coins, stone and planks). */
function buyPlot(s: GameState, now: number): GameState {
  const mid = (START_LO + START_HI) / 2, far = (p: number) => { const { px, py } = plotXY(p); return Math.hypot(px - mid, py - mid); };
  const plots = buyablePlots(s).sort((p, q) => far(p) - far(q) || p - q);
  for (const p of plots) { const r = buyLand(s, p, now); if (r.ok) return r.state; }
  return s;
}

/** Riverbank buildings: find the valid spot nearest a road and lay a straight road to it. */
function roadToWater(s: GameState, type: BuildingType, now: number): GameState | null {
  const a = analyze(s), roads = roadTiles(s, a), n = BUILDINGS[type].size;
  let best: { x: number; y: number; rx: number; ry: number; d: number } | null = null;
  for (let x = 0; x < MAP_SIZE - n; x++) for (let y = 0; y < MAP_SIZE - n; y++) {
    if (checkPlacement(s, type, x, y)) continue;
    for (const [rx, ry] of roads) {
      const d = Math.abs(rx - x) + Math.abs(ry - y);
      if (!best || d < best.d) best = { x, y, rx, ry, d };
    }
  }
  if (!best || best.d > 14) return null;
  // Walk from the road toward the spot's edge (x-1 or below it), one tile at a time.
  let t = s, cx = best.rx, cy = best.ry;
  const tx = best.x - 1 >= 0 ? best.x - 1 : best.x + n, ty = best.y;
  for (let i = 0; i < 30 && (cx !== tx || cy !== ty); i++) {
    if (cx !== tx) cx += Math.sign(tx - cx); else cy += Math.sign(ty - cy);
    if (cx >= best.x && cx < best.x + n && cy >= best.y && cy < best.y + n) break;
    const r = place(t, "road", cx, cy, now);
    if (r.ok) t = r.state;
  }
  const r = place(t, type, best.x, best.y, now);
  return r.ok ? r.state : null;
}

function build(s: GameState, type: BuildingType, now: number): GameState {
  if (BUILDINGS[type].unlockAt > analyze(s).townhallLevel) return s;
  // The blocks between the bot's roads are 3 tiles wide: bigger sites go where the game suggests.
  const look = (t: GameState) => (BUILDINGS[type].size > 3 ? suggestSpot(t, type) : findSpot(t, type));
  let spot = look(s);
  if (!spot && BUILDINGS[type].onWater) {
    const t = roadToWater(s, type, now);
    if (t) return t;
    return type === "fishery" ? build(s, "farm", now) : s;
  }
  if (!spot) {
    // One new road tile, or a new plot, then one more look.
    let t = extendRoad(s, now);
    spot = t === s ? null : look(t);
    if (!spot) { const u = buyPlot(t, now); if (u !== t) { t = u; spot = look(t); } }
    s = t;
  }
  return spot ? ok(place(s, type, spot.x, spot.y, now), s) : s;
}

/** Fill jobs with idle residents, food first. */
function staff(s: GameState, now: number): GameState {
  const order: BuildingType[] = ["farm", "bakery", "fishery", "woodcutter", "quarry", "sawmill"];
  const rank = (t: BuildingType) => (order.includes(t) ? order.indexOf(t) : order.length);
  const ids = [...s.buildings].filter((b) => BUILDINGS[b.type].workers && b.level >= 1).sort((p, q) => rank(p.type) - rank(q.type)).map((b) => b.id);
  for (const id of ids) {
    const a = analyze(s);
    if (a.idle <= 0) break;
    const b = s.buildings.find((x) => x.id === id)!;
    const want = jobsAt(b.type, b.level) - (b.workers ?? 0);
    if (want > 0) s = ok(assignWorkers(s, id, (b.workers ?? 0) + Math.min(want, a.idle), now), s);
  }
  return s;
}

const have = (s: GameState, t: BuildingType) => s.buildings.filter((b) => b.type === t).length;

/** What a player does between builds: fill every order the stores can spare, and study whatever is open and affordable, cheapest first. */
function chores(s: GameState, now: number): GameState {
  const keep = upgradeCost("townhall", analyze(s).townhallLevel + 1);
  for (let i = 0; i < (s.orders?.length ?? 0); i++) {
    const w = s.orders![i].order?.wants;
    if (w && (Object.entries(w) as [Resource, number][]).every(([r, n]) => s.resources[r] > n * 2 && (r === "bread" || r === "fish" || s.resources[r] - n >= (keep[r] ?? 0)))) s = ok(fulfilOrder(s, i, now), s);
  }
  // Coins to spare buy what the next Town Hall still wants, a few lots at a time.
  for (const g of Object.keys(MERCHANT_GOODS) as (keyof typeof MERCHANT_GOODS)[]) for (let k = 0; k < 4; k++) {
    const a = analyze(s), need = keep[g] ?? 0;
    if (s.resources[g] >= need || need > a.storage || merchantBlocker(s, a, g, now) || s.resources.coins - merchantLot(s, a.townhallLevel, g, now).coins < (keep.coins ?? 0)) break;
    s = ok(buyMaterials(s, g, now), s);
  }
  // Pave the town once the next Town Hall is well in hand.
  if (s.resources.coins > 2 * (keep.coins ?? 0) && s.resources.stone > 1.5 * (keep.stone ?? 0)) s = ok(pave(s, 0, now), s);
  const th = analyze(s).townhallLevel, hall = upgradeCost("townhall", th + 1);
  if (scholarsFree(s, th)) {
    const open = openStudies(s, th).sort((p, q) => (TECHS[p].cost.coins ?? 0) - (TECHS[q].cost.coins ?? 0));
    const id = open.find((x) => (Object.entries(TECHS[x].cost) as [Resource, number][]).every(([r, n]) => s.resources[r] >= n && (r === "coins" || s.resources[r] - n >= (hall[r] ?? 0) * 0.3)));
    if (id) s = ok(startResearch(s, id, now), s);
  }
  return s;
}

/** The good the next Town Hall waits for longest, or why else it waits. */
export function hallWait(s: GameState): string {
  const a = analyze(s), cost = upgradeCost("townhall", a.townhallLevel + 1), r = netRates(s, a);
  const short = (Object.entries(cost) as [Resource, number][]).filter(([k, n]) => s.resources[k] < n);
  const full = short.find(([k, n]) => k !== "coins" && n > a.storage);
  if (full) return "store too small";
  if (!short.length) return "ready";
  return short.map(([k, n]) => [k, r[k] > 0 ? (n - s.resources[k]) / r[k] : Infinity] as const).sort((p, q) => q[1] - p[1])[0][0];
}

/** Which of the later features to leave alone, to measure what they do, and a book of what they cost and brought. */
export interface BotOptions { skip?: ("boat" | "lodge" | "chapel" | "colony" | "holding" | "guard" | "packet" | "quests" | "jobs" | "finds" | "favours" | "park" | "boosts" | "aid" | "court" | "dice" | "stars" | "band" | "maze" | "clock" | "sale" | "under" | "games" | "hall" | "fields" | "lanterns" | "letters" | "bank" | "crafts")[]; plan?: HuntPlan; book?: Record<string, number> }

/** The woods, the families and the settlement: once an hour, like everything else. */
function abroad(s: GameState, now: number, o: BotOptions): GameState {
  const keep = upgradeCost("townhall", analyze(s).townhallLevel + 1), note = (k: string, n = 1) => { if (o.book) o.book[k] = (o.book[k] ?? 0) + n; };
  // A cost it can bear: twice over, and without eating into the next Town Hall's coins.
  const easy = (c: ResourceBag = {}) => (Object.entries(c) as [Resource, number][]).every(([r, n]) => s.resources[r] >= 2 * n && (r !== "coins" || s.resources.coins - n >= (keep.coins ?? 0) * 0.5));
  if (s.woods && have(s, "lodge")) {
    const plan = planOf(s), full = gameShare(s), want: HuntPlan = s.woods.pack >= 2 || (plan === "wolves" && s.woods.pack > 0) ? "wolves" : o.plan ?? (full < 0.35 || (plan === "spare" && full < 0.6) ? "spare" : "steady");
    if (want !== plan) s = ok(setHunt(s, want, now), s);
  }
  // The town clock: its works, then a wheel a day.
  if (!o.skip?.includes("clock") && !clockBlocker(s) && (!clockGoing(s) || clockLeft(s, now))) {
    const work = !clockGoing(s), was = s.resources.coins, r = fitClock(s, work ? "work" : "day", writeFitted((work ? workBoard(clockOfTown(s).works) : dayBoard(dayOf(now, s))).way), now);
    if (r.ok) { note("clock fitted"); note("clock coins", Math.max(0, r.state.resources.coins - was)); s = r.state; }
  }
  // The gardener's maze: quick every other day.
  if (!o.skip?.includes("maze") && !mazeBlocker(s) && mazeLeft(s, now)) {
    const plan = mazeOfDay(dayOf(now, s)), was = s.resources.coins, r = walkMaze(s, "day", plan, parOf(readMaze(plan)!) * (dayOf(now, s) % 2 ? 0.8 : 1.3), now);
    if (r.ok) { note("mazes walked"); note("maze coins", Math.max(0, r.state.resources.coins - was)); s = r.state; }
  }
  // The town band: take whoever fills a gap, buy what they play, and give the concert with a plan that is right about half the time.
  if (!o.skip?.includes("band") && !bandBlocker(s)) {
    const w = tryOuts(s, now).find((t) => !bandOf(s).players[t.part]);
    if (w) { if (!bandOf(s).owned.includes(w.part)) s = ok(buyInstrument(s, w.part, now), s); s = ok(takeOn(s, w.key, now), s); }
    if (concertLeft(s, now) && partsIn(bandOf(s)).length >= LEAST_PLAYERS) {
      const r = giveConcert(s, 0, [255, 252, 254, 254, 240, 128], now);
      if (r.ok) { s = r.state; note("concerts"); note("concert coins", r.concert!.coins); }
    }
  }
  // The stars: whatever is new first, for as long as it pays.
  if (!o.skip?.includes("stars") && !skyBlocker(s) && skyClear(s, now)) {
    const sky = skyOf(s, nightIndex(now)), book = nightBook(s).found, order = [0, 1, 2, 3].sort((a, b) => (sky.figures[a].id in book ? 1 : 0) - (sky.figures[b].id in book ? 1 : 0));
    for (const n of order) if (chartsLeft(s, now) > 0 || !(sky.figures[n].id in book)) {
      const r = chartStars(s, sky.figures[n].id, sky.figures[n].lines.flatMap(([a, b]) => [a, b].map((i) => sky.stars.findIndex((q) => q.of?.[0] === n && q.of[1] === i))), now);
      if (!r.ok) break;
      s = r.state; note("stars charted"); note("star coins", r.charted!.coins);
    }
  }
  // Dice at the tavern: played by the odds, without the notebook.
  if (!o.skip?.includes("dice") && !diceBlocker(s, now)) for (let n = 0; n < 3 && diceLeft(s, now) > 0; n++) {
    s = ok(sitDice(s, now), s);
    for (let i = 0; i < 200 && s.dice?.live && !s.dice.live.over; i++) {
      const g = s.dice.live;
      if (g.end) { const r = shakeDice(s, now); if (!r.ok) break; s = r.state; if (r.coins) { note(r.won ? "dice won" : "dice lost"); note("dice coins", r.coins); } continue; }
      const d = decide(g.cups[0], g.cups.flat().length, lastBid(g), 0.3, (k) => ((g.n * 7919 + i * 104_729 + k * 1299709) % 1000) / 1000);
      s = ok(d ? bidDice(s, d.count, d.face, now) : callDice(s, now), s);
    }
  }
  // The court: a player who looks where the stories part, and reads one sign in six wrongly.
  if (!o.skip?.includes("court") && courtOpen(s, analyze(s).townhallLevel)) for (let k = 0; k < 3; k++) {
    const c = caseNow(s, now);
    if (!c) break;
    for (const i of partings(c)) s = ok(lookInto(s, i, now), s);
    const t = truthOf(c), r = ruleCase(s, (s.court?.heard ?? 0) % 6 === 5 ? (t === "a" ? "b" : "a") : t, now);
    if (!r.ok) break;
    s = r.state; note("cases"); note("court coins", r.ruled!.coins);
  }
  // The saleroom: the rarity first, a bold bid while anybody looks keen, and home before it gets silly.
  if (!o.skip?.includes("sale")) for (const lot of [0, 1, 2]) for (let k = 0; k < 60; k++) {
    const th = analyze(s).townhallLevel;
    if (!saleOpen(s, th) || saleOf(s, now).gone[lot]) break;
    const v = saleView(s, lot, th, now), keen = v.bidders.some((b) => mindAt(b, v.price, v.step) === "keen"), offer = keen ? v.bold : v.plain;
    // The next Town Hall comes first.
    const hall = s.buildings.find((b) => b.type === "townhall")!, keep = hall.level < BUILDINGS.townhall.maxLevel ? upgradeCost("townhall", hall.level + 1).coins ?? 0 : 0;
    if (!saleOf(s, now).live && s.resources.coins < keep + v.worth * 1.6) break;
    const r = offer > v.worth * 1.3 || s.resources.coins < offer ? leaveSale(s, now) : bidSale(s, lot, keen, now);
    if (!r.ok) break;
    const was = saleOf(s, now).spent;
    s = r.state;
    if (saleOf(s, now).gone[lot] === "won") { note(lot ? "lots won" : "rarities"); note("saleroom coins", saleOf(s, now).spent - was); }
  }
  // Under the town: towards a hollow sound first, and something made of every place dug.
  if (!o.skip?.includes("under") && analyze(s).townhallLevel >= 4) {
    const th = analyze(s).townhallLevel, r = breakThrough(s, now), p = pickBeds(r.ok ? r.state : s, now);
    if (r.ok) { s = r.state; note("dug out"); if (r.found) note("old rooms"); }
    if (p.ok) { s = p.state; note("mushrooms", p.got ?? 0); }
    const next = Array.from({ length: 24 }, (_, c) => c).filter((c) => !cellBlocker(s, c, th)).sort((p, q) => Number(hollow(s, q)) - Number(hollow(s, p)) || p - q)[0];
    if (next !== undefined && s.resources.coins > 2 * digPlan(s.seed, next).cost.coins! && s.resources.planks > 150) { const d = digUnder(s, next, now); if (d.ok) s = d.state; }
    for (const [c, cell] of Object.entries(underOf(s).dug)) if (!cell.kind && !oldRooms(s.seed).has(+c) && s.resources.planks > 200) {
      const up = stairTargets(s)[0], f = fitUnder(s, +c, +c < 6 && up ? "stair" : UNDER_KIND_IDS[+c % 3], up?.id ?? 0, now);
      if (f.ok) s = f.state;
    }
    if (larders(s) && larderFood(s) < larders(s) * LARDER_ROOM && s.resources.bread > 400) { const f = stockLarder(s, "bread", 100, now); if (f.ok) { s = f.state; note("laid by", 100); } }
  }
  // The games: the best of the town at practice, and the day itself left to them.
  if (!o.skip?.includes("games") && analyze(s).townhallLevel >= 3) {
    const team = bestTeam(s, now);
    for (const e of EVENT_IDS) { const r = team[e][0] && s.resources.coins > 800 && s.resources.bread > 100 ? practise(s, team[e][Math.floor(now / 1_200_000) % team[e].length], e, now) : null; if (r?.ok) { s = r.state; note("practices"); } }
    if (gamesNow(s, now).open && team.tug.length === 3) { const r = holdGames(s, team, [null, null, null], now); if (r.ok) { s = r.state; note("games days"); note("games won", r.won ? 1 : 0); note("games coins", r.coins ?? 0); } }
  }
  // The Great Hall: one of everything, as it can be afforded, and every guest shown round.
  if (!o.skip?.includes("hall")) {
    const id = FURNITURE_IDS.find((x) => !hallOf(s).own[x] && easy(FURNITURE[x].cost));
    if (id) { const r = buyPiece(s, id, now); if (r.ok) { s = r.state; note("hall pieces"); } }
    if (hallGuest(s, analyze(s).townhallLevel, now)) { const r = showRound(s, now); if (r.ok) { s = r.state; note("hall guests"); note("hall coins", r.coins ?? 0); } }
  }
  // The fields: wheat, beans and clover round and round, a scarecrow, and every harvest brought in.
  if (!o.skip?.includes("fields")) {
    const farm = s.buildings.find((b) => b.type === "farm" && b.level >= 1 && !b.field);
    if (farm) { const r = plantField(s, farm.id, ["wheat", "bean", "clover"], true, now); if (r.ok) s = r.state; }
    for (const b of s.buildings) if (b.field && !b.field.guard && s.resources.coins > 600) { const r = guardField(s, b.id, "scarecrow", now); if (r.ok) s = r.state; }
    if (ripeFields(s, now).length) { const r = bringIn(s, 0, now); if (r.ok) { s = r.state; note("harvests by hand"); note("harvest grain", r.grain ?? 0); } }
  }
  // The lantern market: what it has most of, what people talk of a step dearer.
  if (!o.skip?.includes("lanterns")) {
    const eve = lanternTime(s, now);
    if (eve.open && !lanternBlocker(s, eve.night, now)) {
      const hot = talkOf(s, eve.night), spare = (r: Resource) => (s.resources[r] - (keep[r] ?? 0)) * (ORDER_VALUE[r] ?? 0) * (hot.includes(r) ? 2 : 1);
      const goods = lanternStock(s).sort((a, b) => spare(b) - spare(a)).slice(0, 3);
      if (spare(goods[2]) > 0) {
        const was = s.resources.coins, r = holdLanterns(s, eve.night, goods, Array.from({ length: BELLS * 3 }, (_, i) => (hot.includes(goods[i % 3]) ? 3 : 1)), now);
        if (r.ok) { s = r.state; note("lantern evenings"); note("lantern coins", s.resources.coins - was); }
      }
    }
  }
  // The packet barge: every crate the stores hold one and a half times over.
  const barge = packetIn(s, now);
  if (barge) for (let i = 0; i < barge.crates.length; i++) {
    const c = barge.crates[i];
    if (c.full || s.resources[c.good] < 1.5 * c.amount || (keep[c.good] ?? 0) > s.resources[c.good] - c.amount) continue;
    const r = loadCrate(s, i, now);
    if (r.ok) { s = r.state; note("crates"); note("crate " + c.gives, c.brings); }
  }
  // Whatever lies about, and whatever the neighbours ask for that it has twice over.
  if (!o.skip?.includes("finds")) for (const f of s.finds?.out ?? []) { const r = pickFind(s, f.n, now); if (r.ok) { s = r.state; note("finds"); note("find coins", r.picked!.coins); if (r.picked!.basket) note("baskets"); } }
  if (!o.skip?.includes("favours")) for (const i of [0, 1, 2]) {
    const f = s.favours?.slots[i]?.favour, before = s.resources.coins;
    if (!f || !favourMet(s, f) || (f.kind === "goods" && (s.resources[f.good!] < 2 * f.amount! || (keep[f.good!] ?? 0) > s.resources[f.good!] - f.amount!))) continue;
    const r = doFavour(s, i, now);
    if (r.ok) { s = r.state; note("favours"); note("favour coins", s.resources.coins - before); if (r.friends) note("friends"); }
  }
  // The quest log's jobs: the hardest it can send first, a perk as it comes, and every wager it can cover twice.
  if (!o.skip?.includes("quests")) {
    if (s.bounties?.out) { const r = hearBounty(s, now); if (r.ok) { note("bounty coins", r.state.resources.coins - s.resources.coins); note(r.tale!.won ? "bounties won" : "bounties lost"); s = r.state; } }
    if (!s.bounties?.out) for (const g of [2, 1, 0]) if (!bountyBlocker(s, g, [], now)) { s = ok(takeBounty(s, g, [], now), s); break; }
    while (perksToPick(s) > 0 && perkOffers(s).length) { s = ok(pickPerk(s, perkOffers(s)[0], now), s); note("perks"); }
    const w = s.wager;
    if (w?.state === "offered" && s.resources.coins > 2 * w.stake) { s = ok(answerWager(s, true, now), s); note("wagers"); }
    if (w && (w.state === "won" || w.state === "lost") && !w.read) { note("wagers " + w.state); s = ok(answerWager(s, true, now), s); }
  }
  if (!o.skip?.includes("park") && analyze(s).townhallLevel >= 4) {
    if (s.expedition && now >= s.expedition.back) { s = ok(returnExpedition(s, now), s); if (o.book) o.book.rescued = rescued(s); }
    if (rescued(s) < 12 && !expeditionBlocker(s, "scouts") && easy(EXPEDITIONS.scouts.cost)) { s = ok(startExpedition(s, "scouts", now), s); note("parties"); }
    if (rescued(s) && !have(s, "park") && easy(BUILDINGS.park.cost)) { const at = suggestSpot(s, "park"); if (at?.road) s = ok(place(s, "park", at.x, at.y, now), s); }
    for (const a of homeless(s)) if (!penBlocker(s, a) && easy(ANIMALS[a].cost)) { s = ok(buildPen(s, a, now), s); note("animal homes"); }
  }
  if (!o.skip?.includes("boat")) {
    // The river boat: up the first river with something left to find, never taking a risk.
    const asks = journeyAsks(s, now), river = RIVER_IDS.find((r) => stillThere(s, r).length && !journeyBlocker(s, r, now));
    if (asks === "choice") { const c = journeyChoices(s, now), i = c.findIndex((x) => !x.risk && !x.why && x.gains.startsWith("a sign") && easy(x.cost)); s = ok(chooseJourney(s, i >= 0 ? i : c.findIndex((x) => !x.risk && !Object.keys(x.cost).length), now), s); }
    else if (asks === "end") s = ok(searchEnd(s, now), s);
    else if (asks === "load") s = ok(headHome(s, s.upriver!.run!.offer![0] ?? null, now), s);
    else if (asks === "home") { s = ok(welcomeBoat(s, now), s); note("river journeys"); }
    else if (river && easy(journeyCost(s))) s = ok(startJourney(s, river, now), s);
  }
  if (s.weds?.ask) {
    const ask = s.weds.ask, list = askOptions(ask), i = list.findIndex((x) => easy(x.cost)), at = i < 0 ? list.length - 1 : i;
    const before = s.resources.coins, r = answerAsk(s, at, now);
    if (r.ok) { s = r.state; note("asks " + ask.kind); note("chapel coins", s.resources.coins - before); }
  }
  const c = s.colony, th = analyze(s).townhallLevel;
  if (!c) {
    if (!o.skip?.includes("colony") && !colonyBlocker(s, th) && easy(COLONY_TIERS[1].cost)) s = ok(foundColony(s, "Little Ford", "weavers", now), s);
    return s;
  }
  if (c.tier < COLONY_TOP && !colonyBlocker(s, th) && easy(COLONY_TIERS[c.tier + 1].cost)) s = ok(growColony(s, now), s);
  // The place itself: do whatever its steward says is next.
  if (!o.skip?.includes("holding")) {
    if (!c.town) s = ok(chooseSite(s, s.seed % 2 ? "coast" : "mountain", now), s);
    for (let k = 0; k < 3; k++) {
      const next = holdingNext(s, th);
      if (next?.do === "lane") s = ok(joinHolding(s, next.id, now), s);
      else if (next?.do === "raise" && easy(holdingCost(next.type, 2))) s = ok(raiseHolding(s, next.id, now), s);
      else if (next?.do === "build" && easy(holdingCost(next.type, 1))) { const at = holdingSpot(s, next.type); if (at) { s = ok(buildHolding(s, next.type, at.x, at.y, now), s); note("settlement buildings"); } }
      else break;
    }
  }
  if (supplyOf(s) > 0 && s.resources.bread > 200) s = ok(supplyColony(s, now), s);
  if (s.vale?.ask) {
    const list = valeOptions(s, s.vale.ask), i = list.findIndex((x) => easy(x.cost)), r = answerVale(s, i < 0 ? list.length - 1 : i, now);
    if (r.ok) { s = r.state; note("asks settlement"); }
  }
  if (o.skip?.includes("guard") || !s.vale) return s;
  // Enough spears for the worst band that comes, and a guard only while one is on the road.
  const foe = valeThreat(s), force = readyForce(s), short = armyPower(s, force, "hold", foe) + valeMilitia(s, s.colony!) < foe.strength;
  if (s.vale.band && !s.vale.guard && sizeOf(force)) { const r = guardVale(s, force, "hold", now); if (r.ok) { s = r.state; note("guards sent"); } }
  else if (!s.vale.band && s.vale.guard) s = ok(recallVale(s, now), s);
  else if (short && soldiersOf(s) < bedsOf(s)) {
    // Everybody has a job: a few woodcutters or masons change trade.
    const from = s.buildings.filter((b) => (b.type === "woodcutter" || b.type === "quarry") && (b.workers ?? 0) > 1).sort((p, q) => q.workers! - p.workers!)[0];
    if (from && analyze(s).idle < 2 && have(s, "barracks") && !s.army?.training?.length) s = ok(assignWorkers(s, from.id, Math.max(0, from.workers! - 3), now), s);
  }
  if (short && !s.vale?.guard && soldiersOf(s) < bedsOf(s) && !trainBlocker(s, analyze(s), "spear", 1) && easy(TROOP_META.spear.cost)) {
    const n = Math.min(4, analyze(s).idle, bedsOf(s) - soldiersOf(s)), r = trainTroops(s, "spear", n, now);
    if (r.ok) { s = r.state; note("spearmen", n); }
  }
  return s;
}

/** The trades a grown town lives on, in the order they are taken up, and the good each is for. */
const TRADES: [BuildingType, Resource][] = [["sheepfarm", "wool"], ["weaver", "cloth"], ["hopfarm", "hops"], ["brewery", "ale"], ["mine", "iron"], ["smithy", "tools"], ["glassworks", "glass"], ["jeweller", "fine"], ["printer", "books"]];
const MADE_IN: Partial<Record<Resource, BuildingType>> = { wood: "woodcutter", stone: "quarry", planks: "sawmill", ...Object.fromEntries(TRADES.map(([t, r]) => [r, t])) };

/**
 * From Town Hall 5 on, what makes a village a city: the trades, homes and
 * workshops raised level by level, stores big enough for the next Town Hall,
 * merchants' houses, and at the top the great works. It spends on these while
 * they cost a small part of what it holds.
 */
function city(s: GameState, now: number, note: (k: string) => void): GameState {
  for (const b of s.buildings) if ((WORK_TYPES as readonly string[]).includes(b.type)) for (const [r, g, n] of stillWanted(s, b)) {
    if (g < n && s.resources[r] >= 1 && (r !== "coins" || s.resources.coins > 5000)) { const t = giveToWork(s, b.id, r, now); if (t.ok) { s = t.state; if (t.started) note("stages started"); } }
  }
  for (let k = 0; k < 4; k++) {
    const a = analyze(s), th = a.townhallLevel, r = netRates(s, a), hall = th < 10 ? upgradeCost("townhall", th + 1) : {};
    if (a.buildersBusy >= buildersOf(s)) break;
    const wants: ResourceBag = { ...hall };
    for (const b of s.buildings) for (const [g, had, n] of stillWanted(s, b)) wants[g] = (wants[g] ?? 0) + n - had;
    // A step it can bear: no more than two fifths of any stock.
    const bears = (c: ResourceBag) => (Object.entries(c) as [Resource, number][]).every(([g, n]) => s.resources[g] >= n * 2.5);
    const raise = (types: BuildingType[]) => {
      const b = s.buildings.filter((x) => types.includes(x.type) && x.level >= 1 && !upgradeBlocker(s, x.id) && bears(upgradeCost(x.type, x.level + 1))).sort((p, q) => p.level - q.level)[0];
      return b ? ok(upgrade(s, b.id, now), s) : s;
    };
    const add = (t: BuildingType) => (BUILDINGS[t].unlockAt <= th && bears(BUILDINGS[t].cost) ? build(s, t, now) : s);
    const biggest = Math.max(0, ...(Object.entries(hall) as [Resource, number][]).filter(([g]) => g !== "coins").map(([, n]) => n));
    const steps: (() => GameState)[] = [];
    if (r.bread + r.fish < 10) steps.push(() => raise(["farm", "bakery", "fishery", "lodge"]), () => add(r.grain < 5 ? "farm" : "bakery"));
    // A warehouse with nobody in it holds nothing.
    const bare = a.storage < biggest * 1.05 && s.buildings.find((b) => b.type === "warehouse" && b.level >= 1 && (b.workers ?? 0) < jobsAt(b.type, b.level));
    if (bare && a.idle < 1) {
      const from = s.buildings.filter((b) => BUILDINGS[b.type].workers && b.type !== "warehouse" && b.type !== "farm" && b.type !== "bakery").sort((p, q) => (q.workers ?? 0) - (p.workers ?? 0))[0], n = jobsAt(bare.type, bare.level) - (bare.workers ?? 0);
      if (from && (from.workers ?? 0) > n) { s = ok(assignWorkers(s, from.id, from.workers! - n, now), s); s = ok(assignWorkers(s, bare.id, (bare.workers ?? 0) + n, now), s); }
    }
    if (a.storage < biggest * 1.05) steps.push(() => raise(["warehouse"]), () => (have(s, "warehouse") < 6 ? add("warehouse") : s));
    if (th >= 10) for (const t of WORK_TYPES) if (!have(s, t)) steps.push(() => add(t));
    if (a.idle > 3) {
      for (const [t] of TRADES) if (!have(s, t)) { steps.push(() => add(t)); break; }
      // More hands for whatever is longest in coming.
      const slow = (Object.entries(wants) as [Resource, number][]).filter(([g, n]) => MADE_IN[g] && s.resources[g] < n).map(([g, n]) => [g, (n - s.resources[g]) / Math.max(0.5, r[g])] as const).sort((p, q) => q[1] - p[1]);
      for (const [g] of slow) steps.push(() => raise([MADE_IN[g]!]));
      const short = TRADES.filter(([t, g]) => have(s, t) && r[g] < 0).map(([t]) => t);
      if (short.length) steps.push(() => raise(short));
      steps.push(() => raise(["woodcutter", "quarry", "sawmill", ...TRADES.map(([t]) => t)]));
    } else {
      steps.push(() => raise(["house", "townhouse", "manor"]));
      if (th >= 7 && have(s, "manor") < th - 5 && s.resources.glass > 60) steps.push(() => add("manor"));
      steps.push(() => add(have(s, "townhouse") < th ? "townhouse" : "house"));
    }
    // Bog it owns is room to build on, for a little.
    const wet = wetPlots(s).find((p) => landOf(s).includes(p));
    if (wet !== undefined && bears(drainCost(s))) s = ok(drainMarsh(s, wet, now), s);
    let t = s;
    for (const step of steps) { t = step(); if (t !== s) break; }
    if (t === s) break;
    s = staff(t, now);
  }
  return s;
}

/** Built once each, when coins pile up. */
const EXTRAS: BuildingType[] = ["chapel", "tavern", "observatory", "bandstand", "clock", "maze", "fountain", "museum", "herbalist", "watchtower", "watchhouse", "gardens", "colossus", "theatre", "university", "statue", "balloon", "pottery", "bank", "vineyard"];

/**
 * The day's gift, a cart from a neighbour for whatever the next Town Hall waits
 * for, and the speed-ups. This player looks in once an hour, so it uses a glass
 * only where that brings the end into an earlier hour, and its numbers are the
 * least a glass is worth.
 */
function hurryAlong(s: GameState, now: number, o: BotOptions): GameState {
  const note = (k: string, n = 1) => { if (o.book) o.book[k] = (o.book[k] ?? 0) + n; };
  s = ok(claimDaily(s, now), s);
  if (!o.skip?.includes("aid")) {
    const good = hallWait(s) as Resource;
    if (AID_GOODS[good] !== undefined) for (const t of neighbourTowns(s.seed)) {
      const a = analyze(s);
      if (aidBlocker(s, a, t.id, good, now)) continue;
      note("carts"); note("cart worth", Math.round(aidOffer(s, a.townhallLevel, t, good).amount));
      s = ok(askTown(s, t.id, good, now), s);
    }
  }
  if (o.skip?.includes("boosts")) return s;
  if (boostCount(s, "horn") && (waitsOf(s, now)[0]?.left ?? 0) > 2 * HOUR) { s = ok(blowHorn(s, now), s); note("horns"); }
  if (boostCount(s, "bell")) { const r = ringBell(s, now); if (r.ok) { s = r.state; note("bells"); } }
  for (const w of waitsOf(s, now)) {
    const over = w.left % HOUR, g = GLASS_ORDER.find((x) => boostCount(s, x) > 0 && w.left > HOUR && GLASS_MS[x] >= over);
    if (!g) continue;
    s = ok(w.tech ? hurryStudy(s, w.tech, g, now) : hurryBuilding(s, w.building!, g, now), s);
    note("glasses");
  }
  return s;
}

/**
 * Letters are answered at once, always asking the writer home. At the bank it
 * borrows only when coins are all that the next Town Hall waits for, and puts a
 * quarter of its coins away for a day when it holds more than it can use.
 */
function clerkWork(s: GameState, now: number, o: BotOptions): GameState {
  const note = (k: string, n = 1) => { if (o.book) o.book[k] = (o.book[k] ?? 0) + n; };
  if (!o.skip?.includes("letters")) for (const p of lettersHere(s, now)) {
    const r = answerLetter(s, p.arc, "home", now);
    if (r.ok) { s = r.state; note("letters"); if (r.ending) { note("letter endings"); note("letter coins", r.ending.coins); } }
  }
  if (o.skip?.includes("bank") || !have(s, "bank")) return s;
  const { nest, loan } = bankOf(s), a = analyze(s), cost = upgradeCost("townhall", a.townhallLevel + 1);
  if (nest) { if (now >= nest.at) { const r = takeOut(s, now); if (r.ok) { note("interest", nest.pays - nest.coins); s = r.state; } } return s; }
  if (loan) return s;
  const gap = (cost.coins ?? 0) - s.resources.coins, only = RESOURCES.every((r) => r === "coins" || s.resources[r] >= (cost[r] ?? 0));
  const id = (["small", "fair", "grand"] as const).find((x) => loanOffer(s, a, x).coins >= gap && !loanBlocker(s, a, x));
  if (gap > 0 && only && id && a.townhallLevel < 10) { note("loans"); return ok(takeLoan(s, id, now), s); }
  const put = Math.floor(s.resources.coins / 4);
  if (-gap > 2 * (cost.coins ?? 0) && !nestBlocker(s, a, put)) { note("savings"); return ok(putAway(s, "day", put, now), s); }
  return s;
}

/** One hour of play. */
export function botHour(s0: GameState, now: number, o: BotOptions = {}): GameState {
  const extras = EXTRAS.filter((t) => !(t === "chapel" && o.skip?.includes("chapel")) && !(t === "bank" && o.skip?.includes("bank")) && !((t === "pottery" || t === "vineyard") && o.skip?.includes("crafts")) && !(t === "vineyard" && s0.resources.fruit < 50));
  let s = advance(s0, now);
  s = clerkWork(s, now, o);
  s = mineTrip(s, now, (k, n = 1) => { if (o.book) o.book[k] = (o.book[k] ?? 0) + n; });
  // The hands-on games: one cast a day, a middling one.
  { const r = playPastime(s, "fish", 30, now); if (r.ok && !(s.pastimes?.best.fish)) s = r.state; }
  for (let i = 0; i < 3 && currentGoal(s); i++) { const r = claimGoal(s, now); if (!r.ok) break; s = r.state; }
  if (!o.skip?.includes("jobs")) for (const i of [0, 1, 2]) { const r = claimJob(s, i, now); if (r.ok) { s = r.state; if (o.book) o.book.jobs = (o.book.jobs ?? 0) + 1; } }
  for (const b of s.buildings) if (b.strike) s = ok(settleStrike(s, b.id, now), s);
  s = abroad(chores(staff(s, now), now), now, o);
  if (analyze(s).townhallLevel >= 5) s = city(s, now, (k) => { if (o.book) o.book[k] = (o.book[k] ?? 0) + 1; });
  for (let k = 0; k < 2; k++) {
    const a = analyze(s), r = netRates(s, a), th = a.townhallLevel;
    const low = (res: Resource, rate: number) => r[res] < rate;
    const hallCost = upgradeCost("townhall", th + 1);
    const need = (res: Resource) => (hallCost[res] ?? 0) > s.resources[res] && r[res] < ((hallCost[res] ?? 0) - s.resources[res]) / 24;
    const unlocked = (t: BuildingType) => BUILDINGS[t].unlockAt <= th;
    const homes = have(s, "house") + have(s, "townhouse");
    const g = currentGoal(s)?.show;
    let next: BuildingType | null = null;
    // The starter goals teach the right order: follow them while they ask for a building.
    if (g && "build" in g && unlocked(g.build) && k === 0) next = g.build;
    else if (homes > 0 && (r.bread + r.fish < 0 || s.resources.bread + s.resources.fish < 30)) {
      // Food: bread once a bakery is possible (one per farm), fish before that.
      if (unlocked("bakery") && have(s, "bakery") < have(s, "farm")) next = "bakery";
      else if (unlocked("bakery") && have(s, "farm") <= have(s, "bakery")) next = "farm";
      else if (have(s, "fishery") < 1 + th) next = "fishery";
      else next = "farm";
    }
    // Raw materials: enough to gather the next Town Hall's cost in about a day.
    else if (need("wood") && have(s, "woodcutter") < 2 + 2 * th) next = "woodcutter";
    else if (need("stone") && unlocked("quarry") && have(s, "quarry") < 1 + 2 * th) next = "quarry";
    // Enough homes for this Town Hall: save up for the next level instead.
    else if (a.idle < 2 && homes < 3 + 3 * th) next = th >= 4 && s.resources.coins > 600 && have(s, "townhouse") < have(s, "house") / 2 ? "townhouse" : "house";
    else if (low("stone", 3) && unlocked("quarry") && have(s, "quarry") < 1 + th) next = "quarry";
    // Tools (from Town Hall 6 on): a mine for iron, then a smithy.
    else if ((hallCost.tools ?? 0) > s.resources.tools && unlocked("mine") && have(s, "mine") < 1) next = "mine";
    else if ((hallCost.tools ?? 0) > s.resources.tools && unlocked("smithy") && have(s, "smithy") < 1) next = "smithy";
    else if (low("planks", 2) && unlocked("sawmill") && have(s, "sawmill") < th) next = "sawmill";
    else if (unlocked("warehouse") && (RESOURCES.some((res) => res !== "coins" && (hallCost[res] ?? 0) > a.storage) || (["wood", "stone", "planks"] as Resource[]).some((res) => s.resources[res] > a.storage * 0.9)) && have(s, "warehouse") < 1 + th) next = "warehouse";
    else if (unlocked("tradepost") && !have(s, "tradepost")) next = "tradepost";
    else if (th >= 3 && unlocked("lodge") && !have(s, "lodge") && !o.skip?.includes("lodge") && have(s, "bakery") > 0) next = "lodge";
    else if (th >= 3 && !have(s, "landing") && !o.skip?.includes("packet") && s.resources.coins > 600) next = "landing";
    // Beds for a guard, once there is a settlement to lose.
    else if (s.colony && !o.skip?.includes("guard") && unlocked("barracks") && !have(s, "barracks")) next = "barracks";
    // The good things of life, and the wonders, once there is money to spare.
    else if (s.resources.coins > 2.5 * (hallCost.coins ?? 0) && extras.some((t) => unlocked(t) && !have(s, t))) next = extras.find((t) => unlocked(t) && !have(s, t))!;
    else if (unlocked("well") && have(s, "well") < Math.floor(homes / 6)) next = "well";
    // Idle hands: a workplace for whatever the next Town Hall is shortest of.
    else if (a.idle > 8) {
      const short = (["stone", "wood", "planks"] as Resource[]).sort((p, q) => s.resources[p] / Math.max(1, hallCost[p] ?? 0) - s.resources[q] / Math.max(1, hallCost[q] ?? 0))[0];
      next = short === "stone" ? "quarry" : short === "planks" && unlocked("sawmill") ? "sawmill" : "woodcutter";
    }
    if (next) {
      const t = build(s, next, now);
      if (t !== s) { s = staff(t, now); continue; }
    }
    // Nothing to build (or could not): upgrade the Town Hall, else the cheapest house.
    const hall = s.buildings.find((b) => b.type === "townhall")!;
    if (s.keystones && th >= 5 && !upgradeBlocker(s, hall.id, true)) { s = ok(upgradeWithKeystone(s, hall.id, now), s); if (o.book) o.book.keystones = (o.book.keystones ?? 0) + 1; continue; }
    if (!upgradeBlocker(s, hall.id)) { s = ok(upgrade(s, hall.id, now), s); continue; }
    // Other upgrades only from what is left after saving for the Town Hall.
    const spare = (b: { type: BuildingType; level: number }) => {
      const c = upgradeCost(b.type, b.level + 1);
      return RESOURCES.every((res) => s.resources[res] >= (c[res] ?? 0) + (hallCost[res] ?? 0));
    };
    const cand = s.buildings.filter((b) => ["house", "townhouse", "farm", "bakery", "woodcutter", "quarry", "sawmill", "warehouse", "mine", "smithy", "lodge", "barracks", "park", ...EXTRAS].includes(b.type) && !upgradeBlocker(s, b.id) && spare(b)).sort((p, q) => p.level - q.level)[0];
    if (cand) s = ok(upgrade(s, cand.id, now), s);
    else break;
  }
  return hurryAlong(s, now, o);
}

/** One careful trip a day down the old mine: safe choices, home with two lamps to spare. */
function mineTrip(s: GameState, now: number, note: (k: string, n?: number) => void): GameState {
  if (tripsLeft(s, now) < TRIPS_A_DAY || delveBlocker(s, analyze(s))) return s;
  const go = (r: ReturnType<typeof delveHome>) => { if (!r.ok) throw new Error(r.error); s = r.state; };
  go(startDelve(s, "digger", now));
  for (let r = s.delve!.run!; !r.end; r = s.delve!.run!) {
    if (r.ways) { if (r.lamps <= climb(r) + 2) go(delveHome(s, now)); else { const d = r.ways.findIndex((w) => w.room === "stair"); go(delveGo(s, d >= 0 && r.here >= 2 ? d : r.step % 3, now)); } continue; }
    const c = delveChoices(r), k = c.findIndex((x) => !x.risk && !x.bread && (x.lamps ?? 0) <= r.lamps);
    go(delveDo(s, k, now));
  }
  note("mine trips");
  note("mine coins", s.delve!.run!.bag.coins ?? 0);
  return s;
}
