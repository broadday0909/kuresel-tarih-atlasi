const CACHE_NAME = 'chronosphere-v2-cinematic-300';
const SHELL_ASSETS = [
  './',
  './index.html',
  './css/styles.css',
  './data/atlas-stops.js',
  './data/atlas-wars-galleries.js',
  './data/atlas-layers-content.js',
  './data/world-land-lite.js',
  './data/i18n.js',
  './js/core/state.js',
  './js/core/geo-utils.js',
  './js/audio/soundscape.js',
  './js/engine/maplibre-engine.js',
  './js/engine/canvas2d-engine.js',
  './js/engine/spatial-controller.js',
  './js/ui/editorial-sheet.js',
  './js/ui/exploration-hub.js',
  './js/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) =>
      cached || fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      })
    )
  );
});
