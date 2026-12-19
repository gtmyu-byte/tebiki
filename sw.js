// 入試数学難問の手引き — offline worker
// The app files are kept in a cache named after the app version; a new version of this file
// (VERSION changes whenever any app file changes) installs, takes over and removes the old cache.
// The book itself is stored by the page (cache "tebiki-book") and is not handled here.
const VERSION = '1';
const APP_CACHE = 'tebiki-app-' + VERSION;
const FILES = ["./", "index.html", "pdf.min.js", "pdf.worker.min.js", "pdf_viewer.js", "pdf_viewer.css", "manifest.webmanifest", "icon.png"];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(APP_CACHE);
    for (const f of FILES) {
      const res = await fetch(new Request(f, { cache: 'reload' }));
      if (!res.ok) throw new Error(f + ': ' + res.status);
      await c.put(new Request(f), res);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k.startsWith('tebiki-app-') && k !== APP_CACHE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(APP_CACHE);
      return (await c.match('index.html')) || fetch(req);
    })());
    return;
  }
  const base = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(base) || url.search) return;
  const rel = url.pathname.slice(base.length);
  if (!FILES.includes(rel)) return;
  e.respondWith((async () => {
    const c = await caches.open(APP_CACHE);
    return (await c.match(rel)) || fetch(req);
  })());
});
