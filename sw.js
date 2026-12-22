const CACHE_NAME = "reimb-pwa-v3";
const ASSETS = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      for (const asset of ASSETS) {
        try {
          await cache.add(asset);
        } catch (e) {}
      }
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function refreshCache(request, cacheKey) {
  return fetch(request)
    .then(res => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(cacheKey, copy));
      }
      return res;
    })
    .catch(() => null);
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === "navigate") {
    event.respondWith(
      caches.match("./index.html").then(cached => {
        const networkUpdate = refreshCache(event.request, "./index.html");
        if (cached) {
          event.waitUntil(networkUpdate);
          return cached;
        }
        return networkUpdate.then(res => res || caches.match("/"));
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(cached => {
      const networkUpdate = refreshCache(event.request, event.request);
      if (cached) {
        event.waitUntil(networkUpdate);
        return cached;
      }
      return networkUpdate;
    })
  );
});
