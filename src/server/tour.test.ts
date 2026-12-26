import { describe, expect, it } from "vitest";
import { memorySocialStore } from "./social";
import { tourStory } from "./tourstory";

type R = { ok: boolean; error?: string; tour?: { slot: number; tries: number[]; best: number[]; out: boolean; from: number } | null; results?: { place: number }[]; entries?: { team: string }[]; mates?: { name: string; best: number }[] };
describe("the weekend contest between players", () => {
  it("seats guilds and towns, counts three tries, and pays each player once", async () => {
    const r = (await tourStory(memorySocialStore())) as R[], play = r.slice(3);
    expect(play.map((x) => x.ok)).toEqual([true, false, false, true, true, true, true, true, false, true, true, false, false, true, true, true, true, true, true, true, true, true, true, true]);
    const [, , , ann, bea, cy, , bea3] = play;
    expect(ann.tour!.slot).toBe(bea.tour!.slot);
    expect(cy.tour!.slot).not.toBe(ann.tour!.slot);
    expect(bea3.tour!.tries[0]).toBe(3);
    expect(bea3.mates!.map((m) => m.name)).toEqual(["Town ann", "Town bea"]);
    expect(play[10].tour!.slot, "still on the team").toBe(ann.tour!.slot);
    expect(play[14].tour).toMatchObject({ from: 1, out: false });
    expect(play.slice(17, 23).map((x) => x.results!.map((y) => y.place))).toEqual([[], [1], [1], [4], [expect.any(Number)], []]);
    expect(JSON.stringify(play.map((x) => x.entries)), "no ids of players leave the server").not.toMatch(/uann|ucy|udov/);
  });
});
