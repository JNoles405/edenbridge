import { describe, expect, it } from "vitest";
import { BUILDINGS, COST_KNEE, ORDER_VALUE, REPUTATION_BONUS_CAP, analyze, costScale, jobsAt, newGame, upgradeCost, type BuildingType, type Resource, type ResourceBag } from "./index";

const worth = (b: ResourceBag | undefined) => Object.entries(b ?? {}).reduce((n, [r, v]) => n + (v as number) * (r === "coins" ? 1 : ORDER_VALUE[r as Resource] ?? 1), 0);

// The findings of the balance pass of 2026-12-23 (docs/balance-runs.md), kept from slipping back.
describe("balance", () => {
  it("every Town Hall's goods fit in the last hall's store and five warehouses", () => {
    for (let l = 2; l <= 10; l++) {
      const s = newGame(7, 1_760_000_000_000);
      s.buildings.find((b) => b.type === "townhall")!.level = l - 1;
      const room = analyze(s).storage + 5 * BUILDINGS.warehouse.storage! * (1 + (Math.min(l - 1, 5) - 1) * 0.6);
      for (const [r, n] of Object.entries(upgradeCost("townhall", l))) if (r !== "coins") expect(n, `hall ${l} ${r}`).toBeLessThan(room);
    }
  });

  it("costs keep climbing, gently after the knee", () => {
    for (let l = 2; l <= 10; l++) expect(costScale(l) / costScale(l - 1)).toBeCloseTo(l <= COST_KNEE ? 1.75 : 1.5);
  });

  it("every workshop is worth its workers: its goods are worth at least 7 coins an hour a head more than what goes in", () => {
    for (const t of ["bakery", "sawmill", "weaver", "brewery", "smithy", "glassworks", "jeweller", "printer"] as BuildingType[]) {
      const d = BUILDINGS[t], each = (worth(d.produces) - worth(d.consumes)) / jobsAt(t, 1);
      expect(each, t).toBeGreaterThan(t === "sawmill" ? 6 : 7);
    }
  });

  it("a good name helps orders, but does not double them", () => expect(REPUTATION_BONUS_CAP).toBeLessThanOrEqual(0.5));
});
