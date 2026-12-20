/* iiuume.com service worker
   靜態殼 cache-first；data/*.json 與外部 API network-first；POST 不攔截不快取。 */
const CACHE = 'iiuume-pwa-v1-20261220';
const SHELL = [
  '/', '/manifest.webmanifest', '/pwa.js', '/icon-maskable.svg',
  '/favicon.svg', '/favicon.ico', '/favicon-180.png', '/favicon-192.png', '/favicon-512.png',
  '/filter-sheet.css', '/filter-sheet.js',
  '/tools/assets/style.css', '/tools/assets/style-v2.css', '/tools/assets/tools.js',
  '/kou-dai-ming-dan/', '/jin-tian-chi-shen-me/', '/tools/'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req) {
  return fetch(req).then((res) => {
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
    }
    return res;
  }).catch(async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const home = await caches.match('/');
      if (home) return home;
    }
    throw new Error('offline');
  });
}

function cacheFirst(req) {
  return caches.match(req).then((hit) => {
    const update = fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit);
    return hit || update;
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;               // POST 等一律直通，不快取
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 外部 API / 字型 / CDN：network 直通不快取
  if (url.pathname.startsWith('/data/') && url.pathname.endsWith('.json')) {
    e.respondWith(networkFirst(req));              // 店家/網域資料：先抓最新，離線才用快取
    return;
  }
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    e.respondWith(networkFirst(req));              // 頁面先抓最新版，離線用殼
    return;
  }
  e.respondWith(cacheFirst(req));                  // 靜態殼：css/js/圖示/照片
});
