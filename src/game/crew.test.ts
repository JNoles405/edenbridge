import { describe, expect, it } from "vitest";
import { advance, analyze, assignWorkers, jobsAt, migrate, newScenarioTown, type GameState } from "./index";

const T = 1_700_000_000_000;
/** A town with a level 2 woodcutter at its full crew of 6. */
function town(): [GameState, number] {
  const s = newScenarioTown("siege", T);
  delete s.challenge; delete s.raid;
  s.seasonEpoch = T;
  Object.assign(s.resources, { bread: 5000, fish: 5000 });
  const b = s.buildings.find((x) => x.type === "woodcutter")!;
  b.level = 2; b.workers = jobsAt("woodcutter", 2);
  expect(b.workers).toBe(6);
  return [s, b.id];
}
const crew = (s: GameState, id: number) => s.buildings.find((b) => b.id === id)!;

describe("a workplace that loses a level", () => {
  it("a fire sends home those whose jobs are gone, and they are free to work elsewhere", () => {
    const [s, id] = town();
    crew(s, id).fire = { since: T, endsAt: T + 1000, doused: false };
    const after = advance(s, T + 2000);
    expect(crew(after, id)).toMatchObject({ level: 1, workers: 4 });
    expect(analyze(after).assigned).toBe(analyze(s).assigned - 2);
  });
  it("a town saved with too many at a workplace is put right when it is opened", () => {
    const [s, id] = town();
    crew(s, id).level = 1;
    expect(crew(migrate(s), id).workers).toBe(4);
    expect(crew(s, id).workers).toBe(6);
  });
  it("people can always be taken off, even from an overfull place", () => {
    const [s, id] = town();
    crew(s, id).level = 1;
    const r = assignWorkers(s, id, 5, T);
    expect(r.ok && crew(r.state, id).workers).toBe(4);
    const none = assignWorkers(s, id, 0, T);
    expect(none.ok && crew(none.state, id).workers).toBe(0);
    expect(assignWorkers(s, id, 7, T).ok).toBe(false);
  });
});
