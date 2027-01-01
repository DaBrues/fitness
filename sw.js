// Lädt immer die neueste Fassung aus dem Netz; ohne Netz kommt die gespeicherte.
const CACHE = 'fitness-4';
const FILES = ['./', 'index.html', 'styles.css', 'figures.js', 'exercises.js', 'warmup.js', 'data.js', 'spotify.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'bricolage.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.search) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; }).catch(() => caches.match(e.request)));
});
