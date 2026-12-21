const CACHE_NAME = "sikaru-app-v6";
const APP_SHELL = [
  "/",
  "/math",
  "/math/counting",
  "/math/addition",
  "/puzzles",
  "/puzzles/levels",
  "/puzzles/photo",
  "/trace",
  "/trace/practice",
  "/api/content?kind=prewriting",
  "/offline.html",
  "/logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  ...Array.from({ length: 14 }, (_, index) => `/puzzles/level/${index + 1}`),
];

async function collectDocumentAssets(cache, request, response, assetUrls = new Set()) {
  if (!response.ok) return;
  await cache.put(request, response.clone());

  const html = await response.clone().text();
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)=["']([^"']+)["'][^>]*>/gi)) {
    try {
      const asset = new URL(match[1], self.location.origin);
      if (asset.origin === self.location.origin && asset.pathname.startsWith("/_next/static/")) {
        assetUrls.add(asset.href);
      }
    } catch {
      // Ignore malformed or non-URL asset attributes.
    }
  }
  return assetUrls;
}

async function cacheStaticAsset(cache, assetUrl) {
  const assetRequest = new Request(assetUrl, { credentials: "same-origin" });
  const assetResponse = await fetch(assetRequest);
  if (assetResponse.ok) await cache.put(assetRequest, assetResponse);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const assetUrls = new Set();
    await Promise.allSettled(APP_SHELL.map(async (path) => {
      const request = new Request(new URL(path, self.location.origin), {
        credentials: "same-origin",
        headers: { Accept: "text/html,application/xhtml+xml,application/json,*/*" },
      });
      const response = await fetch(request);
      if (path.startsWith("/") && !/\.(?:html|png)$/.test(path) && !path.startsWith("/api/")) {
        await collectDocumentAssets(cache, request, response, assetUrls);
      } else if (response.ok) {
        await cache.put(request, response);
      }
    }));
    await Promise.allSettled([...assetUrls].map((assetUrl) => cacheStaticAsset(cache, assetUrl)));
    await self.skipWaiting();
  })());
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
      const routeKey = new Request(`${url.origin}${url.pathname}?__sikaru_rsc=1`);
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
          await cache.put(routeKey, response.clone());
        }
        return response;
      } catch {
        return (await cache.match(request))
          ?? (await cache.match(routeKey, { ignoreVary: true }))
          ?? new Response("This page is not available offline yet. Open it once while connected.", { status: 503 });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) {
          const assetUrls = await collectDocumentAssets(cache, request, response.clone());
          await Promise.allSettled([...assetUrls].map((assetUrl) => cacheStaticAsset(cache, assetUrl)));
        }
        return response;
      } catch {
        return (await cache.match(request, { ignoreVary: true }))
          ?? (await cache.match(url.pathname, { ignoreVary: true }))
          ?? (await cache.match("/offline.html", { ignoreVary: true }));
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
        return (await cache.match(request, { ignoreVary: true }))
          ?? (url.pathname === "/api/content" ? await cache.match("/api/content?kind=prewriting", { ignoreVary: true }) : null)
          ?? new Response("This Sikaru resource is not available offline yet.", { status: 503 });
      }
    })());
  }
});
