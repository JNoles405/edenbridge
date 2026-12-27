import { beforeEach, describe, expect, it, vi } from "vitest";

describe("when the town may be shown", () => {
  beforeEach(() => vi.resetModules());
  it("waits for the list of pictures, then for a frame that lacks nothing", async () => {
    const r = await import("./ready"), told: string[] = [];
    r.onWant((k) => told.push(k));
    r.beginFrame(); r.endFrame();
    expect(r.townReady(), "nothing is known yet").toBe(false);
    r.listKnown();
    expect(r.townReady(), "no frame since the list came").toBe(false);
    for (let i = 0; i < 2; i++) { r.beginFrame(); r.lacks("house_a"); r.endFrame(); }
    expect(r.townReady()).toBe(false);
    expect(told).toEqual(["house_a"]);
    r.beginFrame(); r.endFrame();
    expect(r.townReady()).toBe(true);
  });
  it("can be opened whatever is missing, and asks for nothing after that", async () => {
    const r = await import("./ready"), told: string[] = [];
    r.onWant((k) => told.push(k));
    r.showTown();
    r.beginFrame(); r.lacks("house_a"); r.endFrame();
    expect(r.townReady()).toBe(true);
    expect(told).toEqual([]);
  });
  it("loads the packs the town lacks something from first", async () => {
    const pack = (n: string, early = true) => ({ file: `${n}.bin`, early, has: { [n]: [0, 4, "v"] } }), asked: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.endsWith("index.json")) return { ok: true, json: async () => ({ packs: ["a", "b", "c", "d", "e"].map((n) => pack(n)) }) };
      asked.push(url);
      return new Response("1234");
    });
    vi.stubGlobal("Image", class { onload = () => {}; set src(v: string) { queueMicrotask(() => this.onload()); void v; } });
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const r = await import("./ready"), { loadArt, artHere } = await import("./packs");
    r.listKnown();
    r.beginFrame(); r.lacks("e"); r.lacks("d"); r.endFrame();
    expect(artHere()).toBe(0);
    await new Promise<void>((ok) => { void loadArt("e", () => ok(), "v"); });
    expect(asked.slice(0, 2).sort()).toEqual(["/packs/d.bin", "/packs/e.bin"]);
    await vi.waitFor(() => expect(asked).toHaveLength(5));
    await vi.waitFor(() => expect(artHere()).toBe(1));
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
});
