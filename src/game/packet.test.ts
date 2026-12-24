import { describe, expect, it } from "vitest";
import {
  BUILDINGS, KEYSTONE_BARGES, KEYSTONE_MAX, MAP_SIZE, PACKET_BACK, PACKET_LEAVES, SEASON_MS, advance, checkPlacement, keystoneCost, loadCrate, newGame, nextLevelCost, packetIn, seasonAt, upgrade, upgradeWithKeystone,
  type BuildingType, type GameState,
} from "./index";

const T0 = Date.UTC(2026, 0, 1), MIN = 60_000;
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
const fill = (s: GameState) => { for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 400; return s; };

/** A town with a crewed landing on the river, joined to the hall by road. */
function town(landing = true, seed = 7): GameState {
  const s = newGame(seed, T0);
  s.land = Array.from({ length: 144 }, (_, i) => i);
  s.buildings = s.buildings.filter((b) => b.type === "townhall");
  s.buildings[0].level = 6;
  let id = 1000;
  const put = (type: BuildingType, x: number, y: number, level = 1) => s.buildings.push({ id: id++, type, level, x, y, ...(BUILDINGS[type].workers ? { workers: BUILDINGS[type].workers } : {}) });
  const hall = s.buildings[0];
  let at: { x: number; y: number } | null = null;
  for (let x = 0; x < 23 && !at; x++) for (let y = 4; y < MAP_SIZE - 6 && !at; y++) if (!checkPlacement(fill(s), "landing", x, y)) at = { x, y };
  for (let i = 0; i < 12; i++) put("house", 40, 40, 6);
  for (let x = 0; x < MAP_SIZE; x++) put("road", x, at!.y + 2);
  for (let y = 0; y < MAP_SIZE; y++) { put("road", hall.x - 1, y); put("road", 42, y); }
  if (landing) put("landing", at!.x, at!.y);
  return fill(s);
}
const loadAll = (s: GameState, now: number) => { for (let i = 0; i < 3; i++) s = ok(loadCrate(fill(s), i, now)); return s; };

describe("the packet barge", () => {
  const S0 = seasonAt(town(), T0).endsAt; // the turn into summer
  it("lies at a working landing from the turn of the season, and nowhere else", () => {
    const s = advance(town(), S0 + MIN);
    expect(packetIn(s)?.crates).toHaveLength(3);
    expect(new Set(s.packet!.crates.map((c) => c.good)).size).toBe(3);
    for (const c of s.packet!.crates) expect(["planks", "stone", "tools"]).toContain(c.gives);
    expect(s.packet!.leavesAt).toBe(S0 + PACKET_LEAVES);
    expect(advance(town(false), S0 + MIN).packet).toBeUndefined();
  });

  it("brings materials for full crates only, and is not there to load once it has left", () => {
    let s = advance(town(), S0 + MIN);
    const before = structuredClone(s), r = loadCrate(s, 0, S0 + MIN);
    expect(s).toEqual(before);
    s = ok(r);
    const c = s.packet!.crates[0];
    expect(loadCrate(s, 0, S0 + 2 * MIN).ok).toBe(false);
    expect(loadCrate(s, 7, S0 + 2 * MIN).ok).toBe(false);
    expect(loadCrate(s, 1, S0 + PACKET_LEAVES).ok).toBe(false);
    s = advance(s, S0 + PACKET_BACK);
    expect(s.packet!.home).toMatchObject({ full: false, keystone: false });
    expect(Object.keys(s.packet!.home!.goods)).toEqual([c.gives]);
    expect(s.fullBarges ?? 0).toBe(0);
  });

  it("does not run in winter", () => {
    let s = town(), t = T0;
    while (seasonAt(s, t).season !== "winter") { s = advance(fill(s), t); t = seasonAt(s, t).endsAt; }
    s = advance(fill(s), t + MIN);
    expect(packetIn(s)).toBeNull();
    expect(seasonAt(s, s.packet!.leavesAt).season).toBe("autumn");
    expect(packetIn(advance(fill(s), t + SEASON_MS + MIN))).toBeTruthy();
  });

  it("earns a keystone for every third full barge, up to a few", () => {
    let s = town(), barges = 0;
    for (let k = 0; barges < KEYSTONE_BARGES * (KEYSTONE_MAX + 1); k++) {
      const t = S0 + k * SEASON_MS + MIN;
      s = advance(s, t);
      if (!packetIn(s)) continue;
      s = advance(loadAll(s, t), t + PACKET_BACK);
      barges++;
      expect(s.keystones ?? 0).toBe(Math.min(KEYSTONE_MAX, Math.floor(barges / KEYSTONE_BARGES)));
    }
  });

  it("a keystone takes a third or so off one upgrade's materials, and is used up", () => {
    const s = town(), b = s.buildings.find((x) => x.type === "landing")!;
    for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 5000;
    expect(upgradeWithKeystone(s, b.id, T0).ok).toBe(false);
    s.keystones = 1;
    const full = nextLevelCost(s, b), cut = keystoneCost(full), plain = ok(upgrade(s, b.id, T0)), good = ok(upgradeWithKeystone(s, b.id, T0));
    expect(cut.coins).toBe(full.coins);
    expect(cut.planks!).toBeLessThan(full.planks!);
    expect(good.resources.planks - plain.resources.planks).toBe(full.planks! - cut.planks!);
    expect(plain.keystones).toBe(1);
    expect(good.keystones).toBe(0);
  });

  it("keeps the same timetable online or away", () => {
    const a = advance(town(), S0 + 3 * SEASON_MS + 20 * MIN);
    let b = town();
    for (let t = T0; t <= S0 + 3 * SEASON_MS + 20 * MIN; t += 10 * MIN) b = advance(b, t);
    b = advance(b, S0 + 3 * SEASON_MS + 20 * MIN);
    expect(b.packet!.slot).toBe(a.packet!.slot);
    expect(b.packet!.crates.map((c) => c.good)).toEqual(a.packet!.crates.map((c) => c.good));
  });
});
