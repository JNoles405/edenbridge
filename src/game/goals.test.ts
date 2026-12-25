import { describe, expect, it } from "vitest";
import { GOALS, advance, analyze, layLane, newGame, place, showFor, suggestSpot, type GameState } from "./index";

const T = 1_760_000_000_000;
const goal = (title: string) => GOALS.find((g) => g.title === title)!;
const show = (s: GameState, title: string) => showFor(s, analyze(s), goal(title))!;
const must = (r: ReturnType<typeof place>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("Show me", () => {
  it("deals with the fishery that stands before it offers another", () => {
    let s = newGame(1, T);
    s.resources.wood = 1000; s.resources.coins = 1000;
    expect(show(s, "Feed the cottages")).toMatchObject({ show: { build: "fishery" }, left: 1 });
    const at = [...Array(48 * 48)].map((_, i) => [i % 48, Math.floor(i / 48)]).find(([x, y]) => { const r = place(s, "fishery", x, y, T); return r.ok && analyze(r.state).reports.get(r.state.buildings.at(-1)!.id)?.connected === false; })!;
    s = must(place(s, "fishery", at[0], at[1], T));
    const id = s.buildings.at(-1)!.id;
    expect(show(s, "Feed the cottages")).toMatchObject({ show: { id }, say: expect.stringContaining("no road") });
    s = must(layLane(s, id, T));
    expect(show(s, "Feed the cottages").say).toContain("being built");
    s = advance(s, T + 600_000);
    expect(show(s, "Feed the cottages")).toMatchObject({ show: { id } });
  });

  it("counts down what is still to build, and never ends for homes", () => {
    const s = newGame(1, T);
    expect(show(s, "Build 2 cottages").left).toBe(2);
    const at = suggestSpot(s, "house")!, t = must(place(s, "house", at.x, at.y, T));
    expect(show(t, "Build 2 cottages").left).toBe(1);
    expect(show(t, "Grow to 40 residents")).toEqual({ show: { build: "house" }, left: undefined });
  });
});
