import { describe, expect, it } from "vitest";
import { newGame } from "@/game";
import { readSaveFile } from "@/server/cities";
import { CODE_PREFIX, decodeSave, encodeSave } from "./transfer";

const T0 = Date.UTC(2026, 0, 5, 8);

describe("transfer codes", () => {
  it("round-trip a town, survive line breaks, and are smaller than the file", async () => {
    const json = JSON.stringify(newGame(7, T0));
    const code = await encodeSave(json);
    expect(code.startsWith(CODE_PREFIX)).toBe(true);
    expect(code).toMatch(/^EDEN1\.[A-Za-z0-9_-]+$/);
    expect(code.length).toBeLessThan(json.length);
    const wrapped = code.replace(/(.{60})/g, "$1\n  ");
    const back = await decodeSave(wrapped);
    expect(back).toEqual({ ok: true, json });
    const r = readSaveFile(json, T0);
    expect(r.ok).toBe(true);
  });

  it("explain what is wrong with a bad code", async () => {
    expect(await decodeSave("   ")).toEqual({ ok: false, error: "Paste a transfer code first" });
    expect((await decodeSave("hello"))).toMatchObject({ ok: false, error: expect.stringContaining("not an Edenbridge transfer code") });
    const code = await encodeSave(JSON.stringify(newGame(7, T0)));
    expect(await decodeSave(code.slice(0, code.length - 20))).toMatchObject({ ok: false, error: expect.stringContaining("damaged or cut short") });
  });
});
