import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  MARVELS, MARVEL_IDS, FORMS, HULL, LEG_MS, RIVERS, RIVER_END, RIVER_IDS, STOP, STOPS, STOP_IDS, chooseJourney, endChance, headHome, inbox, journeyAsks, journeyBlocker, journeyChoices, journeyCost, journeyLoad, newGame, notices,
  place, searchEnd, setForm, startJourney, welcomeBoat, checkPlacement, type GameState, type Result, type RiverId,
} from "./index";

const T0 = Date.UTC(2026, 0, 5);
function town(seed = 7, th = 6): GameState {
  const s = newGame(seed, T0);
  s.buildings.find((b) => b.type === "townhall")!.level = th;
  s.resources = { ...s.resources, coins: 90_000, bread: 9000, planks: 9000, wood: 900, stone: 900 };
  return s;
}
const must = (r: Result) => { if (!r.ok) throw new Error(r.error); return r.state; };
/** Sails a river to its end and home, choosing by `how`. */
function sail(s: GameState, river: RiverId, how: (s: GameState) => number) {
  s = must(startJourney(s, river, s.time));
  for (let i = 0; i < 20; i++) {
    const r = s.upriver!.run!, now = Math.max(s.time, r.at), asks = journeyAsks(s, now);
    if (asks === "choice") s = must(chooseJourney(s, how(s), now));
    else if (asks === "end") s = must(searchEnd(s, now));
    else if (asks === "load") s = must(headHome(s, r.offer![0] ?? null, now));
    else return { s: must(welcomeBoat(s, now)), run: r };
  }
  throw new Error("lost upriver");
}
/** A river that is not frozen, some time ahead. */
const thaw = (s: GameState, river: RiverId) => { let t = s.time; while (journeyBlocker(s, river, t) === "The river is frozen until spring") t += 3_600_000; return { ...s, time: t }; };
const safe = (s: GameState) => journeyChoices(s, s.upriver!.run!.at).findIndex((c) => !c.risk && !c.why);
const bold = (s: GameState) => { const c = journeyChoices(s, s.upriver!.run!.at), i = c.findIndex((x) => x.risk); return i < 0 ? 0 : i; };

describe("the river journey", () => {
  it("has a picture for every place and marvel, and an ornament for every marvel", () => {
    const sprites = JSON.parse(readFileSync("public/sprites/manifest.json", "utf8")).sprites;
    for (const k of ["boat", ...STOP_IDS, ...Object.values(RIVER_END)]) expect(sprites[`jrn_${k}`], k).toBeTruthy();
    for (const c of MARVEL_IDS) {
      expect(sprites[`cur_${c}`], c).toBeTruthy();
      expect(FORMS.ornament![c]).toEqual({ name: MARVELS[c].name, key: `cur_${c}`, find: c });
    }
    expect(RIVER_IDS.flatMap((r) => RIVERS[r].marvels).sort()).toEqual([...MARVEL_IDS].sort());
  });

  it("always offers a way on that is free and safe", () => {
    for (const k of STOP_IDS) expect(STOP[k].options.some((o) => !o.risk && !o.cost), k).toBe(true);
  });

  it("waits for the player at every place, and says so", () => {
    let s = town();
    const before = { ...s.resources };
    s = must(startJourney(s, "reeds", T0));
    expect(before.coins - s.resources.coins).toBe(journeyCost(town()).coins);
    expect(startJourney(s, "gorge", T0).ok).toBe(false);
    expect(chooseJourney(s, 0, T0 + LEG_MS - 1).ok).toBe(false);
    expect(new Set(s.upriver!.run!.stops).size).toBe(STOPS);
    const late = { ...s, time: T0 + 40 * LEG_MS };
    expect(journeyAsks(late, late.time)).toBe("choice");
    expect(notices(s, late).some((n) => n.tag === "journey")).toBe(true);
    expect(inbox(late).some((i) => i.id === "journey" && i.ask)).toBe(true);
  });

  it("finds something the first time, and the next ornament is that thing", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const { s, run } = sail(town(seed), "reeds", safe);
      expect(run.home).toBe("found");
      const got = s.upriver!.found[0];
      expect(RIVERS.reeds.marvels).toContain(got);
      expect(s.upriver!.run).toBeUndefined();
      const c = s.buildings.find((b) => b.type === "townhall")!;
      let built: GameState | null = null;
      for (let d = 2; d < 9 && !built; d++) for (let e = -8; e < 9 && !built; e++) if (!checkPlacement(s, "ornament", c.x + e, c.y + d)) built = must(place(s, "ornament", c.x + e, c.y + d, s.time));
      const o = built!.buildings.at(-1)!;
      expect(o.form).toBe(got);
      expect(built!.upriver!.fresh).toBeUndefined();
      const done = structuredClone(built!), there = done.buildings.at(-1)!;
      there.level = 1; delete there.construction;
      expect(setForm(done, there.id, MARVEL_IDS.find((x) => x !== got)!, done.time)).toMatchObject({ ok: false });
      expect(setForm(done, there.id, "bench", done.time).ok).toBe(true);
    }
  });

  it("brings home all twelve in a fair number of journeys, and pays well after", () => {
    const trips: number[] = [];
    for (const seed of [1, 2, 3, 4]) {
      let s = town(seed);
      for (let i = 0; i < 80 && (s.upriver?.found.length ?? 0) < 12; i++) {
        const river = RIVER_IDS.find((r) => RIVERS[r].marvels.some((c) => !s.upriver?.found.includes(c)))!;
        s.resources.coins += 5000; s.resources.bread = 9000; s.resources.planks = 9000;
        s = sail(thaw(s, river), river, safe).s;
      }
      expect(new Set(s.upriver!.found).size).toBe(12);
      trips.push(s.upriver!.n);
      const after = sail(thaw(s, "mists"), "mists", safe);
      expect(after.run.home).toBe("bare");
      expect(after.s.upriver!.found.length).toBe(12);
    }
    expect(Math.max(...trips)).toBeLessThanOrEqual(36);
  });

  it("turns back with a broken hull, and half of what it carried", () => {
    let broken = 0;
    for (let seed = 1; seed < 60; seed++) {
      let s = must(startJourney(town(seed), "gorge", T0));
      s.upriver!.run!.hull = 1;
      s.upriver!.run!.bag = { coins: 100 };
      while (!s.upriver!.run!.home && s.upriver!.run!.step < STOPS) s = must(chooseJourney(s, bold(s), Math.max(s.time, s.upriver!.run!.at)));
      const r = s.upriver!.run!;
      if (r.home !== "broken") continue;
      broken++;
      expect(journeyLoad(s).coins).toBe(Math.floor(r.bag.coins! / 2));
      expect(must(welcomeBoat(s, r.at)).upriver!.found).toEqual([]);
    }
    expect(broken).toBeGreaterThan(5);
    expect(HULL).toBe(3);
  });

  it("knows the river better after coming home with nothing", () => {
    for (let seed = 1; seed < 80; seed++) {
      let s = town(seed);
      s.upriver = { n: 1, found: ["dragon"] };
      s = must(startJourney(s, "reeds", T0));
      Object.assign(s.upriver!.run!, { step: STOPS, signs: 0 });
      expect(endChance(s)).toBe(0.25);
      s = must(searchEnd(s, s.upriver!.run!.at));
      if (s.upriver!.run!.offer!.length) continue;
      expect(headHome(s, "lily", s.time).ok).toBe(false);
      s = must(headHome(s, null, s.time));
      s = must(welcomeBoat(s, s.upriver!.run!.at));
      s = must(startJourney(thaw(s, "reeds"), "reeds", thaw(s, "reeds").time));
      expect(s.upriver!.run!.signs).toBe(1);
      return;
    }
    throw new Error("never came home bare");
  });
});
