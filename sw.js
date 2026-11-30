/* ============================================================
   음악사 탐험대 — Service Worker
   - 앱 설치(PWA) 조건 충족 + 오프라인에서도 열림
   - 새 배포가 바로 보이도록: 화면(HTML)은 네트워크 우선,
     정적 자원은 캐시 우선 + 뒤에서 갱신(stale-while-revalidate)
   ============================================================ */

const VERSION = 'mhq-2026-12-01-1';       // 배포할 때마다 이 값을 올린다
const CACHE = `music-history-quiz-${VERSION}`;

const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/data.js',
  './js/people.js',
  './js/audio.js',
  './js/games.js',
  './js/app.js',
  './js/pwa.js',
  './fonts/serif-400.woff2',
  './fonts/serif-700.woff2',
  './img/hero.webp',
  './img/parchment.webp',
  './img/era1.webp',
  './img/era2.webp',
  './img/era3.webp',
  './img/era4.webp',
  './img/era5.webp',
  './img/era6.webp',
  './img/era7.webp',
  './img/era8.webp',
  './img/og-cover.jpg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-48.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 한 파일이 실패해도 나머지는 담는다
    await Promise.all(PRECACHE.map(async (url) => {
      try {
        await cache.add(new Request(url, { cache: 'reload' }));
      } catch (err) {
        // 오프라인 캐시에서 빠져도 앱은 동작한다
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => {
      if (key !== CACHE && key.startsWith('music-history-quiz-')) {
        return caches.delete(key);
      }
      return null;
    }));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

function isStaticAsset(url) {
  return /\.(?:css|js|mjs|woff2?|ttf|otF|png|jpe?g|webp|gif|svg|ico|json|webmanifest)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;    // 외부 자원은 건드리지 않는다

  // 1) 화면(HTML) — 네트워크 우선. 새 배포가 즉시 보인다.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req.url, { cache: 'no-store' });
        if (fresh && fresh.ok) {
          const cache = await caches.open(CACHE);
          cache.put('./index.html', fresh.clone());
          return fresh;
        }
        throw new Error('bad response');
      } catch (err) {
        const cache = await caches.open(CACHE);
        return (await cache.match('./index.html')) ||
               (await cache.match('./')) ||
               new Response('오프라인입니다. 연결 후 다시 열어 주세요.', {
                 status: 503,
                 headers: { 'Content-Type': 'text/plain; charset=utf-8' }
               });
      }
    })());
    return;
  }

  // 2) 정적 자원 — 캐시 먼저 주고, 뒤에서 최신본으로 갱신
  if (isStaticAsset(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req);

      // 뒤에서 최신본을 받아 캐시를 갱신한다(응답은 기다리지 않는다)
      const refresh = () => fetch(req, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok && res.type === 'basic') return cache.put(req, res.clone());
        return null;
      }).catch(() => null);

      if (cached) {
        refresh();
        return cached;
      }

      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      } catch (err) {
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
  }
});
