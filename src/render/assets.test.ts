import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BUILDINGS, type BuildingType } from "@/game";
import { loadImage, loadJson, retryWait } from "./assets";
import { spriteKey } from "./buildings";
import { WING_SPRITES } from "./wings";
import { HERD_SPRITES } from "./herd";
import { AGE_SPRITES } from "./ages";
import { WORLD_SPRITES } from "./worldart";

const manifest = JSON.parse(readFileSync("public/sprites/manifest.json", "utf8")) as { sprites: Record<string, { v?: string; snow?: string }> };

describe("loading art", () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it("tries a failed picture again until it arrives", () => {
    let tries = 0;
    vi.stubGlobal("Image", class {
      onload = () => {};
      onerror = () => {};
      set src(_: string) { if (++tries < 4) this.onerror(); else this.onload(); }
    });
    const done = vi.fn();
    loadImage("/x.png", done);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(retryWait(1) + retryWait(2) + retryWait(3));
    expect(tries).toBe(4);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("tries a failed list again, after an error page or a dropped connection", async () => {
    const answers = [() => Promise.reject(new Error("offline")), () => Promise.resolve({ ok: false, status: 503 }), () => Promise.resolve({ ok: true, json: async () => ({ a: 1 }) })];
    vi.stubGlobal("fetch", vi.fn(() => answers.shift()!()));
    const done = vi.fn();
    loadJson("/x.json", done);
    await vi.advanceTimersByTimeAsync(retryWait(1) + retryWait(2) + 10);
    expect(done).toHaveBeenCalledWith({ a: 1 });
  });
});

describe("baked sprites", () => {
  it("has every sprite the game asks for by name", () => {
    const wanted = new Set<string>();
    for (const k of ["pier", "rod", "float", "butt", "shaft", "rock_1", "rock_2", "rock_3", "log", "crate"]) wanted.add(`game_${k}`); // the hands-on games (pastimes.ts)
    wanted.add("khall"); // the shared island's landing hall (isle.ts)
    for (const tier of [1, 2, 3]) wanted.add(`vhall_${tier}`); // the settlement's meeting house (holding.ts)
    for (const type of Object.keys(BUILDINGS) as BuildingType[]) for (let id = 0; id < 20; id++) for (const level of [1, 2, 3, 4, 5, 8]) { const k = spriteKey({ id, type, level }); if (k) wanted.add(k); }
    for (const file of ["buildings", "effects", "carts", "life", "renderer"]) {
      const code = readFileSync(`src/render/${file}.ts`, "utf8");
      for (const m of code.matchAll(/drawSprite(?:At)?\(ctx, (?:[^"`,]+ \? )?"([a-z_0-9]+)"(?: : "([a-z_0-9]+)")?/g)) for (const k of [m[1], m[2]]) if (k) wanted.add(k);
    }
    const range = (p: string, n: number, from = 0) => { for (let i = from; i < n + from; i++) wanted.add(p + i); };
    range("sails_", 16); range("sawbench_", 3); range("paperline_", 3); range("scaffold_", 3, 1); range("barn_", 2, 2); range("shed_", 2, 2);
    for (const c of ["blue", "purple", "gold"]) range(`pennant_${c}_`, 6);
    for (const d of ["xp", "xn", "yp", "yn"]) wanted.add(`cart_${d}`);
    for (const l of ["logs", "stone", "sacks", "barrels", "crates"]) wanted.add(`load_${l}`);
    for (const k of [...WORLD_SPRITES, ...WING_SPRITES, ...HERD_SPRITES, ...AGE_SPRITES]) wanted.add(k);
    expect(wanted).toContain("snowman");
    expect(wanted.size).toBeGreaterThan(90);
    expect([...wanted].filter((k) => !manifest.sprites[k])).toEqual([]);
  });

  it("lists each picture's own hash, so a new bake gets a new address", () => {
    const wrong = Object.entries(manifest.sprites).filter(([k, { v }]) => v !== createHash("sha1").update(readFileSync(`public/sprites/${k}.png`)).digest("hex").slice(0, 8));
    expect(wrong.map(([k]) => k)).toEqual([]);
    const snowy = Object.entries(manifest.sprites).filter(([, m]) => m.snow);
    expect(snowy.length).toBeGreaterThan(70);
    expect(snowy.filter(([k, m]) => m.snow !== createHash("sha1").update(readFileSync(`public/sprites/${k}__snow.png`)).digest("hex").slice(0, 8)).map(([k]) => k)).toEqual([]);
  });

  it("has a picture for every step of a home", () => {
    const missing = (["house", "townhouse", "manor"] as BuildingType[]).flatMap((type) => [1, 2, 3, 4, 5].flatMap((id) => [1, 4, 8].flatMap((level) => [1, 2, 3].map((fine) => spriteKey({ id, type, level, fine })!))))
      .concat("fine_1", "fine_2", "fine_3").filter((k) => !manifest.sprites[k]?.snow);
    expect(missing).toEqual([]);
  });
});
