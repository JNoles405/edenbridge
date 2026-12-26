import { describe, expect, it } from "vitest";
import { NO_RECORD, cleanRecord, joinRecords, newMade, type PlayRecord } from "./index";

const made = (n: number) => ({ ...newMade(n), name: `Mill ${n}` });
const rec = (r: Partial<PlayRecord>): PlayRecord => ({ ...NO_RECORD, ...r });

describe("a player's record", () => {
  const a = rec({ stars: { siege: 1, daily: 2 } as never, today: { day: 10, stars: 2, run: 5 }, week: { week: 3, ms: 900 }, shelf: [{ m: made(1), stars: 2, mine: true, at: 100 }, { m: made(2), stars: 0, mine: false, at: 50 }] });
  const b = rec({ stars: { daily: 1 }, today: { day: 11, stars: 1, run: 1, share: "x" }, week: { week: 3, ms: 700 }, shelf: [{ m: made(1), stars: 3, mine: false, at: 90 }], gone: [{ m: made(2), at: 60 }] });
  it("joins two devices by keeping the best of each", () => {
    const j = joinRecords(a, b);
    expect(j.stars.daily).toBe(2);
    expect(j.today).toEqual({ day: 11, stars: 1, run: 6, share: "x" });
    expect(j.week).toEqual({ week: 3, ms: 700 });
    expect(j.shelf).toEqual([{ m: made(1), stars: 3, mine: true, at: 100 }]);
    expect(j.gone.map((x) => x.m.name)).toEqual(["Mill 2"]);
  });
  it("does not mind the order, or being done twice", () => {
    const j = joinRecords(a, b);
    expect(joinRecords(b, a)).toEqual(j);
    expect(joinRecords(j, a)).toEqual(j);
    expect(joinRecords(j, b)).toEqual(j);
    expect(joinRecords(j, NO_RECORD)).toEqual(j);
  });
  it("one thrown away and later taken again stays", () => {
    const back = joinRecords(joinRecords(a, b), rec({ shelf: [{ m: made(2), stars: 0, mine: false, at: 70 }] }));
    expect(back.shelf.map((x) => x.m.name).sort()).toEqual(["Mill 1", "Mill 2"]);
    expect(back.gone).toEqual([]);
  });
  it("lets nothing strange through", () => {
    for (const v of [null, 3, "x", [], { stars: [], today: 4, week: "x", shelf: {}, gone: null }]) expect(cleanRecord(v)).toEqual(NO_RECORD);
    expect(cleanRecord({ stars: { daily: 9, nonsense: 3, __proto__: { daily: 3 } }, today: { day: 1, stars: 7, run: 1 }, week: { week: 1, ms: -4 }, shelf: [null, { m: { name: "x" } }] })).toEqual(NO_RECORD);
  });
});
