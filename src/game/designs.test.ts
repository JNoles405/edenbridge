import { describe, expect, it } from "vitest";
import { BUILDINGS, DESIGN_PARTS, MOST_DESIGNS, STARTERS, advance, checkDesign, copyStreet, designCost, designsOf, dropDesign, fitDesign, isWay, keepDesign, newGame, plansOf, stampDesign, turned, type Design, type GameState } from "./index";
import { designCode, readDesign } from "../components/codes";

const T = 1_700_000_000_000;
function town(): GameState {
  const s = newGame(7, T);
  s.buildings.find((b) => b.type === "townhall")!.level = 3;
  Object.assign(s.resources, { coins: 0, wood: 0, stone: 0, planks: 0 });
  return s;
}
/** Where all of the design fits. */
function room(s: GameState, d: Design): [number, number] {
  for (let y = 0; y < 44; y++) for (let x = 0; x < 44; x++) if (fitDesign(s, d, x, y).every((f) => f === "fits")) return [x, y];
  throw new Error("no room");
}

describe("street designs", () => {
  it("the starters are sound, and every building in them stands by the road", () => {
    for (const d of STARTERS) {
      expect(checkDesign(d)).toEqual(d);
      const roads = d.parts.filter(([t]) => isWay(t));
      for (const [t, x, y] of d.parts) if (BUILDINGS[t].needsRoad) {
        const n = BUILDINGS[t].size;
        expect(roads.some(([, rx, ry]) => (rx >= x && rx < x + n && (ry === y - 1 || ry === y + n)) || (ry >= y && ry < y + n && (rx === x - 1 || rx === x + n)))).toBe(true);
      }
    }
  });
  it("is drawn as plans, copied off the ground again, and comes out the same", () => {
    const s = town(), d = STARTERS[1], [x, y] = room(s, d), r = stampDesign(s, d, x, y, T);
    if (!r.ok) throw new Error(r.error);
    expect(r).toMatchObject({ drawn: d.parts.length, out: 0 });
    expect(plansOf(r.state)).toHaveLength(d.parts.length);
    expect(s.plans).toBeUndefined();
    const back = copyStreet(r.state, x + d.w - 1, y + d.h - 1, x, y, d.name)!;
    expect([...back.parts].sort()).toEqual([...d.parts].sort());
    expect(stampDesign(r.state, d, x, y, T)).toMatchObject({ ok: false, error: "This street stands here already" });
  });
  it("is built as goods come in", () => {
    const s = town(), d = STARTERS[0], r = stampDesign(s, d, ...room(s, d), T);
    if (!r.ok) throw new Error(r.error);
    for (const [k, v] of Object.entries(designCost(d))) r.state.resources[k as "coins"] = v!;
    const later = advance(r.state, T + 3 * 3_600_000);
    expect(later.buildings.length).toBeGreaterThan(s.buildings.length + 6);
  });
  it("leaves out what does not fit, and never the town hall in a copy", () => {
    const s = town(), h = s.buildings.find((b) => b.type === "townhall")!, d = STARTERS[0];
    const r = stampDesign(s, d, h.x - 3, h.y, T);
    if (r.ok) expect(r.out).toBeGreaterThan(0);
    expect(copyStreet(s, h.x, h.y, h.x + 2, h.y + 2, "x")).toBeNull();
  });
  it("turns four times back to itself without pieces crossing", () => {
    for (const d of STARTERS) {
      expect(checkDesign(turned(d))).not.toBeNull();
      expect(turned(turned(turned(turned(d))))).toEqual(d);
    }
  });
  it("draws a bridge tile by tile", () => {
    const d: Design = { name: "b", w: 2, h: 1, parts: [["bridge", 0, 0], ["bridge", 1, 0]] };
    const s = town(), spots = Array.from({ length: 48 * 48 }, (_, i) => [i % 48, Math.floor(i / 48)]).filter(([x, y]) => fitDesign(s, d, x, y).every((f) => f === "fits"));
    expect(spots.length).toBeGreaterThan(0);
    expect(stampDesign(s, d, spots[0][0], spots[0][1], T)).toMatchObject({ ok: true, drawn: 2 });
  });
  it("travels as a code inside a message, and refuses anything broken", () => {
    const d = { ...STARTERS[1], name: "Grün & <b>" }, code = designCode(d), sent = readDesign(`Look at this!\nhttps://x.test/?street=${code}\nbye`)!;
    expect(code.length).toBeLessThan(400);
    expect({ ...sent, parts: [...sent.parts].sort() }).toEqual({ ...d, parts: [...d.parts].sort() });
    for (const bad of ["", "STREET1.", "STREET1.abc", code.slice(0, 30)]) expect(readDesign(bad)).toBeNull();
    const bads: unknown[] = [null, { ...d, parts: [] }, { ...d, w: 99 }, { ...d, parts: [["townhall", 0, 0]] }, { ...d, parts: [["house", 0, 0], ["house", 1, 0]] }, { ...d, parts: [["constructor", 0, 0]] }, { ...d, parts: [["house", 6, 0]] }, { ...d, parts: Array(DESIGN_PARTS + 1).fill(["road", 0, 0]) }];
    for (const b of bads) expect(checkDesign(b)).toBeNull();
  });
  it("is kept under a name of its own, up to a drawerful", () => {
    let s = town();
    for (let i = 0; i < MOST_DESIGNS; i++) { const r = keepDesign(s, STARTERS[0], T); if (!r.ok) throw new Error(r.error); s = r.state; }
    expect(new Set(designsOf(s).map((d) => d.name)).size).toBe(MOST_DESIGNS);
    expect(keepDesign(s, STARTERS[0], T)).toMatchObject({ ok: false });
    const r = dropDesign(s, STARTERS[0].name, T);
    expect(r.ok && designsOf(r.state)).toHaveLength(MOST_DESIGNS - 1);
  });
});
