// assets and version are emitted by scripts/offline.mjs after Vite has hashed every chunk.
const prefix = "bangkok-builder:" + self.registration.scope + ":";
const name = prefix + version;
const url = (path) => new URL(path, self.registration.scope).href;
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(
        assets.map((file) => new Request(url(file), { cache: "reload" })),
      );
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== name) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || !req.url.startsWith(self.registration.scope))
    return;
  const path = req.url.slice(self.registration.scope.length).split("?")[0];
  const file = path || "index.html";
  if (!assets.includes(file)) return;
  e.respondWith(
    caches
      .open(name)
      .then((cache) => cache.match(url(file)))
      .then((hit) => hit || fetch(req)),
  );
});
