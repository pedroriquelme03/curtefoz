// Gerado por scripts/build-pwa.mjs a partir de pwa/sw.js. VERSION e SHELL são preenchidos lá.
const VERSION = '__VERSION__';
const SHELL = __SHELL__;
const APP = `app-${VERSION}`;
const PHOTOS = 'fotos-v1';
const MAX_PHOTOS = 80;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== APP && k !== PHOTOS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function cacheFirst(request, name, event) {
  const cache = await caches.open(name);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    event.waitUntil(cache.put(request, response.clone()).then(async () => {
      if (name !== PHOTOS) return;
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_PHOTOS)).map((k) => cache.delete(k)));
    }).catch(() => {}));
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const path = url.pathname;

  // Painel, links rastreados, login e API vão sempre direto à rede: nada disso pode ficar guardado aqui.
  if (/^\/(admin|r|api|entrar)(\/|$)/.test(path) || url.searchParams.has('amplifygen3_mode')) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/app.html')) ?? Response.error()));
  } else if (/^\/(_expo|assets|pwa)\//.test(path)) {
    event.respondWith(cacheFirst(request, APP, event));
  } else if (/^\/(img|listings)\//.test(path)) {
    event.respondWith(cacheFirst(request, PHOTOS, event));
  }
});
