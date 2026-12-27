import { describe, expect, it } from "vitest";
import { analyze, advance, newGame, type GameState } from "./sim";
import { CROP_LIST, CROW_LOSS, FIELD_GROW_MS, RIPE_WAIT_MS, bringIn, crowsOn, cropOf, fieldMult, grownAt, guardField, plantField, planYield, ripeAt, ripeFields, soilAfter, type FieldCrop } from "./fields";
import { seasonAt } from "./seasons";

const T0 = 1_700_000_000_000;
function town(): { s: GameState; id: number } {
  const s = newGame(5, T0), hall = s.buildings.find((b) => b.type === "townhall")!;
  hall.level = 3;
  s.resources = { ...s.resources, coins: 5000, wood: 500, cloth: 100, bread: 500, grain: 0 };
  s.buildings.push({ id: 900, type: "farm", level: 2, x: hall.x + 4, y: hall.y + 4, workers: 4 });
  return { s, id: 900 };
}
const must = <T extends { ok: boolean }>(r: T) => { if (!r.ok) throw new Error(JSON.stringify(r)); return r as Extract<T, { ok: true }>; };
const field = (s: GameState, id = 900) => s.buildings.find((b) => b.id === id)!.field!;

describe("living fields", () => {
  it("leaves a farm nobody has taken in hand as it was", () => {
    const { s } = town(), b = s.buildings.find((x) => x.id === 900)!;
    expect(fieldMult(s, b, T0)).toBe(1);
  });

  it("grows from seed to harvest, and not in winter", () => {
    const { s, id } = town(), r = must(plantField(s, id, ["wheat", "clover"], false, T0)).state, f = field(r);
    expect(grownAt(r, f, T0)).toBeCloseTo(0);
    expect(grownAt(r, f, T0 + FIELD_GROW_MS / 2)).toBeCloseTo(0.5);
    expect(grownAt(r, f, f.ripe)).toBe(1);
    let t = T0;
    while (seasonAt(r, t).season !== "winter") t = seasonAt(r, t).endsAt;
    const win = seasonAt(r, t);
    expect(ripeAt(r, t + 1000)).toBe(win.endsAt + FIELD_GROW_MS);
    expect(ripeAt(r, win.startsAt - FIELD_GROW_MS / 2)).toBe(win.endsAt + FIELD_GROW_MS / 2);
  });

  it("is brought in by hand for more grain, and sows the next crop", () => {
    const { s, id } = town(), r = must(plantField(s, id, ["wheat", "clover"], false, T0)).state, at = field(r).ripe;
    expect(bringIn(r, id, at - 1000).ok).toBe(false);
    const cut = must(bringIn(r, id, at));
    expect(cropOf(field(cut.state))).toBe("clover");
    expect(field(cut.state).soil).toBe(40);
    expect(cut.state.resources.grain).toBeGreaterThanOrEqual(advance(r, at).resources.grain);
  });

  it("is cut by the hands when nobody comes, however long the town is left", () => {
    const { s, id } = town(), r = must(plantField(s, id, ["bean"], false, T0)).state, at = field(r).ripe;
    expect(ripeFields(advance(r, at + 1000), at + 1000)).toHaveLength(1);
    expect(field(advance(r, at + RIPE_WAIT_MS)).cuts).toBe(1);
    const year = advance(r, T0 + 30 * 3_600_000);
    expect(field(year).cuts).toBeGreaterThan(8);
    expect(field(year).ripe + RIPE_WAIT_MS).toBeGreaterThan(year.time);
  });

  it("feeds the crows until something stands guard", () => {
    const { s, id } = town(), r = must(plantField(s, id, ["wheat"], false, T0)).state, late = T0 + FIELD_GROW_MS * 0.8;
    const b = r.buildings.find((x) => x.id === id)!;
    expect(crowsOn(r, b.field!, T0 + 1000)).toBe(false);
    expect(crowsOn(r, b.field!, late)).toBe(true);
    const bare = fieldMult(r, b, late), dog = must(guardField(r, id, "dog", T0)).state;
    expect(fieldMult(dog, dog.buildings.find((x) => x.id === id)!, late) * (1 - CROW_LOSS)).toBeCloseTo(bare);
    expect(guardField(dog, id, "scarecrow", T0).ok).toBe(false);
  });

  it("pays for turning the crops, and punishes wheat after wheat", () => {
    const wheat = planYield(["wheat"]), round = planYield(["wheat", "bean", "clover"]), best = planYield(["wheat", "turnip", "clover"]);
    expect(wheat.soil).toBeLessThan(10);
    for (const p of [round, best]) expect(p.grain).toBeGreaterThan(wheat.grain);
    for (const a of CROP_LIST) for (const b of CROP_LIST) for (const c of CROP_LIST) expect(planYield([a, b, c] as FieldCrop[]).grain).toBeLessThan(1.4);
    expect(soilAfter({ plan: ["wheat"], at: 0, sown: 0, ripe: 0, soil: 60, last: "wheat", cuts: 1 })).toBe(28);
  });

  it("can sow every farm at once, and says no to nonsense", () => {
    const { s, id } = town(), hall = s.buildings[0];
    s.buildings.push({ id: 901, type: "farm", level: 1, x: hall.x + 8, y: hall.y + 4 });
    const r = must(plantField(s, id, ["wheat", "bean"], true, T0)).state;
    expect(field(r, 901).plan).toEqual(["wheat", "bean"]);
    expect(plantField(s, id, [], false, T0).ok).toBe(false);
    expect(plantField(s, hall.id, ["wheat"], false, T0).ok).toBe(false);
    expect(analyze(r).townhallLevel).toBe(3);
  });
});
