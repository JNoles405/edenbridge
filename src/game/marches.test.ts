import { describe, expect, it } from "vitest";
import { runCommand } from "@/server/commands";
import {
  BOUNTY, HOARD, HUNT, LOST_PLACES, MARKETS, ROBBERS, advance, analyze, armyPower, awayOf, defenceOf, escortCaravan, explorePlace, lostPlace, marchOnPlace, newGame, noForce, placeFoe, placeLoot, readyForce, robbersOf, sizeOf, soldiersOf,
  type Force, type GameState,
} from "./index";
import { roll } from "./fire";

const T0 = 1_760_000_000_000, H = 3_600_000;
const f = (spear: number, bow = 0, horse = 0): Force => ({ spear, bow, horse });
const ok = (r: ReturnType<typeof marchOnPlace>) => { if (!r.ok) throw new Error(r.error); return r.state; };
/** Bandits, sickness and the lord stay away: only what is tested may happen. */
function town(ready: Force, level = 5): GameState {
  const s = newGame(7, T0), hall = s.buildings[0];
  hall.level = level;
  for (const r of Object.keys(s.resources) as (keyof GameState["resources"])[]) s.resources[r] = 1000;
  s.buildings.push({ id: 900, type: "house", level: 8, x: hall.x - 3, y: hall.y - 1 }, { id: 901, type: "house", level: 8, x: hall.x - 3, y: hall.y + 1 });
  s.buildings.push({ id: 902, type: "tradepost", level: 1, x: hall.x + 4, y: hall.y + 1, workers: 2 });
  s.army = { ready };
  return s;
}

describe("marching on a lost place", () => {
  it("every place is held, harder the farther out", () => {
    const s = town(f(0)), mean = (ring: number) => { const all = LOST_PLACES.filter((p) => p.ring === ring).map((p) => placeFoe(s, p).strength); return all.reduce((x, y) => x + y) / all.length; };
    expect(mean(1)).toBeLessThan(mean(2));
    expect(mean(2)).toBeLessThan(mean(3));
  });
  it("they leave, fight half way, and bring home the hoard, the goods and the relic", () => {
    const s = town(f(12, 10, 8)), p = lostPlace(1)!, before = structuredClone(s), want = placeLoot(s, p);
    const out = ok(marchOnPlace(s, 1, f(12, 8, 8), "hold", T0)), m = out.army!.march!;
    expect(s).toEqual(before);
    expect(readyForce(out)).toEqual(f(0, 2));
    expect(soldiersOf(out)).toBe(30);
    expect(awayOf(out)).toBe(28);
    expect(marchOnPlace(out, 2, f(0, 1), "hold", T0).ok).toBe(false);
    expect(explorePlace(out, 1, T0).ok).toBe(false);
    const mid = advance(out, m.meets);
    expect(mid.lastBattle).toMatchObject({ foe: "place", where: 1, won: true, power: armyPower(s, f(12, 8, 8), "hold", placeFoe(s, p)) });
    expect(mid.cleared).toEqual([1]);
    expect(mid.found ?? []).not.toContain(1);
    const home = advance(out, m.returns), lost = sizeOf(mid.lastBattle!.dead);
    expect(want.goods.coins).toBeGreaterThan(HOARD * placeFoe(s, p).strength);
    expect(home.found).toContain(1);
    expect(home.relics).toContain(p.relic);
    expect(home.lastMarch).toMatchObject({ place: 1, won: true, relic: p.relic });
    expect(home.army!.march).toBeUndefined();
    expect(soldiersOf(home)).toBe(30 - lost);
    expect(marchOnPlace(home, 1, f(1), "hold", m.returns)).toMatchObject({ ok: false, error: "Already cleared" });
  });
  it("one long absence gives the same as many short looks", () => {
    const out = ok(marchOnPlace(town(f(12, 10, 8)), 1, f(12, 8, 8), "hold", T0));
    let step = out;
    for (let t = T0; t <= T0 + 2 * H; t += H / 6) step = advance(step, t);
    const jump = advance(out, T0 + 2 * H);
    expect(step.army!.ready).toEqual(jump.army!.ready);
    expect(step.lastBattle).toEqual(jump.lastBattle);
    expect(step.resources.coins).toBeCloseTo(jump.resources.coins, 0);
  });
  it("a place explorers have seen can still be cleared, for the hoard alone", () => {
    const s = { ...town(f(12, 10, 8)), found: [1] }, p = lostPlace(1)!;
    expect(placeLoot(s, p).goods).toEqual({ coins: HOARD * placeFoe(s, p).strength });
    const home = advance(ok(marchOnPlace(s, 1, f(12, 10, 8), "hold", T0)), T0 + 2 * H);
    expect(home.found).toEqual([1]);
    expect(home.lastMarch).toMatchObject({ won: true, relic: null });
  });
  it("too few come home beaten, and the band stays", () => {
    const home = advance(ok(marchOnPlace(town(f(3)), 1, f(3), "hold", T0)), T0 + 2 * H);
    expect(home.lastMarch!.won).toBe(false);
    expect(home.cleared).toBeUndefined();
    expect(home.found ?? []).not.toContain(1);
  });
  it("soldiers away do not defend the town, and nobody marches who is not there", () => {
    const s = town(f(12)), out = ok(marchOnPlace(s, 1, f(12), "hold", T0));
    expect(defenceOf(out)).toBeLessThan(defenceOf(s));
    for (const send of [f(13), f(0), f(-1), f(0.5)]) expect(marchOnPlace(s, 1, send, "hold", T0).ok).toBe(false);
    expect(marchOnPlace(s, 99, f(5), "hold", T0).ok).toBe(false);
    expect(marchOnPlace(town(f(12), 3), 9, f(5), "hold", T0).ok).toBe(false);
  });
});

describe("soldiers beside a caravan", () => {
  const send = (s: GameState, force: Force) => ok(escortCaravan(s, 3, "tools", 100, force, "hold", T0));
  const withLuck = (s: GameState, meet: boolean) => { let id = 1; while ((roll(s.seed, id, 59) < HUNT) !== meet) id++; return { ...s, caravanSeq: id - 1 }; };
  it("robbers live on exactly the roads that have a risk", () => {
    expect(MARKETS.filter((m) => m.risk > 0).map((m) => m.id)).toEqual(Object.keys(ROBBERS).map(Number));
    expect(escortCaravan(town(f(9)), 1, "wood", 50, f(3), "hold", T0).ok).toBe(false);
  });
  it("they cost no coins, beat the robbers, and bring a bounty home", () => {
    const s = withLuck(town(f(10, 8, 6)), true), out = send(s, f(10, 8, 6)), c = out.caravans![0], was = c.coins;
    expect(out.resources.coins).toBeCloseTo(s.resources.coins, 5);
    expect(sizeOf(readyForce(out))).toBe(0);
    const mid = advance(out, c.escort!.meets), bounty = BOUNTY * robbersOf(s, c).strength;
    expect(mid.lastBattle).toMatchObject({ foe: "road", where: 3, won: true });
    expect(mid.caravans![0].coins).toBe(was + bounty);
    const home = advance(out, c.returns);
    expect(home.lastCaravan).toMatchObject({ coins: was + bounty, robbed: false });
    expect(sizeOf(readyForce(home))).toBe(24 - sizeOf(mid.lastBattle!.hurt) - sizeOf(mid.lastBattle!.dead));
  });
  it("beaten soldiers lose half the takings; a quiet road costs nothing", () => {
    const bad = send(withLuck(town(f(1)), true), f(1)), c = bad.caravans![0], home = advance(bad, c.returns);
    expect(home.lastCaravan).toMatchObject({ robbed: true, coins: Math.floor(c.coins / 2) });
    const calm = send(withLuck(town(f(1)), false), f(1)), d = calm.caravans![0], back = advance(calm, d.returns);
    expect(back.lastBattle).toBeUndefined();
    expect(back.lastCaravan).toMatchObject({ robbed: false, coins: d.coins });
    expect(readyForce(back)).toEqual({ ...noForce(), spear: 1 });
  });
  it("the server takes both orders and refuses nonsense", () => {
    const s = town(f(12, 10, 8));
    expect(runCommand(s, "marchOnPlace", [1, 5, 0, 0, "hold", 0], T0).ok).toBe(true);
    expect(runCommand(s, "marchOnPlace", [1, 5, 0, 0, "hold", 1], T0).ok).toBe(false);
    expect(runCommand(s, "escortCaravan", [3, "tools", 50, 5, 0, 0, "flank"], T0).ok).toBe(true);
    expect(runCommand(s, "marchOnPlace", [1, 5, 0, 0, "dance", 0], T0).ok).toBe(false);
    expect(analyze(s).townhallLevel).toBe(5);
  });
});
