/* Hors-ligne : l'appli est mise en cache, les pages du Mushaf sont gardées dès qu'elles sont vues.
   L'audio est géré par l'appli elle-même (cache « sakina-audio »). */
const VERSION = '9f05521960', SHELL = 'sakina-app-' + VERSION;
const FILES = ['./', 'index.html', 'web.js', 'quran.js', 'pages.js', 'crop.js', 'manifest.webmanifest', 'icone-180.png', 'icone-512.png', 'polices/Amiri-Regular.ttf', 'polices/NotoNaskhArabic.ttf'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sakina-app-') && k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.hostname === 'files.quran.app') {
    e.respondWith(caches.open('sakina-pages').then(async c => {
      const hit = await c.match(u.href);
      if (hit) return hit;
      const r = await fetch(e.request);
      if (r.ok || r.type === 'opaque') c.put(u.href, r.clone());
      return r;
    }));
  } else if (u.origin === location.origin) {
    e.respondWith(caches.match(e.request, {cacheName: SHELL, ignoreSearch: true}).then(r => r || fetch(e.request)));
  }
});
