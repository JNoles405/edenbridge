import { expect, it } from "vitest";
import { DOINGS, DOING_IDS, MEET_EVERY, analyze, dayList, firstTown, inbox, knows, meetThing, newGame, newThing, thingOpen, thingWhere, type GameState } from "./index";

const T0 = Date.UTC(2026, 0, 5, 9);
const at = (level: number): GameState => { const s = newGame(5, T0); s.buildings[0].level = level; return s; };

it("tells a new town of one thing at a time, in order", () => {
  let s = firstTown(at(4)), now = T0;
  const told: string[] = [];
  for (let i = 0; i < 40; i++) {
    const id = newThing(s, analyze(s), now);
    if (id) {
      expect(thingOpen(s, analyze(s), id)).toBe(true);
      expect(inbox(s, analyze(s), [], now).filter((x) => x.id === "new")).toHaveLength(1);
      const r = meetThing(s, id, now);
      if (!r.ok) throw new Error(r.error);
      s = r.state;
      told.push(id);
      // Not another straight away.
      expect(newThing(s, analyze(s), now + MEET_EVERY - 1)).toBeNull();
    }
    now += MEET_EVERY;
  }
  expect(told).toEqual(DOING_IDS.filter((id) => thingOpen(s, analyze(s), id)));
  expect(told.length).toBeGreaterThan(5);
});

it("keeps what a new town has not heard of out of the day's list and the notices", () => {
  const s = firstTown(at(4)), old = at(4), ids = (x: GameState) => dayList(x, analyze(x), T0, false).map((d) => d.id);
  expect(ids(old)).toContain("court");
  expect(ids(s)).not.toContain("court");
  expect(ids(s)).toContain("gift");
  const r = meetThing(s, "court", T0);
  expect(r.ok && ids(r.state)).toContain("court");
});

it("leaves an old town as it was", () => {
  const s = at(6);
  expect(newThing(s, analyze(s), T0)).toBeNull();
  expect(DOING_IDS.every((id) => knows(s, id))).toBe(true);
  expect(meetThing(s, "court", T0).ok).toBe(false);
});

it("refuses one twice, and says where each is", () => {
  const s = firstTown(at(4)), r = meetThing(s, "court", T0);
  expect(r.ok && meetThing(r.state, "court", T0).ok).toBe(false);
  expect(s.met!.ids).toEqual([]);
  for (const id of DOING_IDS) { expect(thingWhere(s, id).length).toBeGreaterThan(5); expect(DOINGS[id].what.endsWith(".")).toBe(false); }
});
