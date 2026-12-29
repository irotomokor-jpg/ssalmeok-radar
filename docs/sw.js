// 쌀먹 레이더 PWA Service Worker (v4)
// - HTML 껍데기: Stale-While-Revalidate (0.05초 즉각 실행)
// - data.json: Network-First (항상 최신 딜 우선, 오프라인 시 캐시 폴백)

const CACHE_NAME = 'ssalmeok-radar-v6';
const SHELL_ASSETS = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // ?t=시각 이 붙은 요청이 매번 새 캐시로 쌓이지 않도록 주소에서 쿼리를 뗀 키 하나로만 저장
  const dataKey = url.origin + url.pathname;
  if (url.pathname.endsWith('data.json') || url.pathname.endsWith('price_history.json')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(dataKey, clone));
          }
          return res;
        })
        .catch(() => caches.match(dataKey))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
