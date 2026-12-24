// What the player does with the army (army.ts): train, send home, give standing
// orders, and march on a bandit camp. Pure, like every command.

import {
  TACTICS, TROOPS, TROOP_META, addForce, bedsOf, crewedLevel, fight, foeOf, noForce, readyForce, sizeOf, soldiersOf, trainName, trainSeconds,
  type Force, type Tactic, type Troop,
} from "./army";
import { attackForce, campLoot, campsAt, type Camp } from "./camps";
import { chronicle } from "./chronicle";
import { canAfford, pay, sendCaravan, type Result } from "./commands";
import type { Resource, ResourceBag } from "./config";
import { HAUL, enginesOf, hauledHome, haulBlocker, soften } from "./engines";
import { ROBBERS, placeBlocker } from "./marches";
import { lostPlace, surveyTime } from "./wilds";
import { advance, analyze, type Analysis, type GameState } from "./sim";

export const trainCost = (t: Troop, n: number) => Object.fromEntries(Object.entries(TROOP_META[t].cost).map(([r, v]) => [r, (v as number) * n])) as ResourceBag;

/** Why `n` more of a kind cannot be trained now, or null. */
export function trainBlocker(s: GameState, a: Pick<Analysis, "idle" | "horses">, t: Troop, n: number): string | null {
  if (!crewedLevel(s, TROOP_META[t].at)) return `Needs ${t === "bow" ? "an archery range" : "a barracks"} with somebody at work in it`;
  if (t === "horse" && a.horses <= 0) return "Needs working stables";
  if (s.army?.training?.some((x) => TROOP_META[x.troop].at === TROOP_META[t].at)) return `The ${trainName(t)} is busy`;
  if (soldiersOf(s) + n > bedsOf(s)) return "No beds left: upgrade the barracks or the range";
  if (a.idle < n) return "Not enough people without work";
  if (!canAfford(s.resources, trainCost(t, n))) return "Not enough goods";
  return null;
}

const whole = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max;

export function trainTroops(state: GameState, t: Troop, n: number, now: number): Result {
  const s = structuredClone(advance(state, now));
  if (!TROOPS.includes(t) || !whole(n, 200) || n < 1) return { ok: false, error: "Nobody to train" };
  const why = trainBlocker(s, analyze(s), t, n);
  if (why) return { ok: false, error: why };
  pay(s, trainCost(t, n));
  s.army ??= { ready: noForce() };
  s.army.training = [...(s.army.training ?? []), { troop: t, n, startedAt: now, endsAt: now + trainSeconds(s, t, n) * 1000 }];
  return { ok: true, state: s };
}

/** Send soldiers back to ordinary life. */
export function dismissTroops(state: GameState, t: Troop, n: number, now: number): Result {
  const s = structuredClone(advance(state, now));
  if (!TROOPS.includes(t) || !whole(n, readyForce(s)[t]) || n < 1) return { ok: false, error: "No such soldiers at home" };
  s.army!.ready[t] -= n;
  return { ok: true, state: s };
}

export function setTactic(state: GameState, tactic: Tactic, now: number): Result {
  if (!TACTICS.includes(tactic)) return { ok: false, error: "No such tactic" };
  const s = structuredClone(advance(state, now));
  s.army = { ...(s.army ?? { ready: noForce() }), tactic };
  return { ok: true, state: s };
}

export const campFoe = (s: GameState, c: Camp) => foeOf(s.seed, 5_000 + c.id, c.strength);

export function marchBlocker(s: GameState, a: Analysis, id: number, send: Force, militia: boolean, now: number): string | null {
  if (!campsAt(s, now).some((c) => c.id === id)) return "No camp there now";
  if (!TROOPS.every((t) => whole(send[t], readyForce(s)[t]))) return "Not that many soldiers are ready";
  if (!militia && !sizeOf(send)) return "Nobody is marching";
  if (militia && s.resources.bread < attackForce(s, a).bread) return `The militia needs ${attackForce(s, a).bread} bread`;
  return null;
}

/** March on a camp with the soldiers named, and the militia too if asked. */
export function marchOnCamp(state: GameState, id: number, send: Force, tactic: Tactic, militia: boolean, now: number, catapults = 0): Result {
  if (!TACTICS.includes(tactic)) return { ok: false, error: "No such tactic" };
  const s = structuredClone(advance(state, now)), a = analyze(s);
  const why = marchBlocker(s, a, id, send, militia, now) ?? haulBlocker(s, send, catapults);
  if (why) return { ok: false, error: why };
  const camp = campsAt(s, now).find((c) => c.id === id)!, help = militia ? attackForce(s, a) : { force: 0, bread: 0 };
  s.resources.bread -= help.bread;
  const who = sizeOf(send) ? "The army" : "The militia";
  const b = fight(s, now, soften(campFoe(s, camp), catapults), "camp", addForce(send, noForce()), help.force, tactic);
  if (catapults) {
    b.engines = catapults;
    s.engines = { ...enginesOf(s), catapult: enginesOf(s).catapult - catapults + hauledHome(catapults, b.won) };
  }
  if (b.won) {
    b.loot = campLoot(camp);
    // Goods beyond what the stores hold are left behind.
    for (const [r, v] of Object.entries(b.loot) as [Resource, number][]) s.resources[r] = r === "coins" ? s.resources[r] + v : Math.max(s.resources[r], Math.min(a.storage, s.resources[r] + v));
    s.reputation = (s.reputation ?? 0) + 2;
    s.campsCleared = [...(s.campsCleared ?? []), id].slice(-20);
    chronicle(s, now, `${who} burned a bandit ${camp.den ? "stronghold" : "camp"} of ${camp.strength} and brought back ${b.loot.coins} coins.`);
  } else chronicle(s, now, `${who} (${b.power}) was beaten back from a bandit camp of ${camp.strength}.`);
  s.lastCamp = { id, won: b.won, coins: b.loot?.coins ?? 0 };
  return { ok: true, state: s };
}

const refuse = (error: string): Result => ({ ok: false, error });
/** Why these soldiers cannot leave, or null. */
export function sendBlocker(s: GameState, send: Force): string | null {
  if (!TROOPS.every((t) => whole(send[t], readyForce(s)[t]))) return "Not that many soldiers are ready";
  return sizeOf(send) ? null : "Nobody is marching";
}

/** March on the band in a lost place. They fight when they get there, and are home when the journey ends. */
export function marchOnPlace(state: GameState, id: number, send: Force, tactic: Tactic, now: number, catapults = 0): Result {
  if (!TACTICS.includes(tactic)) return refuse("No such tactic");
  const s = structuredClone(advance(state, now)), a = analyze(s), p = lostPlace(id), why = placeBlocker(s, a, p) ?? sendBlocker(s, send) ?? haulBlocker(s, send, catapults);
  if (why || !p) return refuse(why ?? "There is no such place");
  const trip = Math.round(surveyTime(p, a.horses, s) * (catapults ? HAUL : 1)), army = s.army!;
  army.ready = addForce(army.ready, send, -1);
  army.march = { place: id, force: addForce(send, noForce()), tactic, departs: now, meets: now + Math.round(trip / 2), returns: now + trip, ...(catapults ? { catapults } : {}) };
  if (catapults) s.engines = { ...enginesOf(s), catapult: enginesOf(s).catapult - catapults };
  chronicle(s, now, `${sizeOf(send)} soldiers marched for ${p.name.replace(/^The /, "the ")}.`);
  return { ok: true, state: s };
}

/** Send a caravan with soldiers in place of hired guards. */
export function escortCaravan(state: GameState, market: number, good: Resource, amount: number, send: Force, tactic: Tactic, now: number): Result {
  if (!TACTICS.includes(tactic)) return refuse("No such tactic");
  const why = sendBlocker(advance(state, now), send);
  if (why) return refuse(why);
  if (!ROBBERS[market]) return refuse("That road is safe: it needs no soldiers");
  const r = sendCaravan(state, market, good, amount, false, now);
  if (!r.ok) return r;
  const s = structuredClone(r.state), c = s.caravans![s.caravans!.length - 1];
  s.army!.ready = addForce(s.army!.ready, send, -1);
  // On the way home, when the takings are aboard.
  c.escort = { force: addForce(send, noForce()), tactic, meets: now + Math.round((c.returns - now) * 0.75) };
  return { ok: true, state: s };
}

/** The militia alone against a camp: win if it is at least as strong. Either way its bread is spent. */
export const attackCamp = (state: GameState, id: number, now: number): Result => marchOnCamp(state, id, noForce(), "hold", true, now);
