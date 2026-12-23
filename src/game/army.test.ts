import { describe, expect, it } from "vitest";
import {
  ARMED, BUILDINGS, OUTPLAYED, TACTICS, TROOPS, TROOP_META, advance, analyze, armyPower, attackCamp, bedsOf, campLoot, campsAt, defenceOf, dismissTroops, fallenShare, fight, foeOf, jobsAt, lordFoe, marchOnCamp,
  netRates, newGame, noForce, readyForce, resolveArmy, setTactic, siegeDefence, sizeOf, soldiersOf, tacticEdge, trainTroops, troopPower, type BuildingType, type Foe, type Force, type GameState,
} from "./index";

const T0 = 1_760_000_000_000, HOUR = 3_600_000;
const f = (spear: number, bow = 0, horse = 0): Force => ({ spear, bow, horse });
const foe = (force: Force, tactic: Foe["tactic"] = "hold"): Foe => ({ strength: sizeOf(force), force, tactic });

/** A Town Hall 5 town with cottages, stores and these buildings, all on the ring road and fully crewed. */
function town(extra: BuildingType[] = [], army?: GameState["army"]): GameState {
  const s = newGame(7, T0), hall = s.buildings[0];
  hall.level = 5;
  for (const r of Object.keys(s.resources) as (keyof GameState["resources"])[]) s.resources[r] = 2000;
  let id = 500, k = 0;
  const spots = [[-3, -1], [-3, 1], [4, -1], [4, 1], [0, -4], [0, 4], [3, -4]];
  for (const type of ["house", "house", ...extra] as BuildingType[]) {
    const [dx, dy] = spots[k++];
    s.buildings.push({ id: id++, type, level: type === "house" ? 8 : 1, x: hall.x + dx, y: hall.y + dy, workers: BUILDINGS[type].workers ? jobsAt(type, 1) : undefined });
  }
  if (army) s.army = army;
  return s;
}
const must = (r: ReturnType<typeof trainTroops>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("who beats whom", () => {
  it("every kind is strong against one other and weak against the third", () => {
    for (const t of TROOPS) {
      const prey = TROOP_META[t].beats, hunter = TROOPS.find((x) => TROOP_META[x].beats === t)!;
      const against = (k: string) => troopPower(t, { ...noForce(), [k]: 10 }, TACTICS.find((x) => x)!);
      expect(against(prey)).toBeGreaterThan(against(t));
      expect(against(t)).toBeGreaterThan(against(hunter));
    }
  });
  it("tactics go round in a ring, and the edge is fair both ways", () => {
    for (const a of TACTICS) {
      expect(TACTICS.map((b) => tacticEdge(a, b)).sort()).toEqual([1 / OUTPLAYED, 1, OUTPLAYED].sort());
      for (const b of TACTICS) expect(tacticEdge(a, b) * tacticEdge(b, a)).toBeCloseTo(1);
    }
  });
  it("a band is always the same band, and adds up to its strength", () => {
    for (let i = 0; i < 40; i++) {
      const b = foeOf(7, i, 60 + i);
      expect(sizeOf(b.force)).toBe(60 + i);
      expect(b).toEqual(foeOf(7, i, 60 + i));
    }
    expect(new Set(Array.from({ length: 40 }, (_, i) => foeOf(7, i, 60).tactic)).size).toBe(3);
  });
  it("the smithy arms the soldiers", () => {
    const armed = armyPower(town(["smithy"]), f(10), "charge", foe(f(50), "charge")), bare = armyPower(town(), f(10), "charge", foe(f(50), "charge"));
    expect(armed / bare).toBeCloseTo(ARMED, 1);
  });
});

describe("raising an army", () => {
  it("takes people without work, goods and time, and gives soldiers", () => {
    const s = town(["barracks"]), idle = analyze(s).idle;
    const t = must(trainTroops(s, "spear", 5, T0));
    expect(analyze(t).idle).toBe(idle - 5);
    expect(t.resources.coins).toBe(2000 - 5 * TROOP_META.spear.cost.coins!);
    expect(readyForce(t).spear).toBe(0);
    expect(trainTroops(t, "spear", 1, T0)).toMatchObject({ ok: false });
    expect(readyForce(advance(t, T0 + HOUR)).spear).toBe(5);
    expect(s.army).toBeUndefined();
  });
  it("is held back by beds, a missing school and missing stables", () => {
    const s = town(["barracks"]);
    expect(bedsOf(s)).toBe(6);
    expect(trainTroops(s, "spear", 7, T0)).toMatchObject({ ok: false, error: expect.stringContaining("beds") });
    expect(trainTroops(s, "bow", 1, T0)).toMatchObject({ ok: false, error: expect.stringContaining("archery range") });
    expect(trainTroops(s, "horse", 1, T0)).toMatchObject({ ok: false, error: expect.stringContaining("stables") });
    for (const n of [0, -1, 1.5]) expect(trainTroops(s, "spear", n, T0).ok).toBe(false);
  });
  it("soldiers eat, cannot work, and can go home again", () => {
    const s = town(["barracks"], { ready: f(6) }), plain = town(["barracks"]);
    expect(netRates(plain).bread - netRates(s).bread).toBeCloseTo(3);
    expect(advance(plain, T0 + HOUR).resources.bread - advance(s, T0 + HOUR).resources.bread).toBeCloseTo(3, 0);
    expect(analyze(plain).idle - analyze(s).idle).toBe(6);
    const back = dismissTroops(s, "spear", 4, T0);
    expect(back.ok && soldiersOf(back.state)).toBe(2);
    expect(dismissTroops(s, "bow", 1, T0).ok).toBe(false);
  });
  it("hungry soldiers fight worse", () => {
    const s = town(["barracks"], { ready: f(6) }), at = foe(f(20));
    expect(armyPower({ ...s, army: { ...s.army!, fed: 0 } }, f(6), "hold", at)).toBeLessThan(armyPower(s, f(6), "hold", at));
  });
});

describe("battles", () => {
  const camped = (army?: GameState["army"]) => {
    for (let h = 12; h < 24 * 30; h += 12) {
      const s = { ...town([], army), time: T0 + h * HOUR };
      const c = campsAt(s, s.time)[0];
      if (c) return { s, c, now: s.time };
    }
    throw new Error("no camp");
  };
  it("an army burns a camp: loot, reputation, and the wounded come back", () => {
    const { s, c, now } = camped({ ready: f(12, 12, 6) });
    const t = must(marchOnCamp(s, c.id, f(12, 12, 6), "hold", false, now)), b = t.lastBattle!;
    expect(b.won).toBe(true);
    expect(t.resources.coins - s.resources.coins).toBe(6 * c.strength);
    expect(t.resources.bread).toBe(s.resources.bread);
    expect(campsAt(t, now).some((x) => x.id === c.id)).toBe(false);
    const gone = sizeOf(b.dead);
    expect(sizeOf(readyForce(t))).toBe(30 - sizeOf(b.hurt) - gone);
    // Straight to the healing: five hours of town life might bring a raid.
    const later = structuredClone(t);
    resolveArmy(later, now + 5 * HOUR);
    expect(sizeOf(readyForce(later))).toBe(30 - gone);
    expect(t.army!.wins).toBe(1);
  });
  it("too few are beaten: half fall, nothing is won, and the camp stands", () => {
    const { s, c, now } = camped({ ready: f(4) });
    const t = must(marchOnCamp(s, c.id, f(4), "hold", false, now)), b = t.lastBattle!;
    expect(b.won).toBe(false);
    expect(sizeOf(b.hurt) + sizeOf(b.dead)).toBeGreaterThanOrEqual(2);
    expect(t.resources.coins).toBe(s.resources.coins);
    expect(campsAt(t, now).some((x) => x.id === c.id)).toBe(true);
  });
  it("strongholds turn up from Town Hall 5, and are worth more", () => {
    const at = (level: number) => { const s = town(); s.buildings[0].level = level; return Array.from({ length: 200 }, (_, i) => campsAt(s, T0 + i * 12 * HOUR)).flat(); };
    expect(at(4).some((c) => c.den)).toBe(false);
    const seen = at(5), dens = seen.filter((c) => c.den), plain = seen.filter((c) => !c.den);
    expect(dens.length).toBeGreaterThan(0);
    expect(plain.length).toBeGreaterThan(dens.length);
    expect(Math.min(...dens.map((c) => c.strength))).toBeGreaterThan(Math.max(...plain.map((c) => c.strength)));
    expect(campLoot(dens[0]).coins! / dens[0].strength).toBeGreaterThan(campLoot(plain[0]).coins! / plain[0].strength);
  });
  it("nobody marches who is not there", () => {
    const { s, c, now } = camped({ ready: f(4) });
    for (const send of [f(5), f(-1), f(0), f(1.5)]) expect(marchOnCamp(s, c.id, send, "hold", false, now).ok).toBe(false);
    expect(marchOnCamp(s, c.id, f(4), "dance" as never, false, now).ok).toBe(false);
    expect(attackCamp(s, c.id, now).ok).toBe(true);
  });
  it("the stronger we are, the fewer fall", () => {
    expect(fallenShare(200, 50)).toBeLessThan(fallenShare(60, 50));
    expect(fallenShare(60, 50)).toBeLessThan(fallenShare(40, 50));
  });
  it("never loses more than it has", () => {
    for (let i = 0; i < 60; i++) {
      const s = town([], { ready: f(3, 1, 2) });
      const b = fight(s, T0 + i * 60_000, foeOf(i, i, 10 + i * 5), "camp", f(3, 1, 2), 0, TACTICS[i % 3]);
      for (const k of TROOPS) { expect(b.hurt[k]).toBeGreaterThanOrEqual(0); expect(b.dead[k]).toBeGreaterThanOrEqual(0); expect(s.army!.ready[k]).toBeGreaterThanOrEqual(0); }
    }
  });
  it("the army at home defends the town, and the forecast is what happens", () => {
    const s = town([], { ready: f(10, 5) });
    s.raid = { at: T0 + 60_000, strength: 50 };
    const says = defenceOf(s), t = advance(s, T0 + 60_000);
    expect(t.lastRaid).toMatchObject({ defence: says, held: true });
    expect(t.lastBattle).toMatchObject({ foe: "raid", won: true, power: says });
  });
  it("standing orders change what the army is worth against the lord", () => {
    const s = town([], { ready: f(10, 5, 5) });
    s.lord = { stage: "march", until: T0 + HOUR, strength: 120, preps: [] };
    const worth = TACTICS.map((x) => siegeDefence(must(setTactic(s, x, T0))));
    expect(new Set(worth).size).toBeGreaterThan(1);
    const best = TACTICS[worth.indexOf(Math.max(...worth))], t = advance(must(setTactic(s, best, T0)), T0 + HOUR);
    expect(t.lastBattle).toMatchObject({ foe: "siege", power: Math.max(...worth), theirTactic: lordFoe(s)!.tactic });
  });
});
