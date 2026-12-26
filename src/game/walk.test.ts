import { suggestSpot } from "./guide";
import { describe, expect, it } from "vitest";
import { CENTER, LOST, MAP_SIZE, WALK_ASKS_A_DAY, WALK_REPUTATION, analyze, answerWalker, carryOver, askOfWalker, contentmentOf, dropWalk, finishWalk, moodFactors, newGame, overheard, terrainOf, walkAskOf, walkBlocker, walkGone, walkPay, walkTodo, walkWords, type GameState, type Result, type WalkAsk } from "./index";

const T0 = Date.UTC(2026, 0, 5, 8), DAY = 86_400_000;
const ok = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
/** A small town with people at work and a spare house. */
function town(): GameState {
  const s = newGame(7, T0);
  s.buildings[0].level = 4;
  const add = (type: GameState["buildings"][number]["type"], x: number, y: number, workers?: number) => s.buildings.push({ id: s.nextId++, type, level: 1, x: CENTER + x, y: CENTER + y, ...(workers ? { workers } : {}) });
  for (let x = -4; x <= 6; x++) add("road", x, 2);
  for (const x of [-4, -3, -2, 3, 4]) add("house", x, 1);
  add("bakery", -4, 3, 2); add("sawmill", -1, 3, 2); add("warehouse", 2, 3, 2);
  s.resources = { ...s.resources, bread: 200, fish: 100, planks: 200, wood: 200, coins: 1000 };
  return s;
}
const people = (s: GameState) => { const a = analyze(s); return s.buildings.flatMap((b) => Array.from({ length: Math.min(4, a.reports.get(b.id)?.staffed ?? 0) }, (_, i) => [b.id, i] as const)).concat([0, 1, 2].map((i) => [-1, i] as const)); };
/** Every favour that comes up over many days, with the town it came up in. */
function all(): { s: GameState; ask: WalkAsk }[] {
  const out: { s: GameState; ask: WalkAsk }[] = [], s = town();
  for (let d = 0; d < 40; d++) for (const [at, i] of people(s)) { const r = answerWalker(s, at, i, true, T0 + d); if (r.ok) out.push({ s: r.state, ask: walkAskOf(r.state)! }); s.seed += 1; }
  return out;
}

describe("walking the streets", () => {
  const asked = all();

  it("has four kinds of favour, each of which can be done and says plainly what to do", () => {
    expect([...new Set(asked.map((x) => x.ask.kind))].sort()).toEqual(["lost", "pretty", "spare", "word"]);
    for (const { s, ask } of asked) {
      expect(walkGone(s)).toBe(false);
      expect(walkWords(s, ask).length).toBeGreaterThan(30);
      expect(walkTodo(s, ask)).not.toMatch(/undefined|the house to pass/);
      const at = ask.kind === "lost" ? ask.y * MAP_SIZE + ask.x : ask.kind === "word" ? ask.to : 0;
      if (ask.kind === "pretty") {
        expect(walkBlocker(s)).toMatch(/Needs a garden/);
        // Where "Show a good spot" points has to count.
        const at = suggestSpot(s, "garden", ask.home)!;
        s.buildings.push({ id: s.nextId++, type: "garden", level: 1, x: at.x, y: at.y });
      }
      const a = analyze(s), done = ok(finishWalk(s, at, s.time));
      expect(walkAskOf(done)).toBeNull();
      expect(done.resources.coins).toBe(s.resources.coins + walkPay(a));
      expect(contentmentOf(done)).toBeCloseTo(contentmentOf(s) + 1);
      if (ask.kind === "spare") expect(done.resources[ask.good]).toBe(s.resources[ask.good] - ask.amount);
    }
  });

  it("leaves lost things on open grass where nothing hides them", () => {
    const lost = asked.flatMap((x) => (x.ask.kind === "lost" ? [{ s: x.s, k: x.ask }] : []));
    expect(new Set(lost.map((x) => x.k.id)).size).toBe(Object.keys(LOST).length);
    for (const { s, k } of lost) {
      const a = analyze(s), i = k.y * MAP_SIZE + k.x;
      expect(terrainOf(s)[i]).toBe("grass");
      expect(s.buildings.find((b) => b.id === a.occupancy[i])?.type).toBeUndefined();
      expect(finishWalk(s, i + 1, s.time)).toEqual({ ok: false, error: "It is not here" });
    }
  });

  it("asks four times a day at most, one thing at a time, and a no counts", () => {
    let s = town(), n = 0;
    const hear = (now: number) => { for (const [at, i] of people(s)) { const r = answerWalker(s, at, i, false, now); if (r.ok) { s = r.state; return true; } } return false; };
    while (hear(T0) && n < 20) n++;
    expect(n).toBe(WALK_ASKS_A_DAY);
    expect(hear(T0 + DAY)).toBe(true);
    const busy = asked[0].s;
    for (const [at, i] of people(busy)) expect(answerWalker(busy, at, i, true, busy.time).ok).toBe(false);
    expect(walkAskOf(ok(dropWalk(busy)))).toBeNull();
    expect(dropWalk(town()).ok).toBe(false);
  });

  it("earns the town a better name every so many favours", () => {
    const x = asked.find((o) => o.ask.kind === "spare")!, s = structuredClone(x.s);
    s.walks!.done = WALK_REPUTATION - 1;
    expect(ok(finishWalk(s, 0, s.time)).reputation).toBe((s.reputation ?? 0) + 1);
  });

  it("notices when what it was about has gone", () => {
    const { s, ask } = asked.find((o) => o.ask.kind === "word")!;
    expect(walkGone({ ...s, buildings: s.buildings.filter((b) => ask.kind === "word" && b.id !== ask.to) })).toBe(true);
  });

  it("lets you overhear only what really moves the mood, grumbles included", () => {
    const s = { ...town(), fed: 0.2 }, a = analyze(s), real = new Map(moodFactors(s, a, 0.2, T0, 1).map((f) => [f.label.replace(/ \(.*/, ""), f.value]));
    const said = Array.from({ length: 60 }, (_, n) => overheard(s, a, T0, n)!);
    for (const o of said) expect(real.get(o.label)).toBeCloseTo(o.value);
    expect(said.some((o) => o.value < 0)).toBe(true);
    expect(said.some((o) => o.value > 0)).toBe(true);
  });

  it("carries the day's count to another town, and leaves the favour where it was asked", () => {
    const from = asked[0].s, to = town(), back = structuredClone(from);
    carryOver(from, to);
    expect(to.walks).toEqual({ day: from.walks!.day, heard: from.walks!.heard, done: from.walks!.done });
    carryOver({ ...to, walks: { ...to.walks!, heard: 4 } }, back);
    expect(back.walks).toEqual({ ...from.walks!, heard: 4 });
  });

  it("asks nothing in a challenge town", () => {
    const s = { ...town(), challenge: {} as GameState["challenge"] };
    expect(askOfWalker(s, analyze(s), { road: 0 }, T0)).toBeNull();
  });
});
