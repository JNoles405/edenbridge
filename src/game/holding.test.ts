import { describe, expect, it } from "vitest";
import { runCommand } from "@/server/commands";
import {
  BUILDINGS, COLONY_MS, COLONY_TIERS, HOLDINGS, HOLDING_ORDER, HOLDING_ROOM, advance, buildHolding, chooseSite, clearHolding, colonyCap, colonyLoad, foundColony, holdingBlocker, holdingFit, holdingJoined, holdingLane, holdingNext,
  holdingSpot, holdingSum, holdingTerrain, holdingTypes, holdingView, joinHolding, moveHolding, newGame, raiseHolding, valeMilitia, type GameState, type HoldingSite, type HoldingType,
} from "./index";

const T0 = Date.UTC(2026, 0, 1), HOUR = 3_600_000;
const ok = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };
function settled(site: HoldingSite = "coast", seed = 7): GameState {
  const s = newGame(seed, T0);
  s.buildings[0].level = 8;
  for (const r of ["coins", "stone", "planks", "tools", "bread", "wood"] as const) s.resources[r] = 9000;
  return ok(chooseSite(ok(foundColony(s, "Little Ford", "weavers", T0)), site, T0));
}
/** Builds one where the steward says, joins it up and waits for it. */
function put(s: GameState, type: HoldingType) {
  const at = holdingSpot(s, type)!, now = s.time;
  let n = ok(buildHolding(s, type, at.x, at.y, now));
  const id = n.colony!.town!.buildings.at(-1)!.id;
  if (!holdingJoined(n).has(id)) n = ok(joinHolding(n, id, now));
  return { s: advance(n, now + HOLDINGS[type].minutes * 60_000), id };
}

describe("the settlement you can visit", () => {
  it("leaves an old settlement as it was until a site is chosen, once", () => {
    const s = newGame(7, T0);
    s.buildings[0].level = 8;
    for (const r of ["coins", "stone", "planks", "bread"] as const) s.resources[r] = 9000;
    const c = ok(foundColony(s, "Ford", "weavers", T0));
    expect(holdingView(c)).toBeNull();
    expect(colonyCap(c, c.colony!)).toBe(COLONY_TIERS[1].cap);
    expect(buildHolding(c, "vcottage", 20, 20, T0).ok).toBe(false);
    const t = ok(chooseSite(c, "coast", T0));
    expect(chooseSite(t, "mountain", T0).ok).toBe(false);
    expect(colonyLoad(t, t.colony!, 0)).toEqual(colonyLoad(c, c.colony!, 0));
  });

  it("offers its own buildings only, and the town never does", () => {
    for (const t of HOLDING_ORDER) expect(BUILDINGS[t].unlockAt).toBeGreaterThan(10);
    expect(holdingTypes("coast")).not.toContain("vadit");
    expect(buildHolding(settled("coast"), "vadit", 20, 20, T0)).toEqual({ ok: false, error: "Not on this land" });
  });

  it.each(["coast", "mountain"] as const)("has a good joined-up spot for everything (%s)", (site) => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = settled(site, seed);
      for (const t of holdingTypes(site)) {
        const at = holdingSpot(s, t);
        expect(at, `${t} on seed ${seed}`).not.toBeNull();
        expect(holdingBlocker(s, t, at!.x, at!.y)).toBeNull();
        const b = ok(buildHolding(s, t, at!.x, at!.y, T0)), id = b.colony!.town!.buildings.at(-1)!.id;
        if (!holdingJoined(b).has(id)) expect(holdingLane(b, id), `a path to ${t} on seed ${seed}`).not.toBeNull();
      }
    }
  });

  it("makes room, feeds, pleases, arms and sends more, but only what is joined up and finished", () => {
    let s = settled();
    const at = holdingSpot(s, "vcottage")!, raw = ok(buildHolding(s, "vcottage", at.x, at.y, T0));
    expect(holdingSum(raw).folk).toBe(0);
    s = put(s, "vcottage").s;
    expect(colonyCap(s, s.colony!)).toBeGreaterThan(COLONY_TIERS[1].cap);
    const load = colonyLoad(s, s.colony!, 0);
    s = put(s, "vjetty").s;
    expect(colonyLoad(s, s.colony!, 0).fish).toBeGreaterThan(20);
    s = put(put(put(s, "vgarden").s, "vgreen").s, "vlookout").s;
    expect(holdingSum(s)).toMatchObject({ mood: 8, arms: 6, bread: 8, used: 5, room: HOLDING_ROOM[1] });
    expect(valeMilitia(s, s.colony!)).toBe(Math.round(s.colony!.folk * 0.2) + 6);
    s = put(s, "vboats").s;
    expect(colonyLoad(s, s.colony!, 0).cloth).toBeGreaterThan(load.cloth!);
  });

  it("does nothing without a path, and one press lays it", () => {
    const s = settled(), land = holdingTerrain(s, s.colony!.town!);
    expect(land).toContain("water");
    // Somewhere away from the ring.
    let far: GameState | null = null;
    for (let y = 13; y < 34 && !far; y++) for (let x = 13; x < 30 && !far; x++) if (!holdingBlocker(s, "vcottage", x, y)) { const r = ok(buildHolding(s, "vcottage", x, y, T0)); if (holdingLane(r, r.colony!.town!.buildings.at(-1)!.id)) far = r; }
    const id = far!.colony!.town!.buildings.at(-1)!.id;
    expect(holdingNext(far!, 8)).toMatchObject({ do: "lane", id });
    const joined = ok(joinHolding(far!, id, T0));
    expect(holdingJoined(joined).has(id)).toBe(true);
    expect(joined.resources.coins).toBeLessThan(far!.resources.coins);
  });

  it("rewards where things stand", () => {
    const { s } = put(settled(), "vjetty"), first = s.colony!.town!.buildings.find((b) => b.type === "vjetty")!;
    expect(holdingFit(s, "vjetty", first.x, first.y + 2)).toBeCloseTo(0.8);
    const m = settled("mountain"), best = holdingSpot(m, "vadit")!;
    expect(holdingFit(m, "vadit", best.x, best.y)).toBeGreaterThan(1.2);
  });

  it("has one crew, raises to its own size, moves for nothing and gives half back", () => {
    const s = settled(), at = holdingSpot(s, "vcottage")!, one = ok(buildHolding(s, "vcottage", at.x, at.y, T0)), again = holdingSpot(one, "vgarden")!;
    expect(buildHolding(one, "vgarden", again.x, again.y, T0)).toEqual({ ok: false, error: "The builders there are busy" });
    const { s: done, id } = put(s, "vcottage");
    expect(raiseHolding(done, id, done.time)).toEqual({ ok: false, error: "First Little Ford must be a village" });
    const village = structuredClone(done);
    village.colony!.tier = 2;
    const up = advance(ok(raiseHolding(village, id, done.time)), done.time + HOUR);
    expect(up.colony!.town!.buildings.find((b) => b.id === id)!.level).toBe(2);
    const to = holdingSpot(up, "vcottage")!, moved = ok(moveHolding(up, id, to.x, to.y, up.time));
    expect(moved.resources.coins).toBe(up.resources.coins);
    const gone = ok(clearHolding(moved, id, moved.time));
    expect(gone.colony!.town!.buildings.some((b) => b.id === id)).toBe(false);
    expect(clearHolding(gone, 1, gone.time).ok).toBe(false);
  });

  it("always has a next step that can be taken", () => {
    let s = settled("mountain"), steps = 0;
    for (; steps < 60; steps++) {
      for (const r of ["coins", "stone", "planks", "tools", "bread"] as const) s.resources[r] = 9000;
      const next = holdingNext(s, 8)!;
      if (next.do === "done") break;
      if (next.do === "wait" || next.do === "supply" || next.do === "grow") { s = advance(s, s.time + HOUR); if (s.colony!.larder < 20) s.colony!.larder = 60; if (next.do === "grow") s.colony!.tier++; continue; }
      const at = next.do === "build" ? holdingSpot(s, next.type)! : null;
      s = ok(next.do === "lane" ? joinHolding(s, next.id, s.time) : next.do === "raise" ? raiseHolding(s, next.id, s.time) : buildHolding(s, next.type, at!.x, at!.y, s.time));
    }
    expect(steps).toBeGreaterThan(12);
    expect(holdingSum(s).used).toBeGreaterThanOrEqual(HOLDING_ROOM[1]);
  });

  it("gives the same answer in one long step as in many short ones", () => {
    const s = settled(), at = holdingSpot(s, "vjetty")!, b = ok(buildHolding(s, "vjetty", at.x, at.y, T0)), end = T0 + 4 * COLONY_MS;
    let many = b;
    for (let t = T0; t <= end; t += 25 * 60_000) many = advance(many, t);
    expect(advance(many, end).colony).toEqual(advance(b, end).colony);
  });

  it("goes through the server's list of commands", () => {
    const s = settled(), at = holdingSpot(s, "vgarden")!;
    expect(runCommand(s, "buildHolding", ["vgarden", at.x, at.y], T0).ok).toBe(true);
    expect(runCommand(s, "buildHolding", ["cathedral", at.x, at.y], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(s, "chooseSite", ["moon"], T0)).toEqual({ ok: false, error: "Bad arguments" });
  });
});
