import { beforeEach, describe, expect, it, vi } from "vitest";

const PACKS = { packs: [{ file: "town-1.bin", early: true, has: { house_a: [0, 3, "aaa"], house_b: [3, 2, "bbb"] } }, { file: "snow-1.bin", has: { house_a__snow: [0, 1, "ccc"] } }] };

/** A stand-in browser: which addresses are asked for, and what each picture was made from. */
async function browser(serve: (url: string) => { ok: boolean; json?: unknown; body?: string }) {
  vi.resetModules();
  const asked: string[] = [], blobs: string[] = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    asked.push(url);
    const r = serve(url);
    return { ok: r.ok, status: r.ok ? 200 : 404, json: async () => r.json, blob: async () => new Blob([r.body ?? ""]) };
  }));
  vi.stubGlobal("Image", class { onload = () => {}; onerror = () => {}; private at = ""; get src() { return this.at; } set src(v: string) { this.at = v; if (!v.startsWith("blob:")) asked.push(v); queueMicrotask(() => this.onload()); } });
  vi.spyOn(URL, "createObjectURL").mockImplementation((b) => { void (b as Blob).text().then((t) => blobs.push(t)); return "blob:x"; });
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  const { loadArt } = await import("./packs");
  const get = (key: string, v?: string) => new Promise<{ src: string }>((ok) => { void loadArt(key, ok as never, v); });
  return { asked, blobs, get };
}

describe("packs of pictures", () => {
  beforeEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
  const good = (url: string) => (url.endsWith("index.json") ? { ok: true, json: PACKS } : { ok: true, body: "abcde" });

  it("fetches a pack once for all the pictures in it, and cuts out the right piece", async () => {
    const b = await browser(good);
    await Promise.all([b.get("house_a", "aaa"), b.get("house_b", "bbb")]);
    await new Promise((r) => setTimeout(r, 5));
    expect(b.asked).toEqual(["/packs/index.json", "/packs/town-1.bin"]);
    expect(b.blobs.sort()).toEqual(["abc", "de"]);
  });
  it("takes the PNG when the pack is older than the picture, or does not have it", async () => {
    const b = await browser(good);
    await b.get("house_a", "new");
    await b.get("barn", "zzz");
    expect(b.asked).toEqual(expect.arrayContaining(["/sprites/house_a.png?v=new", "/sprites/barn.png?v=zzz"]));
  });
  it("takes the PNG when there are no packs, or a pack is gone", async () => {
    const none = await browser(() => ({ ok: false }));
    await none.get("house_a", "aaa");
    expect(none.asked.at(-1)).toBe("/sprites/house_a.png?v=aaa");
    const gone = await browser((u) => (u.endsWith("index.json") ? { ok: true, json: PACKS } : { ok: false }));
    await gone.get("house_a", "aaa");
    expect(gone.asked.at(-1)).toBe("/sprites/house_a.png?v=aaa");
  });
});
