import { describe, expect, it } from "vitest";
import { advance, awayNews, newScenarioTown, type GameState } from "./index";

const T = 1_700_000_000_000, H = 3_600_000;
function town(): GameState {
  const s = newScenarioTown("siege", T);
  delete s.challenge; delete s.raid;
  s.seasonEpoch = T;
  Object.assign(s.resources, { bread: 5000, fish: 5000 });
  return s;
}

describe("what happened while you were away", () => {
  it("says which building burned, and takes you there", () => {
    const s = town(), b = s.buildings.find((x) => x.type === "woodcutter")!;
    b.level = 2;
    b.fire = { since: T, endsAt: T + 1000, doused: false };
    const news = awayNews(s, advance(s, T + 5000));
    expect(news).toContainEqual({ icon: "🏚️", text: "The woodcutter burned, and fell to level 1", bad: true, id: b.id });
  });
  it("puts what still needs somebody first, and good news last", () => {
    const s = town(), after = structuredClone(s), [a, b, c] = after.buildings.filter((x) => x.type !== "road" && x.type !== "townhall");
    a.level++; b.fire = { since: T, endsAt: T + H, doused: false }; c.strike = { since: T };
    after.lastTheft = { at: T + 1, id: a.id, res: "coins", n: 40, caught: false };
    const news = awayNews(s, after);
    expect(news.map((n) => n.icon)).toEqual(["🔥", "✊", "🦝", "🔨"]);
    expect(news[2].text).toContain("40 coins");
  });
  it("many of a kind are one line, and nothing is news when nothing happened", () => {
    const s = town(), after = structuredClone(s);
    for (const b of after.buildings.filter((x) => x.type === "house")) b.strike = { since: T };
    expect(awayNews(s, after).filter((n) => n.icon === "✊")).toHaveLength(1);
    expect(awayNews(s, structuredClone(s))).toEqual([]);
  });
});
