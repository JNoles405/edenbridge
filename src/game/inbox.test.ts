import { describe, expect, it } from "vitest";
import { INBOX_OPEN, advance, analyze, asking, inbox, newGame, type Advice } from "./index";

const T0 = 1_700_000_000_000;
const base = () => { const s = structuredClone(newGame(T0, 7)); s.buildings.find((b) => b.type === "townhall")!.level = 6; return s; };
const tip = (level: 1 | 2 | 3): Advice => ({ level, icon: "🧭", text: "x" });

describe("the notices in order", () => {
  it("puts bandits above everything that can wait", () => {
    const s = base();
    s.raid = { at: T0 + 3_600_000, strength: 30 };
    const list = inbox(s, analyze(s), [tip(1)], T0);
    expect(list[0].id).toBe("raid");
    expect(list.length).toBeGreaterThan(INBOX_OPEN);
    expect(list.findIndex((i) => i.id === "expeditions")).toBeGreaterThanOrEqual(INBOX_OPEN);
  });
  it("keeps the goal in sight in a new town", () => {
    const s = advance(newGame(T0, 7), T0 + 1000);
    expect(inbox(s, analyze(s), [], T0).slice(0, INBOX_OPEN).map((i) => i.id)).toContain("goal");
  });
  it("counts what wants an answer, however much advice there is", () => {
    const s = base();
    const calm = asking(inbox(s, analyze(s), [], T0));
    expect(asking(inbox(s, analyze(s), Array.from({ length: 30 }, () => tip(2)), T0))).toBe(calm);
    expect(asking(inbox(s, analyze(s), Array.from({ length: 30 }, () => tip(3)), T0))).toBe(calm + 1);
  });
  it("lists nothing twice", () => {
    const ids = inbox(base(), undefined, [tip(2)], T0).map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
