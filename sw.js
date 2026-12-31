/* iiuume.com service worker
   靜態殼 cache-first；data/*.json 與外部 API network-first；POST 不攔截不快取。 */
const CACHE = 'iiuume-pwa-v52-20261231';
const SHELL = [
  '/', '/manifest.webmanifest', '/pwa.js', '/icon-maskable.svg',
  '/favicon.svg', '/favicon.ico', '/favicon-180.png', '/favicon-192.png', '/favicon-512.png',
  '/filter-sheet.css', '/filter-sheet.js',
  '/tools/assets/style.css', '/tools/assets/style-v2.css', '/tools/assets/tools.js',
  '/kou-dai-ming-dan/', '/jin-tian-chi-shen-me/', '/tools/',
  '/tools/comic/', '/tools/comic/manifest.webmanifest', '/tools/bg/', '/tools/pdf/', '/tools/apng/', '/tools/appstore/', '/tools/snapword/', '/tools/snapword/manifest.webmanifest',
  '/emby/'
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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== 'iiuume-snapword-model-v1' && k !== 'iiuume-bg-models-v1' && k !== 'comic-share-v1').map((k) => caches.delete(k))))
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


/* 格漫成影 Android 分享接收：分享進來的檔案/網址暫存快取，導回工具頁處理 */
async function handleComicShare(req) {
  try {
    const form = await req.formData();
    const files = form.getAll('files').filter((f) => f && typeof f !== 'string' && f.size > 0);
    const cache = await caches.open('comic-share-v1');
    const meta = {
      title: String(form.get('title') || ''),
      text: String(form.get('text') || ''),
      url: String(form.get('url') || ''),
      files: files.map((f) => ({ name: f.name || 'shared', type: f.type || '' }))
    };
    await cache.put('/__comic_share_meta', new Response(JSON.stringify(meta), {
      headers: { 'Content-Type': 'application/json' }
    }));
    for (let i = 0; i < files.length; i++) {
      await cache.put('/__comic_share_file_' + i, new Response(files[i], {
        headers: { 'Content-Type': files[i].type || 'application/octet-stream' }
      }));
    }
  } catch (e) { /* 暫存失敗仍導回工具頁，由頁面跳說明 */ }
  return Response.redirect(new URL('/tools/comic/?shared=1', self.location.origin).href, 303);
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method === 'POST' && url.origin === self.location.origin &&
      url.pathname === '/tools/comic/share-target') {
    e.respondWith(handleComicShare(req));          // 格漫成影分享接收
    return;
  }
  if (req.method !== 'GET') return;               // 其他 POST 一律直通，不快取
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
