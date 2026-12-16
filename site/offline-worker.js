// ASSETS and REVISION are injected from the final site build.
const scope = self.registration.scope;
const prefix = "overprint-preview:" + scope + ":";
const cacheName = prefix + REVISION;
const files = new Set(ASSETS.map((path) => new URL(path, scope).href));
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(
        [...files].map((url) => new Request(url, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(prefix) && key !== cacheName)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    // Display preferences in the query string all use the same static document.
    url.search = "";
    url.hash = "";
    if (url.href === scope) url.pathname += "index.html";
  }
  if (!files.has(url.href)) return;
  event.respondWith(
    (async () => {
      try {
        return await fetch(request);
      } catch (error) {
        const cached = await caches.match(url.href, { cacheName });
        if (!cached) throw error;
        return cached;
      }
    })(),
  );
});
