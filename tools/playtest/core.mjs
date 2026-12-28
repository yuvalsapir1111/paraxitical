// The private store of the playtest films. Two doors:
//   record: the game (no password). It can only ADD: open a film, add its next piece, close it.
//   watch:  the team, with the password PLAYTEST_KEY. It lists, plays and deletes.
// Kept about the player: only the name they wrote themselves. No address; when it was filmed and how long it is.
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

const PLAYERS = ['https://yuvalsapir1111.github.io']; // only the game's own page may add films
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PIECE = 2 * 1024 * 1024, PIECES = 800, FILMS = 300, OPEN = 3 * 3600e3; // bytes a piece, pieces a film (an hour), films kept, ms a film stays open
export const PACK = 8; // pieces sent to the viewer at once
const SAFE = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const say = (body, status = 200, more = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...SAFE, ...more } });
const at = (id, n) => `${id}/p${String(n).padStart(4, '0')}`;
// the name comes from the open internet: one short line, without hidden signs
const nameIn = async (req) => {
  try {
    const t = +(req.headers.get('content-length') || 0) > 500 ? '' : await req.text(), { name } = JSON.parse(t.slice(0, 500));
    return typeof name === 'string' ? [...name.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 24).join('') : '';
  } catch { return ''; }
};
const whole = (v, max) => (/^\d{1,6}$/.test(v) && +v <= max ? +v : -1);

export async function record(req, store, players = PLAYERS) {
  const from = req.headers.get('origin');
  if (!players.includes(from)) return say({ error: 'not from the game' }, 403);
  const open = { 'access-control-allow-origin': from, vary: 'origin' };
  if (req.method !== 'POST') return say({ error: 'only POST' }, 405, open);
  const q = new URL(req.url).searchParams, op = q.get('op'), id = q.get('id') || '';
  if (op === 'start') {
    const { directories } = await store.list({ directories: true });
    if (directories.length >= FILMS) return say({ error: 'full' }, 403, open);
    const name = await nameIn(req), fresh = randomUUID(); await store.setJSON(`${fresh}/about`, { began: Date.now(), name });
    return say({ id: fresh }, 200, open);
  }
  const about = ID.test(id) && await store.get(`${id}/about`, { type: 'json' });
  if (!about || Date.now() - about.began > OPEN) return say({ error: 'no such film' }, 404, open);
  if (op === 'part') {
    const n = whole(q.get('n'), PIECES - 1); if (n < 0) return say({ error: 'bad piece' }, 400, open);
    if (/^text\//.test(req.headers.get('content-type') || '')) return say({ error: 'a film is not text' }, 415, open); // Netlify would have ruined it on the way
    if (+(req.headers.get('content-length') || 0) > PIECE) return say({ error: 'too big' }, 413, open);
    const data = await req.arrayBuffer(); if (!data.byteLength || data.byteLength > PIECE) return say({ error: 'too big' }, 413, open);
    if (!(await store.getMetadata(at(id, n)))) await store.set(at(id, n), data); // a piece is never written over
    return say({ ok: true }, 200, open);
  }
  if (op === 'end') {
    const secs = whole(q.get('n'), 7200); if (secs < 0) return say({ error: 'bad length' }, 400, open);
    await store.setJSON(`${id}/about`, { ...about, secs });
    return say({ ok: true }, 200, open);
  }
  return say({ error: 'bad request' }, 400, open);
}

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function watch(req, store, key) {
  if (!key || key.length < 12) return say({ error: 'no password yet' }, 503);
  if (!same(req.headers.get('x-playtest-key') || '', encodeURIComponent(key))) return say({ error: 'wrong password' }, 401);
  const q = new URL(req.url).searchParams, op = q.get('op'), id = q.get('id') || '';
  if (req.method === 'GET' && op === 'list') {
    const { directories } = await store.list({ directories: true });
    const films = await Promise.all(directories.map(async (d) => { const id = d.replace(/\/$/, ''); return { id, ...(await store.get(`${id}/about`, { type: 'json' })) }; }));
    return say(films.filter(f => f.began).sort((a, b) => b.began - a.began));
  }
  if (!ID.test(id)) return say({ error: 'no such film' }, 404);
  if (req.method === 'GET' && op === 'film') { // PACK pieces from `n` on; fewer (x-pieces) = that was the end
    const n = whole(q.get('n'), PIECES); if (n < 0) return say({ error: 'bad piece' }, 400);
    const got = await Promise.all(Array.from({ length: PACK }, (_, i) => store.get(at(id, n + i), { type: 'arrayBuffer' })));
    const gap = got.findIndex(b => !b), good = gap < 0 ? got : got.slice(0, gap);
    const body = new ReadableStream({ start(c) { for (const b of good) c.enqueue(new Uint8Array(b)); c.close(); } });
    return new Response(body, { headers: { 'content-type': 'application/octet-stream', 'x-pieces': String(good.length), ...SAFE } });
  }
  if (req.method === 'DELETE' && op === 'film') {
    const { blobs } = await store.list({ prefix: `${id}/` });
    for (let i = 0; i < blobs.length; i += 20) await Promise.all(blobs.slice(i, i + 20).map(b => store.delete(b.key)));
    return say({ ok: true });
  }
  return say({ error: 'bad request' }, 400);
}
