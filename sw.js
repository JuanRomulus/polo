// Polo — offline support.
// Everything the app needs is saved on the phone at install, so it opens with no signal.
// When online it still checks for a newer version, but gives up after 3 seconds
// (weak signal at the ground) and uses the saved copy instead.
const CACHE_NAME = 'polo-log-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './rider-icon-192.png',
  './rider-icon-512.png',
  './rider-icon-maskable-192.png',
  './rider-icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function fetchWithTimeout(request, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    fetch(request).then(r => { clearTimeout(timer); resolve(r); }, e => { clearTimeout(timer); reject(e); });
  });
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    fetchWithTimeout(req, 3000).then(response => {
      if (response && response.status === 200) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
      }
      return response;
    }).catch(() =>
      caches.match(req, { ignoreSearch: true }).then(cached =>
        cached || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())
      )
    )
  );
});
