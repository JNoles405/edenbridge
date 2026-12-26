// Edenbridge service worker: lets the installed game open offline.
// Pages and the sprite lists (.json): network first, falling back to the last
// copy. Build files, sprites and music: cache first (their addresses change when
// they change: sprites and packs carry a hash, listed in the manifest and packs/index.json). The API is never cached: saves must reach the server.
const CACHE = "edenbridge-v4";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/", "/icon-192.png"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// The first visit's program files arrive before this worker does: the page says which, and they are kept too.
self.addEventListener("message", (e) => {
  const keep = e.data?.keep;
  if (!Array.isArray(keep)) return;
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(keep.filter((u) => typeof u === "string" && u.startsWith("/_next/static/")).map(async (u) => { if (!(await c.match(u))) await c.add(u).catch(() => {}); }))));
});

/** Packs the new list no longer names are of no more use. */
async function dropOldPacks(list) {
  const { packs } = await list.json(), named = new Set(packs.map((p) => "/packs/" + p.file)), c = await caches.open(CACHE);
  for (const r of await c.keys()) { const p = new URL(r.url).pathname; if (p.startsWith("/packs/") && p.endsWith(".bin") && !named.has(p)) await c.delete(r); }
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if ((url.pathname.startsWith("/sprites/") || url.pathname.startsWith("/packs/")) && url.pathname.endsWith(".json")) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          if (url.pathname === "/packs/index.json") dropOldPacks(res.clone());
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || Response.error())),
    );
    return;
  }
  const fixed = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/sprites/") || url.pathname.startsWith("/packs/") || url.pathname.startsWith("/music/") || url.pathname.startsWith("/fx/");
  if (fixed) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }
  // Only the game itself is kept for offline play: an invite page (/i/...) must not take its place.
  if (req.mode === "navigate" && url.pathname === "/") {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then((c) => c.put("/", copy));
        return res;
      }).catch(() => caches.match("/").then((hit) => hit || Response.error())),
    );
  }
});

// An alert sent while the game was closed (src/server/alerts.ts).
self.addEventListener("push", (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* shown with plain words below */ }
  e.waitUntil(self.registration.showNotification(m.title || "Edenbridge", { body: m.body || "Something has happened in your town.", tag: m.tag || "alert", icon: "/icon-192.png", badge: "/icon-192.png" })
    // Open pages hear of it: the test in Settings can then say whether the browser or the computer is the one hiding alerts.
    .then(() => self.clients.matchAll({ type: "window", includeUncontrolled: true })).then((all) => { for (const c of all) c.postMessage({ alerted: m.tag || "alert" }); }));
});

// A tap on any notification brings the game up: the open window if there is one.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => {
    const open = all.find((c) => new URL(c.url).pathname === "/");
    return open ? open.focus() : self.clients.openWindow("/");
  }));
});
