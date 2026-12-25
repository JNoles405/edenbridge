import { describe, expect, it } from "vitest";
import { BENTS, BUILDINGS, LESSONS, LESSON_BOOK, LESSON_MS, MASTERPIECES, TRADE_ORDER, advance, analyze, apprenticeNews, bentOf, giftMult, hopefuls, isHome, lessonOf, newGame, openTrades, showMasterpiece, takeApprentice, takeLesson, type GameState } from "./index";

const T0 = 1_760_000_000_000;
function town(): GameState {
  const s = structuredClone(newGame(7, T0));
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  const seed = s.buildings.find((b) => isHome(b.type));
  // Enough homes that some child is old enough, and a farm with people in it.
  for (let i = 0; i < 12; i++) s.buildings.push({ id: 900 + i, type: "house", level: 3, x: (seed?.x ?? 20) + i, y: 3 });
  const road = s.buildings.find((b) => b.type === "road")!, z = BUILDINGS.farm.size;
  for (const [dx, dy] of [[1, 0], [-z, 0], [0, 1], [0, -z], [1, -1], [-z, -1]]) {
    const n = structuredClone(s);
    n.buildings.push({ id: 950, type: "farm", level: 2, x: road.x + dx, y: road.y + dy, workers: 2 });
    if (openTrades(n, analyze(n)).includes("farming")) return n;
  }
  throw new Error("no room for a farm");
}
const must = (r: { ok: true; state: GameState } | { ok: false; error: string }) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("apprentices", () => {
  it("teaches a child from a home in the town, lesson by lesson, to a masterpiece", () => {
    let s = town(), t = T0 + 1;
    expect(apprenticeNews(s, analyze(s), t)?.stage).toBe("start");
    const c = hopefuls(s, t)[0];
    expect(c.age).toBeGreaterThanOrEqual(8);
    const was = JSON.stringify(s);
    s = must(takeApprentice(s, c.home, c.i, "farming", t));
    expect(JSON.stringify(town()).length).toBe(was.length);
    expect(takeApprentice(s, c.home, c.i, "farming", t).ok).toBe(false);
    expect(takeLesson(s, "care", t).ok).toBe(false);
    t += 60_000;
    for (let i = 0; i < LESSONS; i++) {
      expect(apprenticeNews(s, analyze(s), t)?.stage).toBe("lesson");
      const l = lessonOf(s, s.learning!.now!);
      expect(l.text).not.toContain("{who}");
      expect(new Set(l.ways.map((w) => w.bent)).size).toBe(3);
      s = must(takeLesson(s, i === 3 ? "bold" : "care", t));
      expect(showMasterpiece(s, t).ok).toBe(false);
      t += LESSON_MS;
    }
    expect(apprenticeNews(advance(s, t), analyze(s), t)?.stage).toBe("show");
    s = must(showMasterpiece(s, t));
    expect(s.learning!.done[0]).toMatchObject({ name: c.name, trade: "farming", bent: "care" });
    expect(giftMult(s, "farm")).toBeCloseTo(1.05);
    expect(giftMult(s, "quarry")).toBe(1);
    // One to each trade, and the next hopefuls do not include them.
    expect(openTrades(s, analyze(s))).not.toContain("farming");
    expect(hopefuls(s, t).some((x) => x.name === c.name && x.surname === c.surname)).toBe(false);
  });
  it("never repeats a lesson in one apprenticeship", () => {
    const s = town(), l = { name: "Ada", surname: "Penrose", home: 900, age: 9, trade: "farming" as const, at: 950, next: 0 };
    const texts = Array.from({ length: LESSONS }, (_, i) => lessonOf(s, { ...l, taken: BENTS.concat(BENTS).slice(0, i) }).text);
    expect(new Set(texts).size).toBe(LESSONS);
  });
  it("settles a tie by the last lesson, and has words for everything", () => {
    expect(bentOf(["care", "bold", "care", "bold"])).toBe("bold");
    expect(bentOf(["kind", "bold", "kind", "care"])).toBe("kind");
    for (const t of TRADE_ORDER) for (const b of BENTS) expect(MASTERPIECES[t].text[b]).toBeTruthy();
    for (const x of LESSON_BOOK) for (const b of BENTS) expect(x.ways[b].length).toBeLessThan(50);
  });
});
