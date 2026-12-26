import { describe, expect, it } from "vitest";
import { CENTER, DILEMMA_TICK_MS, LANDS, LAND_IDS, LORE_HALL, MAP_SIZE, TOWNS_MAX, advance, analyze, dilemmaFor, fireChance, firewoodNeed, foundDaughterTown, foundTown, generateTerrain, giveUpTown, goToTown, homeLand, landMult, landsAsk, loreOf, newGame, outputMult, type GameState, type LandId, type Result } from "./index";
import { LAND_IDS as IDS } from "./lands";

const T0 = Date.UTC(2026, 0, 5, 8), HOUR = 3_600_000, DAY = 24 * HOUR;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
const town = (land: LandId, hall = 1): GameState => { const s = newGame(7, T0, { island: land }); s.buildings[0].level = hall; return s; };
const NEW = IDS.filter((l) => l !== "river");

describe("the ground of each land", () => {
  const seeds = Array.from({ length: 24 }, (_, i) => i * 37 + 1);
  const count = (land: LandId, kind: string, where = (x: number, y: number) => x + y >= 0) => seeds.reduce((n, seed) => n + generateTerrain(seed, land).filter((t, i) => t === kind && where(i % MAP_SIZE, Math.floor(i / MAP_SIZE))).length, 0) / seeds.length;

  it("is what the land says it is", () => {
    const east = (x: number) => x > 30;
    expect(count("shore", "water", east)).toBeGreaterThan(count("river", "water", east) + 200);
    expect(count("dale", "rock")).toBeGreaterThan(count("river", "rock") * 2);
    expect(count("deepwood", "forest")).toBeGreaterThan(count("river", "forest") * 1.8);
    expect(count("fen", "water", (x) => x > 19)).toBeGreaterThan(80);
  });

  it("always leaves room to begin, a river in the west, and wood and stone within a plot or two of the first land", () => {
    for (const land of NEW) for (const seed of seeds) {
      const t = generateTerrain(seed, land);
      for (let y = CENTER - 4; y <= CENTER + 6; y++) for (let x = CENTER - 4; x <= CENTER + 6; x++) expect(t[y * MAP_SIZE + x]).toBe("grass");
      for (let y = 0; y < MAP_SIZE; y++) expect(t.slice(y * MAP_SIZE, y * MAP_SIZE + 23)).toContain("water");
      const near = (kind: string, r: number) => t.some((k, i) => k === kind && Math.max(Math.abs((i % MAP_SIZE) - CENTER - 1), Math.abs(Math.floor(i / MAP_SIZE) - CENTER - 1)) <= r);
      expect(near("forest", 12), `${land} ${seed} wood`).toBe(true);
      expect(near("rock", 18), `${land} ${seed} rock`).toBe(true);
    }
  });
});

describe("what a land does", () => {
  it("is good at one thing and bad at another, and the river valley is what a town always was", () => {
    const mill = { id: 90, type: "fishery" as const, level: 1, x: 30, y: 30, workers: 2 };
    expect(outputMult(town("shore"), mill) / outputMult(town("river"), mill)).toBeCloseTo(1.4);
    expect(landMult(town("shore"), "farm")).toBe(0.85);
    const house = { id: 91, type: "house" as const, level: 1, x: 30, y: 30 };
    expect(fireChance(town("deepwood"), house) / fireChance(town("river"), house)).toBeCloseTo(LANDS.deepwood.fire);
    const warm = (l: LandId) => { const s = town(l); s.buildings.push({ ...house, x: CENTER - 3, y: CENTER }); return firewoodNeed(s, analyze(s), 3); };
    expect(warm("river")).toBeGreaterThan(0);
    expect(warm("dale") / warm("river")).toBeCloseTo(1.4);
    expect(warm("fen") / warm("river")).toBeCloseTo(0.5);
    for (const t of ["farm", "quarry", "fishery", "woodcutter"] as const) for (const old of ["river", "wildwood", "highlands", "lakeland"] as const) expect(landMult(newGame(7, T0, { island: old }), t)).toBe(1);
  });

  it("brings its own troubles, about half of the time, and only there", () => {
    const own = { shore: ["sea_storm", "wreck"], dale: ["rockfall", "silver"], deepwood: ["charcoal", "old_oak"], fen: ["bog_lights", "peat"] } as Record<string, string[]>;
    for (const land of LAND_IDS) {
      const s = town(land, 3);
      for (let i = 0; i < 3; i++) s.buildings.push({ id: 90 + i, type: "house", level: 3, x: CENTER - 3, y: CENTER - 2 + i * 2 });
      const a = { ...analyze(s), residents: 40 }, seen: string[] = [];
      for (let i = 1; i < 400; i++) { const d = dilemmaFor(s, a, T0 + i * DILEMMA_TICK_MS); if (d) seen.push(d.kind); }
      const mine = seen.filter((k) => own[land]?.includes(k)).length / seen.length;
      if (land === "river") expect(seen.some((k) => Object.values(own).flat().includes(k))).toBe(false);
      else { expect(mine).toBeGreaterThan(0.35); expect(mine).toBeLessThan(0.7); expect(new Set(seen.filter((k) => own[land].includes(k))).size).toBe(2); }
    }
  });
});

describe("more than one town", () => {
  it("puts the old town by whole, and gives it back as it was", () => {
    const a = town("river", 5); a.name = "Oakhollow"; a.resources.wood = 77;
    const b = ok(foundTown(a, 11, "shore", "easy", " Gull  Haven ", T0 + HOUR));
    expect(b.name).toBe("Gull Haven");
    expect(b.island).toBe("shore");
    expect(b.others).toHaveLength(1);
    expect(b.others![0]).toMatchObject({ name: "Oakhollow", land: "river", hall: 5 });
    const left = JSON.parse(b.others![0].data) as GameState;
    const home = ok(goToTown(b, 0, T0 + 40 * DAY));
    expect(home.name).toBe("Oakhollow");
    expect(home.time).toBe(T0 + 40 * DAY);
    expect(home.buildings).toEqual(left.buildings);
    expect(home.resources).toEqual(left.resources);
    expect(home.time - home.seasonEpoch!).toBe(left.time - left.seasonEpoch!);
    expect(home.others!.map((o) => o.name)).toEqual(["Gull Haven"]);
    // It goes on from there like any town.
    expect(advance(home, home.time + HOUR).time).toBe(home.time + HOUR);
    expect(a.others).toBeUndefined();
  });

  it("takes the player's own things along, so a day's gift is had once", () => {
    const a = town("river"); a.name = "One"; a.daily = { streak: 4, last: 20_000 }; a.cups = { archery: 1 } as GameState["cups"];
    const b = ok(foundTown(a, 3, "fen", "normal", "Two", T0));
    expect(b.daily).toEqual(a.daily);
    const c = ok(goToTown({ ...b, daily: { streak: 5, last: 20_001 } }, 0, T0 + DAY));
    expect(c.daily).toEqual({ streak: 5, last: 20_001 });
    expect(c.cups).toEqual(a.cups);
  });

  it("teaches every town what one of them learned", () => {
    const a = town("dale", LORE_HALL); a.name = "Crag";
    expect(loreOf(a)).toEqual(["dale"]);
    expect(landMult(a, "quarry")).toBeCloseTo(1.25 * 1.06);
    let b = ok(foundTown(a, 11, "fen", "normal", "Reed", T0));
    expect(b.lore).toEqual(["dale"]);
    expect(landMult(b, "quarry")).toBeCloseTo(1.06);
    expect(b.resources.coins).toBe(newGame(11, T0, { island: "fen" }).resources.coins + 500);
    b = structuredClone(b); b.buildings[0].level = LORE_HALL;
    const home = ok(goToTown(b, 0, T0 + HOUR));
    expect(loreOf(home).sort()).toEqual(["dale", "fen"]);
    // Giving a town up loses the town, not the knowledge.
    const alone = ok(giveUpTown(home, 0));
    expect(alone.others).toBeUndefined();
    expect(loreOf(alone).sort()).toEqual(["dale", "fen"]);
  });

  it("has room for three, each with its own name, and none from inside a challenge", () => {
    let s = town("river"); s.name = "One";
    expect(foundTown(s, 2, "fen", "normal", "One", T0)).toEqual({ ok: false, error: "One of your towns has that name already" });
    for (let i = 1; i < TOWNS_MAX; i++) s = ok(foundTown(s, i, "fen", "normal", `Town ${i}`, T0));
    expect(foundTown(s, 9, "fen", "normal", "Too many", T0).ok).toBe(false);
    expect(new Set([s.name, ...s.others!.map((o) => o.name)]).size).toBe(TOWNS_MAX);
    expect(goToTown(s, 5, T0).ok).toBe(false);
    expect(foundTown({ ...town("river"), challenge: {} as GameState["challenge"] }, 2, "fen", "normal", "Two", T0).ok).toBe(false);
  });

  it("keeps the others through a daughter town, which may choose its land", () => {
    const top = { ...town("river", 10), name: "Old", others: [{ name: "Kept", land: "fen" as const, hall: 2, folk: 4, at: T0, data: "{}" }] };
    const d = ok(foundDaughterTown(top, 5, "Young", T0, undefined, "dale"));
    expect(d.island).toBe("dale");
    expect(homeLand(d)).toBe("dale");
    expect(d.others).toEqual(top.others);
    expect(loreOf(d)).toEqual(["river"]);
  });

  it("asks once, when the first town has learned its land", () => {
    const s = town("river", 4);
    expect(landsAsk(s, 4)).toBe(false);
    expect(landsAsk(s, 5)).toBe(true);
    expect(landsAsk({ ...s, landsSeen: true }, 5)).toBe(false);
    expect(landsAsk(ok(foundTown(s, 2, "fen", "normal", "Two", T0)), 5)).toBe(false);
  });
});
