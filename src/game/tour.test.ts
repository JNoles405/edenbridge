import { describe, expect, it } from "vitest";
import { newGame, setForm, type GameState } from ".";
import {
  CONTESTS, CONTEST_IDS, ME, TOUR_PRIZES, TOUR_SEATS, bracket, claimTour, contestOf, freeSlot, metIn, ownEntries, ownResult, placeOf, playTour, roundAt, roundEndsAt, roundsDone, teamScore, tourAsks,
  tourBlocker, tourPrize, tourStartsAt, valleyScore, valleyTeam, type TourEntry,
} from "./tour";
import { PASTIMES } from "./pastimes";
import { weekOf } from "./weekly";

const MON = Date.UTC(2026, 0, 5), H = 3_600_000, D = 24 * H, FRI = MON + 4 * D;
const town = (t: number) => { const s = newGame(7, t); s.buildings.find((b) => b.type === "townhall")!.level = 2; return s; };
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the weekend contest", () => {
  it("runs a round a day from Friday to Sunday", () => {
    expect([0, 1, 2, 3].map((d) => roundAt(MON + d * D))).toEqual([-1, -1, -1, -1]);
    expect([0, 1, 2].map((d) => roundAt(FRI + d * D))).toEqual([0, 1, 2]);
    expect(roundAt(FRI - 1)).toBe(-1);
    expect(roundAt(FRI + 3 * D - 1)).toBe(2);
    expect(roundAt(FRI + 3 * D)).toBe(-1);
    expect(roundEndsAt(FRI + H)).toBe(FRI + D);
    expect(roundEndsAt(FRI + 2 * D + H)).toBe(FRI + 3 * D);
    expect(tourStartsAt(MON)).toBe(FRI);
    expect(roundsDone(weekOf(MON), FRI + D)).toBe(1);
    expect(roundsDone(weekOf(MON), FRI + 3 * D)).toBe(3);
    expect(new Set([0, 1, 2].map(contestOf)).size).toBe(3);
  });
  it("gives every group eight different valley teams, better each round and never past the top", () => {
    for (let w = -3; w < 60; w++) {
      const g = PASTIMES[CONTESTS[contestOf(w)].game];
      expect(new Set(Array.from({ length: TOUR_SEATS }, (_, i) => valleyTeam(w, i))).size).toBe(TOUR_SEATS);
      for (let s = 0; s < 8; s++) for (let r = 0; r < 3; r++) { const v = valleyScore(w, s, r); expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(g.marks[2] * 1.05); }
    }
    const mean = (r: number) => Array.from({ length: 300 }, (_, i) => valleyScore(1, i, r)).reduce((a, b) => a + b, 0) / 300;
    expect(mean(1)).toBeGreaterThan(mean(0));
    expect(mean(2)).toBeGreaterThan(mean(1));
  });
  it("seats newcomers where a valley team is still in, and opens a new group when a group is full", () => {
    const entries: TourEntry[] = [];
    for (let i = 0; i < 20; i++) entries.push({ slot: freeSlot(2, 0, entries, {}), team: `t${i}`, name: `T${i}`, from: 0 });
    expect(new Set(entries.map((e) => e.slot)).size).toBe(20);
    expect(entries.slice(0, 8).every((e) => e.slot < 8)).toBe(true);
    expect(entries[8].slot).toBe(8);
    for (const round of [1, 2]) { const s = freeSlot(2, round, entries.slice(0, 3), {}); expect(bracket(2, Math.floor(s / 8), entries.slice(0, 3), {}, round)[round]).toContain(s); }
  });
  it("works out who goes through, and the place of each", () => {
    const entries = [0, 1, 4].map((slot) => ({ slot, team: `t${slot}`, name: "x", from: 0 })), scores = { t0: [999, 999, 999], t1: [999, 0, 0], t4: [999, 999, 0] };
    const b = bracket(5, 0, entries, scores, 3);
    expect(b.map((r) => r.length)).toEqual([8, 4, 2, 1]);
    expect(b[3]).toEqual([0]);
    expect([0, 1, 4].map((s) => placeOf(5, s, entries, scores))).toEqual([1, 4, 2]);
    expect(metIn(b, 0, 0)).toBe(1);
    expect(metIn(b, 1, 1)).toBe(null);
    expect(teamScore([10, 100, 30])).toBe(104);
    expect(teamScore([])).toBe(0);
  });
  it("can be won by a town on its own, once, and its cup stands in town", () => {
    let s = town(FRI + H);
    expect(tourAsks(s, FRI + H)).toBe("play");
    for (let d = 0; d < 3; d++) {
      const t = FRI + d * D + H;
      s = ok(playTour(s, 10, t));
      expect(tourAsks(s, t)).toBe(null);
      s = ok(playTour(s, 9999, t));
      s = ok(playTour(s, 5, t));
      expect(playTour(s, 5, t).ok).toBe(false);
    }
    const mon = FRI + 3 * D + H, before = ok(playTour(s, 1, FRI + 9 * D)).cups;
    expect(tourAsks(s, mon)).toBe("result");
    expect(ownResult(s, mon)).toBe(1);
    const won = ok(claimTour(s, mon)), id = contestOf(weekOf(FRI));
    expect(won.cups).toEqual({ [id]: 1 });
    expect(before, "a new weekend pays the last one first").toEqual({ [id]: 1 });
    expect(claimTour(won, mon).ok).toBe(false);
    won.buildings.push({ id: 950, type: "ornament", level: 1, x: 0, y: 0 });
    const form = { race: "oar", arrow: "arrow", cook: "ladle" }[id];
    expect(setForm(won, 950, form, mon).ok).toBe(true);
    for (const k of CONTEST_IDS) if (k !== id) expect(setForm(won, 950, { race: "oar", arrow: "arrow", cook: "ladle" }[k], mon).ok).toBe(false);
  });
  it("is over for a team that loses, and pays for taking part", () => {
    let s = ok(playTour(town(FRI + H), 0, FRI + H));
    const { entries, scores } = ownEntries(s);
    expect(scores[ME][0]).toBe(0);
    expect(placeOf(s.tour!.week, s.tour!.slot, entries, scores)).toBe(4);
    expect(tourBlocker(s, FRI + D + H)).toMatch(/next weekend/);
    s = structuredClone(s);
    const mon = FRI + 3 * D, coins = ok(claimTour(s, mon)).resources.coins, rest = town(mon);
    expect(coins).toBeGreaterThan(rest.resources.coins);
    expect(tourPrize(rest, 1, 5, mon).ok).toBe(false);
    expect(ok(tourPrize(rest, 1, 2, mon)).reputation ?? 0).toBe((rest.reputation ?? 0) + TOUR_PRIZES[1].reputation);
    expect(playTour(newGame(7, FRI), 5, FRI + H).ok, "a village has other worries").toBe(false);
    expect(playTour(town(MON), 5, MON).ok).toBe(false);
  });
});
