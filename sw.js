// Works with no internet: every file is saved at install. Change V when any file changes.
const V = 'my-day-11';
const FILES = ['./', 'index.html', 'app.css', 'manifest.webmanifest', 'js/app.js', 'js/ui.js', 'js/core.js', 'js/plan.js', 'js/store.js', 'js/reports.js', 'js/coach-message.js', 'js/features.js', 'js/screens.js', 'js/moves.js', 'js/recipes.js', 'js/film.js', 'js/filmview.js', 'js/show.js', 'js/change.js', 'js/shop.js', 'vendor/adhan.esm.min.js', 'fonts/mont900.woff2', 'fonts/fig400.woff2', 'fonts/fig700.woff2', 'fonts/ar500.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('my-day-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(V).then(async (c) => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
