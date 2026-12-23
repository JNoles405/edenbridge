import { describe, expect, it } from "vitest";
import {
  BUILDINGS, MARKETS, PORTS, RESOURCES, TECHS, TECH_BRANCHES, TECH_MINUTES, TECH_MOST, TECH_ORDER, advance, analyze, buildTime, buildersOf, cancelResearch, caravanBlocker,
  defenceOf, disasterMult, droughtMult, haulMult, hasTech, holdOf, marketPrice, maxCaravans, moodFactors, netRates, newGame, openStudies, outpostLoad, portTrade, researchBlocker,
  scholarsFree, seasonFactor, startResearch, studiesOf, studyTime, surveyTime, LOST_PLACES, taxMult, techBoosts, techIncome, techOutput, universityStudyMult, voyageTime,
  type Building, type BuildingType, type GameState, type TechId,
} from "./index";

const T0 = 1_750_000_000_000, HOUR = 3_600_000, MIN = 60_000;
/** A Town Hall with buildings standing in a row along a road, all fully staffed, rich in everything. */
function town(th: number, types: [BuildingType, number][] = [], done: TechId[] = []): GameState {
  const s = newGame(7, T0);
  const hall = s.buildings.find((b) => b.type === "townhall")!;
  hall.level = th;
  let id = s.nextId, x = 4;
  const add = (b: Partial<Building> & Pick<Building, "type" | "x" | "y">) => s.buildings.push({ id: id++, level: 1, ...b });
  for (let i = 0; i < hall.x - 1; i++) if (!s.buildings.some((b) => b.x === i && b.y === hall.y - 1)) add({ type: "road", x: i, y: hall.y - 1 });
  add({ type: "house", level: 10, x: 0, y: hall.y - 3 });
  add({ type: "house", level: 10, x: 2, y: hall.y - 3 });
  for (const [type, level] of types) {
    x = Math.max(x, 4);
    add({ type, level, x, y: hall.y, workers: 99 });
    x += BUILDINGS[type].size;
  }
  s.nextId = id;
  for (const r of RESOURCES) s.resources[r] = 100_000;
  s.research = { done };
  return s;
}
const go = (r: ReturnType<typeof startResearch>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the tech tree", () => {
  it("is well formed: needs come no later than what they lead to, and either-or pairs point at each other", () => {
    expect(TECH_ORDER.length).toBe(47);
    expect(TECH_MOST).toBe(43);
    for (const id of TECH_ORDER) {
      const t = TECHS[id];
      expect(Object.keys(TECH_BRANCHES)).toContain(t.branch);
      expect(t.minutes).toBe(TECH_MINUTES[t.tier]);
      for (const n of t.needs) expect(TECHS[n].tier).toBeLessThanOrEqual(t.tier);
      if (t.or) {
        expect(TECHS[t.or].or).toBe(id);
        // Nothing may need one half of a pair, or half the towns could never reach it.
        expect(TECH_ORDER.some((x) => TECHS[x].needs.includes(id))).toBe(false);
      }
    }
    // Late studies ask for fine work: books, glass or tools.
    for (const id of TECH_ORDER) if (TECHS[id].tier >= 6) expect((["books", "glass", "tools"] as const).some((g) => TECHS[id].cost[g])).toBe(true);
  });

  it("can be walked to the end, one of each pair", () => {
    let done: TechId[] = [];
    for (;;) {
      const next = openStudies(town(10, [], done), 10)[0];
      if (!next) break;
      done = [...done, next];
    }
    expect(done.length).toBe(TECH_MOST);
  });

  it("a choice between two rules the other out, even while it is being studied", () => {
    const s = town(8, [], ["crop_rotation", "irrigation"]);
    const under = go(startResearch(s, "deep_ploughs", T0));
    expect(researchBlocker(under, "winter_wheat", 8)).toBe("The town chose Deep Ploughs instead");
    const after = advance(under, T0 + 12 * HOUR);
    expect(hasTech(after, "deep_ploughs")).toBe(true);
    expect(researchBlocker(after, "winter_wheat", 8)).toBe("The town chose Deep Ploughs instead");
    expect(openStudies(after, 8)).not.toContain("winter_wheat");
  });
});

describe("the university", () => {
  it("allows a second study and speeds them all; without staff it does neither", () => {
    const s = town(6, [["university", 5]]), idle = structuredClone(s);
    idle.buildings.find((b) => b.type === "university")!.workers = 0;
    expect(universityStudyMult(s)).toBeCloseTo(0.8);
    expect(studyTime(s, "crop_rotation")).toBe(8 * MIN);
    expect(studyTime(idle, "crop_rotation")).toBe(10 * MIN);
    const one = go(startResearch(s, "crop_rotation", T0));
    expect(scholarsFree(one, 6)).toBe(true);
    const two = go(startResearch(one, "sharp_axes", T0 + MIN));
    expect(studiesOf(two).map((x) => x.id)).toEqual(["crop_rotation", "sharp_axes"]);
    expect(startResearch(two, "fishing_nets", T0 + MIN)).toEqual({ ok: false, error: "The scholars are busy with another study" });
    expect(startResearch(go(startResearch(idle, "crop_rotation", T0)), "sharp_axes", T0).ok).toBe(false);
    // The first ends, and the second carries on alone.
    const mid = advance(two, T0 + 8 * MIN);
    expect(mid.research).toMatchObject({ done: ["crop_rotation"], current: { id: "sharp_axes" } });
    expect(mid.research!.second).toBeUndefined();
    expect(advance(two, T0 + 9 * MIN).research).toEqual({ done: ["crop_rotation", "sharp_axes"] });
  });

  it("either study can be stopped, for half its cost", () => {
    const two = go(startResearch(go(startResearch(town(6, [["university", 1]]), "crop_rotation", T0)), "sharp_axes", T0));
    const a = go(cancelResearch(two, T0, "sharp_axes"));
    expect(studiesOf(a).map((x) => x.id)).toEqual(["crop_rotation"]);
    expect(a.resources.coins - two.resources.coins).toBe(75);
    const b = go(cancelResearch(two, T0));
    expect(b.research).toMatchObject({ done: [], current: { id: "sharp_axes" } });
    expect(cancelResearch(a, T0, "fishing_nets")).toEqual({ ok: false, error: "Nothing is being studied" });
  });
});

describe("what the new studies do", () => {
  const has = (...done: TechId[]) => town(8, [], done), none = has();

  it("output, seasons and drought", () => {
    expect(techOutput(has("deep_ploughs"), "farm", 2) / techOutput(none, "farm", 2)).toBeCloseTo(1.25);
    expect(techOutput(has("manufactories"), "brewery", 2) / techOutput(none, "brewery", 2)).toBeCloseTo(1.2);
    expect(techOutput(has("golden_age"), "quarry", 0)).toBeCloseTo(1.08);
    expect(techBoosts("house")).toEqual([]);
    expect([seasonFactor(none, "farm", 3), seasonFactor(has("winter_wheat"), "farm", 3)]).toEqual([0, 0.5]);
    expect([seasonFactor(none, "orchard", 0), seasonFactor(has("grafting"), "orchard", 0)]).toEqual([0, 0.8]);
    expect([seasonFactor(none, "apiary", 3), seasonFactor(has("glasshouses"), "apiary", 3)]).toEqual([0, 0.4]);
    expect([droughtMult(none, 0.4), droughtMult(has("irrigation"), 0.4), droughtMult(has("irrigation"), 0.9)]).toEqual([0.4, 0.7, 1]);
    expect(disasterMult(has("irrigation"), "bakery", T0)).toBe(1);
  });

  it("materials, smoke and streets change the reports", () => {
    const t = (...done: TechId[]) => { const s = town(8, [["smithy", 1]], done), b = s.buildings.find((x) => x.type === "smithy")!; return analyze(s).reports.get(b.id)!; };
    expect(t("thrift").consumes.iron! / t().consumes.iron!).toBeCloseTo(0.8);
    expect(t("thrift").produces.tools).toBeCloseTo(t().produces.tools!);
    const home = (...done: TechId[]) => {
      const s = town(8, [], done), h = s.buildings.find((x) => x.type === "house")!;
      s.buildings.push({ id: 9999, type: "smithy", level: 1, x: h.x, y: h.y - 2, workers: 0 });
      return analyze(s).reports.get(h.id)!;
    };
    expect([home().smoke, home("chimneys").smoke]).toEqual([15, 7.5]);
    expect(home("paved_streets").harmony - home().harmony).toBe(10);
  });

  it("money: interest, tolls and better terms", () => {
    expect(techIncome(none, 5000)).toBe(0);
    expect(techIncome(has("banking"), 5000)).toBe(50);
    expect(techIncome(has("banking"), 1e6)).toBe(200);
    const roads = none.buildings.filter((b) => b.type === "road").length;
    expect(techIncome(has("toll_roads"), 0)).toBe(Math.min(300, roads * 2));
    expect(netRates(has("toll_roads")).coins - netRates(none).coins).toBeCloseTo(roads * 2, 6);
    const h = 0.1 * HOUR, gain = advance(has("toll_roads"), T0 + h).resources.coins - advance(none, T0 + h).resources.coins;
    expect(gain).toBeCloseTo(roads * 0.2, 3);
    expect(marketPrice(has("free_port"), MARKETS[0], "wood", T0) / marketPrice(none, MARKETS[0], "wood", T0)).toBeCloseTo(1.2);
    expect(portTrade(has("free_port"), PORTS[0], "bread", 800)).toBe(Math.floor(portTrade(none, PORTS[0], "bread", 800) * 1.2));
    expect(taxMult(has("golden_age")) / taxMult(none)).toBeCloseTo(1.08);
    expect([maxCaravans(none), maxCaravans(has("caravanserai"))]).toEqual([2, 3]);
    expect(caravanBlocker(none, analyze(none), MARKETS[0], "wood", 1)).toContain("Trading Post");
  });

  it("boats, wagons, horses and explorers", () => {
    const a = analyze(none);
    expect(voyageTime(has("navigation"), PORTS[1])).toBe(PORTS[1].tripMs * 0.75);
    expect(holdOf(has("bigger_holds"), a)).toBe(holdOf(none, a) * 1.5);
    expect(outpostLoad("lumber", 1, 0, has("outpost_roads")).wood).toBe(91);
    expect(outpostLoad("lumber", 1, 0, none).wood).toBe(70);
    expect(haulMult(1, 0.06)).toBeCloseTo(1.12);
    expect(surveyTime(LOST_PLACES[0], 0, has("archaeology"))).toBe(40 * MIN);
  });

  it("builders, defence and the law", () => {
    expect(buildTime(has("masonry"), "townhall", 5)).toBe(Math.round(buildTime(none, "townhall", 5) * 0.8));
    expect([buildersOf(none), buildersOf(has("builders_guild"))]).toEqual([2, 3]);
    expect(defenceOf(has("town_guard")) - defenceOf(none)).toBe(60);
    const tower = (...d: TechId[]) => defenceOf(town(8, [["watchtower", 1]], d));
    expect(tower("crossbows")).toBe(28);
    expect(moodFactors(has("common_law"), analyze(none), 1, T0)).toContainEqual({ label: "Common law", value: 6 });
    // A miserable town strikes, unless it has common law.
    const sad = (...d: TechId[]) => { const s = town(8, [["quarry", 5]], d); s.contentment = 0; for (const r of RESOURCES) s.resources[r] = 0; return advance(s, T0 + 40 * MIN).buildings.some((b) => b.strike); };
    expect([sad(), sad("common_law")]).toEqual([true, false]);
  });
});
