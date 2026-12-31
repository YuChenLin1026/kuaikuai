/* 沒網路也能開：把整個 App 先存一份在手機裡。改了任何檔案，VERSION 就要換，手機才會去拿新的 */
const VERSION = 'c1baa3343d', SHELL = 'kuaikuai-' + VERSION, FONTS = 'kuaikuai-fonts', READ = 'kuaikuai-read-e2defa36';
const FILES = ["./", "app.webmanifest", "style.css", "words.js", "art.js", "px.js", "world.js", "money.js", "store.js", "app.js", "link.js", "pics.js", "solo.js", "read.js", "solo.css", "first.js", "icons/1-180.png", "icons/2-180.png", "icons/3-180.png", "icons/tab.png"];

self.addEventListener('install', e => e.waitUntil(
  caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));

/* 同一個網域底下可能還有別的網站，只清自己的 */
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kuaikuai-') && ![SHELL, FONTS, READ].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const keep = (r, res) => { if (res.ok) { const copy = res.clone(); caches.open(FONTS).then(c => c.put(r, copy)); } return res; };

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), home = new URL('./', self.registration.scope).pathname; if (r.method !== 'GET') return;
  if (u.origin === location.origin) {
    if (!u.pathname.startsWith(home)) return;
    /* 讀明細的程式有好幾 MB，第一次拍的時候才抓，抓過就留著；App 更新也不用重抓 */
    if (u.pathname.startsWith(home + 'read/')) { e.respondWith(caches.open(READ).then(async c => { const hit = await c.match(r); if (hit) return hit; const res = await fetch(r); if (res.ok) e.waitUntil(c.put(r, res.clone())); return res; })); return; }
    const page = r.mode === 'navigate' && (u.pathname === home || u.pathname === home + 'index.html');
    e.respondWith(caches.open(SHELL).then(c => c.match(page ? './' : r, { ignoreSearch: true })).then(hit => hit || fetch(r)));
  }
  /* 字型檔的網址換了內容就會換，存過的直接用；字型清單先用存的，背後再更新 */
  else if (u.hostname === 'fonts.gstatic.com') e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => keep(r, res))));
  else if (u.hostname === 'fonts.googleapis.com') e.respondWith(caches.match(r).then(hit => { const now = fetch(r).then(res => keep(r, res)); if (hit) { e.waitUntil(now.catch(() => { })); return hit; } return now; }));
});
