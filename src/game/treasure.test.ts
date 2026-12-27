import { describe, expect, it } from "vitest";
import {
  BUILDINGS, CENTER, MAP_SIZE, PIECES, PIECES_MOST, TREASURE_COINS, TREASURE_IDS, TREASURE_MOOD, advance, analyze, boostsOf, canJoin, mapClue, dig, findPiece, frontOf, joinMap, landOf, newGame, plotOf, terrainOf, treasureMood, treasureOf,
  type GameState, type Result, type Treasure,
} from "./index";

const T0 = Date.UTC(2026, 0, 5, 8);
const ok = <R extends Result>(r: R) => { if (!r.ok) throw new Error(r.error); return r as R & { ok: true; state: GameState }; };
function town(t: Partial<Treasure> = {}, seed = 7): GameState {
  const s = newGame(seed, T0);
  s.buildings[0].level = 4;
  s.goal = 99;
  s.buildings.push({ id: 500, type: "well", level: 1, x: CENTER + 1, y: CENTER + 5 }, { id: 501, type: "house", level: 1, x: CENTER - 3, y: CENTER + 5 });
  s.treasure = { pieces: PIECES, got: 3, maps: 0, found: [], ...t };
  return s;
}

describe("treasure maps", () => {
  it("joins three pieces into a map of open ground on the town's own land", () => {
    for (let k = 0; k < 40; k++) {
      const s = town({ maps: k }, 1 + k), n = ok(joinMap(s, T0)).state, m = treasureOf(n).map!;
      expect(landOf(n)).toContain(plotOf(m.x, m.y));
      expect(terrainOf(n)[m.y * MAP_SIZE + m.x]).toBe("grass");
      expect(analyze(n).occupancy[m.y * MAP_SIZE + m.x]).toBe(0);
      expect(treasureOf(n).pieces).toBe(0);
      expect(canJoin(n)).toBe(false);
    }
  });

  it("goes through the four kinds, and the steps lead to the spot", () => {
    const kinds = [0, 1, 2, 3].map((maps) => treasureOf(ok(joinMap(town({ maps }), T0)).state).map!.kind);
    expect(kinds).toEqual(["picture", "steps", "torn", "words"]);
    const s = ok(joinMap(town({ maps: 1 }), T0)).state, m = treasureOf(s).map!, c = mapClue(s, m), [x, y] = frontOf(s.buildings.find((b) => b.id === c.start)!);
    let [px, py] = [x, y];
    for (const l of c.lines) { const g = /(\d+) tiles? .*([↘↖↙↗])/.exec(l); if (g) { const n = +g[1]; if (g[2] === "↘") px += n; if (g[2] === "↖") px -= n; if (g[2] === "↙") py += n; if (g[2] === "↗") py -= n; } }
    expect([px, py]).toEqual([m.x, m.y]);
    const w = ok(joinMap(town({ maps: 3 }), T0)).state;
    expect(mapClue(w, treasureOf(w).map!).lines.length).toBeGreaterThan(1);
  });

  it("says how far off a wrong hole is, for a small price, and pays for the right one", () => {
    const s = ok(joinMap(town(), T0)).state, m = treasureOf(s).map!, before = s.resources.coins;
    let wrong: GameState | null = null;
    for (let y = 0; y < MAP_SIZE && !wrong; y++) for (let x = 0; x < MAP_SIZE && !wrong; x++) {
      const r = dig(s, x, y, T0);
      if (r.ok && r.dug!.off) { expect(r.dug!.off).toBe(Math.round(Math.hypot(m.x - x, m.y - y))); wrong = r.state; expect(dig(wrong, x, y, T0)).toMatchObject({ ok: false }); }
    }
    expect(wrong!.resources.coins).toBe(before - TREASURE_COINS.hole * 4);
    const r = ok(dig(wrong!, m.x + 1, m.y, T0));
    expect(r.dug).toMatchObject({ fresh: true, coins: TREASURE_COINS.first * 4 });
    expect(treasureOf(r.state).map).toBeUndefined();
    expect(boostsOf(r.state).silver).toBe((boostsOf(s).silver ?? 0) + 1);
    expect(dig(r.state, m.x, m.y, T0)).toMatchObject({ ok: false });
  });

  it("finds all eight before any comes twice, and then the town is proud of them", () => {
    let s = town();
    for (let k = 0; k < TREASURE_IDS.length; k++) {
      s.treasure!.pieces = PIECES;
      s = ok(joinMap(s, T0)).state;
      const m = treasureOf(s).map!;
      expect(treasureMood(s)).toBe(0);
      s = ok(dig(s, m.x, m.y, T0)).state;
    }
    expect(new Set(treasureOf(s).found).size).toBe(TREASURE_IDS.length);
    expect(treasureMood(s)).toBe(TREASURE_MOOD);
  });

  it("is read again when something is built on the spot or the start is moved", () => {
    const s = ok(joinMap(town(), T0)).state, m = treasureOf(s).map!;
    s.buildings.push({ id: 900, type: "road", level: 1, x: m.x, y: m.y });
    const n = treasureOf(advance(s, T0 + 1000)).map!;
    expect([n.x, n.y]).not.toEqual([m.x, m.y]);
    const w = ok(joinMap(town({ maps: 1 }), T0)).state, from = treasureOf(w).map!.from!, b = w.buildings.find((x) => x.id === from.id)!;
    w.buildings = w.buildings.filter((x) => x !== b);
    expect(treasureOf(advance(w, T0 + 1000)).map!.from?.id).not.toBe(from.id);
    expect(BUILDINGS[b.type]).toBeTruthy();
  });

  it("gives pieces now and then, keeps a few, and none in a scenario or a hamlet", () => {
    const s = town({ pieces: 0, got: 0 });
    let got = 0;
    for (let i = 0; i < 200; i++) { s.treasure!.pieces = 0; if (findPiece(s, "fish", i)) got++; }
    expect(got).toBeGreaterThan(50);
    expect(got).toBeLessThan(110);
    s.treasure!.pieces = PIECES_MOST;
    expect(findPiece(s, "trek", 1)).toBe(false);
    s.treasure!.pieces = 0;
    s.buildings[0].level = 1;
    expect(findPiece(s, "trek", 1)).toBe(false);
  });
});
