import { describe, expect, it } from "vitest";
import { PASTIMES, PLAYS_A_DAY, bestOf, medalOf, newGame, pastimePrize, playPastime, type GameState } from "@/game";
import { runCommand } from "@/server/commands";
import { Apples, CART_X, FULL, KITE_X, Kite, RACE_M, Swimming, Trial, toView } from "./outdoors";
import { HILL, RIDER_Y, Skating, Sledging } from "./winter";
import { Archery, Barge, Cooking, Fishing, TRAYS, KID_MID, SNOW_KIDS, Snowballs, startPlay, type Play, type Thumb } from "./pastimes";

const T0 = Date.UTC(2026, 0, 1, 1), DT = 1 / 60;
const blank = (): Thumb => ({ x: 180, y: 200, down: false, hit: false, up: false, lean: 0 });
/** Plays to the end with a thumb worked by `mind`; says how many seconds it took. */
function run<P extends Play>(p: P, mind: (p: P, u: Thumb, t: number) => boolean): number {
  const u = blank();
  let t = 0;
  for (; !p.over && t < 240; t += DT) {
    const on = mind(p, u, t);
    u.hit = on && !u.down;
    u.up = !on && u.down;
    u.down = on;
    p.step(DT, u);
    p.heard.length = 0;
  }
  return t;
}
const angler = (p: Fishing, _: Thumb, t: number) => p.phase === "ready" ? true : p.phase === "aim" ? !p.fish.some((f) => Math.hypot(f.x - p.spot().x, f.y - p.spot().y) < 30) : p.phase === "bite" ? p.at > 0.25 : p.phase === "reel" ? p.band + p.speed * 0.18 < p.mark : (void t, false);
const archer = (p: Archery, u: Thumb) => {
  if (p.fly || p.rest > 0) return false;
  if (!p.drawn) { u.x = 180; u.y = 200; return true; }
  // Drag so that the aim, with the wind on it, sits on the gold; loose when the sway passes it.
  u.x += (-p.wind - p.aim.u) * 57.6 * 0.12;
  u.y += ((-p.wind - p.aim.u) * 28.8 + p.aim.v * 70.6) * 0.12;
  return !(p.held > 1.2 && Math.hypot(p.u + p.wind, p.v) < 0.18) && p.held < 4.5;
};
const helm = (p: Barge, u: Thumb) => {
  const next = p.things.filter((d) => d.x - p.gone > -1.05).sort((a, b) => a.x - b.x), near = next.filter((d) => d.x < (next[0]?.x ?? 0) + 1), prize = near.find((d) => d.kind === "crate");
  const clear = [0, -0.8, 0.8, -1.6, 1.6].filter((y) => near.every((d) => d.kind === "crate" || Math.abs(d.y - y) > 0.75)).sort((a, b) => Math.abs(a - p.y) - Math.abs(b - p.y));
  const y = prize?.y ?? clear[0] ?? 0;
  u.x = 104 - 32 * 1.3 * y; u.y = 164 + 16 * 1.3 * y;
  return true;
};
const thrower = (p: Snowballs, u: Thumb) => {
  // Stay down while a ball is coming or about to; otherwise stand, bring the ring over whoever is up, and let go.
  const danger = p.balls.some((b) => !b.mine && b.at > 0.2), i = p.kids.findIndex((k) => k.up && !k.hit && k.at > 0.25 && k.stay - k.at > 0.65);
  if (danger || (!p.up && i < 0)) return false;
  if (!p.up) { u.x = 180; u.y = 200; return true; }
  if (i < 0) return p.held < 1;
  const dx = SNOW_KIDS[i].x - p.aim.x, dy = SNOW_KIDS[i].y - KID_MID - p.aim.y;
  u.x += dx * 0.08; u.y += dy * 0.08;
  return !(p.held > 0.3 && Math.hypot(dx, dy) < 12);
};

/** Looks at the card for a moment, taps, and is a little off with the marker. */
const cook = (p: Cooking, u: Thumb, t: number) => {
  if (Math.floor(t * 60) % +(process.env.PACE ?? 48)) return p.phase === "stir" && p.at > 0.4 && Math.abs(p.needle - p.green) < p.wide * 0.4 && !u.down;
  if (p.phase !== "fill") return false;
  const at = TRAYS[p.trays.indexOf(p.wants[p.got])];
  u.x = at.x; u.y = at.y;
  return true;
};

/** Steers for the next gate or ramp, and round whatever stands in the way; sees about as far as the screen shows. */
const rider = (p: Sledging, u: Thumb) => {
  const ahead = p.things.filter((o) => o.y > p.gone && o.y < p.gone + 280), aim = ahead.find((o) => o.kind === "gate" || o.kind === "ramp"), near = ahead.find((o) => (o.kind === "tree" || o.kind === "rock") && o.y < p.gone + 80 && Math.abs(o.x - p.x) < 30);
  u.x = near && p.air <= 0 ? p.x + (p.x >= near.x ? 60 : -60) : (aim?.x ?? 180);
  return true;
};
const skater = (p: Skating, u: Thumb) => {
  // A thumb is not on the lamp at once: it follows a little behind.
  const n = p.lamps[p.lit];
  u.x += (n.x - u.x) * 0.07; u.y += (n.y - u.y) * 0.07;
  return true;
};

/** Pulls when below the next thing worth having, a moment ahead, and gives a rook room. */
const flyer = (p: Kite) => {
  const ahead = p.sky.filter((o) => !o.got && o.x - p.gone > KITE_X - 10 && o.x - p.gone < 330).sort((a, b) => a.x - b.x), aim = ahead.find((o) => o.kind !== "rook"), rook = ahead.find((o) => o.kind === "rook" && o.x - p.gone < 210 && Math.abs(o.y - p.y) < 48);
  const y = rook ? p.y + (p.y > rook.y ? 40 : -40) : (aim?.y ?? 190);
  return p.y + p.vy * 0.3 > Math.min(y, 300);
};
/** Taps a little early or late, and dives when the log is close. */
const swimmer = (p: Swimming, u: Thumb, t: number) => {
  const log = p.logs.find((l) => !l.done && l.m > p.way - 0.8 && l.m - p.way < 1.5);
  if (log) return true;
  if (u.down) return p.turn % 0.86 > 0.06 && p.turn % 0.86 < 0.2;
  return p.off() < 0.03 + 0.05 * Math.abs(Math.sin(t * 7));
};
const picker = (p: Apples, u: Thumb) => {
  const good = p.apples.filter((a) => a.kind !== "bad" && a.wait <= 0.4).sort((a, b) => b.y - a.y)[0], bad = p.apples.find((a) => a.kind === "bad" && a.y > 240 && Math.abs(a.x - p.x) < 44);
  u.x = p.load >= FULL || (p.at > 41 && p.load) ? CART_X + 10 : bad ? p.x + (p.x > bad.x ? 60 : -60) : (good?.x ?? 170);
  return true;
};
/** Keeps on the far side of the flock from where it should go. */
const shepherd = (p: Trial, u: Thumb) => {
  const out = p.sheep.filter((s) => !s.home), gate = Math.min(...out.map((s) => s.past)), mine = out.filter((s) => s.past === gate), mid = { x: mine.reduce((a, s) => a + s.x, 0) / mine.length, y: mine.reduce((a, s) => a + s.y, 0) / mine.length };
  if (!mine.length) return false;
  const g = p.gates[gate], to = g ? { x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 } : { x: p.pen.x + p.open.x * (Math.abs((mid.x - p.pen.x) * p.open.y + (mid.y - p.pen.y) * p.open.x) > 0.6 ? 2 : 0), y: p.pen.y + p.open.y * (Math.abs((mid.x - p.pen.x) * p.open.y + (mid.y - p.pen.y) * p.open.x) > 0.6 ? 2 : 0) };
  const far = mine.reduce((a, s) => (Math.hypot(s.x - to.x, s.y - to.y) > Math.hypot(a.x - to.x, a.y - to.y) ? s : a)), d = Math.hypot(far.x - to.x, far.y - to.y) || 1, back = 1.35;
  const v = toView({ x: far.x + ((far.x - to.x) / d) * back, y: far.y + ((far.y - to.y) / d) * back });
  u.x = v.x; u.y = v.y;
  return true;
};

describe("the hands-on games", () => {
  it("end in about a minute, and a steady hand earns a medal in each", () => {
    for (const [make, mind, id, longest] of [[(n: number) => new Fishing(n), angler, "fish", 75], [(n: number) => new Archery(n), archer, "shoot", 45], [(n: number) => new Barge(n), helm, "steer", 41], [(n: number) => new Snowballs(n), thrower, "snow", 46], [(n: number) => new Cooking(n), cook, "cook", 46], [(n: number) => new Sledging(n), rider, "sled", 45], [(n: number) => new Skating(n), skater, "skate", 46]] as const) {
      const scores: number[] = [];
      for (let seed = 1; seed <= 30; seed++) {
        const p = make(seed), t = run(p as never, mind as never);
        expect(p.over, `${id} ${seed} ends`).toBe(true);
        expect(t, `${id} ${seed}`).toBeLessThan(longest);
        expect(p.score).toBeLessThanOrEqual(PASTIMES[id].top);
        scores.push(p.score);
      }
      scores.sort((a, b) => a - b);
      if (process.env.SHOW) console.log(id, scores.join(" "));
      expect(medalOf(id, scores[15]), `${id} middle score ${scores[15]}`).toBeGreaterThanOrEqual(2);
      expect(medalOf(id, scores[29]), `${id} best score ${scores[29]}`).toBe(3);
    }
  });
  it("can be played well out of doors, in any season", () => {
    for (const [make, mind, id, longest] of [[(n: number) => new Kite(n), flyer, "kite", 60], [(n: number) => new Swimming(n), swimmer, "swim", 64], [(n: number) => new Apples(n), picker, "apples", 47], [(n: number) => new Trial(n), shepherd, "trial", 82]] as const) {
      const scores: number[] = [];
      for (let seed = 1; seed <= 30; seed++) {
        const p = make(seed), t = run(p as never, mind as never);
        expect(p.over, `${id} ${seed} ends`).toBe(true);
        expect(t, `${id} ${seed}`).toBeLessThan(longest);
        expect(p.score).toBeLessThanOrEqual(PASTIMES[id].top);
        scores.push(p.score);
      }
      scores.sort((a, b) => a - b);
      if (process.env.SHOW) console.log(id, scores.join(" "));
      expect(medalOf(id, scores[15]), `${id} middle score ${scores[15]}`).toBeGreaterThanOrEqual(2);
      expect(medalOf(id, scores[29]), `${id} best score ${scores[29]}`).toBe(3);
    }
    expect(RACE_M).toBeGreaterThan(40);
  });
  it("give nothing away to a thumb that does nothing or only holds on", () => {
    for (const id of ["fish", "shoot", "steer", "cook", "snow", "sled", "skate", "kite", "swim", "apples", "trial"] as const) for (const on of [false, true]) {
      let best = 0;
      for (let seed = 1; seed <= 10; seed++) { const p = startPlay(id, seed); run(p, () => on); best = Math.max(best, p.score); }
      expect(medalOf(id, best), `${id} ${on}`).toBeLessThan(3);
    }
  });
  it("lay out a hill that can be steered, and ice that can be skated", () => {
    let spills = 0, missed = 0, gates = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const p = new Sledging(seed);
      run(p, rider);
      expect(p.gone, `seed ${seed}`).toBeGreaterThanOrEqual(HILL);
      spills += p.spills; gates += p.things.filter((o) => o.kind === "gate").length; missed += p.things.filter((o) => o.done === "missed").length;
      const q = new Skating(seed);
      run(q, skater);
      expect(q.figures, `seed ${seed}`).toBeGreaterThan(2);
    }
    if (process.env.SHOW) console.log("sledge", spills / 200, missed / gates);
    expect(missed / gates).toBeLessThan(0.1);
    expect(RIDER_Y).toBeGreaterThan(60);
  });
  it("let you skate a figure either way round", () => {
    for (const way of [1, -1]) {
      const p = new Skating(3), u = blank(), ring = [...p.lamps];
      u.down = true;
      // Begins in the middle of the ring's lanterns, not at the one that is marked.
      for (let i = 0; i < ring.length; i++) { const to = ring[(3 + way * i + ring.length * 2) % ring.length]; for (let n = 0; n < 400 && Math.hypot(p.at.x - to.x, p.at.y - to.y) > 12 && !p.figures; n++) { u.x = to.x; u.y = to.y; p.step(DT, u); } }
      expect(p.figures, `${way}`).toBe(1);
    }
  });
  it("wait for winter when they need snow or ice", () => {
    const s = newGame(7, T0);
    s.buildings.push({ id: 900, type: "fishery", level: 1, x: 0, y: 0 });
    const said = new Set<string>();
    for (let h = 0; h < 12; h++) { const r = playPastime(s, "skate", 50, T0 + h * 3_600_000); said.add(r.ok ? "ok" : r.error); }
    expect([...said].sort()).toEqual(["Needs ice: come back in winter", "ok"]);
  });
  it("always leave the barge a way through", () => {
    for (let seed = 1; seed <= 300; seed++) { const p = new Barge(seed); run(p, helm); expect(p.hull, `seed ${seed}`).toBeGreaterThan(0); }
  });
});

describe("their prizes", () => {
  const town = (): GameState => { const s = newGame(7, T0); s.buildings.push({ id: 900, type: "fishery", level: 1, x: 0, y: 0 }); return s; };
  const ok = (r: ReturnType<typeof playPastime>) => { if (!r.ok) throw new Error(r.error); return r.state; };
  it("grow with the score up to a gold, three times a day, and come again tomorrow", () => {
    expect(pastimePrize("fish", 0, { townhallLevel: 5 })).toEqual({});
    expect(pastimePrize("fish", 105, { townhallLevel: 5 })).toEqual(pastimePrize("fish", 55, { townhallLevel: 5 }));
    let s = town();
    const coins = s.resources.coins;
    for (let i = 0; i < PLAYS_A_DAY; i++) s = ok(playPastime(s, "fish", 55, T0 + i * 1000));
    expect(s.resources.coins).toBeGreaterThanOrEqual(coins + 3 * 30);
    expect(s.reputation).toBe(5);
    expect(playPastime(s, "fish", 55, T0 + 9000)).toEqual({ ok: false, error: "No more prizes today" });
    s = ok(playPastime(s, "fish", 20, T0 + 86_400_000));
    expect(bestOf(s, "fish")).toBe(55);
  });
  it("need the building, and the server takes no silly scores", () => {
    expect(playPastime(town(), "shoot", 50, T0)).toEqual({ ok: false, error: "Needs an archery range" });
    expect(playPastime(town(), "fish", -1, T0).ok).toBe(false);
    const r = runCommand(town(), "playPastime", ["fish", 999_999], T0);
    expect(r.ok && bestOf(r.state, "fish")).toBe(105);
    expect(runCommand(town(), "playPastime", ["dice", 5], T0)).toEqual({ ok: false, error: "Bad arguments" });
  });
});
