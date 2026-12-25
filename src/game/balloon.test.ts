import { describe, expect, it } from "vitest";
import { RIDE_EVERY_MS, RIDE_LESS_MS, SPY_IDS, newGame, nextRide, rideBalloon, rideBlocker, ridePay, type GameState } from "./index";
import { runCommand } from "../server/commands";

const T0 = 1_750_000_000_000;
const town = (level = 1): GameState => {
  const s = newGame(7, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = 8;
  s.buildings.push({ id: 900, type: "balloon", level, x: 0, y: 0 });
  return s;
};
const must = (r: ReturnType<typeof rideBalloon>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the balloon", () => {
  it("needs its field, pays for what was spotted once each, and needs filling again", () => {
    const s = town(), bare = newGame(7, T0);
    expect(rideBlocker(bare, T0)).toBe("Needs a balloon field");
    const one = must(rideBalloon(s, ["goat", "goat"], T0));
    expect(one.resources.coins - s.resources.coins).toBe(ridePay(s, ["goat"]));
    expect(one.explored ?? []).toHaveLength(s.explored?.length ?? 0);
    expect(rideBalloon(one, ["goat"], T0 + RIDE_EVERY_MS - 1).ok).toBe(false);
    expect(rideBalloon(one, [], T0 + RIDE_EVERY_MS).ok).toBe(true);
    expect(s.balloon).toBeUndefined();
  });
  it("shows land over the edge of the map to sharp eyes, and a bigger field is quicker", () => {
    const s = town(3), up = must(rideBalloon(s, SPY_IDS, T0));
    expect(up.explored?.length).toBe((s.explored?.length ?? 0) + 1);
    expect(up.balloon).toEqual({ flownAt: T0, rides: 1, best: 6 });
    expect(nextRide(up)).toBe(T0 + RIDE_EVERY_MS - 2 * RIDE_LESS_MS);
  });
  it("takes nothing silly from the wire", () => {
    expect(runCommand(town(), "rideBalloon", [["goat", "dragon"]], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(town(), "rideBalloon", [["goat", "kite"]], T0).ok).toBe(true);
  });
});
