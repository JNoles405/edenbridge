import { describe, expect, it } from "vitest";
import { BUILDINGS, CENTER, THANKS, WISHES_HELD, WISH_NEAR, advance, analyze, carryOver, dayPlan, dayfolkOf, dropWish, gap, keepWish, move, newGame, place, promiseWish, questLog, thankful, wishMet, wishOf, wishPlace, wishText, wishesMood, type GameState, type Result, type Wish, type WishKind } from "./index";

const T0 = Date.UTC(2026, 0, 5, 8);
const ok = <R extends Result>(r: R) => { if (!r.ok) throw new Error(r.error); return r as R & { ok: true; state: GameState }; };
function town(seed = 7, th = 4): GameState {
  const s = newGame(seed, T0);
  s.buildings[0].level = th;
  s.goal = 99;
  for (const r of ["coins", "wood", "stone", "planks", "bread"] as const) s.resources[r] = 5000;
  for (let x = -12; x <= 12; x++) s.buildings.push({ id: 900 + x, type: "road", level: 1, x: CENTER + x, y: CENTER + 4 });
  for (let i = 0; i < 5; i++) s.buildings.push({ id: 500 + i, type: "house", level: 2, x: CENTER - 12 + i * 2, y: CENTER + 5 });
  s.buildings.push({ id: 600, type: "woodcutter", level: 2, x: CENTER + 9, y: CENTER + 5, workers: 4 });
  return advance(s, T0 + 1000);
}
/** Everybody who can be tapped: at work, and out on the roads. */
function wishers(s: GameState) {
  const a = analyze(s), out: { at: number; i: number; w: Wish }[] = [];
  for (let i = 0; i < 4; i++) { const w = wishOf(s, a, { at: 600, i }, s.time); if (w) out.push({ at: 600, i, w }); }
  for (let i = 0; i < 24; i++) { const w = wishOf(s, a, { road: i }, s.time); if (w) out.push({ at: -1, i, w }); }
  return out;
}

describe("villagers' wishes", () => {
  it("are one a person, about something that is not so yet, and stay the same", () => {
    const s = town(), all = wishers(s), a = analyze(s);
    expect(all.length).toBeGreaterThan(5);
    expect(new Set(all.map((o) => o.w.key)).size).toBe(all.length);
    for (const { w } of all) { expect(wishMet(s, a, w)).toBeNull(); expect(wishText(s, w).task.length).toBeGreaterThan(10); }
    expect(wishers(advance(s, s.time + 60_000)).map((o) => o.w)).toEqual(all.map((o) => o.w));
    const kinds = new Set<WishKind>();
    for (let seed = 1; seed < 12; seed++) for (const o of wishers(town(seed))) kinds.add(o.w.kind);
    expect(kinds.size).toBeGreaterThanOrEqual(6);
  });

  it("are for a town that has got going", () => expect(wishers(town(7, 1))).toHaveLength(0));

  it("holds a few promises, puts them in the quest log, and lets one go", () => {
    let s = town();
    const all = wishers(s);
    for (const o of all.slice(0, WISHES_HELD)) s = ok(promiseWish(s, o.at, o.i, s.time)).state;
    expect(promiseWish(s, all[WISHES_HELD].at, all[WISHES_HELD].i, s.time).ok).toBe(false);
    expect(promiseWish(s, all[0].at, all[0].i, s.time).ok).toBe(false);
    const log = questLog(s, analyze(s), s.time).filter((q) => q.id.startsWith("wish"));
    expect(log).toHaveLength(WISHES_HELD);
    for (const q of log) { expect(q.ready).toBe(false); expect(q.steps[0].show, q.title).toBeTruthy(); }
    expect(keepWish(s, all[0].w.key, s.time).ok).toBe(false);
    expect(ok(dropWish(s, all[0].w.key, s.time)).state.wishes!.held).toHaveLength(WISHES_HELD - 1);
  });

  it("comes true where the gold mark points, and they spend their evenings there", () => {
    let tried = 0;
    for (let seed = 1; seed < 14; seed++) {
      const s0 = town(seed);
      for (const o of wishers(s0)) {
        const show = wishText(s0, o.w).show;
        if (!show || !("build" in show) || show.build === "tavern" || show.build === "chapel") continue;
        const held = ok(promiseWish(s0, o.at, o.i, s0.time)).state, spot = wishPlace(held, o.w.key, show.build);
        if (!spot) continue;
        const built = ok(place(held, show.build, spot.x, spot.y, held.time)).state, done = advance(built, built.time + BUILDINGS[show.build].buildSeconds * 1000 + 60_000);
        const r = ok(keepWish(done, o.w.key, done.time)), kept = thankful(r.state, o.w.key)!;
        expect(r.state.resources.coins).toBeGreaterThan(done.resources.coins);
        expect(r.state.contentment!).toBeGreaterThan(done.contentment!);
        expect(THANKS[kept.kind]).toBeTruthy();
        expect(kept.at).toBe(built.buildings.at(-1)!.id);
        const folk = { key: o.w.key, home: r.state.buildings.find((b) => b.id === o.w.home)!, work: null };
        let there = 0;
        for (let d = 0; d < 40; d++) if (dayPlan(r.state, folk, d).some((x) => x.at > 0.6 && x.to.id === kept.at)) there++;
        expect(there).toBeGreaterThan(15);
        tried++;
        break;
      }
    }
    expect(tried).toBeGreaterThan(5);
  });

  it("is a shorter walk once the home is moved", () => {
    const s = town(), h = s.buildings.find((b) => b.id === 500)!, w: Wish = { key: 8000, name: "A B", home: 500, kind: "nearer", line: 0, work: 600 };
    expect(wishMet(s, analyze(s), w)).toBeNull();
    let near: GameState | null = null;
    for (let x = CENTER - 4; x < CENTER + 9 && !near; x++) for (let y = CENTER - 4; y < CENTER + 9 && !near; y++) { const r = move(s, 500, x, y, s.time); if (r.ok && gap({ ...h, x, y }, r.state.buildings.find((b) => b.id === 600)!) <= WISH_NEAR.work) near = r.state; }
    expect(wishMet(near!, analyze(near!), w)).toBe(0);
  });

  it("is thanked for at once however many came before, adds a little lasting mood, and the count goes with the mayor", () => {
    const s = town();
    s.wishes = { held: Array.from({ length: 3 }, (_, i) => ({ key: 9000 + i, name: "A B", home: 500, kind: "smoke" as const, line: 0 })), kept: [], done: 3, day: Math.floor(s.time / 86_400_000), today: 6 } as GameState["wishes"]; // a save from when six a day was the most
    const r = ok(keepWish(s, 9000, s.time)).state;
    expect(wishesMood(s)).toBe(0);
    expect(wishesMood(r)).toBe(1);
    expect(r.resources.coins).toBeGreaterThan(s.resources.coins);
    expect(keepWish(r, 9001, r.time).ok).toBe(true);
    const other = town(9);
    carryOver(r, other);
    expect(other.wishes).toMatchObject({ held: [], done: 4 });
  });

  it("belongs to a person who is on the map", () => {
    const s = town(), o = wishers(s)[0];
    expect(dayfolkOf(s, analyze(s), o.at < 0 ? { road: o.i } : { at: o.at, i: o.i }, s.time)!.key).toBe(o.w.key);
  });
});
