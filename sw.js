const CACHE_NAME = "qwen-local-shell-v1";
const RUNTIME_CACHE = "qwen-local-runtime-v1";
const APP_FILES = ["./", "./index.html", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => k.startsWith("qwen-local-shell-") && k !== CACHE_NAME)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isModelHost =
    url.hostname === "huggingface.co" ||
    url.hostname.endsWith(".huggingface.co") ||
    url.hostname.endsWith(".xethub.hf.co");

  // Transformers.js manages model weights in its own browser cache.
  // Do not duplicate multi-gigabyte model downloads in the service-worker cache.
  if (isModelHost) return;

  event.respondWith((async () => {
    const cacheName = url.origin === self.location.origin ? CACHE_NAME : RUNTIME_CACHE;
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
      const response = await fetch(request);
      if (response.ok || response.type === "opaque") {
        // Cache the small JS/WASM runtime assets, not model weights.
        const length = Number(response.headers.get("content-length") || 0);
        if (url.origin === self.location.origin || length < 80 * 1024 * 1024) {
          cache.put(request, response.clone()).catch(() => {});
        }
      }
      return response;
    } catch (error) {
      const fallback = await cache.match(request);
      if (fallback) return fallback;
      if (url.origin === self.location.origin) {
        return (await caches.match("./index.html")) || Response.error();
      }
      return Response.error();
    }
  })());
});
