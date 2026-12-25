import { describe, expect, it } from "vitest";
import { newScenarioTown } from "@/game";
import { FUZZ_T0, faults, fuzz, stuck } from "./fuzz";

// A taste of it on every run. For a long one: `node scripts/fuzz.mjs` (HANDOVER.md, section 4).
describe("a player who tries everything", () => {
  for (const [seed, steps] of [[0, 15], [3, 8], [13, 4]]) it(`finds nothing broken in town ${seed}`, () => {
    const r = fuzz(seed, steps);
    expect(r.finds).toEqual([]);
    expect(Object.keys(r.ok).length).toBeGreaterThan(20);
  });
  it("would have found the woodcutter with more workers than jobs", () => {
    const s = structuredClone(newScenarioTown("siege", FUZZ_T0)), b = s.buildings.find((x) => x.type === "woodcutter")!;
    expect(faults(s)).toEqual([]);
    b.level = 1; b.workers = 6;
    expect(faults(s)).toEqual(["woodcutter has 6 workers for 4 jobs"]);
    expect(stuck(s)).toContain("changes when it is saved and opened");
  });
});
