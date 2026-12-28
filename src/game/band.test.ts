import { describe, expect, it } from "vitest";
import { bandOf, buyInstrument, giveConcert, grants, listeners, newGame, notesOf, takeOn, tryOuts, TUNES, BARS, BAND_PARTS, bandMood, partsIn, type BandPart, type GameState, type Result } from "./index";

/** Bands of every size, a few of each. */
const BANDS_ALL: BandPart[][] = Array.from({ length: 64 }, (_, m) => BAND_PARTS.filter((_, i) => m & (1 << i))).filter((p, i) => p.length >= 2 && (i % 3 === 0 || p.length > 4));
const NOW = 1_800_000_000_000, DAY = 86_400_000;
const ok = <T extends Result>(r: T) => { if (!r.ok) throw new Error(r.error); return r as Extract<T, { ok: true }>; };
const town = (seed = 5): GameState => {
  const s = newGame(seed, NOW);
  s.buildings.find((b) => b.type === "townhall")!.level = 4;
  s.buildings.push({ id: 899, type: "bandstand", x: 2, y: 8, level: 1 } as GameState["buildings"][number]);
  for (let i = 0; i < 6; i++) s.buildings.push({ id: 900 + i, type: "house", x: 2 + 3 * i, y: 2, level: 3 } as GameState["buildings"][number]);
  s.resources.coins = 9000;
  return s;
};
const band = (seed: number, parts: BandPart[]): GameState => { const s = town(seed); s.band = { ...structuredClone(bandOf(s)), owned: [...parts], players: Object.fromEntries(parts.map((p, i) => [p, { key: 90_000 + i, name: "A", surname: "B", skill: 2, played: 0 }])) }; return s; };

describe("the town band", () => {
  it("has tunes that fill their bars and stay on the instruments", () => {
    for (const t of TUNES) {
      expect(t.bars).toHaveLength(BARS);
      expect(t.chords).toHaveLength(BARS);
      for (let b = 0; b < BARS; b++) {
        expect(t.bars[b].split(" "), `${t.name} ${b}`).toHaveLength(t.slots);
        for (const p of BAND_PARTS) for (const n of notesOf(t, p, b)) {
          expect(Number.isFinite(n.n) && n.at >= 0 && n.at < t.slots && n.len > 0, `${t.name} ${p} ${b}`).toBe(true);
          if (p !== "drum") expect(n.n > 34 && n.n < 108, `${t.name} ${p} ${b}: ${n.n}`).toBe(true);
        }
        // On the strong beats the tune and the chord agree, or are a step apart at worst.
        const top = notesOf(t, "flute", b)[0].n % 12, chord = [0, 1, 2, 3].map((i) => notesOf(t, "lute", b)[i].n % 12);
        expect(Math.min(...chord.map((c) => Math.min((c - top + 12) % 12, (top - c + 12) % 12))), `${t.name} bar ${b + 1}`).toBeLessThanOrEqual(2);
      }
    }
  });
  it("only asks for what can be given, all three at once", () => {
    let easy = 0, days = 0;
    for (const parts of BANDS_ALL) for (let d = 0; d < 6; d++) {
      const s = band(3 + d, parts), asked = listeners(s, NOW + d * DAY);
      expect(asked, parts.join()).toHaveLength(3);
      expect(new Set(asked.map((a) => a.wish.kind)).size).toBe(3);
      // Some plan must meet them all: look for one, a player at a time.
      let seed = 1, found = false;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, score = (p: number[]) => asked.filter((a) => grants(a.wish, p, parts)).length;
      for (let go = 0; go < 400 && !found; go++) {
        let plan = BAND_PARTS.map(() => Math.floor(rnd() * 256)), at = score(plan);
        for (let k = 0; k < 400 && at < 3; k++) { const q = [...plan], i = BAND_PARTS.indexOf(parts[Math.floor(rnd() * parts.length)]); q[i] = rnd() < 0.2 ? [255, 0, 240, 128, 1][Math.floor(rnd() * 5)] : q[i] ^ (1 << Math.floor(rnd() * 8)); const v = score(q); if (v >= at) { plan = q; at = v; } }
        found = at === 3;
      }
      expect(found, `${parts.join()} ${JSON.stringify(asked.map((a) => a.wish))}`).toBe(true);
      days++;
      if (score(BAND_PARTS.map(() => 255)) === 3) easy++;
    }
    expect(easy / days).toBeLessThan(0.05);
  }, 30_000);
  it("finds players day by day, and gives one concert a day", () => {
    let s = town(), t = NOW, days = 0;
    while (partsIn(bandOf(s)).length < 6 && days++ < 20) {
      for (const w of tryOuts(s, t)) if (!bandOf(s).players[w.part]) {
        expect(takeOn(s, w.key, t).ok).toBe(bandOf(s).owned.includes(w.part));
        if (!bandOf(s).owned.includes(w.part)) { s.resources.planks = 500; s.resources.tools = 50; s = ok(buyInstrument(s, w.part, t)).state; }
        s = ok(takeOn(s, w.key, t)).state;
      }
      if (partsIn(bandOf(s)).length >= 2) {
        const was = s.resources.coins, r = ok(giveConcert(s, 0, bandOf(s).plan, t));
        expect(r.concert!.coins).toBe(r.state.resources.coins - was);
        expect(bandMood(r.state, t)).toBe(1 + r.concert!.met.filter(Boolean).length);
        expect(giveConcert(r.state, 0, bandOf(s).plan, t).ok).toBe(false);
        s = r.state;
      }
      t += DAY;
    }
    expect(partsIn(bandOf(s))).toHaveLength(6);
    expect(days).toBeLessThan(8);
    expect(new Set(BAND_PARTS.map((p) => bandOf(s).players[p]!.key)).size).toBe(6);
  });
  it("refuses what it should", () => {
    const s = band(5, ["flute", "drum"]);
    expect(giveConcert(s, 5, bandOf(s).plan, NOW).ok).toBe(false);
    expect(giveConcert(s, 0, [255], NOW).ok).toBe(false);
    expect(giveConcert(s, 0, [0, 0, 0, 0, 0, 0], NOW).ok).toBe(false);
    expect(takeOn(s, 1, NOW).ok).toBe(false);
    expect(buyInstrument({ ...s, buildings: s.buildings.filter((b) => b.type !== "bandstand") }, "lute", NOW).ok).toBe(false);
  });
});
