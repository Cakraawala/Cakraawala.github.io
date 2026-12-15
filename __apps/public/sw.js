/*
 * Offline support for the static site.
 * - Pages (navigations): network first, fall back to the cached copy, then to the cached tools hub.
 * - Static assets (/_next/static, icons, images, json datasets): stale-while-revalidate.
 * - Cross-origin requests (e.g. the speed test to Cloudflare) are never touched.
 * Bump VERSION to drop old caches after a deploy that changes caching rules.
 */
const VERSION = "v1";
const CACHE = `cakra-${VERSION}`;
const PRECACHE = ["/", "/tools/", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cakra-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/tools/")))
    );
    return;
  }

  const isAsset = url.pathname.startsWith("/_next/static/") || /\.(png|jpg|jpeg|svg|ico|webp|json|webmanifest|woff2?)$/.test(url.pathname);
  if (isAsset) {
    event.respondWith(
      caches.open(CACHE).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok) c.put(req, res.clone());
              return res;
            })
            .catch(() => hit);
          return hit || net;
        })
      )
    );
  }
});
