// Country Evolution 的离线缓存(只管 country-evolution/ 这个目录,和仓库里其他游戏的缓存互不影响)。
// 做法:安装时先把游戏主页和图标存一份;之后每次打开都先走网络拿最新版并更新缓存,
// 断网或网络太慢(超过 4 秒)时改用缓存里的那一份。
const CACHE = 'country-evolution-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'dist/icons/apple-touch-icon.png', 'dist/icons/icon-192.png', 'dist/icons/icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 只清理本游戏自己的旧缓存;别的游戏的缓存(名字不是 country-evolution- 开头)不动
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('country-evolution-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const cached = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const fresh = fetch(req).then(r => {
    if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  });
  const slow = new Promise(res => setTimeout(res, 4000)).then(cached);
  e.respondWith(
    Promise.race([fresh.catch(() => undefined), slow])
      .then(r => r || fresh.catch(() => undefined))
      .then(r => r || cached())
      .then(r => r || new Response('Offline', { status: 503, statusText: 'Offline' }))
  );
});
