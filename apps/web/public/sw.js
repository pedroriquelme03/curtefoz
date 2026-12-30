// Gerado por scripts/build-pwa.mjs a partir de pwa/sw.js. VERSION e SHELL são preenchidos lá.
const VERSION = 'c38c621b3497';
const SHELL = [
  "/_expo/static/js/web/%5Bid%5D-2355dd033f305ea762f22b68c0ac2035.js",
  "/_expo/static/js/web/%5Bid%5D-744d6e3ddfbdc7ef9f5504408d195a6d.js",
  "/_expo/static/js/web/__common-5ed68e8aea867aea56e8b771ee95821c.js",
  "/_expo/static/js/web/__expo-metro-runtime-6e3724ee93cf01d4fc4eda69f1d718fc.js",
  "/_expo/static/js/web/_layout-515b03c8dc33fd3c19c2d6b7c46f555a.js",
  "/_expo/static/js/web/_layout-ce2de1ecc1b8c29238777aea45bfcbbe.js",
  "/_expo/static/js/web/entry-efdae08043161de8bf4c22e62700aafb.js",
  "/_expo/static/js/web/explorar-5348a82b4eff52ef608fc0632b065b24.js",
  "/_expo/static/js/web/favoritos-013bdcdee2602589536d98e183b82703.js",
  "/_expo/static/js/web/index-6637b47eda292f67674b7d7ed5304cb4.js",
  "/_expo/static/js/web/montar-f90925d7a9cec24cf166186d21e969f1.js",
  "/_expo/static/js/web/perfil-85494b53a5e5637274194e6bd1c786f7.js",
  "/_expo/static/js/web/roteiro-95aef6f4c7ecb0cd23f4b06b46b6b1d9.js",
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

  // Painel, links rastreados e API vão sempre direto à rede: nada disso pode ficar guardado aqui.
  if (/^\/(admin|r|api)(\/|$)/.test(path)) return;

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match('/app.html')) ?? Response.error()));
  } else if (/^\/(_expo|assets|pwa)\//.test(path)) {
    event.respondWith(cacheFirst(request, APP, event));
  } else if (/^\/(img|listings)\//.test(path)) {
    event.respondWith(cacheFirst(request, PHOTOS, event));
  }
});
