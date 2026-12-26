import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Runs public/sw.js against a stand-in cache and network, and answers requests as it would. */
function worker(net: Map<string, string>) {
  const store = new Map<string, string>(), on: Record<string, (e: unknown) => void> = {};
  const key = (r: { url: string } | string) => (typeof r === "string" ? r : r.url);
  const reply = (body: string) => ({ ok: true, body, clone: () => reply(body) });
  const cache = { put: (r: { url: string }, res: { body: string }) => { store.set(key(r), res.body); }, addAll: async () => {} };
  const caches = { open: async () => cache, keys: async () => [], match: async (r: { url: string }) => (store.has(key(r)) ? reply(store.get(key(r))!) : undefined) };
  const fetch = async (r: { url: string }) => { const b = net.get(key(r)); if (b === undefined) throw new Error("offline"); return reply(b); };
  const self = { location: { origin: "https://e" }, addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; }, skipWaiting() {}, clients: { claim() {} } };
  new Function("self", "caches", "fetch", "Response", readFileSync("public/sw.js", "utf8"))(self, caches, fetch, { error: () => ({ ok: false }) });
  return async (path: string) => {
    let out: Promise<{ body?: string }> | undefined;
    on.fetch({ request: { url: "https://e" + path, method: "GET", mode: "cors" }, respondWith: (p: Promise<{ body?: string }>) => { out = p; } });
    const body = (await out)?.body;
    await new Promise((r) => setTimeout(r, 0));
    return body;
  };
}

describe("service worker", () => {
  it("always asks the network for the sprite list, and keeps a copy for offline", async () => {
    const net = new Map([["https://e/sprites/manifest.json", "old"]]);
    const get = worker(net);
    expect(await get("/sprites/manifest.json")).toBe("old");
    net.set("https://e/sprites/manifest.json", "new");
    expect(await get("/sprites/manifest.json")).toBe("new");
    net.clear();
    expect(await get("/sprites/manifest.json")).toBe("new");
  });
  it("serves pictures from the cache, a new hash being a new picture", async () => {
    const net = new Map([["https://e/sprites/garden.png?v=1", "a"], ["https://e/sprites/garden.png?v=2", "b"]]);
    const get = worker(net);
    expect(await get("/sprites/garden.png?v=1")).toBe("a");
    net.delete("https://e/sprites/garden.png?v=1");
    expect(await get("/sprites/garden.png?v=1")).toBe("a");
    expect(await get("/sprites/garden.png?v=2")).toBe("b");
  });
  it("shows an alert, then tells the open pages it came", async () => {
    const on: Record<string, (e: unknown) => void> = {}, did: unknown[] = [];
    const self = {
      location: { origin: "https://e" }, addEventListener: (k: string, f: (e: unknown) => void) => { on[k] = f; },
      registration: { showNotification: async (title: string, o: { body: string }) => { did.push([title, o.body]); } },
      clients: { matchAll: async () => [{ postMessage: (m: unknown) => did.push(m) }] },
    };
    new Function("self", readFileSync("public/sw.js", "utf8"))(self);
    let wait: Promise<unknown> | undefined;
    on.push({ data: { json: () => ({ title: "T", body: "B", tag: "test" }) }, waitUntil: (p: Promise<unknown>) => { wait = p; } });
    await wait;
    expect(did).toEqual([["T", "B"], { alerted: "test" }]);
  });
});
