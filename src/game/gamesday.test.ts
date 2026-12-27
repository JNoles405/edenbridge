import { describe, expect, it } from "vitest";
import {
  EVENTS, EVENT_IDS, GAMES_MOOD, PRACTICE_MS, PRACTICE_TOP, SEASON_MS, athletes, bestTeam, bowMark, gamesMood, gamesNow, gamesOf, holdGames, leftToThem, newGame, practise, rivalSkill, seasonAt, gameSkill, teamProblem, teamSkill, type GameState,
} from "./index";

const T0 = 1_760_000_000_000;
function town(seed = 5, homes = 5): GameState {
  const s = newGame(seed, T0), hall = s.buildings.find((b) => b.type === "townhall")!;
  hall.level = 4;
  for (const r of Object.keys(s.resources) as (keyof typeof s.resources)[]) s.resources[r] = 1000;
  for (let i = 0; i < homes; i++) s.buildings.push({ id: 700 + i, type: "house", level: 3, x: hall.x + 6 + 2 * i, y: hall.y + 6, workers: 0 });
  return s;
}
const ok = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error(JSON.stringify(r)); return (r as unknown as { state: GameState }).state; };

describe("the games day", () => {
  it("is held once a year, in spring, against a different neighbour each year", () => {
    let s = town();
    const team = bestTeam(s, T0), g = gamesNow(s, T0);
    expect(seasonAt(s, T0).season).toBe("spring");
    expect(g.open).toBe(true);
    s = ok(holdGames(s, team, [80, 70, 20], T0));
    expect(s.games!.last).toMatchObject({ won: true, town: g.town, marks: [80, 70, 20] });
    expect(holdGames(s, team, [80, 70, 20], T0 + 1000).ok).toBe(false);
    expect(gamesNow(s, T0 + 1000)).toMatchObject({ open: false, at: T0 + 4 * SEASON_MS });
    expect(gamesNow(s, T0 + 1000).town).not.toBe(g.town);
    expect(holdGames(town(), team, [80, 70, 20], T0 + SEASON_MS + 1).ok).toBe(false);
    expect(gamesMood(s, T0 + 1000)).toBe(GAMES_MOOD);
    expect(gamesMood(s, T0 + SEASON_MS)).toBe(0);
  });

  it("picks a whole team, nobody twice, and says what is wrong with a bad one", () => {
    const s = town(), team = bestTeam(s, T0);
    expect(teamProblem(s, team, T0)).toBeNull();
    expect(EVENT_IDS.map((e) => team[e].length)).toEqual(EVENT_IDS.map((e) => EVENTS[e].need));
    expect(teamProblem(s, { ...team, bow: [team.tug[0]] }, T0)).toBe("Nobody can be in two events");
    expect(teamProblem(s, { ...team, bow: ["9999.0.0"] }, T0)).toBe("Somebody in the team has moved away");
    expect(teamProblem(s, { ...team, row: [] }, T0)).toBe("The team is short of people");
  });

  it("makes people better with practice, one at a time at each event, up to a point", () => {
    let s = town(), t = T0;
    const who = athletes(s, t)[0].key, was = gameSkill(s, who, "row", t);
    for (let i = 0; i < PRACTICE_TOP; i++) {
      s = ok(practise(s, who, "row", t));
      expect(practise(s, who, "row", t + 1000).ok).toBe(false);
      expect(gameSkill(s, who, "row", t + 1000)).toBe(was + i);
      t += PRACTICE_MS;
      expect(gameSkill(s, who, "row", t)).toBe(was + i + 1);
    }
    s.resources.bread = 100;
    expect(practise(s, who, "row", t)).toMatchObject({ ok: false });
    expect(practise(s, who, "tug", t).ok).toBe(true);
  });

  it("leaves a trained team the likelier winner, and an untrained one a fair chance", () => {
    let raw = 0, trained = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = town(seed, 8), team = bestTeam(s, T0), y = gamesNow(s, T0).year;
      raw += EVENT_IDS.filter((e) => leftToThem(s, team, e, y, T0) > 50).length >= 2 ? 1 : 0;
      s.games = { ...gamesOf(s), skill: Object.fromEntries(EVENT_IDS.flatMap((e) => team[e].map((k) => [k, { [e]: 3 }]))) };
      trained += EVENT_IDS.filter((e) => leftToThem(s, team, e, y, T0) > 50).length >= 2 ? 1 : 0;
      expect(teamSkill(s, team.tug, "tug", T0)).toBeLessThanOrEqual(1);
    }
    console.log(`games: ${raw} of 60 won untrained, ${trained} after three practices each`);
    expect(raw).toBeGreaterThan(20);
    expect(trained).toBeGreaterThan(raw);
  });

  it("sends better people after a town that keeps winning", () => {
    const s = town();
    expect(rivalSkill({ ...s, games: { ...gamesOf(s), streak: 4 } }, 2, "tug")).toBeGreaterThan(rivalSkill(s, 2, "tug"));
    expect(bowMark(30, 30)).toBe(50);
    expect(bowMark(31, 30)).toBeGreaterThan(50);
  });
});
