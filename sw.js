// Alle Dateien einer Fassung werden zusammen gespeichert und zusammen ausgeliefert, auch ohne Netz.
// Bei jeder Änderung an der App die Nummer in VERSION erhöhen, sonst bleibt die alte Fassung.
const VERSION = 'fitness-5';
const FILES = ['./', 'index.html', 'styles.css', 'figures.js', 'exercises.js', 'warmup.js', 'data.js', 'logic.js', 'spotify.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png', 'bricolage.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    // Einmalig: Die frühere Fassung (fitness-4) wird sofort abgelöst
    .then(() => VERSION === 'fitness-5' && caches.has('fitness-4')).then(old => { if (old) return self.skipWaiting(); })); });
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('fitness-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Rückkehr von Spotify hängt Parameter an die Startseite
  const page = e.request.mode === 'navigate';
  e.respondWith(caches.open(VERSION).then(c => c.match(page ? 'index.html' : e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
