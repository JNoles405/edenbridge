import { describe, expect, it } from "vitest";
import { DEFAULT_PINS, MAX_PINS, RESOURCES, STORE_GROUPS, goodStatus, madeBy, usedBy } from "./index";

describe("stores", () => {
  it("lists every good exactly once", () => {
    const listed = STORE_GROUPS.flatMap((g) => g.goods);
    expect([...listed].sort()).toEqual(RESOURCES.filter((r) => r !== "coins").sort());
    expect(DEFAULT_PINS.length).toBeLessThanOrEqual(MAX_PINS);
  });

  it("says where a store is heading", () => {
    expect(goodStatus("wood", 1000, 50, 1000)).toEqual({ kind: "full" });
    expect(goodStatus("coins", 5000, 50, 1000)).toEqual({ kind: "steady" });
    expect(goodStatus("bread", 100, -100, 1000)).toEqual({ kind: "low", hours: 1 });
    expect(goodStatus("bread", 500, -100, 1000)).toEqual({ kind: "empties", hours: 5 });
    expect(goodStatus("bread", 500, 100, 1000)).toEqual({ kind: "fills", hours: 5 });
    expect(goodStatus("bread", 0, 0, 1000)).toEqual({ kind: "steady" });
  });

  it("knows a maker and a user for every good that has one", () => {
    for (const r of RESOURCES) expect(madeBy(r), r).not.toHaveLength(0);
    expect(usedBy("grain")).toContain("bakery");
    expect(usedBy("fish")).toContain("house");
    expect(usedBy("honey").length).toBeGreaterThan(0);
  });
});
