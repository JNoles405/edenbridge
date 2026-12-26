import { describe, expect, it } from "vitest";
import { GIVER_REPUTATION, GUILD_WONDERS, GUILD_WONDER_IDS, RAISE_HOURS, WONDER_STAGES, analyze, guildHalls, guildWonderMood, moodFactors, newGame, outputMult, payMult, wonderDone, wonderNeeds, wonderStands, wonderThanks, type GuildWonder } from "../game";
import { memoryStore } from "./cities";
import { memorySocialStore, socialAction, updateProfile } from "./social";

const T0 = Date.UTC(2026, 0, 5), H = 3_600_000;

describe("guild wonders", () => {
  it("a whole guild raises one, stage by stage, and each giver is thanked once", async () => {
    const store = memorySocialStore(), cities = memoryStore();
    const act = async (o: string, b: Record<string, unknown>, now: number) => (await socialAction(store, cities, o, b, now)) as Record<string, unknown> & { ok: boolean };
    for (const o of ["ann", "bea", "cy"]) await updateProfile(store, o, newGame(1, T0), `Town ${o}`, T0);
    expect((await act("ann", { action: "beginWonder", kind: "oak" }, T0)).ok).toBe(false);
    await act("ann", { action: "createGuild", name: "Oakmen", tag: "OAK" }, T0);
    await act("bea", { action: "joinGuild", id: 1 }, T0);
    expect((await act("ann", { action: "beginWonder", kind: "tower" }, T0)).ok).toBe(false);
    expect((await act("ann", { action: "beginWonder", kind: "oak" }, T0)).ok).toBe(true);
    expect((await act("bea", { action: "beginWonder", kind: "forge" }, T0)).ok).toBe(false);
    let t = T0;
    for (let stage = 0; stage < WONDER_STAGES; stage++) {
      const w = ((await act("ann", { action: "wonders" }, t)).wonders as GuildWonder[])[0];
      expect(w.stage).toBe(stage);
      expect(wonderStands(w, t)).toBe(stage);
      const needs = wonderNeeds(w);
      expect((await act("ann", { action: "giveWonder", good: "books", amount: 5 }, t)).ok).toBe(false);
      for (const [i, [good, n]] of needs.entries()) {
        const half = Math.floor(n / 2);
        expect((await act("ann", { action: "giveWonder", good, amount: half }, t)).took).toBe(half);
        // More than it lacks: only the lack is taken.
        const r = await act("bea", { action: "giveWonder", good, amount: 100_000 }, t);
        expect(r.took).toBe(n - half);
        expect(r.closed).toBe(i === needs.length - 1);
      }
      // The masons are at work: nothing more goes in until they are done.
      expect((await act("ann", { action: "giveWonder", good: needs[0][0], amount: 5 }, t + H)).ok).toBe(false);
      t += RAISE_HOURS[stage] * H;
    }
    expect((await act("bea", { action: "myGuild" }, t - 1)).guild).toMatchObject({ wonders: [] });
    expect((await act("bea", { action: "myGuild" }, t)).guild).toMatchObject({ wonders: ["oak"] });
    expect((await act("bea", { action: "waiting" }, t)).parcels).toBe(1);
    expect((await act("bea", { action: "claimWonders" }, t)).thanks).toHaveLength(1);
    expect((await act("bea", { action: "claimWonders" }, t)).thanks).toHaveLength(0);
    expect((await act("cy", { action: "claimWonders" }, t)).thanks).toHaveLength(0);
    // On the map, beside the hall.
    const g = await act("cy", { action: "guilds" }, t);
    const places = guildHalls([{ owner: "ann", guildId: 1 }], g.guilds as { id: number; name: string; tag: string }[], g.wonders as (GuildWonder & { guildId: number })[], t);
    expect(places.map((p) => p.kind)).toEqual(["hall", "gwonder"]);
    expect(places[1].id).toBe("oak_4");
    expect((await act("ann", { action: "beginWonder", kind: "forge" }, t)).ok).toBe(true);
  });

  it("a finished wonder helps the town while it is in the guild", () => {
    const s = newGame(1, T0), g = { ...s, guild: { id: 1, name: "x", tag: "X", members: 2, wonders: [...GUILD_WONDER_IDS] } };
    expect(payMult(g) / payMult(s)).toBeCloseTo(1.08);
    expect(guildWonderMood(g)).toBe(5);
    const a = analyze(g);
    expect(moodFactors(g, a, 1, T0).some((f) => /Lantern Oak/.test(f.label))).toBe(true);
    const b = { id: 99, type: "woodcutter" as const, level: 1, x: 0, y: 0 };
    expect(outputMult(g, b as never) / outputMult(s, b as never)).toBeCloseTo(1.05);
    const r = wonderThanks(s, [{ kind: "oak", value: 1000 }], T0);
    expect(r.ok && r.state.reputation).toBe(GIVER_REPUTATION);
    expect(wonderDone({ stage: WONDER_STAGES, readyAt: T0 + 1 }, T0)).toBe(false);
    for (const k of GUILD_WONDER_IDS) expect(GUILD_WONDERS[k].stages.every((x) => x.needs.length === 3)).toBe(true);
  });
});
