// The private store of the playtest films. Two doors:
//   record: the game (no password). It can only ADD: open a film, add its next piece, close it.
//   watch:  the team, with the password PLAYTEST_KEY. It lists, plays and deletes.
// Kept about the player: only the name they wrote themselves. No address; when it was filmed and how long it is.
// `store` = { files: the pictures (an R2 bucket), db: the list of films (a D1 database, schema.sql) }
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

const PLAYERS = ['https://yuvalsapir1111.github.io']; // only the game's own page may add films
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PIECE = 2 * 1024 * 1024, PIECES = 800, FILMS = 300, OPEN = 3 * 3600e3; // bytes a piece, pieces a film (an hour), films kept, ms a film stays open
const ROOM = 9e9; // bytes for all the films together: Cloudflare gives 10 GB for nothing, and past that it costs money
export const PACK = 8; // pieces sent to the viewer at once
const SAFE = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const say = (body, status = 200, more = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...SAFE, ...more } });
const at = (id, n) => `${id}/${String(n).padStart(4, '0')}`;
// the name comes from the open internet: one short line, without hidden signs
const nameIn = async (req) => {
  try {
    const t = +(req.headers.get('content-length') || 0) > 500 ? '' : await req.text(), { name } = JSON.parse(t.slice(0, 500));
    return typeof name === 'string' ? [...name.replace(/[\p{C}\s]+/gu, ' ').trim()].slice(0, 24).join('') : '';
  } catch { return ''; }
};
const whole = (v, max) => (/^\d{1,6}$/.test(v) && +v <= max ? +v : -1);

export async function record(req, { files, db }, players = PLAYERS) {
  const from = req.headers.get('origin');
  if (!players.includes(from)) return say({ error: 'not from the game' }, 403);
  const open = { 'access-control-allow-origin': from, vary: 'origin' };
  if (req.method !== 'POST') return say({ error: 'only POST' }, 405, open);
  const q = new URL(req.url).searchParams, op = q.get('op'), id = q.get('id') || '', now = Date.now();
  if (op === 'start') {
    await db.prepare('DELETE FROM films WHERE pieces = 0 AND began < ?').bind(now - OPEN).run(); // left before the first piece
    const all = await db.prepare('SELECT count(*) AS films, coalesce(sum(bytes), 0) AS bytes FROM films').first();
    if (all.films >= FILMS || all.bytes >= ROOM) return say({ error: 'full' }, 403, open);
    const fresh = randomUUID(); await db.prepare('INSERT INTO films (id, began, name) VALUES (?, ?, ?)').bind(fresh, now, await nameIn(req)).run();
    return say({ id: fresh }, 200, open);
  }
  const film = ID.test(id) && await db.prepare('SELECT began, pieces, (SELECT sum(bytes) FROM films) AS bytes FROM films WHERE id = ?').bind(id).first();
  if (!film || now - film.began > OPEN) return say({ error: 'no such film' }, 404, open);
  if (op === 'part') {
    const n = whole(q.get('n'), PIECES - 1); if (n < 0) return say({ error: 'bad piece' }, 400, open);
    if (+(req.headers.get('content-length') || 0) > PIECE) return say({ error: 'too big' }, 413, open);
    if (n < film.pieces) return say({ ok: true }, 200, open); // it is here already, and is never written over
    if (n > film.pieces) return say({ error: 'a piece is missing before it' }, 409, open);
    const data = await req.arrayBuffer(); if (!data.byteLength || data.byteLength > PIECE) return say({ error: 'too big' }, 413, open);
    if (film.bytes + data.byteLength > ROOM) return say({ error: 'full' }, 403, open);
    await files.put(at(id, n), data);
    await db.prepare('UPDATE films SET pieces = pieces + 1, bytes = bytes + ? WHERE id = ? AND pieces = ?').bind(data.byteLength, id, n).run();
    return say({ ok: true }, 200, open);
  }
  if (op === 'end') {
    const secs = whole(q.get('n'), 7200); if (secs < 0) return say({ error: 'bad length' }, 400, open);
    await db.prepare('UPDATE films SET secs = ? WHERE id = ?').bind(secs, id).run();
    return say({ ok: true }, 200, open);
  }
  return say({ error: 'bad request' }, 400, open);
}

const same = (a, b) => timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest());

export async function watch(req, { files, db }, key) {
  if (!key || key.length < 12) return say({ error: 'no password yet' }, 503);
  if (!same(req.headers.get('x-playtest-key') || '', encodeURIComponent(key))) return say({ error: 'wrong password' }, 401);
  const q = new URL(req.url).searchParams, op = q.get('op'), id = q.get('id') || '';
  if (req.method === 'GET' && op === 'list') return say((await db.prepare('SELECT id, began, name, secs, bytes FROM films WHERE pieces > 0 ORDER BY began DESC').all()).results);
  const film = ID.test(id) && await db.prepare('SELECT pieces FROM films WHERE id = ?').bind(id).first();
  if (!film) return say({ error: 'no such film' }, 404);
  if (req.method === 'GET' && op === 'film') { // PACK pieces from `n` on; fewer (x-pieces) = that was the end
    const n = whole(q.get('n'), PIECES); if (n < 0) return say({ error: 'bad piece' }, 400);
    const count = Math.max(0, Math.min(PACK, film.pieces - n)), { readable, writable } = new (globalThis.IdentityTransformStream || TransformStream)();
    (async () => { // one after another, straight from the bucket to the viewer
      for (let i = 0; i < count; i++) { const f = await files.get(at(id, n + i)); if (!f) throw new Error('a piece is missing'); await f.body.pipeTo(writable, { preventClose: true }); }
      await writable.close();
    })().catch((e) => writable.abort(e).catch(() => {}));
    return new Response(readable, { headers: { 'content-type': 'application/octet-stream', 'x-pieces': String(count), ...SAFE } });
  }
  if (req.method === 'DELETE' && op === 'film') {
    await files.delete(Array.from({ length: film.pieces + 1 }, (_, n) => at(id, n))); // one more: a last piece may have come without being counted
    await db.prepare('DELETE FROM films WHERE id = ?').bind(id).run();
    return say({ ok: true });
  }
  return say({ error: 'bad request' }, 400);
}
