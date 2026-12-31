// 쌀먹 레이더 PWA Service Worker (v4)
// - HTML: Network-First (예전 화면이 먼저 뜨지 않게 항상 새로 받고, 4초 안에 못 받으면 저장본)
// - 그 외 파일: Stale-While-Revalidate
// - data.json: Network-First (항상 최신 딜 우선, 오프라인 시 캐시 폴백)

const CACHE_NAME = 'ssalmeok-radar-v9';
const SHELL_ASSETS = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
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
  // 이벤트별 페이지는 마감 여부가 바뀌므로 저장해 두지 않고 항상 새로 받음
  if (url.pathname.includes('/e/')) return;

  // ?t=시각 이 붙은 요청이 매번 새 캐시로 쌓이지 않도록 주소에서 쿼리를 뗀 키 하나로만 저장
  const dataKey = url.origin + url.pathname;
  if (url.pathname.endsWith('data.json') || url.pathname.endsWith('version.json') || url.pathname.endsWith('qa.json') || url.pathname.endsWith('price_history.json')) {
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

  if (req.mode === 'navigate') {
    const pageKey = new URL('./', self.registration.scope).href;
    const network = fetch(req.url, { cache: 'no-cache' }).then((res) => {
      if (res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(pageKey, clone));
      }
      return res;
    });
    const saved = () => caches.match(pageKey);
    const slow = new Promise((resolve) => setTimeout(resolve, 4000)).then(saved);
    event.respondWith(
      Promise.race([network, slow.then((res) => res || network)]).catch(() => saved().then((res) => res || Response.error()))
    );
    event.waitUntil(network.catch(() => {}));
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
