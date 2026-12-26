import { describe, expect, it } from "vitest";
import { DAY_MS, MILESTONE_IDS, countSteps, newGame, newTrail } from "../game";
import { NOTES_EACH, deskAction, faultWords, funnel, memoryDeskStore } from "./desk";
import { deskStory } from "./deskstory";

const T0 = Date.UTC(2026, 0, 5, 12);

describe("the maker's desk", () => {
  it("counts each step once for a device, and nothing but the day for an old town", () => {
    const s = newGame(1, T0), day = 100;
    const one = countSteps(newTrail(s, day), s, day, false);
    expect(one.counts).toEqual(["day", "open"]);
    expect(countSteps(one.trail, s, day, false).counts).toEqual([]);
    const hall = { ...s, buildings: [...s.buildings.map((b) => (b.type === "townhall" ? { ...b, level: 3 } : b)), { ...s.buildings[1], id: 99 }] };
    const two = countSteps({ ...one.trail, minutes: 16 }, hall, day + 1, true);
    expect(two.counts).toEqual(["day", "act", "min5", "min15", "th2", "th3", "signin", "back1"]);
    expect(countSteps(two.trail, hall, day + 8, true).counts).toEqual(["day", "back7"]);
    expect(countSteps(newTrail(hall, day), hall, day, true).counts).toEqual(["day"]);
  });
  it("is read by the maker only, and refuses what it does not know", async () => {
    const store = memoryDeskStore(), act = (body: Record<string, unknown>, owner: string | null = null, maker = false) => deskAction(store, owner, maker, body, T0);
    expect((await act({ action: "read" }, "ann")).ok).toBe(false);
    expect((await act({ action: "finish", id: 1 }, "ann")).ok).toBe(false);
    expect((await act({ action: "tell", kind: "problem", words: " x " })).ok).toBe(false);
    expect((await act({ action: "tell", kind: "nonsense", words: "hello" })).ok).toBe(false);
    await act({ action: "count", what: ["open", "open", "junk", 4] });
    for (let i = 0; i < NOTES_EACH; i++) expect((await act({ action: "tell", kind: "idea", words: `note ${i}` }, "ann")).ok).toBe(true);
    expect((await act({ action: "tell", kind: "idea", words: "one more" }, "ann")).ok).toBe(false);
    const r = await act({ action: "read" }, "me", true);
    expect(r.ok && (r.desk as { tallies: unknown }).tallies).toEqual([{ day: Math.floor(T0 / DAY_MS), what: "open", n: 1 }]);
  });
  it("keeps addresses, ids and long numbers out of a fault", () => {
    expect(faultWords("TypeError: x at https://a.test/me?u=1 for bob@a.test user_2abcDEFghiJKLmnoPQRst 123456")).toBe("TypeError: x at … for … … #");
  });
  it("tells its story in memory, and adds up the steps", async () => {
    const log = await deskStory(memoryDeskStore());
    expect(log).toMatchSnapshot();
    const f = funnel([{ day: 3, what: "open", n: 4 }, { day: 5, what: "open", n: 2 }, { day: 5, what: "day", n: 9 }], 4);
    expect(f.map((x) => x.step)).toEqual(MILESTONE_IDS);
    expect(f[0].n).toBe(2);
  });
});
