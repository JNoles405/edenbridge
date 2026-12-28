import { describe, expect, it } from "vitest";
import { mazeStory } from "./mazestory";
import { memorySocialStore } from "./social";

describe("mazes open to other players", () => {
  it("are walked by friends, keep their best times, thank the maker once, and start afresh with a new plan", async () => {
    const r = (await mazeStory(memorySocialStore())) as Record<string, unknown>[] & { ok: boolean }[];
    expect(r.map((x) => x.ok)).toEqual([false, true, true, true, false, true, true, true, false, true, true, true, true, true, true, false, true, true, false]);
    expect(r[2].mazes).toMatchObject([{ owner: "ann", name: "Town ann", runs: 0, mine: 0 }]);
    expect(r[5]).toMatchObject({ place: 1, of: 1 });
    expect(r[7], "a slower walk does not count").toMatchObject({ place: 2, of: 2 });
    expect([r[9].n, r[10].n]).toEqual([2, 0]);
    expect(r[11].waiting).toBe(0);
    expect(r[11].times).toMatchObject([{ name: "Town cy" }, { name: "Town bea" }]);
    expect((r[13].times as unknown[]).length, "the same plan again keeps its times").toBe(2);
    expect(r[16].mazes).toMatchObject([{ runs: 0 }]);
  });
});
