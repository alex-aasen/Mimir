/* Mímir PWA — local app shell only. No personal data is uploaded or cached here. */
const RELEASE = '5.2.0-7b5cb90671f84f96';
const PREFIX = 'mimir-pwa:' + self.registration.scope + ':';
const CACHE = PREFIX + RELEASE;
const scope = new URL(self.registration.scope);
const url = file => new URL(file, scope).href;
const INDEX = url('index.html');
const SHELL = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'grunnkretser.json'].map(url);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Fetch every required asset before the new release can activate.
    await cache.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})));
  })());
  // Never force an update while the previous app might be writing data.
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch', event => {
  const r = event.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== scope.origin || !u.pathname.startsWith(scope.pathname)) return;
  if (r.mode === 'navigate' && (u.pathname === scope.pathname || u.pathname === new URL(INDEX).pathname)) {
    event.respondWith((async () => {
      const c = await caches.open(CACHE);
      return (await c.match(INDEX)) || fetch(r);
    })());
  } else if (SHELL.includes(u.href)) {
    event.respondWith((async () => (await (await caches.open(CACHE)).match(u.href)) || fetch(r))());
  }
  // Let all other requests (including maps, sources and images) use normal network behavior.
});
