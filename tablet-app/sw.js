// 오프라인용 앱 셸 캐시 (API 요청은 캐시하지 않음)
const CACHE = 'ncs-tablet-20261213-0036';
const SHELL = [
  './', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icon.svg',
  'js/app.js', 'js/theme.js', 'js/config.js', 'js/api.js', 'js/store.js', 'js/merge.js', 'js/engine.js', 'js/sets.js', 'js/ui.js', 'js/charts.js', 'js/ink.js', 'js/taxonomy.js',
  'js/bank/index.js', 'js/bank/core.js', 'js/bank/num.js', 'js/bank/data.js', 'js/bank/logic.js', 'js/bank/lang.js', 'js/bank/work.js',
  'js/views/index.js', 'js/views/auth.js', 'js/views/home.js', 'js/views/level.js', 'js/views/setup.js', 'js/views/solve.js',
  'js/views/result.js', 'js/views/wrong.js', 'js/views/stats.js', 'js/views/misc.js', 'js/views/qrender.js',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  // 네트워크 우선(최신 코드), 실패하면 캐시
  e.respondWith(fetch(e.request).then((res) => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))));
});
