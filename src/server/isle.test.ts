import { describe, expect, it } from "vitest";
import { isleStory } from "./islestory";
import { memorySocialStore } from "./social";

type R = { ok: boolean; error?: string; isle?: { name: string; seat: number; friend: { name: string } | null; isle: { trips: number; buildings: { type: string; by: number }[] } } | null; asking?: { from: string; name: string }[]; load?: Record<string, number> };
describe("an island for two, on the server", () => {
  it("is begun by one, joined by who was asked, built by both, and left without losing anything", async () => {
    const r = (await isleStory(memorySocialStore())) as R[];
    expect(r.map((x) => x.ok)).toEqual([true, false, true, false, false, false, true, true, true, false, true, true, false, false, true, false, true, true, true, true, true, true, true]);
    expect(r[2].isle).toMatchObject({ name: "Gull Rock", seat: 0, friend: null });
    expect(r[7].asking).toEqual([{ id: 1, name: "Gull Rock", from: "Town ann" }]);
    expect(r[8].isle).toMatchObject({ seat: 1, friend: { name: "Town ann" } });
    const up = (x: R) => x.isle!.isle.buildings.filter((b) => b.type[0] === "k").map((b) => [b.type, b.by]).sort();
    expect(up(r[14]), "built in the same moment").toEqual([["kcabin", 0], ["korchard", 1]]);
    expect(r[14].load!.coins).toBeGreaterThan(100);
    expect(r[16].isle!.isle.trips).toBe(2);
    expect(r[18].isle).toMatchObject({ seat: 1, friend: null });
    expect(r[22].isle, "the newcomer takes the free seat").toMatchObject({ seat: 0, friend: { name: "Town bea" } });
    expect(up(r[22])).toEqual(up(r[14]));
  });
});
