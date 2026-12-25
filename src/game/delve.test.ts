import { describe, expect, it } from "vitest";
import { DELVE_ROOMS, LAMPS, TRIPS_A_DAY, climb, delveBlocker, delveChoices, delveDo, delveGo, delveHome, startDelve, tripsLeft, type DelveLead, type DelveRoom, type DelveRun } from "./delve";
import { analyze, newGame, type GameState } from "./sim";

const T0 = Date.UTC(2026, 0, 5);
function town(seed = 7, th = 5): GameState {
  const s = newGame(seed, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.buildings.push({ ...s.buildings[0], id: 900, type: "quarry", level: 1, workers: 0 });
  s.resources.bread = 5000;
  return s;
}
const must = (r: ReturnType<typeof delveGo>) => { if (!r.ok) throw new Error(r.error); return r.state; };
/** Plays a trip: which tunnel, which choice, and when to stop. */
function trip(s: GameState, lead: DelveLead, bold: boolean, seen?: Set<DelveRoom>) {
  s = must(startDelve(s, lead, T0));
  for (let i = 0; i < 200; i++) {
    const r = s.delve!.run!;
    if (r.end) return s;
    if (r.ways) {
      if (r.lamps <= climb(r) + (bold ? 0 : 2) || (!bold && r.hearts < 2)) { s = must(delveHome(s, T0)); continue; }
      const down = r.ways.findIndex((w) => w.room === "stair"), way = down >= 0 && r.here >= (bold ? 1 : 2) ? down : (r.step + r.floor) % 3;
      s = must(delveGo(s, way, T0));
      if (s.delve!.run!.room) seen?.add(s.delve!.run!.room);
    } else {
      const c = delveChoices(r), ok = c.map((x, k) => k).filter((k) => (c[k].lamps ?? 0) <= r.lamps);
      const safe = ok.filter((k) => !c[k].risk);
      s = must(delveDo(s, bold ? ok.find((k) => c[k].risk) ?? ok[0] : safe[0], T0));
    }
  }
  throw new Error("the trip never ended");
}
const coins = (r: DelveRun) => Object.values(r.bag).reduce((n, v) => n + v, 0);

describe("the old mine", () => {
  it("needs a way in and a Town Hall of level 3", () => {
    const s = town(7, 2);
    expect(delveBlocker(s, analyze(s))).toContain("Town Hall");
    const t = town();
    expect(delveBlocker(t, analyze(t))).toBeNull();
    expect(delveBlocker({ ...t, buildings: t.buildings.filter((b) => b.type !== "quarry") }, analyze(t))).toContain("quarry");
    expect(delveHome(t, T0).ok).toBe(false);
  });
  it("is the same mine however often a save is opened, and leaves its input alone", () => {
    const s = town(), before = JSON.stringify(s), a = trip(s, "digger", true), b = trip(s, "digger", true);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    expect(JSON.stringify(s)).toBe(before);
  });
  it("offers three tunnels, a way down after the first room, and a safe choice in every room", () => {
    const seen = new Set<DelveRoom>();
    let s = town();
    for (let i = 0; i < 60; i++) s = trip({ ...s, delve: s.delve && { ...s.delve, trips: 0 } }, i % 2 ? "scout" : "lamps", i % 3 === 0, seen);
    expect([...seen].sort()).toEqual(Object.keys(DELVE_ROOMS).sort());
    const r = must(startDelve(town(), "scout", T0)).delve!.run!;
    expect(r.ways).toHaveLength(3);
    expect(r.ways!.every((w) => !w.dark && w.room !== "stair")).toBe(true);
    expect(r.lamps).toBe(LAMPS);
    for (const room of Object.keys(DELVE_ROOMS) as DelveRoom[]) expect(delveChoices({ ...r, room, lamps: 0 }).some((c) => !c.lamps && !c.bread), room).toBe(true);
  });
  it("pays boldness more at more risk, and a careful party always walks home", () => {
    const run = (bold: boolean) => Array.from({ length: 150 }, (_, i) => trip(town(i + 1), "digger", bold).delve!.run!);
    const careful = run(false), bold = run(true), mean = (v: DelveRun[]) => v.reduce((n, r) => n + coins(r), 0) / v.length;
    expect(careful.every((r) => r.end === "home")).toBe(true);
    expect(bold.filter((r) => r.end !== "home").length).toBeGreaterThan(20);
    // A trip at Town Hall 5 is worth an order or two, not a day's taxes.
    expect(mean(careful)).toBeGreaterThan(150);
    expect(Math.max(mean(bold), mean(careful))).toBeLessThan(900);
    expect(bold.reduce((n, r) => Math.max(n, r.floor), 0)).toBeGreaterThan(careful.reduce((n, r) => Math.max(n, r.floor), 0) - 1);
  });
  it("counts the trips of the day, and pays little beyond them", () => {
    let s = town();
    const paid: number[] = [];
    for (let i = 0; i < TRIPS_A_DAY; i++) s = trip(s, "digger", false);
    expect(tripsLeft(s, T0)).toBe(0);
    expect(tripsLeft(s, T0 + 86_400_000)).toBe(TRIPS_A_DAY);
    const late = trip(s, "digger", false), fresh = trip({ ...s, delve: { ...s.delve!, trips: 0 } }, "digger", false);
    paid.push(coins(late.delve!.run!), coins(fresh.delve!.run!));
    expect(paid[0]).toBeLessThan(paid[1]);
  });
  it("brings miners home and thanks the town for them", () => {
    let s = town(), saved = 0;
    for (let i = 0; i < 25 && !saved; i++) { const was = s.reputation ?? 0; s = trip({ ...s, delve: s.delve && { ...s.delve, trips: 0 } }, "scout", false); saved = s.delve!.saved; if (saved) expect(s.reputation ?? 0).toBeGreaterThan(was); }
    expect(saved).toBeGreaterThan(0);
    expect(s.chronicle!.some((c) => c.text.includes("miner lost"))).toBe(true);
  });
});
