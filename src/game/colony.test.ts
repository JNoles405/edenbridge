import { describe, expect, it } from "vitest";
import { runCommand } from "@/server/commands";
import { COLONY_MS, COLONY_TIERS, advance, colonyLoad, foundColony, growColony, larderRoom, newGame, retrainColony, supplyColony, wildPlaces, worldPlaces, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 1);
function town(th = 8): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = th;
  for (const r of ["coins", "stone", "planks", "tools", "bread", "wood"] as const) s.resources[r] = 9000;
  return s;
}
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
const settled = () => ok(foundColony(town(), "  Little   Ford ", "weavers", T0));

describe("a second settlement", () => {
  it("is founded once, from Town Hall 6, with a proper name", () => {
    expect(foundColony(town(5), "Ford", "weavers", T0).ok).toBe(false);
    expect(foundColony(town(), "<b>", "weavers", T0).ok).toBe(false);
    const s = settled();
    expect(s.colony).toMatchObject({ name: "Little Ford", trade: "weavers", tier: 1, folk: 20 });
    expect(s.resources.planks).toBe(9000 - COLONY_TIERS[1].cost.planks!);
    expect(foundColony(s, "Other", "farms", T0).ok).toBe(false);
  });
  it("sends goods home and grows while it is fed", () => {
    const s = ok(supplyColony(settled(), T0));
    expect(s.colony!.larder).toBe(larderRoom(s.colony!));
    expect(supplyColony(s, T0).ok).toBe(false);
    const load = colonyLoad(s, s.colony!, 0), cloth = s.resources.cloth, later = advance(s, T0 + COLONY_MS);
    expect(later.resources.cloth - cloth).toBeGreaterThanOrEqual(load.cloth!);
    expect(later.colony!.folk).toBe(23);
    expect(later.colony!.larder).toBe(s.colony!.larder - 5);
    const full = advance(s, T0 + 7 * COLONY_MS);
    expect(full.colony!.folk).toBe(40);
  });
  it("gives the same answer in one long step as in many short ones", () => {
    const s = settled(), at = T0 + 12 * COLONY_MS;
    let many = s;
    for (let t = T0; t <= at; t += COLONY_MS / 2) many = advance(many, t);
    expect(many.colony).toEqual(advance(s, at).colony);
  });
  it("loses people when the larder is empty, but never all of them", () => {
    const s = settled(), c = { ...s.colony!, larder: 0 }, hungry = advance({ ...s, colony: c }, T0 + 40 * COLONY_MS);
    expect(colonyLoad(s, c, 0).cloth).toBeLessThan(colonyLoad(s, s.colony!, 0).cloth!);
    expect(hungry.colony!.folk).toBe(10);
  });
  it("is built up when full, and can change its trade", () => {
    const s = settled();
    expect(growColony(s, T0).ok).toBe(false);
    const full = { ...s, colony: { ...s.colony!, folk: 40 } }, two = ok(growColony(full, T0));
    expect(two.colony!.tier).toBe(2);
    expect(ok(retrainColony(two, "glass", T0)).colony!.trade).toBe("glass");
    expect(retrainColony(two, "weavers", T0).ok).toBe(false);
    expect(growColony({ ...two, colony: { ...two.colony!, tier: 3, folk: 160 } }, T0).ok).toBe(false);
  });
  it("has a place on the map that does not move the others", () => {
    const s = town(), towns = worldPlaces(s, 8), before = wildPlaces(s, 8, towns), after = wildPlaces(settled(), 8, towns), spot = after.find((p) => p.kind === "colony")!;
    expect(before.at(-1)).toMatchObject({ kind: "colony", hidden: true });
    expect(spot).toMatchObject({ name: "Little Ford", hidden: false, linked: true, x: before.at(-1)!.x });
    for (const p of [...towns, ...before.slice(0, -1)]) expect(Math.hypot(p.x - spot.x, p.y - spot.y)).toBeGreaterThan(5);
  });
  it("can be run by the server", () => {
    const s = town();
    expect(runCommand(s, "foundColony", ["Ford", "bees"], T0).ok).toBe(true);
    expect(runCommand(s, "foundColony", ["Ford", "toString"], T0).ok).toBe(false);
    expect(runCommand(settled(), "supplyColony", [], T0).ok).toBe(true);
  });
});
