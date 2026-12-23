import { describe, expect, it } from "vitest";
import {
  LOST_PLACES, OUTPOST_MS, OUTPOST_ORDER, PORTS, RELICS, RELIC_IDS, RELIC_SETS, RINGS, SET_ORDER, advance, alongRoute, analyze, biomeAt, buildBoat, defenceOf, explorePlace, growOutpost,
  keepsakeOf, HERO_ORDER, lostPlace, lostReward, migrate, moodFactors, museumOpen, newGame, outpostLoad, portPlaces, portTrade, relicsOf, sendBoat, seaRoute, seasonAt, taxMult, wildPlaces, worldHeight, worldPlaces,
  type Building, type GameState,
} from ".";
import { runCommand } from "@/server/commands";

const T0 = 1_800_000_000_000, H = 3_600_000;

/** A town of Town Hall `th` with a full, large store, whose clock does not run into raids or fires that matter here. */
function town(th = 7, extra: Partial<Building>[] = []): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = th;
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 3000;
  s.resources.coins = 50_000;
  const hall = s.buildings[0];
  // Beside the road ring round the Town Hall, so they are connected.
  const spots = [[hall.x - 4, hall.y], [hall.x + 4, hall.y], [hall.x, hall.y + 4], [hall.x, hall.y - 4]];
  s.buildings.push({ id: 900, type: "warehouse", level: 10, x: hall.x + 4, y: hall.y + 0, workers: 0 } as Building);
  spots.shift();
  extra.forEach((e, i) => s.buildings.push({ id: 901 + i, level: 1, workers: 2, x: i ? hall.x : hall.x - 4, y: i ? hall.y + 4 : hall.y, ...e } as Building));
  return migrate(s);
}
const ok = (r: { ok: boolean; state?: GameState; error?: string }) => { expect(r.error).toBeUndefined(); return (r as { state: GameState }).state; };

describe("lost places", () => {
  it("explorers cost supplies, come back by themselves and bring the relic once", () => {
    const s = town(), p = lostPlace(1)!, before = structuredClone(s);
    const out = ok(explorePlace(s, 1, T0));
    expect(s).toEqual(before);
    expect(out.resources.coins).toBe(s.resources.coins - RINGS[1].cost.coins!);
    expect(explorePlace(out, 2, T0).ok).toBe(false); // one party at a time
    const back = advance(out, T0 + 1.5 * H);
    expect(back.survey).toBeUndefined();
    expect(back.found).toEqual([1]);
    expect(back.relics).toEqual([p.relic]);
    expect(back.reputation).toBeGreaterThanOrEqual(lostReward(p).reputation);
    expect(back.lastSurvey).toMatchObject({ place: 1, relic: p.relic });
    expect(explorePlace(back, 1, T0 + 2 * H).ok).toBe(false);
  });
  it("far rings wait for a bigger Town Hall", () => {
    expect(explorePlace(town(2), 9, T0).ok).toBe(false);
    expect(explorePlace(town(2), 1, T0).ok).toBe(true);
  });
  it("every relic can be found, and every set has a source", () => {
    const sources = [...LOST_PLACES.map((p) => p.relic), ...PORTS.map((p) => p.relic), ...HERO_ORDER.map(keepsakeOf), ...relicsOf("wilds")];
    expect([...sources].sort()).toEqual([...RELIC_IDS].sort());
    for (const set of SET_ORDER) { expect(relicsOf(set).length).toBeGreaterThanOrEqual(4); expect(RELIC_SETS[set].bonus).toBeTruthy(); }
  });
});

describe("outposts", () => {
  it("send a wagon home every two hours, the same however often the clock is read", () => {
    const s = ok(growOutpost(town(), "lumber", T0));
    s.resources.wood = 0;
    const once = advance(s, T0 + 2 * OUTPOST_MS), twice = advance(advance(s, T0 + OUTPOST_MS), T0 + 2 * OUTPOST_MS);
    expect(once.outposts![0].next).toBe(T0 + 3 * OUTPOST_MS);
    expect(once.resources.wood).toBeCloseTo(twice.resources.wood, 3);
    expect(once.resources.wood).toBeCloseTo(2 * outpostLoad("lumber", 1, 0).wood!, 3);
  });
  it("grow with the Town Hall, to a limit", () => {
    let s = town(3);
    expect(growOutpost(s, "mining", T0).ok).toBe(false);
    s = ok(growOutpost(s, "lumber", T0));
    expect(growOutpost(s, "lumber", T0).ok).toBe(false); // level 2 needs Town Hall 4
  });
});

describe("boats", () => {
  // The analysis does not mind where the yard stands; only placing it does.
  const yard = () => town(7, [{ type: "shipyard", workers: 4 }]);
  it("are built, sail, trade and bring the port's relic the first time", () => {
    let s = ok(buildBoat(yard(), T0));
    expect(buildBoat(s, T0).ok).toBe(false); // one berth at level 1
    expect(sendBoat(s, 1, 1, "bread", 100, true, T0).ok).toBe(false); // not finished
    s = ok(sendBoat(s, 1, 1, "bread", 100, true, T0 + H));
    const v = s.fleet![0].voyage!;
    expect(v.brings).toBe(portTrade(s, PORTS[0], "bread", 100));
    expect(sendBoat(s, 1, 2, "wood", 100, true, T0 + H).ok).toBe(false); // at sea
    s.resources.tools = 0;
    const back = advance(s, v.returns + 1000);
    expect(back.fleet![0].voyage).toBeUndefined();
    expect(Math.round(back.resources.tools)).toBe(v.brings);
    expect(back.relics).toContain(PORTS[0].relic);
    expect(back.lastVoyage).toMatchObject({ storm: false, amount: v.brings });
  });
  it("a full store sells what it cannot hold", () => {
    let s = ok(buildBoat(yard(), T0));
    s = ok(sendBoat(s, 1, 1, "bread", 700, true, T0 + H));
    const cap = analyze(s).storage;
    s.resources.tools = cap;
    s.buildings = s.buildings.filter((b) => b.type !== "shipyard"); // nothing else earns
    const back = advance(s, s.fleet![0].voyage!.returns);
    expect(back.resources.tools).toBe(cap);
    expect(back.resources.coins).toBeGreaterThan(s.resources.coins + s.fleet![0].voyage!.brings * 7);
  });
  it("no boat leaves in winter", () => {
    let s = ok(buildBoat(yard(), T0));
    s = advance(s, T0 + 6.5 * H);
    s.buildings.forEach((b) => { delete b.fire; delete b.flood; delete b.strike; });
    expect(seasonAt(s, s.time).season).toBe("winter");
    expect(sendBoat(s, 1, 1, "bread", 100, true, s.time)).toMatchObject({ ok: false, error: "The river is frozen until spring" });
  });
});

describe("the museum", () => {
  it("whole sets help only while it is open", () => {
    const s = town(7, [{ type: "museum" }]);
    expect(museumOpen(s)).toBe(true);
    const tax = taxMult(s), def = defenceOf(s);
    s.relics = [...relicsOf("kingdom"), ...relicsOf("heroes"), ...relicsOf("saints")];
    expect(taxMult(s)).toBeCloseTo(tax * 1.04);
    expect(defenceOf(s)).toBe(def + 20);
    expect(moodFactors(s, analyze(s), 1, T0).some((f) => f.label === "Saints in the museum")).toBe(true);
    s.buildings.find((b) => b.type === "museum")!.workers = 0;
    expect(taxMult(s)).toBe(tax);
    expect(defenceOf(s)).toBe(def);
  });
  it("earns more for each piece on show", () => {
    const s = town(7, [{ type: "museum" }]), coins = () => analyze(s).reports.get(901)!.produces.coins!;
    const bare = coins();
    s.relics = ["crown", "bell"];
    expect(coins()).toBeGreaterThan(bare);
  });
  it("a hero leaves a keepsake", () => {
    const s = town();
    s.heroes = [{ id: "knight", until: T0 + H }];
    expect(advance(s, T0 + 2 * H).relics).toEqual(["gauntlet"]);
    expect(RELICS.gauntlet.set).toBe("heroes");
  });
});

describe("the wider map", () => {
  it("keeps every place apart and on dry land, for many towns", () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = newGame(seed, T0), towns = worldPlaces(s, 7), all = [...towns, ...wildPlaces(s, 7, towns)];
      expect(all.filter((p) => p.kind === "lost")).toHaveLength(LOST_PLACES.length);
      expect(all.filter((p) => p.kind === "outpost")).toHaveLength(OUTPOST_ORDER.length);
      all.forEach((p, i) => {
        expect(worldHeight(p.x, p.y, 4)).toBeGreaterThan(0);
        for (const q of all.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y), `${seed}: ${p.name} and ${q.name}`).toBeGreaterThanOrEqual(11);
      });
    }
  });
  it("every port is on a beach, and boats reach it without crossing land", () => {
    const home = worldPlaces(newGame(523, T0), 7)[0], len = (p: { x: number; y: number }) => seaRoute(home, p).slice(1).reduce((n, q, i, r) => n + (i ? Math.hypot(q[0] - r[i - 1][0], q[1] - r[i - 1][1]) : 0), 0);
    const dealt = portPlaces(7, home).map(len);
    expect(dealt).toEqual([...dealt].sort((a, b) => a - b));
    const ports = portPlaces(7);
    for (const p of ports) expect(biomeAt(p.x, p.y)).toBe("sand");
    for (const seed of [3, 7, 43, 523]) {
      const home = worldPlaces(newGame(seed, T0), 7)[0];
      for (const p of ports) {
        const way = seaRoute(home, p);
        expect(way.length).toBeGreaterThan(2);
        for (let f = 0; f < 0.93; f += 0.02) { const q = alongRoute(way, f); expect(worldHeight(q.x, q.y, 4), `${seed} ${p.name} ${f}`).toBeLessThan(0.03); }
      }
    }
  });
});

it("the server checks the new commands", () => {
  const s = town();
  expect(runCommand(s, "explorePlace", [1], T0).ok).toBe(true);
  expect(runCommand(s, "growOutpost", ["lumber"], T0).ok).toBe(true);
  expect(runCommand(s, "growOutpost", ["constructor"], T0).ok).toBe(false);
  expect(runCommand(s, "sendBoat", [1, 1, "bread", 1.5, true], T0).ok).toBe(false);
});
