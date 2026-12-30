// Gerado por scripts/build-pwa.mjs a partir de pwa/sw.js. VERSION e SHELL são preenchidos lá.
const VERSION = '2c3283af9d1e';
const SHELL = [
  "/_expo/static/js/web/%5Bid%5D-627f1041391f9ff260ec199602a3cd0e.js",
  "/_expo/static/js/web/%5Bid%5D-98e7be71e628208047731feddbf24ce9.js",
  "/_expo/static/js/web/__common-4a054323090ab24514883b1a131f0e01.js",
  "/_expo/static/js/web/__expo-metro-runtime-6e3724ee93cf01d4fc4eda69f1d718fc.js",
  "/_expo/static/js/web/_layout-6a557bfdb45f0db6321b3eb9c7030c5a.js",
  "/_expo/static/js/web/_layout-925a1f0568c816a8034263cb59e0c251.js",
  "/_expo/static/js/web/entrar-954b5c828b3d38a2b4e6be956585ccce.js",
  "/_expo/static/js/web/entry-aea5dec945b080173c5344dcffc90271.js",
  "/_expo/static/js/web/excluir-73c2a3522f96a2953d217c2a2e1339e7.js",
  "/_expo/static/js/web/explorar-546ea2ac1f32f7252e5fc664a1c37c35.js",
  "/_expo/static/js/web/favoritos-aeea9ed4df9e3ad3c19a8607c47bec9c.js",
  "/_expo/static/js/web/index-2826b8d8a2eedc5041ffc5a1adffd05d.js",
  "/_expo/static/js/web/montar-96143477821e1e5a51ec9bc78d5b0f9f.js",
  "/_expo/static/js/web/perfil-6fd80c0461891d981390a30e46793018.js",
  "/_expo/static/js/web/roteiro-b96caf3237d61a18b7f8aeccc10047f6.js",
  "/app.html",
  "/assets/assets/hero-cataratas.53ee85a1f64938094351576f403e85ba.jpg",
  "/assets/vendor/@expo-google-fonts/inter/400Regular/Inter_400Regular.51b6ad87261f18b6433ec52871ddfabc.ttf",
  "/assets/vendor/@expo-google-fonts/inter/500Medium/Inter_500Medium.137ab18bace28dd0bd83eb3b8ed2bc54.ttf",
  "/assets/vendor/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.a5f35888d2da465de352e0dcfaf33324.ttf",
  "/assets/vendor/@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.6f1520d107205975713ba09df778f93f.ttf",
  "/assets/vendor/@expo-google-fonts/poppins/700Bold/Poppins_700Bold.08c20a487911694291bd8c5de41315ad.ttf",
  "/assets/vendor/@expo/vector-icons/build/vendor/react-native-vector-icons/Fonts/MaterialCommunityIcons.6e435534bd35da5fef04168860a9b8fa.ttf",
  "/assets/vendor/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png",
  "/assets/vendor/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png"
];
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
