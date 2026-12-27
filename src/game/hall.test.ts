import { describe, expect, it } from "vitest";
import {
  FIRST_HALL, HALL_CELLS, HALL_MOOD, FURNITURE, FURNITURE_IDS, SEASON_MS, arrangeHall, buyPiece, firstPlace, guestPay, hallGuest, hallMood, hallOf, misfit, newGame, postcardOf, showRound, spare, tasteOf, trophiesOf,
  type GameState, type GreatHall, type HallPiece,
} from "./index";

const T0 = 1_760_000_000_000;
function town(th = 4): GameState {
  const s = newGame(5, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 1500;
  return s;
}
const ok = <T extends { ok: boolean }>(r: T) => { expect(r.ok).toBe(true); return (r as unknown as { state: GameState }).state; };

describe("the Great Hall", () => {
  it("starts with a few things in it, all of which fit, and costs nobody anything until it is touched", () => {
    const s = town();
    FIRST_HALL.out.forEach((p, i) => expect(misfit(p, FIRST_HALL.out.filter((_, j) => j !== i))).toBeNull());
    expect(s.hall).toBeUndefined();
    expect(hallMood(s)).toBe(0);
    expect(buyPiece(town(2), "harp", T0)).toMatchObject({ ok: false });
  });

  it("puts what is bought in the first free place, and takes the price", () => {
    const s = town(), after = ok(buyPiece(s, "armchair", T0));
    expect(after.resources.coins).toBe(s.resources.coins - FURNITURE.armchair.cost.coins!);
    expect(after.hall!.out.at(-1)!.id).toBe("armchair");
    expect(s.hall).toBeUndefined();
    s.resources.coins = 3;
    expect(buyPiece(s, "armchair", T0).ok).toBe(false);
  });

  it("holds one of everything, each in a place where it fits", () => {
    let s = town();
    for (const id of FURNITURE_IDS) { s.resources.coins = 5000; s = ok(buyPiece(s, id, T0)); }
    const out = s.hall!.out;
    out.forEach((p, i) => expect(misfit(p, out.filter((_, j) => j !== i))).toBeNull());
    // Two walls of four bays: eight things hang, and the third window waits.
    expect(spare(s.hall!, "window") + spare(s.hall!, "mirror")).toBeGreaterThan(0);
    expect(hallMood(s)).toBe(HALL_MOOD);
  });

  it("refuses what the town does not have, what overlaps and what sticks out", () => {
    const s = town(), h = hallOf(s);
    expect(arrangeHall(s, [...h.out, { id: "harp", at: [0, 0] }], T0)).toMatchObject({ ok: false });
    expect(arrangeHall(s, [{ id: "table", at: [2, 2] }, { id: "bench", at: [3, 2] }], T0)).toEqual({ ok: false, error: "Something stands there" });
    expect(arrangeHall(s, [{ id: "table", at: [HALL_CELLS - 2, 0] }], T0).ok).toBe(false);
    expect(arrangeHall(s, [{ id: "table", at: [HALL_CELLS - 1, 0], turn: true }], T0).ok).toBe(true);
    expect(arrangeHall(s, [{ id: "t_boar", at: [1, 0] }], T0).ok).toBe(false);
  });

  it("lets rugs lie under things, and hangs a trophy only on its own wall", () => {
    const s = town();
    s.bounties = { trophies: ["boar", "crown"] } as unknown as GameState["bounties"];
    expect(trophiesOf(s)).toContain("boar");
    s.hall = { own: { rug_long: 1, table: 1 }, out: [] };
    ok(arrangeHall(s, [{ id: "rug_long", at: [1, 1] }, { id: "table", at: [1, 1] }, { id: "t_boar", at: [1, 2] }, { id: "t_crown", at: [5, 5] }], T0));
    expect(arrangeHall(s, [{ id: "t_boar", at: [0, 2] }], T0)).toMatchObject({ ok: false, error: "It is made for the right wall" });
    expect(arrangeHall(s, [{ id: "t_crown", at: [0, 0] }, { id: "t_crown", at: [1, 0] }], T0).ok).toBe(false);
    expect(firstPlace(s.hall, "t_boar")!.at[0]).toBe(1);
  });

  it("brings one guest a season, who pays more for three things to their taste", () => {
    let s = town();
    const g = hallGuest(s, 4, T0)!, bare: GreatHall = { own: {}, out: [] };
    expect(guestPay(bare, g, 4)).toEqual({ glad: false, coins: 60 });
    const liked = FURNITURE_IDS.filter((id) => (FURNITURE[id].taste as string[]).includes(g.taste)).slice(0, 3);
    expect(liked.length).toBe(3);
    const full: GreatHall = { own: {}, out: liked.map((id): HallPiece => ({ id, at: [0, 0] })) };
    expect(tasteOf(full, g.taste)).toBe(3);
    expect(guestPay(full, g, 4).glad).toBe(true);
    s = ok(showRound(s, T0));
    expect(showRound(s, T0 + 1000).ok).toBe(false);
    expect(hallGuest(s, 4, T0 + SEASON_MS)).not.toBeNull();
  });

  it("can please every guest: three different things answer to each taste", () => {
    for (const taste of ["warm", "learned", "grand", "feast", "green", "homely"]) expect(FURNITURE_IDS.filter((id) => (FURNITURE[id].taste as string[]).includes(taste)).length, taste).toBeGreaterThanOrEqual(3);
  });

  it("is on the card a visitor gets", () => {
    const s = ok(buyPiece(town(), "clock", T0));
    expect(postcardOf(s).hall).toEqual(s.hall!.out);
  });
});
