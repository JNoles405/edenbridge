import { describe, expect, it } from "vitest";
import { ALL_FIGURES, FIGURES, NIGHTS_A_DAY, SKY_H, SKY_W, chartStars, chartsLeft, clearNight, lineOf, newGame, nextSky, nightIndex, saleOf, seasonsFull, skyClear, skyEnds, skyOf, type GameState, type Sky } from "./index";

const NOW = 1_800_000_000_000;
const town = (seed = 5): GameState => {
  const s = newGame(seed, NOW);
  s.buildings.find((b) => b.type === "townhall")!.level = 5;
  s.buildings.push({ id: 899, type: "observatory", x: 2, y: 8, level: 1 } as GameState["buildings"][number]);
  return s;
};
/** Every line of a figure, as pairs of stars. */
const lines = (sky: Sky, n: number) => sky.figures[n].lines.flatMap(([a, b]) => [a, b].map((i) => sky.stars.findIndex((o) => o.of?.[0] === n && o.of[1] === i)));

describe("the night sky", () => {
  it("has sixteen figures, each in one piece, with every star joined", () => {
    expect(ALL_FIGURES).toHaveLength(16);
    expect(new Set(ALL_FIGURES.map((f) => f.id)).size).toBe(16);
    for (const f of ALL_FIGURES) {
      const seen = new Set([0]);
      for (let k = 0; k < 10; k++) for (const [a, b] of f.lines) if (seen.has(a) || seen.has(b)) seen.add(a).add(b);
      expect(seen.size, f.name).toBe(f.at.length);
    }
  });
  it("keeps every star in the sky, and apart enough to press", () => {
    for (let seed = 1; seed < 9; seed++) for (let k = 0; k < 25; k++) {
      const s = town(seed), sky = skyOf(s, nightIndex(NOW) + k);
      expect(sky.stars.length).toBeGreaterThan(120);
      sky.stars.forEach((a, i) => {
        expect(a.x > 5 && a.x < SKY_W - 5 && a.y > 5 && a.y < SKY_H - 5, `${a.x} ${a.y}`).toBe(true);
        for (const b of sky.stars.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(27);
      });
    }
  });
  it("clears often enough", () => {
    let clear = 0, worst = 0;
    for (let seed = 1; seed < 9; seed++) { const s = town(seed); for (let k = 0; k < 200; k++) if (clearNight(s, nightIndex(NOW) + k)) clear++; for (let h = 0; h < 48; h++) worst = Math.max(worst, nextSky(s, NOW + h * 3_600_000) - NOW - h * 3_600_000); }
    expect(clear / 1600).toBeGreaterThan(0.6);
    expect(worst).toBeLessThan(5 * 3_600_000);
  });
  it("puts a figure in the book, pays for three a day, and gives each season and the whole sky its due", () => {
    let s = town(), t = NOW, asked = 0;
    while (seasonsFull(s) < 4 && asked++ < 400) {
      t = nextSky(s, t) + 1000;
      expect(skyClear(s, t)).toBe(true);
      const sky = skyOf(s, nightIndex(t));
      for (let n = 0; n < 4; n++) if (!(sky.figures[n].id in (s.stars?.found ?? {}))) {
        const left = chartsLeft(s, t), was = s.resources.coins, r = chartStars(s, sky.figures[n].id, lines(sky, n), t);
        if (!r.ok) throw new Error(r.error);
        expect(r.charted!.first).toBe(true);
        expect(r.charted!.coins > 0).toBe(left > 0);
        expect(r.state.resources.coins).toBeGreaterThanOrEqual(was);
        s = r.state;
      }
      t = skyEnds(t) + 60_000;
    }
    expect(seasonsFull(s)).toBe(4);
    expect(saleOf(s, t).own).toEqual(["stargazer"]);
    expect(s.sale?.fresh).toBe("stargazer");
  });
  it("wants every line, forgives two slips, and shuts at dawn", () => {
    const s = town(), t = nextSky(s, NOW) + 1000, sky = skyOf(s, nightIndex(t)), id = sky.figures[0].id, all = lines(sky, 0), bad = [all[0], sky.stars.length - 1];
    expect(chartStars(s, id, all.slice(2), t).ok).toBe(false);
    expect(chartStars(s, FIGURES[(sky.season + 1) % 4][0].id, all, t).ok).toBe(false);
    expect(chartStars({ ...s, buildings: s.buildings.filter((b) => b.type !== "observatory") }, id, all, t).ok).toBe(false);
    const one = chartStars(s, id, [...bad, ...bad, ...all], t), two = chartStars(s, id, [...bad, ...bad, ...bad, ...all], t);
    expect(one.ok && two.ok && one.charted!.coins > two.charted!.coins).toBe(true);
    expect(chartStars(s, id, all, skyEnds(t) + 60_000).ok).toBe(true);
    expect(chartStars(s, id, all, skyEnds(t) + 6 * 60_000).ok).toBe(false);
    expect(lineOf(sky, 0, bad[0], bad[1])).toBe(-1);
    expect(NIGHTS_A_DAY).toBe(3);
  });
});
