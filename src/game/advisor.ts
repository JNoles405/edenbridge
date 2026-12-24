// The advisor: the town's most pressing problems, worst first, each with the
// quickest fix. Pure: it reads a state, its analysis and its net rates.

import { BUILDINGS, RESOURCE_META, upgradeCost, type BuildingType, type Resource } from "./config";
import { MERCHANT_GOODS, type MerchantGood } from "./merchant";
import type { GoalShow } from "./goals";
import { contentmentOf } from "./mood";
import { DISASTERS, omenAt, preparedness } from "./omens";
import { WORLD_EVENTS, worldEventAt } from "./worldevents";
import { gameShare, planOf } from "./hunting";
import { colonyEats, colonyFed } from "./colony";
import { PLAYS, theatreOf, troupeAt } from "./theatre";
import { THEFT_TALK_MS, watchedHomes } from "./watch";
import { shipIn } from "./ships";
import { packetIn, packetLanding } from "./packet";
import { yardLevel } from "./fleet";
import { seasonAt } from "./seasons";
import { PREP_ORDER, nextRace, prepsFor } from "./stables";
import type { Analysis, GameState, netRates } from "./sim";

export type AdviceFix = GoalShow | { id: number };

export interface Advice {
  /** 3 urgent, 2 soon, 1 worth knowing. */
  level: 1 | 2 | 3;
  icon: string;
  text: string;
  fix?: AdviceFix;
  fixLabel?: string;
}

const name = (t: BuildingType) => BUILDINGS[t].name.toLowerCase();
const hm = (hours: number) => (hours < 1 ? `${Math.max(1, Math.round(hours * 60))} minutes` : `${Math.round(hours * 10) / 10} hours`);

export function advise(s: GameState, a: Analysis, rates: ReturnType<typeof netRates>): Advice[] {
  const out: Advice[] = [];
  const unlocked = (t: BuildingType) => BUILDINGS[t].unlockAt <= a.townhallLevel;

  for (const b of s.buildings) {
    if (b.fire) out.push({ level: 3, icon: "🔥", text: `The ${name(b.type)} is on fire!`, fix: { id: b.id }, fixLabel: "Look" });
    else if (b.strike) out.push({ level: 3, icon: "✊", text: `Workers at the ${name(b.type)} are on strike.`, fix: { id: b.id }, fixLabel: "Settle it" });
    else if (b.flood) out.push({ level: 2, icon: "🌊", text: `The ${name(b.type)} is flooded and idle.`, fix: { id: b.id }, fixLabel: "Look" });
  }

  // An omen, or a disaster under way.
  const omen = omenAt(s, s.time);
  if (omen) {
    const d = DISASTERS[omen.kind], p = preparedness(s, omen.kind);
    const label = `Build a ${name(d.fix)}`;
    if (omen.phase === "omen") out.push(p.ready
      ? { level: 1, icon: d.icon, text: `${d.omen} The town is ready for it.` }
      : { level: 3, icon: d.icon, text: `${d.omen} It strikes in ${hm((omen.strikeAt - s.time) / 3_600_000)}. ${d.prepare} (${p.have} of ${p.need}.)`, fix: { build: d.fix }, fixLabel: label });
    else out.push(p.ready
      ? { level: 1, icon: d.icon, text: `${d.name}, but the town was ready: little harm done.` }
      : { level: 3, icon: d.icon, text: `${d.struck} ${d.prepare} (${p.have} of ${p.need}.)`, fix: { build: d.fix }, fixLabel: label });
  }

  // Wolves after the herds, and woods hunted thin.
  if (s.woods) {
    const lodge = s.buildings.find((b) => b.type === "lodge" && b.level >= 1), plan = planOf(s);
    if (s.woods.pack >= 2 && !(lodge && plan === "wolves")) out.push({ level: 3, icon: "🐺", text: `${s.woods.pack} wolves are after the herds.`, fix: lodge ? { id: lodge.id } : { build: "lodge" }, fixLabel: lodge ? "Send the hunters" : "Build a hunting lodge" });
    else if (s.woods.pack === 0 && lodge && plan === "wolves") out.push({ level: 1, icon: "🐺", text: "The wolves are gone. The hunters can go back to the game.", fix: { id: lodge.id }, fixLabel: "Look" });
    else if (lodge && plan !== "spare" && gameShare(s) < 0.35) out.push({ level: 2, icon: "🦌", text: "The woods are nearly empty of game. Spare them for a while.", fix: { id: lodge.id }, fixLabel: "Look" });
  }

  // Thieves, where nobody keeps watch.
  const theft = s.lastTheft;
  if (theft && !theft.caught && s.time < theft.at + THEFT_TALK_MS && watchedHomes(s) < 0.5) {
    const idle = s.buildings.find((b) => b.type === "watchhouse" && b.level >= 1 && !(b.workers ?? 0));
    out.push({ level: 2, icon: "🏮", text: idle ? "A thief got away: nobody is on duty at the watch house." : "A thief got away. Watchmen catch most of them where they can see.", fix: idle ? { id: idle.id } : { build: "watchhouse" }, fixLabel: idle ? "Look" : "Build a watch house" });
  }

  if (s.colony && s.colony.larder < 2 * colonyEats(s.colony.folk)) out.push({ level: colonyFed(s.colony) ? 1 : 2, icon: "🥖", text: `${s.colony.name} is ${colonyFed(s.colony) ? "running out of bread" : "hungry, and people are leaving"}. Send some from the map.` });
  if (s.colony && s.vale?.band && !s.vale.guard) out.push({ level: 3, icon: "⚔️", text: `${s.vale.band.strength} bandits reach ${s.colony.name} in ${hm((s.vale.band.at - s.time) / 3_600_000)}, and no soldiers are there. Send some from the map.` });
  const troupe = troupeAt(s, s.time), stage = theatreOf(s);
  if (troupe && stage && !s.theatre?.show) out.push({ level: 1, icon: "🎭", text: `Travelling players are in town for ${hm((troupe.until - s.time) / 3_600_000)} with “${PLAYS[troupe.play].name}”.`, fix: { id: stage.id }, fixLabel: "To the theatre" });

  // What the whole realm is living through.
  const world = worldEventAt(s.time);
  if (world) out.push({ level: 1, icon: WORLD_EVENTS[world.id].icon, text: `${WORLD_EVENTS[world.id].name}: ${WORLD_EVENTS[world.id].text} (for ${hm((world.endsAt - s.time) / 3_600_000)} more)` });

  // Food: bread and fish together.
  const food = s.resources.bread + s.resources.fish, foodRate = rates.bread + rates.fish;
  if (a.residents > 0 && foodRate < -0.01) {
    const hours = food / -foodRate;
    if (hours < 6) {
      const fix: GoalShow = s.resources.grain > 40 && unlocked("bakery") ? { build: "bakery" } : { build: "farm" };
      out.push({ level: hours < 2 ? 3 : 2, icon: "🍞", text: food < 1 ? "The town has no food: cottages pay half and grow unhappy." : `Food runs out in ${hm(hours)}.`, fix, fixLabel: `Build a ${name(fix.build)}` });
    }
  }
  // Wood, when something burns or uses it faster than it is cut.
  if (rates.wood < -0.01) {
    const hours = s.resources.wood / -rates.wood;
    if (hours < 3) out.push({ level: hours < 1 ? 3 : 2, icon: "🪵", text: `Wood runs out in ${hm(hours)}.`, fix: { build: "woodcutter" }, fixLabel: "Build a woodcutter" });
  }

  // Buildings that cannot work for want of a road.
  const cut = s.buildings.find((b) => b.level >= 1 && BUILDINGS[b.type].needsRoad !== false && a.reports.get(b.id)?.connected === false);
  if (cut) out.push({ level: 2, icon: "🛤️", text: `The ${name(cut.type)} has no road to the Town Hall.`, fix: { id: cut.id }, fixLabel: "Show it" });

  const contentment = contentmentOf(s);
  if (contentment < 40) out.push({ level: 2, icon: "😟", text: `The town is unhappy (mood ${Math.round(contentment)}). Work slows and strikes may follow.`, fix: { panel: "mood" }, fixLabel: "Why?" });

  // Hands and jobs.
  if (a.idle > 0) {
    const room = s.buildings.find((b) => { const r = a.reports.get(b.id); return r?.active && r.jobs > 0 && (b.workers ?? 0) < r.jobs; });
    out.push(room
      ? { level: 1, icon: "🧑‍🔧", text: `${a.idle} ${a.idle === 1 ? "resident has" : "residents have"} no work, and the ${name(room.type)} has room.`, fix: { id: room.id }, fixLabel: "Staff it" }
      : { level: 1, icon: "🧑‍🔧", text: `${a.idle} ${a.idle === 1 ? "resident has" : "residents have"} no work. Build a workplace.`, fix: { build: "woodcutter" }, fixLabel: "Build a woodcutter" });
  }
  const empty = a.workersNeeded - a.assigned;
  if (a.idle === 0 && empty > 0) out.push({ level: 1, icon: "🏠", text: `${empty} ${empty === 1 ? "job is" : "jobs are"} empty: the town needs more residents.`, fix: { build: "house" }, fixLabel: "Build a cottage" });
  if (a.sick > 0) out.push({ level: 1, icon: "🤒", text: `${a.sick} ${a.sick === 1 ? "resident is" : "residents are"} ill and cannot work.`, fix: { panel: "mood" }, fixLabel: "Mood" });

  // The midsummer race is close and the horse is not ready.
  if (a.horses > 0) {
    const race = nextRace(s, s.time), left = race.at - s.time, todo = PREP_ORDER.length - prepsFor(s, race.year).length;
    const yard = s.buildings.find((b) => b.type === "stables" && b.level >= 1);
    if (left < 2 * 3_600_000 && todo > 0 && yard) out.push({ level: 1, icon: "🐎", text: `The midsummer race is in ${hm(left / 3_600_000)}, and your horse could be better prepared.`, fix: { id: yard.id }, fixLabel: "Stables" });
  }

  // An idle boat, or explorers with somewhere to go.
  const yard = s.buildings.find((b) => b.type === "shipyard");
  const idle = yard && yardLevel(s, a) && seasonAt(s, s.time).season !== "winter" ? s.fleet?.find((b) => !b.voyage && b.ready <= s.time) : undefined;
  if (yard && idle) out.push({ level: 1, icon: "⛵", text: `The ${idle.name} lies idle in port. Load her with goods for a far port.`, fix: { id: yard.id }, fixLabel: "See the shipyard" });
  if (s.relics?.length && a.townhallLevel >= BUILDINGS.museum.unlockAt && !s.buildings.some((b) => b.type === "museum"))
    out.push({ level: 1, icon: "🏺", text: `${s.relics.length === 1 ? "A find is" : `${s.relics.length} finds are`} gathering dust. A museum would show them, and whole sets help the town.`, fix: { build: "museum" }, fixLabel: "Build a museum" });
  // The packet barge leaves soon with a crate that could be filled now.
  const packet = packetIn(s), wharf = packet && packetLanding(s, a);
  if (wharf && packet.leavesAt - s.time < 45 * 60_000 && packet.crates.some((c) => !c.full && s.resources[c.good] >= c.amount)) out.push({ level: 1, icon: "🛶", text: `The barge leaves in ${hm((packet.leavesAt - s.time) / 3_600_000)}, and you have goods for an empty crate.`, fix: { id: wharf.id }, fixLabel: "See the landing" });
  // A ship in the harbour with trade left to do.
  const ship = shipIn(s), quay = s.buildings.find((b) => b.type === "harbour");
  if (ship && quay && (ship.settlers > 0 || ship.wants.some((l) => !l.done))) out.push({ level: 1, icon: "⛵", text: `${ship.name} sails in ${hm((ship.leavesAt - s.time) / 3_600_000)}${ship.settlers ? `, and ${ship.settlers} settlers wait aboard` : ", with room still in its hold"}.`, fix: { id: quay.id }, fixLabel: "Harbour" });

  // Full stores waste what is made.
  const full = (Object.keys(rates) as (keyof typeof rates)[]).find((r) => r !== "coins" && rates[r] > 0.01 && s.resources[r] >= a.storage - 0.5);
  if (full && unlocked("warehouse")) out.push({ level: 1, icon: "📦", text: `The ${full} store is full: new ${full} is wasted.`, fix: { build: "warehouse" }, fixLabel: "Build a warehouse" });

  // What the next Town Hall waits for: a store too small to hold the cost, or goods the coins could buy.
  const hall = s.buildings.find((b) => b.type === "townhall");
  if (hall && !hall.construction && hall.level >= 2 && hall.level < BUILDINGS.townhall.maxLevel) {
    const need = Object.entries(upgradeCost("townhall", hall.level + 1)) as [Resource, number][];
    const big = need.find(([r, n]) => r !== "coins" && n > a.storage);
    const buy = need.find(([r, n]) => Object.hasOwn(MERCHANT_GOODS, r) && a.townhallLevel >= MERCHANT_GOODS[r as MerchantGood] && s.resources[r] < n);
    if (big) out.push({ level: 1, icon: "🏛️", text: `The next Town Hall takes ${big[1].toLocaleString("en")} ${RESOURCE_META[big[0]].label.toLowerCase()}, more than the stores can hold (${Math.round(a.storage).toLocaleString("en")}).`, fix: { build: "warehouse" }, fixLabel: "Build a warehouse" });
    else if (buy && s.resources.coins > 2 * (need.find(([r]) => r === "coins")?.[1] ?? 0)) out.push({ level: 1, icon: "🧱", text: `The next Town Hall is short of ${RESOURCE_META[buy[0]].label.toLowerCase()}, and the treasury is full. The builders' merchant sells it at the Trading Post.`, fix: s.buildings.some((b) => b.type === "tradepost") ? { select: "tradepost" } : { build: "tradepost" }, fixLabel: "Trading Post" });
  }

  return out.sort((x, y) => y.level - x.level);
}
