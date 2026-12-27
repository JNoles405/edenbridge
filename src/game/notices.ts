// Notices: what happened between two states that a player away from the
// screen would want to hear about (buildings finished, studies done, an
// expedition home, bandits sighted, fire, strikes, omens). Pure: the page
// turns these into phone notifications (components/notify.ts).

import { valeText } from "./vale";
import { LORD, LORD_CHAPTERS } from "./warlord";
import { BUILDINGS, RESOURCE_META, isWay } from "./config";
import { cartsComing } from "./aid";
import { DISASTERS, omenAt } from "./omens";
import { TECHS, hasTech, studiesOf } from "./research";
import { HEROES } from "./heroes";
import { campsAt } from "./camps";
import { lostPlace } from "./wilds";
import { portById } from "./fleet";
import { askText } from "./weddings";
import { RIVERS, STOP, STOPS } from "./journey";
import type { GameState } from "./sim";
import { WORKS, WORK_TOP, isWork } from "./works";

export interface Notice {
  title: string;
  body: string;
  /** Same tag replaces an earlier notice of the same kind. */
  tag: string;
}

const name = (s: GameState) => s.name ?? "Your town";

export function notices(prev: GameState, next: GameState): Notice[] {
  const out: Notice[] = [];
  const before = new Map(prev.buildings.map((b) => [b.id, b]));
  const done: string[] = [];
  for (const b of next.buildings) {
    const p = before.get(b.id);
    if (p?.construction && !b.construction && !isWay(b.type) && !(isWork(b.type) && b.level > 1)) done.push(`${BUILDINGS[b.type].name}${b.level > 1 ? ` (level ${b.level})` : ""}`);
    if (b.fire && !p?.fire) out.push({ title: "🔥 Fire!", body: `The ${BUILDINGS[b.type].name.toLowerCase()} in ${name(next)} is burning.`, tag: `fire-${b.id}` });
    if (b.strike && !p?.strike) out.push({ title: "✊ Strike", body: `Workers at the ${BUILDINGS[b.type].name.toLowerCase()} have put down their tools.`, tag: `strike-${b.id}` });
  }
  for (const b of next.buildings) if (isWork(b.type) && b.level > (before.get(b.id)?.level ?? 0) && b.level > 1) out.push({ title: "🏛️ A stage is finished", body: b.level >= WORK_TOP ? WORKS[b.type].done : `${WORKS[b.type].stages[b.level - 2].name}: done. The ${BUILDINGS[b.type].name.toLowerCase()} in ${name(next)} is ready for its next stage.`, tag: `work-${b.type}` });
  if (done.length) out.push({ title: "🔨 Building finished", body: `${done.join(", ")} ${done.length === 1 ? "is" : "are"} ready in ${name(next)}.`, tag: "built" });
  for (const study of studiesOf(prev)) if (hasTech(next, study.id)) out.push({ title: "📚 Study complete", body: `${TECHS[study.id].name} is done. Time to pick the next one.`, tag: "research" });
  const wrote = next.post?.away.find((p) => p.at <= next.time && p.at > prev.time);
  if (wrote) out.push({ title: `💌 A letter from ${wrote.name}`, body: `${wrote.name} ${wrote.surname} has written home to ${name(next)}.`, tag: "letter" });
  const nest = next.bank?.nest;
  if (nest && nest.at <= next.time && nest.at > prev.time) out.push({ title: "🏦 Your savings are ready", body: `${nest.pays.toLocaleString("en")} coins are waiting in the bank of ${name(next)}.`, tag: "bank" });
  if ((next.bank?.loan?.missed ?? 0) > (prev.bank?.loan?.missed ?? 0)) out.push({ title: "🏦 A payment was missed", body: `${name(next)} could not pay the bank. The clerk will call again in 8 hours.`, tag: "bank" });
  const exp = next.expedition;
  if (exp && exp.back <= next.time && exp.back > prev.time) out.push({ title: "🧭 The expedition is back", body: "Come and hear what they found.", tag: "expedition" });
  if (next.weds?.ask && next.weds.ask.at !== prev.weds?.ask?.at) { const a = askText(next.weds.ask); out.push({ title: `${a.icon} ${a.title}`, body: a.text, tag: "family" }); }
  if ((next.woods?.pack ?? 0) >= 2 && (prev.woods?.pack ?? 0) < 2) out.push({ title: "🐺 Wolves", body: `A pack is after the herds of ${name(next)}.`, tag: "wolves" });
  if (next.vale?.band && !prev.vale?.band && next.colony) out.push({ title: `⚔️ Bandits near ${next.colony.name}`, body: `${next.vale.band.strength} of them. Send soldiers to stand guard.`, tag: "vale" });
  if (next.vale?.ask && next.vale.ask.at !== prev.vale?.ask?.at) { const a = valeText(next, next.vale.ask); out.push({ title: `${a.icon} ${a.title}`, body: a.text, tag: "vale" }); }
  if (next.raid && !prev.raid) out.push({ title: "🗡️ Bandits sighted", body: `${next.raid.strength} bandits are on the road to ${name(next)}.`, tag: "raid" });
  if (next.lord && next.lord.stage !== prev.lord?.stage) {
    const l = next.lord.stage, body = l === "envoy" ? `${LORD.name} asks ${name(next)} for tribute.` : l === "spy" ? `Somebody in ${name(next)} is spying for ${LORD.hold}.` : l === "march" ? `${next.lord.strength} men are camped in sight of ${name(next)}.` : null;
    if (body) out.push({ title: `${LORD.icon} ${LORD_CHAPTERS[l]}`, body, tag: "lord" });
  }
  const boat = next.upriver?.run;
  if (boat && boat.at <= next.time && boat.at > prev.time) out.push(boat.home ? { title: "⛵ The river boat is home", body: `The crew is on the quay at ${name(next)}, with a story to tell.`, tag: "journey" }
    : { title: "⛵ The river boat waits for you", body: boat.step >= STOPS ? RIVERS[boat.river].there : STOP[boat.stops[boat.step]].text, tag: "journey" });
  const known = new Set(campsAt(prev, prev.time).map((c) => c.id));
  const pitched = campsAt(next, next.time).filter((c) => !known.has(c.id));
  if (pitched.length && prev.time > 0) out.push({ title: "⛺ A bandit camp", body: `Bandits have pitched camp near ${name(next)}. Raids will come more often while it stands.`, tag: "camp" });
  if (next.lastRace && next.lastRace.at !== prev.lastRace?.at) out.push(next.lastRace.place === 1
    ? { title: "🏆 Your horse won!", body: `First in the midsummer race: ${next.lastRace.coins.toLocaleString("en")} coins for ${name(next)}.`, tag: "race" }
    : { title: "🐎 The midsummer race", body: `${next.lastRace.runners[0].name} won. Your horse came home number ${next.lastRace.place}.`, tag: "race" });
  if (next.packet?.home && next.packet.slot === prev.packet?.slot && !prev.packet.home && next.packet.crates.some((c) => c.full)) out.push({ title: "🛶 The barge is home", body: `It brought building materials to ${name(next)}${next.packet.home.keystone ? ", and a keystone" : ""}.`, tag: "packet" });
  for (const { town, aid } of cartsComing(prev)) if (next.aid?.[town.id]?.at === aid.at && next.aid[town.id].got !== undefined) out.push({ title: "🛒 A cart is in", body: `${town.name} sent ${next.aid[town.id].got} ${RESOURCE_META[aid.good].label.toLowerCase()} to ${name(next)}.`, tag: "aid" });
  if (next.ship && next.ship.slot !== prev.ship?.slot && next.time < next.ship.leavesAt) out.push({ title: "⛵ A ship is in", body: `${next.ship.name} has moored at ${name(next)} with goods to trade.`, tag: "ship" });
  if (next.lastSurvey && next.lastSurvey.at !== prev.lastSurvey?.at) out.push({ title: "🗺️ The explorers are back", body: `They have been to ${lostPlace(next.lastSurvey.place)?.name.replace(/^The /, "the ")}, and found something for the museum.`, tag: "survey" });
  if (next.lastMarch && next.lastMarch.at !== prev.lastMarch?.at) out.push({ title: "⚔️ The army is home", body: next.lastMarch.won ? `They cleared ${lostPlace(next.lastMarch.place)?.name.replace(/^The /, "the ")} and carried the hoard home.` : "They were beaten back. The wounded need rest.", tag: "march" });
  if (next.lastVoyage && next.lastVoyage.n !== prev.lastVoyage?.n) out.push({ title: next.lastVoyage.storm ? "⛈️ A boat limps home" : "⛵ A boat is home", body: `The ${next.lastVoyage.boat} is back from ${portById(next.lastVoyage.port)?.name} with her cargo${next.lastVoyage.storm ? ", half of it lost to a storm" : ""}.`, tag: "voyage" });
  for (const h of prev.heroes ?? []) if (h.until <= next.time && h.until > prev.time) out.push({ title: "🍺 A hero moves on", body: `${HEROES[h.id].name} has left the service of ${name(next)}.`, tag: `hero-${h.id}` });
  if (prev.scouting && !next.scouting) out.push({ title: "🧭 The scouts are back", body: "Come and see what they found.", tag: "scouts" });
  const o1 = omenAt(prev, prev.time), o2 = omenAt(next, next.time);
  if (o2 && o2.phase !== o1?.phase) {
    const d = DISASTERS[o2.kind];
    out.push(o2.phase === "omen" ? { title: `${d.icon} An omen`, body: d.omen, tag: "omen" } : { title: `${d.icon} ${d.name}!`, body: d.struck, tag: "omen" });
  }
  return out;
}
