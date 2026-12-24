import { describe, expect, it } from "vitest";
import { analyze, BUILDINGS, generateTerrain, MAP_SIZE, newGame, type Building, type BuildingType } from "@/game";
import { beastAt, herd } from "./herd";

function farmTown(seed: number) {
  const s = newGame(seed, 0), terrain = generateTerrain(seed);
  let id = 9000;
  const taken = new Set<number>();
  for (const b of s.buildings) for (let y = 0; y < BUILDINGS[b.type].size; y++) for (let x = 0; x < BUILDINGS[b.type].size; x++) taken.add((b.y + y) * MAP_SIZE + b.x + x);
  const extra: Building[] = [], put = (type: BuildingType, x: number, y: number) => {
    const n = BUILDINGS[type].size;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (y + j) * MAP_SIZE + x + i; if (x + i >= MAP_SIZE || y + j >= MAP_SIZE || taken.has(k) || terrain[k] !== "grass") return false; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) taken.add((y + j) * MAP_SIZE + x + i);
    extra.push({ id: id++, type, level: 1, x, y } as Building);
    return true;
  };
  // Farms close together, with a house here and there to get in the way.
  const kinds: BuildingType[] = ["farm", "sheepfarm", "stables", "farm"];
  let k = 0;
  for (let y = 1; y < MAP_SIZE - 4; y += 4) for (let x = 1; x < MAP_SIZE - 4 && extra.length < 40; x += 4) if (put(kinds[k % 4], x, y) && k++ % 2) put("house", x + 3, y + 1);
  const state = { ...s, buildings: [...s.buildings, ...extra] };
  return { state, terrain, a: analyze(state, terrain) };
}

describe("grazing animals", () => {
  it("never stand in a building, in water, in trees or in each other", () => {
    for (const seed of [3, 7, 21]) {
      const { state, terrain, a } = farmTown(seed), all = herd(state, a, terrain);
      expect(all.length).toBeGreaterThan(15);
      const tiles = all.flatMap((b) => b.run.map(([x, y]) => y * MAP_SIZE + x));
      expect(new Set(tiles).size).toBe(tiles.length);
      for (const b of all) for (let t = 0; t < 400; t += 0.7) {
        const p = beastAt(b, t), i = Math.floor(p.y) * MAP_SIZE + Math.floor(p.x);
        if (a.occupancy[i] || terrain[i] !== "grass") throw new Error(`${b.kind} at ${p.x},${p.y}`);
      }
    }
  });

  it("walk with moving legs the way they face, and never jump", () => {
    const { state, terrain, a } = farmTown(7);
    let walked = 0;
    for (const b of herd(state, a, terrain)) {
      const step = 0.05, poses = new Set<string>();
      let last = beastAt(b, 0);
      for (let t = step; t < 400; t += step) {
        const p = beastAt(b, t), dx = p.x - last.x, dy = p.y - last.y, d = Math.hypot(dx, dy);
        // Plain checks: an expect() each time would take longer than the test may.
        if (d > 0.3 * step + 1e-6) throw new Error(`${b.kind} jumped ${d} at ${t}`);
        if (Math.abs(p.dx) + Math.abs(p.dy) !== 1) throw new Error(`${b.kind} faces nowhere at ${t}`);
        if (d > 1e-9 && last.dx === p.dx && last.dy === p.dy) {
          if ((dx * p.dx + dy * p.dy) / d < 0.999 || p.pose === "s") throw new Error(`${b.kind} slides at ${t}`);
          poses.add(p.pose);
          walked++;
        }
        last = p;
      }
      if (b.run.length > 1) expect([...poses].sort()).toEqual(["a", "b", "u"]);
    }
    expect(walked).toBeGreaterThan(1000);
  });
});
