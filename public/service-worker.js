const CACHE_NAME = "sikaru-app-v3";
const APP_SHELL = ["/", "/math", "/math/counting", "/math/addition", "/puzzles", "/puzzles/levels", "/puzzles/match", "/puzzles/photo", "/trace", "/trace/practice", "/offline.html", "/logo.png", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", ...Array.from({ length: 10 }, (_, index) => `/puzzles/level/${index + 1}`)];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(APP_SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("sikaru-app-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.headers.has("RSC") || request.headers.has("Next-Router-Prefetch")) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) ?? new Response("This page is not available offline yet. Open it once while connected.", { status: 503 });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request))
          ?? (await cache.match(url.pathname))
          ?? (await cache.match("/offline.html"));
      }
    })());
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/api/content") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw new Error("This Sikaru resource is not available offline yet.");
      }
    })());
  }
});
