import { describe, expect, it } from "vitest";
import { BUILDINGS, newGame, place, type GameState } from "../game";
import { MAX_SAVE_BYTES, memoryStore, readSaveFile, saveCity, sqlStore, uploadProblem, type Sql } from "./cities";
import { COMMANDS, runCommand } from "./commands";
import { onSignIn } from "./sync";

const SEED = 12345;
const T0 = Date.UTC(2026, 0, 1);
const save = (s: GameState) => JSON.stringify(s);

describe("cloud saves", () => {
  it("accept a real save and refuse broken or impossible ones", () => {
    const s = newGame(SEED, T0);
    expect(uploadProblem(save(s), T0)).toBeNull();
    expect(uploadProblem("{not json", T0)).toBe("Save is not valid JSON");
    expect(uploadProblem(save({ ...s, version: 2 } as unknown as GameState), T0)).toBe("Unknown save version");
    expect(uploadProblem(save({ ...s, time: T0 + 60 * 60_000 }), T0)).toBe("Save is from the future");
    expect(uploadProblem(save({ ...s, resources: { ...s.resources, coins: -5 } }), T0)).toBe("Save has a bad amount of coins");
    expect(uploadProblem(save({ ...s, buildings: [{ ...s.buildings[0], type: "castle" as never }] }), T0)).toBe("Save has an unknown building");
    expect(uploadProblem("x".repeat(MAX_SAVE_BYTES + 1), T0)).toBe("Save is too large");
  });

  it("number each save, and refuse one based on an old version", async () => {
    const store = memoryStore();
    const s = newGame(SEED, T0);
    expect(await saveCity(store, "u1", { state: save(s), baseVersion: 0 }, T0)).toEqual({ ok: true, version: 1 });
    expect(await saveCity(store, "u1", { state: save(s), baseVersion: 1 }, T0 + 1000)).toEqual({ ok: true, version: 2 });
    // A second device that still thinks it is at version 1 loses, and is told what is there now.
    const stale = await saveCity(store, "u1", { state: save(s), baseVersion: 1 }, T0 + 2000);
    expect(stale.ok).toBe(false);
    if (!stale.ok) {
      expect(stale.error).toBe("Saved from another device since");
      expect(stale.conflict?.version).toBe(2);
    }
    // Uploading a first city twice is refused too.
    expect((await saveCity(store, "u1", { state: save(s), baseVersion: 0 }, T0)).ok).toBe(false);
    // Accounts are separate.
    expect(await saveCity(store, "u2", { state: save(s), baseVersion: 0 }, T0)).toEqual({ ok: true, version: 1 });
    expect((await store.get("u1"))?.version).toBe(2);
    expect(await store.get("nobody")).toBeNull();
  });

  it("the Postgres store sends an insert for a first save and a guarded update after", async () => {
    const calls: string[] = [];
    let answer: Record<string, unknown>[] = [{ version: 1 }];
    const sql: Sql = async (strings) => {
      calls.push(strings.join("?").replace(/\s+/g, " ").trim());
      return answer;
    };
    const store = sqlStore(sql);
    const s = newGame(SEED, T0);
    expect(await store.put("u1", s, 0, T0)).toEqual({ ok: true, version: 1 });
    expect(calls[0]).toMatch(/^insert into cities .* on conflict \(owner_id\) do nothing returning version$/);
    answer = [{ version: 2 }];
    expect(await store.put("u1", s, 1, T0)).toEqual({ ok: true, version: 2 });
    expect(calls[1]).toMatch(/where owner_id = \? and version = \? returning version$/);
    // No row back means somebody else saved first: it reads what is there.
    answer = [];
    expect(await store.put("u1", s, 1, T0)).toEqual({ ok: false, conflict: null });
    expect(calls[3]).toMatch(/^select state, version, updated_at from cities where owner_id = \?$/);
  });
});

describe("commands sent over the network", () => {
  it("run the same rules as the browser", () => {
    const s = { ...newGame(SEED, T0), resources: { ...newGame(SEED, T0).resources, coins: 5000, wood: 5000 } };
    const local = place(s, "house", 30, 22, T0);
    expect(runCommand(s, "place", ["house", 30, 22], T0)).toEqual(local);
  });

  it("refuse unknown commands and bad arguments without throwing", () => {
    const s = newGame(SEED, T0);
    expect(runCommand(s, "giveMeCoins", [], T0)).toEqual({ ok: false, error: "Unknown command" });
    expect(runCommand(s, "toString", [], T0)).toEqual({ ok: false, error: "Unknown command" });
    expect(runCommand(s, 42, [], T0)).toEqual({ ok: false, error: "Unknown command" });
    expect(runCommand(s, "place", ["castle", 1, 1], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(s, "place", ["house", 1.5, 1], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(s, "place", ["house", 1], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(s, "place", "house,1,1", T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(s, "startResearch", ["__proto__"], T0)).toEqual({ ok: false, error: "Bad arguments" });
    expect(runCommand(s, "upgrade", [1e9], T0)).toEqual({ ok: false, error: "Bad arguments" });
  });

  it("cover every building a player can place", () => {
    expect(Object.keys(COMMANDS)).toContain("place");
    for (const t of Object.keys(BUILDINGS)) expect(runCommand(newGame(SEED, T0), "place", [t, 0, 0], T0)).not.toEqual({ ok: false, error: "Bad arguments" });
  });
});

describe("signing in on a device", () => {
  const s = newGame(SEED, T0);
  const remote = { state: s, version: 3, updatedAt: T0 };
  it("uploads a first city, starts fresh with nothing, and loads the cloud on an empty device", () => {
    expect(onSignIn("u1", s, null, null)).toEqual({ kind: "upload" });
    expect(onSignIn("u1", null, null, null)).toEqual({ kind: "new" });
    expect(onSignIn("u1", null, null, remote)).toEqual({ kind: "take-remote" });
  });
  it("keeps this device's city only if it holds the latest version", () => {
    expect(onSignIn("u1", s, { owner: "u1", version: 3 }, remote)).toEqual({ kind: "keep-local" });
    expect(onSignIn("u1", s, { owner: "u1", version: 2 }, remote)).toEqual({ kind: "take-remote" });
  });
  it("asks when this device has a city that was never synced, and never mixes accounts", () => {
    expect(onSignIn("u1", s, null, remote)).toEqual({ kind: "ask" });
    expect(onSignIn("u1", s, { owner: "u2", version: 9 }, remote)).toEqual({ kind: "take-remote" });
  });
});

describe("save files", () => {
  it("load a downloaded save, caught up to now, and refuse a broken one", () => {
    const s = newGame(SEED, T0);
    const r = readSaveFile(JSON.stringify(s), T0 + 3_600_000);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.state.buildings).toEqual(s.buildings);
      expect(r.state.time).toBe(T0 + 3_600_000);
    }
    expect(readSaveFile("not a save", T0)).toEqual({ ok: false, error: "Save is not valid JSON" });
  });
});
