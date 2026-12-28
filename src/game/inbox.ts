// The notices in order: what matters most now comes first, and what can wait is
// folded away (components/inbox.tsx). Pure. The rule for each card being here at
// all is the same as the one that draws it.

import type { Advice } from "./advisor";
import { analyze, type Analysis, type GameState } from "./sim";
import { campsAt } from "./camps";
import { nextClaim } from "./daily";
import { dayLeft, dayList } from "./day";
import { DILEMMA_META } from "./dilemmas";
import { EXPEDITIONS, EXPEDITION_TOWNHALL } from "./expeditions";
import { currentGoal, goalMet, seasonAdvice } from "./goals";
import { jobsReady } from "./jobs";
import { feastOrder, isMidwinter, midwinterGift } from "./midwinter";
import { THINGS, awaitsJudging } from "./mystery";
import { opened } from "./opening";
import { PATH_TOWNHALL } from "./paths";
import { plansOf } from "./plans";
import { rulesOf, scenarioOf } from "./scenarios";
import { DOINGS, knows, newThing, thingOf } from "./things";
import { firewoodNeed, seasonAt } from "./seasons";
import { SMUGGLER_TOWNHALL, isNight } from "./smugglers";
import { lanternBlocker, lanternTime } from "./lantern";
import { fieldsWait, ripeFields } from "./fields";
import { hallGuest } from "./hall";
import { underCall } from "./under";
import { MATTERS, courtCall } from "./court";
import { bandBlocker, bandOf, concertLeft, partsIn } from "./band";
import { chartsLeft, skyBlocker, skyClear } from "./night";
import { diceBlocker, diceOf } from "./dice";
import { saleName, lotsOf, saleCall } from "./saleroom";
import { EVENT_IDS, GAMES_TOWNHALL, athletes, gamesNow, outPractising } from "./gamesday";
import { openChapter, stageBlocker, storyOf } from "./story";
import { bountyBack } from "./bounties";
import { wagerText } from "./wager";
import { FOLK, folkBlocker, folkWaiting } from "./townsfolk";
import { valeText } from "./vale";
import { VISITOR_META } from "./visitors";
import { BUILDINGS } from "./config";
import { needsChain } from "./buckets";
import { freshPaper } from "./paper";
import { petNews } from "./pets";
import { kitchenNews } from "./kitchen";
import { apprenticeNews } from "./apprentice";
import { capsuleNews } from "./capsule";
import { rideBlocker } from "./balloon";
import { journeyAsks, journeyBlocker, RIVERS } from "./journey";
import { CONTESTS, contestOf, tourAsks } from "./tour";
import { weekOf } from "./weekly";
import { isleAsks } from "./isle";
import { landsAsk } from "./towns";
import { walkAskOf, walkBlocker } from "./walk";
import { bankCalls } from "./bank";
import { lettersHere } from "./letters";
import { MAP_KINDS, canJoin, treasureOf } from "./treasure";
import { FEASTS_OF_YEAR, feastBlocker, feastOn } from "./calendar";
import { snowCalls } from "./pastimes";
import { showNews } from "./bloom";
import { rootedDue } from "./invites";
import { LORD, LORD_CHAPTERS } from "./warlord";
import { askText } from "./weddings";

export type InboxId =
  | "new" | "today" | "band" | "stars" | "dice" | "court" | "under" | "sale" | "games" | "hall" | "fields" | "lantern" | "letter" | "treasure" | "bank" | "walk" | "scenario" | "raid" | "lord" | "vale" | "advice" | "goal" | "visitor" | "dilemma" | "family" | "path" | "expeditions" | "daily"
  | "midwinter" | "story" | "folk" | "jobs" | "challenge" | "camps" | "plans" | "night" | "mystery" | "fire" | "pets" | "kitchen" | "apprentice" | "bloom" | "snow" | "balloon" | "capsule" | "journey" | "paper" | "bounty" | "wager" | "invited" | "tour" | "feast" | "isle" | "lands";

export interface InboxItem {
  id: InboxId;
  icon: string;
  title: string;
  /** Higher comes first. */
  weight: number;
  /** Waiting for an answer, or a reward to collect: these are what the badge counts. */
  ask: boolean;
}

/** How many notices stand open before the rest are folded. */
export const INBOX_OPEN = 3;
/** On a phone or a low screen, so the folded list is in view under them. */
export const INBOX_OPEN_LOW = 2;

export function inbox(s: GameState, a: Analysis = analyze(s), advice: Advice[] = [], now = s.time): InboxItem[] {
  const out: InboxItem[] = [];
  const add = (id: InboxId, icon: string, title: string, weight: number, ask = false) => { if (knows(s, thingOf(id))) out.push({ id, icon, title, weight, ask }); };
  const th = a.townhallLevel, show = (f: Parameters<typeof opened>[2]) => opened(s, th, f);
  // In a scenario only its own trouble is on the notices.
  const run = scenarioOf(s), plight = !!run;

  const walk = walkAskOf(s);
  if (walk) add("walk", "🚶", `${walk.name} is counting on you`, 6, walk.kind !== "lost" && walk.kind !== "word" && !walkBlocker(s));
  const fresh = run ? null : newThing(s, a, now);
  if (fresh) add("new", "✨", `New in town: ${DOINGS[fresh].title}`, 8, true);
  if (run) add("scenario", rulesOf(run).icon, rulesOf(run).name, 20);
  if (s.raid && s.raid.at > now) add("raid", "🗡️", "Bandits on the road", 12, true);
  if (needsChain(s, now)) add("fire", "🔥", `Fire at the ${BUILDINGS[needsChain(s, now)!.type].name.toLowerCase()}`, 14, true);
  if (s.lord && s.lord.stage !== "done") {
    const l = s.lord.stage;
    add("lord", LORD.icon, LORD_CHAPTERS[l], l === "march" ? 13 : l === "quiet" || l === "eve" ? 2 : 9, l !== "quiet" && l !== "eve");
  }
  if (s.vale && s.colony) {
    const v = s.vale;
    if (v.ask && now < v.ask.until) { const t = valeText(s, v.ask); add("vale", t.icon, t.title, 8, true); }
    else if (v.band && now < v.band.at) add("vale", "⚔️", `Bandits near ${s.colony.name}`, v.guard ? 2 : 11, !v.guard);
  }
  if (advice.length && show("advice")) {
    const top = Math.max(...advice.map((x) => x.level)), n = advice.length;
    add("advice", "🧭", `Advisor: ${n} ${top > 1 ? (n === 1 ? "thing" : "things") : n === 1 ? "tip" : "tips"}`, top === 3 ? 10 : top === 2 ? 4 : 1, top === 3);
  }
  const g = currentGoal(s);
  if (g || seasonAdvice(s, now, firewoodNeed(s, a, 3))) add("goal", "🎯", g?.title ?? "The season ahead", 9, !!g && goalMet(s, a));
  if (s.visitor && now < s.visitor.leavesAt) { const v = VISITOR_META[s.visitor.kind]; add("visitor", v.icon, v.name, s.visitor.kind === "wolves" ? 10 : 7, true); }
  if (s.dilemma && now < s.dilemma.until) { const d = DILEMMA_META[s.dilemma.kind]; add("dilemma", d.icon, d.title, 8, true); }
  if (s.weds?.ask && now < s.weds.ask.until) { const t = askText(s.weds.ask); add("family", t.icon, t.title, 7, true); }
  if (!s.path && th >= PATH_TOWNHALL) add("path", "🛤️", "Choose the town's path", 4, true);
  if (th >= EXPEDITION_TOWNHALL) {
    const e = s.expedition, home = !!e && now >= e.back;
    add("expeditions", "🗺️", home ? `The ${EXPEDITIONS[e.kind].name.toLowerCase()} is back` : e ? "Expedition on the road" : "Send an expedition", home ? 7 : 1, home);
  }
  if (!plight && show("daily") && nextClaim(s, now).available) add("daily", "🎁", "Daily gift", 5, true);
  if (!plight && show("season") && isMidwinter(now)) {
    const gift = !!midwinterGift(s, now);
    add("midwinter", "🎄", "Midwinter festival", gift ? 5 : feastOrder(s, now) ? 2 : 1, gift);
  }
  if (!plight && show("world")) {
    const c = openChapter(s, a), who = folkWaiting(s, now)[0];
    // Until they can be finished they are in the quest log (questlog.ts), not here.
    if (c && (!stageBlocker(s, a) || !c.stages[storyOf(s).stage])) add("story", c.icon, c.title, 6, true);
    if (who && !folkBlocker(s, who, now)) add("folk", FOLK[who].icon, `${FOLK[who].name} asks a favour`, 6, true);
    if (bountyBack(s, now)) add("bounty", "🎒", "The bounty party is back", 7, true);
    if (s.wager?.state === "offered") add("wager", "🎲", `${wagerText(s, s.wager).lord} bets against you`, 4, true);
  }
  const host = s.invited;
  if (host && !plight && (!host.read || rootedDue(s, th))) add("invited", "💌", !host.met ? `${host.name} invited you` : rootedDue(s, th) ? `A cart from ${host.name}` : `You are welcome, says ${host.name}`, 8, true);
  const wrote = plight ? undefined : lettersHere(s, s.time)[0];
  if (wrote) add("letter", "💌", `A letter from ${wrote.name}`, 5, true);
  const call = bankCalls(s, s.time);
  if (call) add("bank", "🏦", call === "ready" ? "Your savings are ready" : "A payment to the bank is near", call === "ready" ? 5 : 7, true);
  const hunt = plight ? null : treasureOf(s);
  if (hunt && (hunt.map || canJoin(s))) add("treasure", "🧩", hunt.map ? `Treasure: ${MAP_KINDS[hunt.map.kind].name.replace(/^The /, "the ")}` : "Three pieces of a map", hunt.map ? 3 : 6, !hunt.map);
  const paper = freshPaper(s);
  if (paper) add("paper", "📰", `The paper: ${paper.lead.head}`, 5, true);
  const pet = petNews(s);
  if (pet) add("pets", pet.icon, pet.title, 6, true);
  if (!plight && snowCalls(s, now)) add("snow", "❄️", "The children want a snowball fight", 3);
  if (!plight && !s.challenge && !rideBlocker(s, now)) add("balloon", "🎈", "The balloon is ready to go up", 3);
  const cup = plight ? null : tourAsks(s, now), what = cup && CONTESTS[contestOf(cup === "result" ? s.tour!.week : weekOf(now))];
  if (cup && what) add("tour", what.icon, cup === "result" ? `${what.name} is over` : `${what.name} is on`, cup === "result" ? 7 : 6, true);
  const day = plight || feastBlocker(s, now) ? null : feastOn(now);
  if (day) add("feast", FEASTS_OF_YEAR[day.id].icon, FEASTS_OF_YEAR[day.id].name, 6, true);
  const isle = plight ? null : isleAsks(s, now);
  if (isle) add("isle", "🏝️", isle === "asked" ? "Build an island together" : `${s.isle!.name}: the boat is full`, isle === "asked" ? 6 : 14, true);
  if (landsAsk(s, th)) add("lands", "🧭", "Settlers ask about other lands", 5, true);
  const boat = plight || s.challenge ? null : journeyAsks(s, now);
  if (boat) add("journey", "⛵", boat === "home" ? "The river boat is home" : boat === "choice" ? "The river boat waits for you" : `The boat has reached ${RIVERS[s.upriver!.run!.river].end.replace(/^The /, "the ")}`, 6, true);
  else if (!plight && !s.challenge && !journeyBlocker(s, "reeds", now)) add("journey", "⛵", "The river boat is ready", 2);
  const chest = plight ? null : capsuleNews(s, now);
  if (chest) add("capsule", "⏳", chest === "dig" ? "Time to dig up the capsule" : "Bury a time capsule", chest === "dig" ? 6 : 2, chest === "dig");
  const fair = plight ? null : showNews(s, a, now);
  if (fair) add("bloom", fair.stage === "result" ? "🎀" : "💐", fair.title, fair.stage === "enter" ? 4 : 6, true);
  const pupil = plight ? null : apprenticeNews(s, a, now);
  if (pupil) add("apprentice", pupil.stage === "show" ? "🏅" : "🎓", pupil.title, pupil.stage === "start" ? 4 : 6, true);
  const cooking = plight ? null : kitchenNews(s, a, now);
  if (cooking) add("kitchen", "🍲", cooking.title, cooking.first ? 5 : 2, cooking.first);
  if (s.mystery && awaitsJudging(s.mystery)) add("mystery", "🪶", "The Magpie waits to be judged", 6, true);
  else if (s.mystery && !s.mystery.over) add("mystery", "🔎", `Missing: ${THINGS[s.mystery.thing].name}`, 5, true);
  if (s.jobs) { const ready = jobsReady(s, a) > 0; add("jobs", "📋", "Town jobs", ready ? 6 : 5, ready); }
  // One line for all that starts afresh each day: its list is the first page of the quest log.
  if (!plight && show("town") && dayLeft(dayList(s, a, now)) > 0) add("today", "📅", "Left to do today", 3);
  if (s.challenge && !plight) add("challenge", "🏁", "Weekly challenge", 9);
  const camps = campsAt(s, now).length;
  if (camps) add("camps", "⛺", camps === 1 ? "A bandit camp" : `${camps} bandit camps`, 3);
  const plans = plansOf(s).length;
  if (plans) add("plans", "📐", `Town plans: ${plans} to build`, 2);
  const eve = plight || s.challenge ? null : lanternTime(s, now);
  if (eve?.open && !lanternBlocker(s, eve.night, now)) add("lantern", "🏮", "The lantern market is open", 5, true);
  const ripe = plight ? 0 : ripeFields(s, now).length;
  if (ripe) add("fields", "🌾", ripe === 1 ? "A field is ripe" : `${ripe} fields are ripe`, 5, true);
  else if (!plight && !s.challenge && fieldsWait(s, th)) add("fields", "🌾", "Choose what your farms sow", 2);
  // Under the town.
  const below = plight ? null : underCall(s, a, now);
  if (below) add("under", "⛏️", { start: "What is under the Town Hall?", through: "The diggers are through", ripe: "Mushrooms to pick", stock: "Lay food by for the winter", idle: "Something hollow under the town" }[below], below === "through" ? 5 : below === "ripe" ? 3 : 2);
  // A game left half played; a new one is on the list of the day.
  if (!plight && diceOf(s).live && !diceOf(s).live!.over && !diceBlocker(s, now)) add("dice", "🎲", "Your turn at the dice table", 3);
  if (!plight && !bandBlocker(s) && concertLeft(s, now)) add("band", "🎻", partsIn(bandOf(s)).length < 2 ? "Would-be players at the bandstand" : "The band could give a concert", 2);
  if (!plight && !skyBlocker(s) && chartsLeft(s, now) > 0 && skyClear(s, now)) add("stars", "🌟", "The stars are out", 1);
  const suit = plight ? null : courtCall(s, th, now);
  if (suit) add("court", "⚖️", `At court: ${MATTERS[suit.matter].name.replace(/^The/, "the")}`, 2);
  if (!plight && saleCall(s, a.townhallLevel, now)) add("sale", "🏷️", `For sale: ${saleName(lotsOf(s, now)[0]).replace(/^The/, "the")}`, 2);
  // The games: a day to hold in spring, and the winter before it to get ready in.
  if (th >= GAMES_TOWNHALL && !plight && !s.challenge && athletes(s, now).length >= 6) {
    const g = gamesNow(s, now);
    if (g.open) add("games", "🏆", `Games day against ${g.town}`, 4, true);
    else if (seasonAt(s, now).season === "winter" && !EVENT_IDS.some((e) => outPractising(s, e, now))) add("games", "🏆", "Get ready for the games", 1);
  }
  const guest = plight || s.challenge ? null : hallGuest(s, th, now);
  if (guest) add("hall", "🕯️", `${guest.name} would like to see your hall`, 2);
  if (th >= SMUGGLER_TOWNHALL && isNight(now)) add("night", "🌙", "The smuggler's night market", 1);
  // A stable sort, so notices of the same weight keep the order above and do not jump about.
  return out.sort((x, y) => y.weight - x.weight);
}

/** What the badge on Notices says: the notices that want an answer, and not how much advice there is. */
export const asking = (items: InboxItem[]) => items.reduce((n, i) => n + (i.ask ? 1 : 0), 0);
