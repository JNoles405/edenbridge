import { describe, expect, it } from "vitest";
import { FORMS, analyze, inbox, migrate, newGame, setForm, type GameState, type Resource } from ".";
import { FEASTS_OF_YEAR, FEAST_IDS, answerFeast, feastBlocker, feastOn, heldNow, inTime, wayCost, yearAhead } from "./calendar";

const D = 86_400_000;
const town = (now: number, level = 2): GameState => {
  const s = newGame(7, now);
  s.buildings.find((b) => b.type === "townhall")!.level = level;
  for (const r of Object.keys(s.resources) as Resource[]) s.resources[r] = 1500;
  return s;
};
const ok = (r: ReturnType<typeof answerFeast>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the feasts of the year", () => {
  it("each last a week, never two at once, and come round again", () => {
    for (let d = Date.UTC(2026, 0, 1), n = 0; n < 800; n++, d += D) expect(yearAhead(d).filter((x) => x.on).length).toBeLessThanOrEqual(1);
    for (const id of FEAST_IDS) {
      const at = Date.UTC(2027, ...FEASTS_OF_YEAR[id].from);
      expect(feastOn(at - 1)).toBe(null);
      expect(feastOn(at)?.id).toBe(id);
      expect(feastOn(at + 7 * D - 1)?.id).toBe(id);
      expect(feastOn(at + 7 * D)).toBe(null);
    }
    const x = yearAhead(Date.UTC(2026, 11, 25));
    expect(x[0]).toMatchObject({ id: "midwinter", on: true });
    expect(x.map((y) => y.id)).toEqual(["midwinter", "blossom", "midsummer", "moon", "lantern"]);
    expect(x[1].at).toBe(Date.UTC(2027, 4, 1));
  });
  it("tell a story a day at a time, and leave a keepsake nobody else has", () => {
    for (const id of FEAST_IDS) {
      const at = Date.UTC(2027, ...FEASTS_OF_YEAR[id].from) + 3_600_000, form = FEASTS_OF_YEAR[id].form;
      expect(FORMS.ornament![form]).toMatchObject({ kept: id, name: FEASTS_OF_YEAR[id].keepsake });
      let s = town(at);
      expect(inbox(s, analyze(s), [], at).some((i) => i.id === "feast" && i.ask)).toBe(true);
      for (let d = 0; d < 4; d++) {
        const was = s.resources.coins, { coins } = wayCost(s, FEASTS_OF_YEAR[id].scenes[d].ways[d % 2]);
        s = ok(answerFeast(s, d % 2, at + d * D));
        expect(s.resources.coins).toBeGreaterThanOrEqual(was + coins);
        expect(answerFeast(s, 0, at + d * D).ok).toBe(false);
        expect(inbox(s, analyze(s), [], at + d * D).some((i) => i.id === "feast")).toBe(false);
      }
      expect(s.keepsakes).toEqual({ [id]: 2027 });
      expect(heldNow(s, at)!.ways).toEqual([0, 1, 0, 1]);
      s.buildings.push({ id: 950, type: "ornament", level: 1, x: 0, y: 0 });
      expect(setForm(s, 950, form, at + 3 * D).ok).toBe(true);
      expect(setForm({ ...s, keepsakes: {} }, 950, form, at + 3 * D).ok).toBe(false);
      // It survives being saved, and next year the story is there to hear again.
      const back = migrate(JSON.parse(JSON.stringify(s)))!;
      expect(back.keepsakes).toEqual(s.keepsakes);
      expect(feastBlocker(back, Date.UTC(2028, ...FEASTS_OF_YEAR[id].from))).toBe(null);
    }
  });
  it("ask for no more than a small town can store, and wait for tomorrow", () => {
    const at = Date.UTC(2027, 4, 1);
    for (const lv of [2, 3, 5, 8]) { const s = town(at, lv), cap = analyze(s).storage; for (const id of FEAST_IDS) for (const c of FEASTS_OF_YEAR[id].scenes) for (const w of c.ways) for (const v of Object.values(wayCost(s, w).wants)) expect(v).toBeLessThan(cap * 0.6); }
    expect(feastBlocker(town(at, 1), at)).toMatch(/Town Hall/);
    expect(feastBlocker(town(at), at - D)).toMatch(/No feast/);
    const s = town(at);
    expect([0, 3, 4].map((d) => inTime(s, at + d * D))).toEqual([true, true, false]);
    const one = ok(answerFeast(s, 0, at));
    expect([0, 1, 4, 5].map((d) => inTime(one, at + d * D))).toEqual([true, true, true, false]);
    expect(answerFeast({ ...s, resources: { ...s.resources, wood: 0 } }, 0, at).ok).toBe(false);
    expect(answerFeast(s, 2, at).ok).toBe(false);
  });
});
