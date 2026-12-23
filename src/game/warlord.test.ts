import { describe, expect, it } from "vitest";
import {
  ACCUSE_MOOD, BUILDINGS, LORD_WAIT, SEARCH_COINS, SPY_AMONG, SPY_BOUNTY, SPY_WORK, accuse, advance, analyze, answerEnvoy, contentmentOf, defenceOf, endLord, isSpy, lordTribute, meetLord, newGame, personOf,
  prepareSiege, resolveLord, searchTown, siegeDefence, storyDefence, thoughtOf, type Building, type BuildingType, type GameState, type RivalLord,
} from "./index";
import { outputMult } from "./mood";

const T0 = 1_760_000_000_000;
let id = 7600;
function town(lord?: Partial<RivalLord>): GameState {
  const s = newGame(7, T0), hall = s.buildings.find((b) => b.type === "townhall")!;
  const put = (type: BuildingType, x: number, y: number): Building => { const b: Building = { id: ++id, type, level: 3, x, y, ...(BUILDINGS[type].workers ? { workers: 2 } : {}) }; s.buildings.push(b); return b; };
  hall.level = 4;
  s.buildings = s.buildings.filter((b) => b.type !== "road");
  for (let x = hall.x - 8; x < hall.x + 14; x++) put("road", x, hall.y + 3);
  for (let k = 0; k < 9; k++) put("house", hall.x - 8 + k * 2, hall.y + 4);
  put("sawmill", hall.x + 4, hall.y + 1);
  for (const r of ["coins", "bread", "planks", "stone", "wood"] as const) s.resources[r] = 5000;
  if (lord) s.lord = { stage: "envoy", until: T0 + 1e9, ...lord } as RivalLord;
  return s;
}
const ok = (r: { ok: boolean }) => { expect(r).toMatchObject({ ok: true }); return (r as unknown as { state: GameState }).state; };
const at = (s: GameState, t: number) => { const n = structuredClone(s); resolveLord(n, analyze(n), t); return n; };

describe("the rival lord", () => {
  it("comes only to a town worth having, and never to a challenge town", () => {
    expect(at(town(), T0).lord?.stage).toBe("envoy");
    const small = town();
    small.buildings.find((b) => b.type === "townhall")!.level = 3;
    expect(at(small, T0).lord).toBeUndefined();
    // By itself, as time passes.
    expect(advance(town(), T0 + 5 * 3_600_000).lord?.stage).toBe("envoy");
  });

  it("left alone, walks through every chapter by itself and marches", () => {
    let s = at(town(), T0);
    const seen = [s.lord!.stage];
    for (let k = 0; k < 4; k++) { s = at(s, s.lord!.until); seen.push(s.lord!.stage); }
    expect(seen).toEqual(["envoy", "quiet", "spy", "eve", "march"]);
    expect(s.lord).toMatchObject({ spied: "escaped", preps: [] });
    expect(s.lord!.strength).toBeGreaterThan(10);
  });

  it("the tribute is paid or refused once, and paying makes his army smaller", () => {
    const s = town({ stage: "envoy" }), paid = ok(answerEnvoy(s, true, T0)), proud = ok(answerEnvoy(s, false, T0));
    expect(paid.resources.coins).toBe(5000 - lordTribute(analyze(s)).coins!);
    expect(proud.resources.coins).toBe(5000);
    expect(proud.reputation).toBe((s.reputation ?? 0) + 2);
    expect(answerEnvoy(paid, true, T0).ok).toBe(false);
    const march = (x: GameState) => at({ ...x, lord: { ...x.lord!, stage: "eve", until: T0 } }, T0).lord!.strength!;
    expect(march(paid)).toBeLessThan(march(proud));
    s.resources.coins = 0;
    expect(answerEnvoy(s, true, T0).ok).toBe(false);
  });

  it("the spy slows work, gives themselves away in talk, and can be picked out", () => {
    const s = at(town({ stage: "quiet", until: T0 }), T0), a = analyze(s), saw = s.buildings.find((b) => b.type === "sawmill")!;
    const spy = s.lord!.spy!;
    expect(spy).toBeGreaterThanOrEqual(0);
    expect(spy).toBeLessThan(SPY_AMONG);
    expect(outputMult(s, saw) / outputMult({ ...s, lord: undefined }, saw)).toBeCloseTo(SPY_WORK);
    expect(isSpy(s, { road: spy })).toBe(true);
    const said = [0, 1, 2, 3, 4, 5].map((road) => thoughtOf(s, a, personOf(s, a, { road }, T0)!, T0));
    expect(said.filter((x) => /watch at night|always locked|counting the towers|lot of horses/.test(x)).length).toBe(1);
    const got = ok(accuse(s, spy, T0));
    expect(got.lord).toMatchObject({ stage: "eve", spied: "caught" });
    expect(got.resources.coins).toBe(s.resources.coins + SPY_BOUNTY);
    const wrong = ok(accuse(s, (spy + 1) % SPY_AMONG, T0));
    expect(wrong.lord!.stage).toBe("spy");
    expect(contentmentOf(wrong)).toBe(contentmentOf(s) - ACCUSE_MOOD);
    const searched = ok(searchTown(s, T0));
    expect(searched.lord!.spied).toBe("chased");
    expect(searched.resources.coins).toBe(s.resources.coins - SEARCH_COINS);
  });

  it("each preparation counts once towards the defence", () => {
    let s = at(town({ stage: "eve", until: T0 }), T0);
    const before = siegeDefence(s);
    expect(before).toBe(defenceOf(s));
    s = ok(prepareSiege(s, "stores", T0));
    expect(prepareSiege(s, "stores", T0).ok).toBe(false);
    s = ok(prepareSiege(ok(prepareSiege(s, "walls", T0)), "friends", T0));
    expect(siegeDefence(s) - before).toBe(3 * Math.round(s.lord!.strength! * 0.15));
  });

  it("a lost siege takes goods, never coins or buildings, and he returns weaker", () => {
    const s = at(town({ stage: "eve", until: T0 }), T0), first = s.lord!.strength!;
    const lost = ok(meetLord(s, T0));
    expect(lost.lord).toMatchObject({ stage: "eve", lost: 1, until: T0 + LORD_WAIT.again });
    expect(lost.lord!.last!.held).toBe(false);
    expect(lost.resources.coins).toBe(s.resources.coins);
    expect(lost.resources.planks).toBeLessThan(5000);
    expect(lost.buildings).toEqual(s.buildings);
    expect(at(lost, lost.lord!.until).lord!.strength).toBeLessThan(first);
  });

  it("a won siege ends the story with one lasting choice", () => {
    const s = town({ stage: "march", strength: 0, preps: [], until: T0 + 1e9 });
    const won = ok(meetLord(s, T0));
    expect(won.lord!.stage).toBe("won");
    expect(at(won, T0 + 1e10).lord!.stage).toBe("won");
    expect(endLord(won, 2, T0).ok).toBe(false);
    const end = ok(endLord(won, 0, T0));
    expect(storyDefence(end) - storyDefence(won)).toBe(48);
    expect(endLord(end, 1, T0).ok).toBe(false);
    const saw = end.buildings.find((b) => b.type === "sawmill")!, hand = ok(endLord(won, 1, T0));
    expect(outputMult(hand, saw) / outputMult(won, saw)).toBeCloseTo(1.04);
  });
});
