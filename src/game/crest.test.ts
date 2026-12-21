import { describe, expect, it } from "vitest";
import { CHARGES, crestCode, crestOf, defaultCrest, newGame, parseCrest, setCrest, worldPlaces } from "./index";
import { profileOf } from "../server/social";

const T0 = Date.UTC(2026, 6, 1);

describe("town crest", () => {
  it("round-trips through its six-character code", () => {
    const c = { shape: 3, field: 7, second: 0, division: 5, charge: CHARGES.length - 1, tint: 6 };
    expect(crestCode(c)).toHaveLength(6);
    expect(parseCrest(crestCode(c))).toEqual(c);
  });

  it("refuses codes that are not crests", () => {
    for (const bad of ["", "00000", "0000000", "900000", "0z0000", "00000z", null, 42, "<scrip"]) expect(parseCrest(bad)).toBeNull();
  });

  it("every town has a crest from its seed until it designs one; the field and charge differ", () => {
    for (let seed = 1; seed < 50; seed++) {
      const d = defaultCrest(seed);
      expect(parseCrest(crestCode(d))).toEqual(d);
      expect(d.second).not.toBe(d.field);
      expect(d.tint).not.toBe(d.field);
      expect(d.charge).toBeGreaterThan(0);
    }
    const s = newGame(8, T0);
    expect(crestOf(s)).toEqual(defaultCrest(8));
    const c = { shape: 1, field: 2, second: 3, division: 1, charge: 4, tint: 5 };
    const r = setCrest(s, c);
    if (!r.ok) throw new Error(r.error);
    expect(crestOf(r.state)).toEqual(c);
    expect(s.crest).toBeUndefined();
    expect(crestOf({ ...s, crest: "junk!!" })).toEqual(defaultCrest(8));
  });

  it("goes on the public profile only when valid, and onto the world map", () => {
    const s = { ...newGame(8, T0), crest: "112345" };
    expect(profileOf("u1", s, null, T0).crest).toBe("112345");
    expect(profileOf("u1", { ...s, crest: "<b>hi" }, null, T0).crest).toBeNull();
    const places = worldPlaces(s, 1, [{ owner: "u2", name: "Far", title: "Village", residents: 9, crest: "000000" }, { owner: "u3", name: "Bad", title: "Village", residents: 9, crest: "zzzzzz" }]);
    expect(places[0].crest).toBe("112345");
    expect(places.find((p) => p.id === "u2")?.crest).toBe("000000");
    expect(places.find((p) => p.id === "u3")?.crest).toBeUndefined();
  });
});
