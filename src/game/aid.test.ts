import { describe, expect, it } from "vitest";
import { AID_GOODS, AID_REST_MS, AID_TRIP_MS, advance, aidOffer, askTown, cartFrom, cartsComing, friendshipOf, neighbourTowns, newGame, notices, goodsMissing, type GameState, type Resource, type Result } from "./index";

const T0 = Date.UTC(2026, 0, 5, 8), HOUR = 3_600_000;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
function town(friends = 0, hall = 4): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = hall;
  s.goal = 99;
  s.friendship = Object.fromEntries(neighbourTowns(7).map((t) => [t.id, friends]));
  return s;
}
const nb = neighbourTowns(7)[0];
/** A plain good this town neither wants nor makes. */
const plain = (Object.keys(AID_GOODS) as Resource[]).find((g) => AID_GOODS[g] === 0 && neighbourTowns(7).every((t) => t.wants !== g && t.sells !== g))!;

describe("asking a neighbour town for goods", () => {
  it("sends a cart that arrives by itself, once", () => {
    const s = town(), before = JSON.stringify(s), n = ok(askTown(s, nb.id, plain, T0));
    expect(JSON.stringify(s)).toBe(before);
    expect(cartsComing(n).map((c) => c.town.id)).toEqual([nb.id]);
    expect(n.resources[plain]).toBe(s.resources[plain]);
    const without = advance(s, T0 + AID_TRIP_MS), here = advance(n, T0 + AID_TRIP_MS), amount = aidOffer(s, 4, nb, plain).amount;
    expect(here.resources[plain] - without.resources[plain]).toBeCloseTo(amount, 5);
    expect(cartFrom(here, nb.id)).toBeUndefined();
    expect(advance(here, T0 + 2 * HOUR).resources[plain]).toBeCloseTo(advance(without, T0 + 2 * HOUR).resources[plain] + amount, 5);
  });

  it("arrives the same however the time is split", () => {
    const n = ok(askTown(town(), nb.id, plain, T0));
    let many = n;
    for (let i = 1; i <= 8; i++) many = advance(many, T0 + i * 15 * 60_000);
    expect(many.aid).toEqual(advance(n, T0 + 2 * HOUR).aid);
  });

  it("uses a point of friendship, and never goes below none", () => {
    expect(friendshipOf(ok(askTown(town(5), nb.id, plain, T0)), nb.id)).toBe(4);
    expect(friendshipOf(ok(askTown(town(0), nb.id, plain, T0)), nb.id)).toBe(0);
  });

  it("sends more, and sooner, to a friend, and more of what it makes", () => {
    const far = aidOffer(town(0), 4, nb, plain), near = aidOffer(town(10), 4, nb, plain);
    expect(near.amount).toBeGreaterThan(far.amount * 1.8);
    expect(near.ms).toBeLessThan(far.ms / 2);
    expect(aidOffer(town(0), 4, { ...nb, sells: plain }, plain).amount).toBeGreaterThan(far.amount * 1.3);
  });

  it("rests after helping, while the others still answer", () => {
    const n = ok(askTown(town(), nb.id, plain, T0));
    expect(askTown(n, nb.id, plain, T0 + 1000)).toMatchObject({ ok: false, error: "Their cart is on the road" });
    expect(askTown(n, nb.id, plain, T0 + 2 * HOUR)).toMatchObject({ ok: false, error: "They helped you lately" });
    expect(askTown(n, neighbourTowns(7)[1].id, plain, T0 + 1000).ok).toBe(true);
    expect(askTown(n, nb.id, plain, T0 + AID_REST_MS).ok).toBe(true);
  });

  it("refuses what it cannot or will not send", () => {
    const s = town(3);
    const why = (x: GameState, good: Resource, id = nb.id) => { const r = askTown(x, id, good, T0); return r.ok ? null : r.error; };
    expect(why(s, nb.wants)).toBe("They are short of it too");
    expect(why(s, "tools")).toBe("Needs 4 friendship");
    expect(why(s, "coins")).toBe("They have none to spare");
    expect(why(s, plain, 99)).toBe("No such town");
    expect(why({ ...s, rivals: [{ id: nb.id, since: T0, base: 20 }] }, plain)).toBe("Rivals do not help each other");
    expect(why({ ...s, resources: { ...s.resources, [plain]: 1e9 } }, plain)).toBe("No room in the stores");
    expect(why(town(3, 1), plain)).toBe("From Town Hall level 2");
  });

  it("unloads only what fits, and says so", () => {
    const n = ok(askTown(town(), nb.id, "stone" === nb.wants ? plain : "stone", T0)), good = n.aid![nb.id].good;
    n.resources[good] = 1e6;
    const here = advance(n, T0 + AID_TRIP_MS);
    expect(here.aid![nb.id].got).toBe(0);
    expect(here.resources[good]).toBe(1e6);
  });

  it("tells a player who is away", () => {
    const n = ok(askTown(town(), nb.id, plain, T0));
    expect(notices(n, advance(n, T0 + AID_TRIP_MS)).some((x) => x.tag === "aid" && x.body.includes(nb.name))).toBe(true);
  });

  it("knows what a price is short of, coins aside", () => {
    const s = town();
    expect(goodsMissing({ ...s.resources, coins: 0, stone: 10.5, wood: 500 }, { coins: 100, stone: 40, wood: 100 })).toEqual({ stone: 30 });
  });
});
