/* Service Worker para Punto Criollo — Restaurante Campestre (soporte offline básico) */
const CACHE_NAME = "punto-criollo-v1";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./css/fonts.css",
  "./css/styles.css",
  "./js/data.js",
  "./js/app.js",
  "./manifest.webmanifest",
  "./assets/images/logo-punto-criollo.webp",
  "./assets/images/logo-punto-criollo.png",
  "./assets/images/logo-punto-criollo-dark.webp",
  "./assets/images/logo-punto-criollo-dark.png",
  "./assets/images/favicon-64.png",
  "./assets/images/icon-192.png",
  "./assets/images/hero-dining-800w.avif",
  "./assets/images/hero-dining-800w.webp",
  "./assets/images/mapa-ubicacion-800w.avif",
  "./assets/images/mapa-ubicacion-800w.webp"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const reqUrl = new URL(event.request.url);
  if (reqUrl.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
