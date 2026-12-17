// Offline app shell. Bump VERSION on every release so phones pick up the new files.
const VERSION = 'drl-app-1.0.1';
const SHELL = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/headlight.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  // firmware downloads always go to the network
  if (url.hostname === 'raw.githubusercontent.com') return;
  // fonts: cache once, then serve offline
  if (url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com')) {
    e.respondWith(caches.open(VERSION).then(async c => (await c.match(req)) || fetch(req).then(r => { c.put(req, r.clone()); return r })));
    return;
  }
  if (url.origin !== location.origin) return;
  // app files: network first so updates show up straight away, cache when offline
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)) }
    return r;
  }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
});
