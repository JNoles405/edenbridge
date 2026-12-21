import { describe, expect, it } from "vitest";
import { CONVOY_MAX, CONVOY_MAX_H, CONVOY_MIN_H, CONVOYS_PER_DAY, convoyHours, convoyPositions, guildHalls, newGame, worldSpot } from "../game";
import { memoryStore } from "./cities";
import { memorySocialStore, socialAction, updateProfile } from "./social";

const T0 = Date.UTC(2026, 0, 5, 12);
const H = 3_600_000;

async function world(n: number) {
  const store = memorySocialStore(), cities = memoryStore();
  for (let i = 1; i <= n; i++) {
    const s = newGame(i, T0);
    await cities.put(`u${i}`, s, 0, T0);
    await updateProfile(store, `u${i}`, s, `Town ${i}`, T0 + i);
  }
  return { act: (owner: string, body: Record<string, unknown>, now = T0 + 1000) => socialAction(store, cities, owner, body, now) };
}

describe("player caravans", () => {
  it("travel for the road's length, arrive once, and show on the road meanwhile", async () => {
    const { act } = await world(2);
    const hours = convoyHours("u1", "u2");
    expect(hours).toBeGreaterThanOrEqual(CONVOY_MIN_H);
    expect(hours).toBeLessThanOrEqual(CONVOY_MAX_H);
    const sent = await act("u1", { action: "convoy", owner: "u2", good: "planks", amount: 400 });
    expect(sent).toMatchObject({ ok: true, hours });

    const mid = T0 + 1000 + (hours * H) / 2;
    const road = await act("u2", { action: "convoys" }, mid);
    expect(road.ok && (road.road as unknown[]).length).toBe(1);
    expect(road.ok && (road.mine as { senderName: string }[])[0].senderName).toBe("Town 1");
    expect(await act("u2", { action: "claimConvoys" }, mid)).toMatchObject({ ok: true, convoys: [] });

    const after = T0 + 1000 + hours * H + 1;
    expect(await act("u2", { action: "claimConvoys" }, after)).toMatchObject({ ok: true, convoys: [{ sender: "u1", senderName: "Town 1", good: "planks", amount: 400 }] });
    expect(await act("u2", { action: "claimConvoys" }, after)).toMatchObject({ ok: true, convoys: [] });
    const later = await act("u2", { action: "convoys" }, after);
    expect(later.ok && (later.road as unknown[]).length).toBe(0);
  });

  it(`refuses bad loads, yourself, unknown towns, and more than ${CONVOYS_PER_DAY} a day`, async () => {
    const { act } = await world(2);
    expect(await act("u1", { action: "convoy", owner: "u1", good: "wood", amount: 10 })).toMatchObject({ ok: false });
    expect(await act("u1", { action: "convoy", owner: "nobody", good: "wood", amount: 10 })).toEqual({ ok: false, error: "No such town" });
    expect(await act("u1", { action: "convoy", owner: "u2", good: "coins", amount: 10 })).toEqual({ ok: false, error: "Unknown goods" });
    expect(await act("u1", { action: "convoy", owner: "u2", good: "wood", amount: CONVOY_MAX + 1 })).toMatchObject({ ok: false });
    expect(await act("u1", { action: "convoy", owner: "u2", good: "wood", amount: 1.5 })).toMatchObject({ ok: false });
    for (let k = 0; k < CONVOYS_PER_DAY; k++) expect((await act("u1", { action: "convoy", owner: "u2", good: "wood", amount: 10 })).ok).toBe(true);
    expect(await act("u1", { action: "convoy", owner: "u2", good: "wood", amount: 10 })).toMatchObject({ ok: false });
    expect((await act("u1", { action: "convoy", owner: "u2", good: "wood", amount: 10 }, T0 + 24 * H)).ok).toBe(true);
  });

  it("moves along the straight road between the two towns", () => {
    const c = { id: 1, sender: "u1", recipient: "u2", sentAt: 0, arriveAt: 100, good: "wood" as const };
    const [ax, ay] = worldSpot("u1"), [bx, by] = worldSpot("u2");
    const [p] = convoyPositions([c], 25);
    expect(p.x).toBeCloseTo(ax + (bx - ax) / 4);
    expect(p.y).toBeCloseTo(ay + (by - ay) / 4);
    expect(convoyPositions([c], 100)).toEqual([]);
    expect(convoyPositions([c], -1)).toEqual([]);
  });
});

describe("guild halls", () => {
  it("one per guild with members, near the middle of its towns", () => {
    const towns = [{ owner: "a", guildId: 1 }, { owner: "b", guildId: 1 }, { owner: "c", guildId: 2 }, { owner: "d", guildId: null }];
    const halls = guildHalls(towns, [{ id: 1, name: "Millers", tag: "MIL", level: 2 }, { id: 2, name: "Smiths", tag: "SMI" }, { id: 3, name: "Empty", tag: "EMP" }]);
    expect(halls.map((h) => h.name)).toEqual(["[MIL] Millers", "[SMI] Smiths"]);
    expect(halls[0].kind).toBe("hall");
    expect(halls[0].note).toMatch(/level 2 · 2 members/);
    const [ax, ay] = worldSpot("a"), [bx, by] = worldSpot("b");
    expect(Math.hypot(halls[0].x - (ax + bx) / 2, halls[0].y - (ay + by) / 2)).toBeLessThan(60);
  });
});
