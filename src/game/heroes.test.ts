import { describe, expect, it } from "vitest";
import {
  BUILDINGS, DAY, HERO_DEFENCE, HERO_ORDER, MARKETS, OFFER_MS, advance, analyze, buildSeconds, buildTime, defenceOf, heroCost, heroMult, heroOffers, heroRooms,
  hireHero, marketPrice, newGame, outputMult, sendCaravan, startResearch, type Building, type GameState, type HeroId,
} from "./index";

const T0 = 1_000_000_000_000;
function town(level = 1, extra: Partial<GameState> = {}): GameState {
  const s = newGame(7, T0);
  let id = 500;
  for (let k = 26; k < 46; k++) s.buildings.push({ id: id++, type: "road", level: 1, x: k, y: 26 });
  s.buildings[0].level = 10;
  const put = (type: Building["type"], lv: number, x: number, y: number) => s.buildings.push({ id: id++, type, level: lv, x, y, ...(BUILDINGS[type].workers ? { workers: 4 } : {}) });
  put("house", 10, 26, 24);
  put("tavern", level, 26, 27);
  put("woodcutter", 1, 28, 27);
  put("tradepost", 1, 30, 27);
  Object.assign(s.resources, { coins: 100_000, bread: 2000, fish: 2000, ale: 500, wood: 2000, stone: 2000, planks: 2000 });
  return { ...s, ...extra };
}
/** The first moment this hero is in the tavern. */
const when = (s: GameState, id: HeroId) => { let t = T0; while (!heroOffers(s, t).heroes.includes(id)) t += OFFER_MS; return t; };
const ok = (r: ReturnType<typeof hireHero>) => { if (!r.ok) throw new Error(r.error); return r.state; };

describe("the tavern's heroes", () => {
  it("offers two different heroes, and every hero sooner or later", () => {
    const s = town(), seen = new Set<HeroId>();
    for (let k = 0; k < 60; k++) {
      const o = heroOffers(s, T0 + k * OFFER_MS);
      expect(new Set(o.heroes).size).toBe(2);
      expect(o.until).toBe(T0 + (k + 1) * OFFER_MS);
      o.heroes.forEach((h) => seen.add(h));
    }
    expect(seen.size).toBe(HERO_ORDER.length);
  });

  it("hires for a day, then the hero moves on, away or not", () => {
    const s = town(), [id] = heroOffers(s, T0).heroes;
    const h = ok(hireHero(s, id, 1, T0));
    expect(h.resources.coins).toBe(100_000 - heroCost(id, 1, 10).coins!);
    expect(h.heroes).toEqual([{ id, until: T0 + DAY }]);
    expect(advance(h, T0 + DAY - 1).heroes).toHaveLength(1);
    expect(advance(h, T0 + DAY + 1).heroes).toHaveLength(0);
    expect(hireHero(h, id, 1, T0).ok).toBe(false);
    expect(heroCost(id, 3, 10).coins!).toBeLessThan(3 * heroCost(id, 1, 10).coins!);
    expect(hireHero(s, id, 2, T0).ok).toBe(false);
  });

  it("needs a working tavern, with room", () => {
    expect([1, 3, 4, 8].map((l) => { const s = town(l); return heroRooms(s, analyze(s)); })).toEqual([1, 1, 2, 3]);
    const none = town();
    none.buildings = none.buildings.filter((b) => b.type !== "tavern");
    expect(hireHero(none, heroOffers(none, T0).heroes[0], 1, T0).ok).toBe(false);
    const s = town(1), [x, y] = heroOffers(s, T0).heroes;
    expect(hireHero(ok(hireHero(s, x, 1, T0)), y, 1, T0).ok).toBe(false);
    const big = town(4);
    expect(hireHero(ok(hireHero(big, x, 1, T0)), y, 1, T0).ok).toBe(true);
    const away = HERO_ORDER.find((h) => !heroOffers(s, T0).heroes.includes(h))!;
    expect(hireHero(s, away, 1, T0).ok).toBe(false);
  });

  it("each skill does what it says", () => {
    const with_ = (id: HeroId) => { const s = town(), t = when(s, id), at = advance(s, t); at.resources.coins = 100_000; return { s: { ...at }, h: ok(hireHero(at, id, 3, t)), t }; };
    const k = with_("knight");
    expect(defenceOf(k.h) - defenceOf(k.s)).toBe(HERO_DEFENCE);
    const r = with_("ranger"), wood = r.h.buildings.find((b) => b.type === "woodcutter")!;
    expect(outputMult(r.h, wood, r.t) / outputMult(r.s, wood, r.t)).toBeCloseTo(1.25);
    const visitor = { kind: "wolves" as const, arrivedAt: r.t, leavesAt: r.t + 1e6 };
    expect(outputMult({ ...r.h, visitor }, wood, r.t)).toBeCloseTo(outputMult({ ...r.h, visitor: undefined }, wood, r.t));
    const b = with_("barbarian");
    expect(heroMult(b.h, "quarry", b.t)).toBe(1.25);
    expect(heroMult(b.h, "bakery", b.t)).toBe(1);
    expect(buildTime(b.h, "townhall", 5)).toBe(Math.round(buildSeconds("townhall", 5) * 0.8));
    const m = with_("mage"), span = (s: GameState) => { const x = startResearch({ ...s, research: { done: [] } }, "crop_rotation", m.t); if (!x.ok) throw new Error(x.error); const c = x.state.research!.current!; return c.endsAt - c.startedAt; };
    expect(span(m.h) / span(m.s)).toBeCloseTo(0.75);
    const q = with_("rogue");
    expect(marketPrice(q.h, MARKETS[0], "wood", q.t) / marketPrice(q.s, MARKETS[0], "wood", q.t)).toBeCloseTo(1.1);
    const sent = sendCaravan(q.h, 2, "bread", 50, false, q.t);
    if (!sent.ok) throw new Error(sent.error);
    expect(sent.state.caravans![0].guarded).toBe(true);
  });
});
