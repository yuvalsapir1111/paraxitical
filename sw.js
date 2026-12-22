// PARAXITICAL — keeps the game's files on the player's computer, so a second visit starts without downloading it again.
// Files whose address carries a fingerprint (?v=...) never change: kept and served straight from the store, and an
// older version of the same file is thrown away when a new one arrives. Other art and sounds are served from the store
// and refreshed behind the scenes. The page itself and the small index files always come from the network when there is one.
const STORE = 'paraxitical-2';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
// a dropped connection or a busy server gets two more tries before the page hears of it
async function get(req) {
  for (let n = 0; ; n++) {
    try { const res = await fetch(req); if (n === 2 || (res.status < 500 && res.status !== 429)) return res; } catch (e) { if (n === 2) throw e; }
    await wait(300 * (n + 1));
  }
}
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('paraxitical-') && k !== STORE) await caches.delete(k);
  await self.clients.claim();
})()));
const keep = async (req, res) => { // a full, good answer only
  if (!res || res.status !== 200 || res.type === 'opaque') return;
  try { await (await caches.open(STORE)).put(req, res); } catch (e) { /* no room: play on from the network */ }
};
async function stamped(req, url) {
  const c = await caches.open(STORE).catch(() => null), hit = c && await c.match(req).catch(() => null);
  if (hit) return hit;
  const res = await get(req);
  if (c && res.status === 200) {
    const copy = res.clone();
    (async () => { for (const old of await c.keys(req, { ignoreSearch: true })) if (old.url !== url.href) await c.delete(old); await keep(req, copy); })();
  }
  return res;
}
async function fresh(req) {
  try { const res = await fetch(req); keep(req, res.clone()); return res; }
  catch (e) { const hit = await caches.match(req, { ignoreSearch: req.mode === 'navigate' }); if (hit) return hit; throw e; }
}
async function stale(req, e) {
  const hit = await caches.match(req), net = fetch(req).then(res => { keep(req, res.clone()); return res; });
  if (!hit) return net;
  e.waitUntil(net.catch(() => {}));
  return hit;
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.json') || url.pathname.endsWith('.html')) { e.respondWith(fresh(req)); return; }
  if (/[?&]v=/.test(url.search)) { e.respondWith(stamped(req, url)); return; }
  if (/\.(webp|png|jpg|ogg|mp3|wav|m4a|woff2)$/.test(url.pathname)) e.respondWith(stale(req, e));
});
// the first visit loads before this script is in charge: the page then names what it loaded (index.html), and those files
// are stored too, normally straight from the browser's own cache
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data)) return;
  e.waitUntil((async () => {
    for (const u of e.data) { const url = new URL(u); if (url.origin === location.origin && /[?&]v=/.test(url.search)) try { await stamped(new Request(u), url); } catch (err) { /* next time */ } }
  })());
});
