// MetroRed - service worker
// - Archivos de la app: red primero. Si la red tarda mas de 3.5 s (o no hay), se abre la copia guardada y la descarga sigue en segundo plano.
// - Librerias (Leaflet y Firebase, versiones fijas): se guardan y se abren de inmediato, asi la app inicia sin internet.
// - Mapa: los cuadros que ya viste se guardan (maximo 250) para que el mapa no quede en blanco sin conexion.
const SHELL_CACHE = 'metrored-shell-v12', LIB_CACHE = 'metrored-lib-v1', TILE_CACHE = 'metrored-tiles-v1';
const CORE = ['./', './index.html', './styles.css', './app.js', './splash.css', './splash.js', './home.js', './icon.png', './metrored.webmanifest'];
const OPTIONAL = ['./tester-access.js', './tester-panel.js'];
const FB = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-';
const LIBS = [
  'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js',
  FB + 'app-compat.js', FB + 'auth-compat.js', FB + 'firestore-compat.js',
];
const SLOW_MS = 3500, TILE_MAX = 250;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE);
    await shell.addAll(CORE);
    await Promise.all(OPTIONAL.map(u => shell.add(u).catch(() => {})));
    const lib = await caches.open(LIB_CACHE);
    await Promise.all(LIBS.map(async u => { if (!(await lib.match(u))) { try { const r = await fetch(u); if (r.ok) await lib.put(u, r); } catch (e) {} } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [SHELL_CACHE, LIB_CACHE, TILE_CACHE];
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('metrored-') && !keep.includes(k)).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function networkFirst(event) {
  const req = event.request, cache = await caches.open(SHELL_CACHE);
  const net = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; });
  event.waitUntil(net.catch(() => {}));
  // Si la red tarda, se responde con la copia guardada (si existe); si no existe, se espera a la red.
  const slow = new Promise(ok => setTimeout(ok, SLOW_MS)).then(() => cache.match(req, { ignoreSearch: true })).then(hit => hit || net);
  try { return await Promise.race([net, slow]); }
  catch (e) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    return req.mode === 'navigate' ? ((await cache.match('./index.html')) || Response.error()) : Response.error();
  }
}

async function cacheFirst(req, name) {
  const cache = await caches.open(name), hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok) cache.put(req, res.clone());
  return res;
}

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length > TILE_MAX) await Promise.all(keys.slice(0, keys.length - TILE_MAX).map(k => cache.delete(k)));
}
// Cuadros del mapa: se piden con CORS (las respuestas opacas ocupan mucha cuota de almacenamiento).
async function tile(event) {
  const url = event.request.url, cache = await caches.open(TILE_CACHE), hit = await cache.match(url);
  const net = fetch(url, { mode: 'cors', credentials: 'omit' }).then(res => { if (res && res.ok) { cache.put(url, res.clone()).then(() => trim(cache)); } return res; });
  if (hit) { event.waitUntil(net.catch(() => {})); return hit; }
  return net;
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(event));
  else if (LIBS.includes(req.url)) event.respondWith(cacheFirst(req, LIB_CACHE));
  else if (url.hostname === 'tile.openstreetmap.org') event.respondWith(tile(event));
});
