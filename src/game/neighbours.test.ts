// The four things that keep a finished town busy: finds, favours, the animal park and the great works.
import { describe, expect, it } from "vitest";
import {
  ALL_BASKETS_MOOD, ANIMALS, ANIMAL_IDS, BASKETS, BUILDINGS, FAVOUR_WAIT_MS, FIND_EVERY_MS, FIND_IDS, FINDS, FINDS_OUT, FRIEND_AT, GOALS, NEAR, PAIR_MAX, SEASON_MS, SEASONS, STAGE_HOURS, WORKS,
  WORK_TOP, WORK_TYPES, advance, analyze, buildPen, doFavour, favourMet, favourText, favoursReady, findSpots, findsMood, findsMult, findsOf, friendsMood, gap, giveToWork, homeless, housed,
  jobsOpen, metAnimal, moodFactors, netRates, newGame, parkMood, pensAt, penBlocker, pickFind, place, refuseFavour, rescued, returnExpedition, stageOf, startExpedition, stillWanted, suggestSpot,
  upgrade, worksCargoMult, worksMood, worksTaxMult, type AnimalId, type BuildingType, type Favour, type GameState, type Resource, type Result, type Work,
} from "./index";
import { runCommand } from "../server/commands";

const T0 = Date.UTC(2026, 6, 1), HOUR = 3_600_000;
const must = (r: Result): GameState => { if (!r.ok) throw new Error(r.error); return r.state; };

function town(th: number): GameState {
  const s = newGame(3, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.goal = GOALS.length;
  s.contentment = 60;
  for (const r of Object.keys(s.resources) as Resource[]) s.resources[r] = 1e5;
  return s;
}
/** Put one up, finished, where the game would suggest it. */
function add(s: GameState, type: BuildingType, level = 1, near?: number): number {
  const at = suggestSpot(s, type, near);
  if (!at) throw new Error(`no room for ${type}`);
  const id = s.nextId++;
  s.buildings.push({ id, type, level, x: at.x, y: at.y, ...(BUILDINGS[type].workers ? { workers: BUILDINGS[type].workers } : {}) });
  return id;
}

describe("the seasonal baskets", () => {
  it("four kinds a season, one of them a fish", () => {
    for (const q of SEASONS) {
      expect(findsOf(q)).toHaveLength(4);
      expect(findsOf(q).filter((f) => FINDS[f].fish)).toHaveLength(1);
    }
  });

  it("opens at Town Hall 2 with some lying about, on free ground, fish in the water", () => {
    expect(advance(town(1), T0 + 60_000).finds).toBeUndefined();
    const s = advance(town(2), T0 + 60_000);
    expect(s.finds!.out.length).toBeGreaterThanOrEqual(2);
    for (const o of s.finds!.out) {
      expect(FINDS[o.id].season).toBe("spring");
      expect(findSpots({ ...s, finds: undefined }, !!FINDS[o.id].fish).some(([x, y]) => x === o.x && y === o.y)).toBe(true);
    }
  });

  it("a new one every quarter of an hour, never more than four, the same however time is cut up", () => {
    const a = advance(town(2), T0 + 60_000);
    let b = a;
    for (let m = 5; m <= 100; m += 5) b = advance(b, T0 + m * 60_000);
    expect(b.finds!.out).toHaveLength(FINDS_OUT);
    const long = advance(a, T0 + 100 * 60_000);
    expect(long.finds!.out.map((o) => o.id)).toEqual(b.finds!.out.map((o) => o.id));
  });

  it("picking pays, more for the first; the place is filled a quarter of an hour later", () => {
    let s = advance(town(4), T0 + 100 * 60_000);
    const now = s.time, one = s.finds!.out[0], coins = s.resources.coins;
    const r = pickFind(s, one.n, now);
    s = must(r);
    expect(r.picked).toMatchObject({ find: one.id, fresh: true, coins: 100 });
    expect(s.resources.coins - coins).toBe(100);
    expect(pickFind(s, one.n, now).ok).toBe(false);
    expect(advance(s, now + FIND_EVERY_MS - 1000).finds!.out).toHaveLength(FINDS_OUT - 1);
    expect(advance(s, now + FIND_EVERY_MS + 1000).finds!.out).toHaveLength(FINDS_OUT);
  });

  it("what is left when the season turns is gone, and the new season's come", () => {
    const s = advance(town(3), T0 + SEASON_MS - 60_000), n = advance(s, T0 + SEASON_MS + 60_000);
    expect(n.finds!.out.length).toBeGreaterThan(0);
    expect(n.finds!.out.every((o) => FINDS[o.id].season === "summer")).toBe(true);
  });

  it("a player who looks in now and then fills a basket within its season, and all four in the year", () => {
    let s = town(3), now = T0;
    while (now < T0 + 4 * SEASON_MS) {
      now += 20 * 60_000;
      s = advance(s, now);
      while (s.finds!.out.length) s = must(pickFind(s, s.finds!.out[0].n, now));
    }
    expect(s.finds!.sets).toHaveLength(4);
    expect(findsMult(s, "farm")).toBeCloseTo(1.05);
    expect(findsMult(s, "quarry")).toBe(1);
    expect(findsMood(s)).toBe(2 + ALL_BASKETS_MOOD);
    expect(moodFactors(s, analyze(s), 1, s.time).some((f) => f.label === "Full baskets")).toBe(true);
    expect(Object.values(BASKETS).every((b) => b.perkText)).toBe(true);
  });
});

describe("favours for the neighbours", () => {
  const homes = (th = 5) => { const s = town(th); for (let i = 0; i < 4; i++) add(s, "house", 3); return s; };

  it("three at a time from Town Hall 3, from different homes, each with a name, words and something to do", () => {
    expect(advance(homes(2), T0 + 1000).favours).toBeUndefined();
    const s = advance(homes(), T0 + 1000), a = analyze(s), open = s.favours!.slots.map((x) => x.favour!);
    expect(open.every(Boolean)).toBe(true);
    expect(new Set(open.map((f) => f.home)).size).toBe(3);
    for (const f of open) {
      const t = favourText(s, a, f);
      expect(f.name && f.surname && t.says && t.task).toBeTruthy();
      if (!favourMet(s, f)) expect(t.show && t.label).toBeTruthy();
    }
  });

  const swap = (s: GameState, f: Partial<Favour>): GameState => ({ ...s, favours: { ...s.favours!, slots: [{ ...s.favours!.slots[0], favour: { ...s.favours!.slots[0].favour!, line: 0, ...f } }, ...s.favours!.slots.slice(1)] } });

  it("goods are taken and paid for above their worth; the next knocks after a wait", () => {
    const s = swap(advance(homes(), T0 + 1000), { kind: "goods", good: "bread", amount: 40 }), now = s.time;
    const n = must(doFavour(s, 0, now));
    expect(s.resources.bread - n.resources.bread).toBe(40);
    expect(n.resources.coins - s.resources.coins).toBeGreaterThan(40 * 2.5);
    expect(n.favours!.slots[0].favour).toBeNull();
    expect(advance(n, now + FAVOUR_WAIT_MS - 1000).favours!.slots[0].favour).toBeNull();
    expect(advance(n, now + FAVOUR_WAIT_MS + 1000).favours!.slots[0].favour).toBeTruthy();
    expect(doFavour({ ...s, resources: { ...s.resources, bread: 5 } }, 0, now).ok).toBe(false);
  });

  it("a thing near their home: the suggested spot is near enough", () => {
    const s = swap(advance(homes(), T0 + 1000), { kind: "near", type: "flowerbed" }), f = s.favours!.slots[0].favour!;
    expect(favourMet(s, f)).toBe(false);
    expect(favourText(s, analyze(s), f).show).toEqual({ build: "flowerbed", near: f.home });
    const id = add(s, "flowerbed", 1, f.home);
    expect(gap(s.buildings.find((b) => b.id === id)!, s.buildings.find((b) => b.id === f.home)!)).toBeLessThan(NEAR);
    expect(favourMet(s, f)).toBe(true);
    expect(doFavour(s, 0, s.time).ok).toBe(true);
  });

  it("a find comes out of the basket, but stays found", () => {
    const base = swap(advance(homes(), T0 + 1000), { kind: "find", find: "bluebell" });
    expect(doFavour(base, 0, base.time).ok).toBe(false);
    const s = { ...base, finds: { ...base.finds!, have: { bluebell: 1 }, total: { bluebell: 1 } } };
    const n = must(doFavour(s, 0, s.time));
    expect(n.finds!.have.bluebell).toBe(0);
    expect(n.finds!.total.bluebell).toBe(1);
  });

  it("three favours make friends, who add mood and pay more; refusing costs nothing", () => {
    let s = swap(advance(homes(), T0 + 1000), { kind: "goods", good: "bread", amount: 40 });
    const home = s.favours!.slots[0].favour!, bread = home;
    for (let i = 0; i < FRIEND_AT; i++) {
      const r = doFavour(s, 0, s.time);
      expect(!!r.friends).toBe(i === FRIEND_AT - 1);
      s = must(r);
      s = { ...s, favours: { ...s.favours!, slots: [{ favour: { ...bread }, readyAt: 0 }, ...s.favours!.slots.slice(1)] } };
    }
    expect(friendsMood(s)).toBe(1);
    expect(favourText(s, analyze(s), bread).past).toBe("Friends of the town");
    const no = must(refuseFavour(s, 0, s.time));
    expect(friendsMood(no)).toBe(1);
    expect(no.resources).toEqual(s.resources);
  });

  it("if the home is pulled down, the favour goes with it", () => {
    const s = advance(homes(), T0 + 1000), home = s.favours!.slots[0].favour!.home;
    const n = advance({ ...s, buildings: s.buildings.filter((b) => b.id !== home) }, s.time + 1000);
    expect(n.favours!.slots[0].favour).toBeNull();
    expect(favoursReady(n)).toBeLessThanOrEqual(2);
  });
});

describe("the animal park", () => {
  it("parties meet animals from Town Hall 4: the first for certain, new kinds first, never a third", () => {
    const s = town(4);
    expect(metAnimal(s, 1, false, 3)).toBeNull();
    expect(metAnimal(s, 1, false, 4)).toBeTruthy();
    const out = must(startExpedition(s, "scouts", T0)), back = returnExpedition(out, out.expedition!.back);
    expect(back.animal).toBeTruthy();
    expect(rescued(must(back))).toBe(1);
    const full = { ...s, park: { found: Object.fromEntries(ANIMAL_IDS.map((a) => [a, PAIR_MAX])), homes: [] } };
    expect(metAnimal(full, 5, true, 9)).toBeNull();
    const some = { ...s, park: { found: { beaver: 1 }, homes: [] as AnimalId[] } };
    let met = 0;
    for (let n = 1; n <= 1000; n++) { const a = metAnimal(some, n, true, 9); if (a) { met++; expect(a).not.toBe("beaver"); } }
    expect(met / 1000).toBeCloseTo(0.6, 1);
  });

  it("each kind needs a home; pens open as the park grows; visitors pay by the animals", () => {
    const s = town(8), id = add(s, "park", 1);
    s.park = { found: { beaver: 2, owl: 1, bear: 1 }, homes: [] };
    expect(homeless(s)).toEqual(["beaver", "owl", "bear"]);
    expect(netRates(s).coins).toBeCloseTo(netRates({ ...s, buildings: s.buildings.filter((b) => b.id !== id) }).coins, 5);
    expect(penBlocker(s, "lynx")).toBe("Not rescued yet");
    let n = must(buildPen(s, "beaver", T0));
    expect(s.resources.coins - n.resources.coins).toBe(ANIMALS.beaver.cost.coins);
    const one = netRates(n).coins;
    n = must(buildPen(n, "owl", T0));
    expect(netRates(n).coins).toBeGreaterThan(one);
    expect(housed(n)).toBe(3);
    expect(parkMood(n)).toBe(2);
    expect(penBlocker(n, "bear")).toContain("level 3");
    n = { ...n, buildings: n.buildings.map((b) => (b.id === id ? { ...b, level: 3 } : b)) };
    expect(penBlocker(n, "bear")).toBeNull();
    expect([1, 3, 5, 7, 9].map(pensAt)).toEqual([2, 3, 4, 5, 6]);
  });
});

describe("the great works", () => {
  const site = (w: Work) => { const s = town(10); return { s, id: add(s, w, 1) }; };

  it("open at Town Hall 10, one of each, and are not raised like other buildings", () => {
    const s = town(10), low = town(9), at = suggestSpot(s, "palace")!;
    expect(place(low, "palace", at.x, at.y, T0).ok).toBe(false);
    expect(place(s, "palace", at.x, at.y, T0).ok).toBe(true);
    const w = site("cathedral");
    expect(upgrade(w.s, w.id, T0)).toMatchObject({ ok: false });
    expect(suggestSpot(town(10), "lighthouse")).toBeTruthy();
  });

  it("take goods bit by bit; the last of them sets the masons to work, without a builder", () => {
    const { s, id } = site("cathedral");
    let n: GameState = { ...s, resources: { ...s.resources, stone: 5000 } };
    const first = giveToWork(n, id, "stone", T0);
    expect(first).toMatchObject({ ok: true, gave: 5000, started: false });
    n = must(first);
    expect(giveToWork(n, id, "stone", T0).ok).toBe(false);
    expect(giveToWork(n, id, "glass", T0).ok).toBe(false);
    n = must(giveToWork({ ...n, resources: { ...n.resources, stone: 9000 } }, id, "stone", T0));
    expect(n.resources.stone).toBe(5000);
    const last = giveToWork(n, id, "wood", T0);
    expect(last.started).toBe(true);
    n = must(last);
    expect(n.works).toEqual({});
    expect(analyze(n).buildersBusy).toBe(analyze(s).buildersBusy);
    const b = n.buildings.find((x) => x.id === id)!;
    expect(b.construction!.endsAt - T0).toBe(STAGE_HOURS[0] * HOUR);
    expect(giveToWork(n, id, "stone", T0).ok).toBe(false);
    const done = advance(n, T0 + STAGE_HOURS[0] * HOUR + 1000);
    expect(done.buildings.find((x) => x.id === id)!.level).toBe(2);
    expect((done.reputation ?? 0) - (n.reputation ?? 0)).toBeGreaterThanOrEqual(5);
    expect(worksMood(done)).toBe(2);
  });

  it("every stage can be finished, and the finished work asks for nothing more", () => {
    for (const w of WORK_TYPES) {
      const x = site(w);
      let n = x.s, now = T0;
      for (let k = 0; k < WORK_TOP - 1; k++) {
        const b = n.buildings.find((y) => y.id === x.id)!;
        expect(stageOf(b)).toBe(WORKS[w].stages[k]);
        for (const [r] of stillWanted(n, b)) n = must(giveToWork({ ...n, resources: { ...n.resources, [r]: 1e5 } }, x.id, r, now));
        now += STAGE_HOURS[k] * HOUR + 1000;
        n = advance(n, now);
      }
      const b = n.buildings.find((y) => y.id === x.id)!;
      expect(b.level).toBe(WORK_TOP);
      expect(stageOf(b)).toBeNull();
      expect([worksMood(n), worksTaxMult(n), worksCargoMult(n)]).toEqual(w === "cathedral" ? [8, 1, 1] : w === "palace" ? [0, 1.16, 1] : [0, 1, 1.32]);
    }
  });
});

describe("the server and the steward", () => {
  it("run the new commands by name and refuse bad arguments", () => {
    const s = town(10), id = add(s, "palace", 1), now = T0 + 1000;
    expect(runCommand(s, "giveToWork", [id, "stone"], now).ok).toBe(true);
    expect(runCommand(s, "giveToWork", [id, "gold"], now).ok).toBe(false);
    expect(runCommand(s, "buildPen", ["unicorn"], now).ok).toBe(false);
    const n = advance(s, now);
    expect(runCommand(n, "pickFind", [n.finds!.out[0].n], now).ok).toBe(true);
  });

  it("a weekly challenge town has none of it", () => {
    const s = { ...town(6), challenge: { week: 1, startedAt: T0 } } as unknown as GameState;
    expect(jobsOpen(s, 6)).toBe(false);
    const n = advance(s, T0 + 1000);
    expect(n.finds ?? n.favours).toBeUndefined();
    expect(FIND_IDS).toHaveLength(16);
  });
});

describe("a neighbour asks only for what can be done", () => {
  it("never for something there is no room for beside their home", () => {
    let s = town(6), asked = 0;
    for (let i = 0; i < 4; i++) add(s, "house");
    for (let k = 1; k <= 150; k++) {
      s = advance(s, s.time + 21 * 60_000);
      for (let i = 0; i < 3; i++) {
        const f = s.favours?.slots[i].favour;
        if (!f) continue;
        if (f.kind === "near") { asked++; expect(suggestSpot(s, f.type!, f.home)).not.toBeNull(); }
        const r = refuseFavour(s, i, s.time);
        if (r.ok) s = r.state;
      }
    }
    expect(asked).toBeGreaterThan(0);
  });
});
