// Commands for the world beyond the town: explorers, outposts, boats.

import type { Resource } from "./config";
import { chronicle } from "./chronicle";
import { canAfford, pay, type Result } from "./commands";
import { BOAT_MS, boatBlocker, boatCost, boatName, pilotFee, portById, portTrade, voyageBlocker, voyageTime } from "./fleet";
import { advance, analyze, type GameState } from "./sim";
import { OUTPOSTS, OUTPOST_MS, RINGS, lostPlace, outpostBlocker, outpostCost, outpostOf, surveyBlocker, surveyTime, type OutpostKind } from "./wilds";

const no = (error: string): Result => ({ ok: false, error });

/** Send explorers to a lost place on the world map. */
export function explorePlace(state: GameState, id: number, now: number): Result {
  const s = advance(state, now), a = analyze(s), p = lostPlace(id), why = surveyBlocker(s, a, p);
  if (why || !p) return no(why ?? "There is no such place");
  const { cost } = RINGS[p.ring];
  if (!canAfford(s.resources, cost)) return no("Not enough supplies");
  const next = structuredClone(s);
  pay(next, cost);
  next.survey = { place: id, departs: now, returns: now + surveyTime(p, a.horses, s) };
  chronicle(next, now, "Explorers set out into the mist.");
  return { ok: true, state: next };
}

/** Found an outpost, or make it one level bigger. */
export function growOutpost(state: GameState, kind: OutpostKind, now: number): Result {
  if (!Object.hasOwn(OUTPOSTS, kind)) return no("There is no such outpost");
  const s = advance(state, now), why = outpostBlocker(s, analyze(s), kind);
  if (why) return no(why);
  const have = outpostOf(s, kind), to = (have?.level ?? 0) + 1, cost = outpostCost(kind, to);
  if (!canAfford(s.resources, cost)) return no("Not enough resources");
  const next = structuredClone(s);
  pay(next, cost);
  if (have) outpostOf(next, kind)!.level = to;
  else next.outposts = [...(next.outposts ?? []), { kind, level: 1, since: now, next: now + OUTPOST_MS }];
  chronicle(next, now, have ? `The ${OUTPOSTS[kind].name.toLowerCase()} grew to level ${to}.` : `The town founded a ${OUTPOSTS[kind].name.toLowerCase()}. ${OUTPOSTS[kind].text}`);
  return { ok: true, state: next };
}

/** Lay down a new boat at the shipyard. */
export function buildBoat(state: GameState, now: number): Result {
  const s = advance(state, now), why = boatBlocker(s, analyze(s));
  if (why) return no(why);
  const owned = s.fleet?.length ?? 0, cost = boatCost(owned);
  if (!canAfford(s.resources, cost)) return no("Not enough resources");
  const next = structuredClone(s);
  pay(next, cost);
  const boat = { id: owned + 1, name: boatName(owned + 1), ready: now + BOAT_MS };
  next.fleet = [...(next.fleet ?? []), boat];
  chronicle(next, now, `The shipwrights laid the keel of the ${boat.name}.`);
  return { ok: true, state: next };
}

/** Send a boat to a far port with a cargo to trade, with or without a pilot. */
export function sendBoat(state: GameState, boatId: number, portId: number, good: Resource, amount: number, piloted: boolean, now: number): Result {
  const s = advance(state, now), p = portById(portId), why = voyageBlocker(s, analyze(s), boatId, p, good, amount, now);
  if (why || !p) return no(why ?? "There is no such port");
  const fee = piloted ? pilotFee(good, amount) : 0;
  if (s.resources.coins < fee) return no("Not enough coins for a pilot");
  const next = structuredClone(s);
  pay(next, { [good]: amount });
  next.resources.coins -= fee;
  const n = (next.voyageSeq ?? 0) + 1, boat = next.fleet!.find((b) => b.id === boatId)!;
  next.voyageSeq = n;
  boat.voyage = { n, port: p.id, good, amount, brings: portTrade(s, p, good, amount), departs: now, returns: now + voyageTime(s, p), piloted };
  chronicle(next, now, `The ${boat.name} sailed for ${p.name} with ${amount.toLocaleString("en")} ${good}.`);
  return { ok: true, state: next };
}
