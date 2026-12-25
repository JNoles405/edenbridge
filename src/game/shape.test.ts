import { describe, expect, it } from "vitest";
import { MAP_SIZE, SHAPE_TOWNHALL, advance, analyze, checkPlacement, floodRisk, generateTerrain, groundDone, groundOf, landOf, naturalOf, newGame, onBank, plotOf, shapeBlocker, shapeLand, stopGround, terrainOf, type GameState, type Terrain, type Tool } from "./index";

const T = 1_700_000_000_000;
function town(): GameState {
  const s = newGame(7, T);
  s.buildings.find((b) => b.type === "townhall")!.level = SHAPE_TOWNHALL;
  Object.assign(s.resources, { coins: 2000, stone: 400, wood: 400 });
  return s;
}
/** The first square of this ground the tool can work on. */
function spot(s: GameState, kind: Terrain, tool: Tool): [number, number] {
  const map = terrainOf(s), own = new Set(landOf(s));
  for (let n = 0; n < map.length; n++) { const x = n % MAP_SIZE, y = Math.floor(n / MAP_SIZE); if (map[n] === kind && own.has(plotOf(x, y)) && !shapeBlocker(s, tool, x, y)) return [x, y]; }
  throw new Error(`no ${kind}`);
}
const mark = (s: GameState, tool: Tool, [x, y]: [number, number]) => { const r = shapeLand(s, tool, x, y, s.time); if (!r.ok) throw new Error(r.error); return r.state; };
const ground = (s: GameState, [x, y]: [number, number]) => terrainOf(s)[y * MAP_SIZE + x];
const finish = (s: GameState) => advance(s, groundDone(s) + 1);

describe("shaping the land", () => {
  it("is paid at once and done in its own time, one square after another", () => {
    const s = town(), a = spot(s, "grass", "plant"), one = mark(s, "plant", a), b = spot(one, "grass", "dig"), two = mark(one, "dig", b);
    expect(one.resources.coins).toBe(s.resources.coins - 30);
    expect(groundOf(two)).toHaveLength(2);
    const half = advance(two, T + 41_000);
    expect([ground(half, a), ground(half, b)]).toEqual(["forest", "grass"]);
    const done = finish(two);
    expect([ground(done, a), ground(done, b)]).toEqual(["forest", "water"]);
    expect(done.ground).toBeUndefined();
    expect(ground(s, a)).toBe("grass");
  });
  it("comes out the same in one long wait or many short ones", () => {
    let s = town();
    for (let i = 0; i < 6; i++) s = mark(s, i % 2 ? "dig" : "plant", spot(s, "grass", "dig"));
    let step = s;
    for (let t = T; t <= T + 600_000; t += 7_000) step = advance(step, t);
    expect(advance(step, T + 600_000).shaped).toEqual(advance(s, T + 600_000).shaped);
  });
  it("leaves no trace once put back, and never touches the river", () => {
    const s = town(), p = spot(s, "grass", "dig"), wet = finish(mark(s, "dig", p)), dry = finish(mark(wet, "fill", p));
    expect(ground(wet, p)).toBe("water");
    expect(dry.shaped).toEqual({});
    expect(naturalOf(terrainOf(wet))).toBe(generateTerrain(7));
    const river = generateTerrain(7).findIndex((t, n) => t === "water" && landOf(s).includes(plotOf(n % MAP_SIZE, Math.floor(n / MAP_SIZE))));
    if (river >= 0) expect(shapeBlocker(s, "fill", river % MAP_SIZE, Math.floor(river / MAP_SIZE))).toMatch(/here first/);
  });
  it("gives a copy of the state the very same map, so the ground is not painted again", () => {
    const s = finish(mark(town(), "dig", spot(town(), "grass", "dig")));
    expect(terrainOf(structuredClone(s))).toBe(terrainOf(s));
    expect(terrainOf(s)).not.toBe(generateTerrain(7));
  });
  it("makes a bank for a fishery, but no harbour, and no flood", () => {
    let s = town();
    const [x, y] = spot(s, "grass", "dig");
    s = finish(mark(s, "dig", [x, y]));
    const by = { id: 0, type: "house" as const, level: 1, x: x + 1, y };
    expect(onBank(s, { ...by, type: "fishery" })).toBe(true);
    expect(onBank(s, { ...by, type: "harbour" })).toBe(onBank(town(), { ...by, type: "harbour" }));
    expect(floodRisk(s, by)).toBe(floodRisk(town(), by));
    expect(checkPlacement(s, "garden", x, y)).toBe("Blocked by water");
  });
  it("keeps builders off a square being worked on, and pays back what is called off", () => {
    let s = town();
    const a = spot(s, "grass", "plant");
    s = mark(s, "plant", a);
    expect(checkPlacement(s, "garden", ...a)).toBe("The labourers are at work there");
    const before = s.resources.coins;
    s = mark(s, "dig", spot(s, "grass", "dig"));
    const r = stopGround(s, T);
    expect(r.ok && r.state.resources.coins).toBe(before);
    expect(r.ok && groundOf(r.state)).toHaveLength(1);
  });
  it("speeds a woodcutter up", () => {
    let s = town();
    const spots: [number, number][] = [];
    for (let y = 14; y < 34 && !spots.length; y++) for (let x = 14; x < 34; x++) if (!checkPlacement(s, "woodcutter", x, y)) { spots.push([x, y]); break; }
    const [x, y] = spots[0];
    s.buildings.push({ id: 900, type: "woodcutter", level: 1, x, y, workers: 4 });
    const was = analyze(s).reports.get(900)!.terrainMult;
    for (let i = 0; i < 3; i++) { const q = [[x - 1, y], [x - 1, y + 1], [x, y - 1], [x + 1, y - 1], [x - 2, y], [x - 2, y + 1]].find(([p, r]) => !shapeBlocker(s, "plant", p, r)); if (q) s = mark(s, "plant", q as [number, number]); }
    expect(groundOf(s).length).toBeGreaterThan(0);
    expect(analyze(finish(s)).reports.get(900)!.terrainMult).toBeGreaterThan(was);
  });
});
