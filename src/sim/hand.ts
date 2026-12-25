// A sensible player for the scenarios: it looks in once a minute, keeps ahead
// of the food, houses people, and meets the trouble it was told about. The
// tests use it to show that every star can be earned.

import {
  BUILDINGS, MAP_SIZE, SCENARIOS, advance, analyze, assignWorkers, buildersOf, callMilitia, canAfford, checkPlacement, defenceOf, floodRisk, gap, isHome, jobsAt, layLane, levelScale, netRates, place, scenarioOf, seasonAt,
  suggestSpot, upgrade, upgradeBlocker, upgradeCost, type Building, type BuildingType, type GameState, type Result,
} from "@/game";

const MIN = 60_000;
const count = (s: GameState, t: BuildingType) => s.buildings.filter((b) => b.type === t).length;

export function playScenario(start: GameState, every = 1): GameState {
  let s = start;
  const t0 = s.time, id = scenarioOf(s)!.id;
  const go = (r: Result) => { if (r.ok) s = r.state; return r.ok; };
  for (let m = every; !scenarioOf(s)!.over && m <= SCENARIOS[id].minutes + 1; m += every) {
    const now = t0 + m * MIN, free = () => analyze(s).buildersBusy < buildersOf(s);
    s = advance(s, now);
    const put = (t: BuildingType) => {
      if (!canAfford(s.resources, upgradeCost(t, 1)) || !free()) return false;
      const p = suggestSpot(s, t);
      if (!p || !go(place(s, t, p.x, p.y, now))) return false;
      if (!p.road) go(layLane(s, s.buildings.at(-1)!.id, now));
      return true;
    };
    const raise = (t: BuildingType) => {
      const b = s.buildings.filter((x) => x.type === t && !upgradeBlocker(s, x.id)).sort((p, q) => p.level - q.level)[0];
      return !!b && go(upgrade(s, b.id, now));
    };
    /** A levee where it shelters the most of what stands by the water. */
    const levee = () => {
      const wet = s.buildings.filter((b) => floodRisk(s, b));
      if (!wet.length || !canAfford(s.resources, BUILDINGS.levee.cost)) return false;
      let best: { x: number; y: number; n: number } | null = null;
      for (let y = 0; y < MAP_SIZE; y++) for (let x = 0; x < MAP_SIZE; x++) {
        const n = wet.filter((b) => gap({ id: 0, type: "levee", level: 1, x, y } as Building, b) < BUILDINGS.levee.holds!).length;
        if (n > (best?.n ?? 0) && !checkPlacement(s, "levee", x, y)) best = { x, y, n };
      }
      return !!best && free() && go(place(s, "levee", best.x, best.y, now));
    };
    // Hands: towers and food first.
    const first: BuildingType[] = id === "siege" ? ["watchtower", "farm", "bakery", "fishery"] : ["fishery", "lodge", "farm", "bakery", "woodcutter"];
    for (const b of [...s.buildings].filter((x) => x.level >= 1 && BUILDINGS[x.type].workers).sort((p, q) => (first.indexOf(p.type) + 99) % 99 - (first.indexOf(q.type) + 99) % 99)) {
      const idle = analyze(s).idle, want = jobsAt(b.type, b.level) - (b.workers ?? 0);
      if (want > 0 && idle > 0) go(assignWorkers(s, b.id, (b.workers ?? 0) + Math.min(want, idle), now));
    }
    if (s.raid && !s.raid.militia && s.raid.at - now <= (every + 1) * MIN && defenceOf(s) < s.raid.strength) go(callMilitia(s, now));
    for (let k = 0; k < 6 && free(); k++) {
      const a = analyze(s), r = netRates(s, a), th = a.townhallLevel, food = s.resources.bread + s.resources.fish, coming = s.buildings.filter((b) => b.construction).length;
      const hours = (SCENARIOS[id].minutes - m) / 60, short = r.bread + r.fish < 0 && food + (r.bread + r.fish) * hours < 60 + a.residents;
      if (id === "drowned" && levee()) continue;
      const winterWood = id === "hunger" && seasonAt(s, now).season !== "spring" ? 150 : 0;
      if (id === "siege") {
        const tower = (level: number) => 20 * levelScale(level), next = s.raid?.strength ?? 0;
        const later = next + 60 - a.residents / 4, have = s.buildings.filter((b) => b.type === "watchtower").reduce((n, b) => n + tower(b.construction?.toLevel ?? b.level), 0);
        if (have < later && a.idle >= 2 && put("watchtower")) continue;
        if (have < later && a.idle >= 1 && raise("watchtower")) continue;
        if (count(s, "quarry") < 3 && a.idle >= 3 && put("quarry")) continue;
        if (count(s, "farm") < 3 && a.idle >= 3 && (put("farm") || put("bakery"))) continue;
        if (have < later && a.idle < 2 && put("house")) continue;
      }
      if (short && (th >= 2 && count(s, "lodge") < 1 + Math.floor(a.residents / 40) && put("lodge") || put("fishery") || put("farm") && put("bakery"))) continue;
      if (count(s, "woodcutter") < 1 + Math.floor(a.residents / 30) && put("woodcutter")) continue;
      if (th < 3 && a.residents > 40 && raise("townhall")) continue;
      if (coming < 2 && s.resources.wood > winterWood + 40 && (put("house") || raise("house"))) continue;
      if (s.resources.wood > winterWood && s.buildings.some((b) => isHome(b.type)) && raise("house")) continue;
      break;
    }
  }
  return advance(s, t0 + SCENARIOS[id].minutes * MIN);
}
