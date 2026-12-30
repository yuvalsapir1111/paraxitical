// The films' store on this computer, for trying the recording out: node tools/playtest/local.mjs (Node 22 or newer, nothing to install)
// Then the game with ?rec (http://127.0.0.1:8765/?rec), and the films at http://127.0.0.1:8766. All is forgotten when it stops.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { record, watch } from './core.mjs';
import { stats } from './stats.mjs';
const key = process.env.PLAYTEST_KEY || randomBytes(9).toString('hex'), PORT = 8766, GAME = ['http://127.0.0.1:8765', 'http://localhost:8765'];
const file = (name) => readFile(new URL(name, import.meta.url)), lite = new DatabaseSync(':memory:'), kept = new Map(); lite.exec(String(await file('./schema.sql')));
const store = { // speaks like Cloudflare's bucket and database
  files: { async put(k, v) { kept.set(k, v); }, async get(k) { return kept.has(k) ? { body: new Blob([kept.get(k)]).stream() } : null; }, async delete(ks) { for (const k of ks) kept.delete(k); } },
  db: { prepare: (sql) => { const s = lite.prepare(sql), on = (...v) => ({ async first() { return s.get(...v) ?? null; }, async all() { return { results: s.all(...v) }; }, async run() { return s.run(...v); } }); return { bind: on, ...on() }; } },
};
// the game with ?stats: its counts are printed here and go nowhere
const print = async (_, { body }) => { for (const { event, properties: { token, $insert_id, distinct_id, time, ...p } } of JSON.parse(body)) console.log(new Date(time).toTimeString().slice(0, 8), event, JSON.stringify(p)); return Response.json({ status: 1 }); };
const headers = Object.fromEntries(String(await file('./site/_headers')).split(/\r?\n/).slice(1).filter(Boolean).map(l => l.trim().split(/: (.*)/).slice(0, 2)));
const KINDS = { '/': ['index.html', 'text/html'], '/watch.js': ['watch.js', 'text/javascript'], '/mend.js': ['mend.js', 'text/javascript'], '/watch.css': ['watch.css', 'text/css'] };
createServer(async (q, s) => {
  const url = new URL(q.url, `http://127.0.0.1:${PORT}`), door = url.pathname === '/api/rec' ? (r) => record(r, store, GAME) : url.pathname === '/api/stats' ? (r) => stats(r, { token: '0'.repeat(32), host: 'api.mixpanel.com' }, GAME, print) : url.pathname === '/api/watch' ? (r) => watch(r, store, key) : null;
  try {
    if (!door) { const f = KINDS[url.pathname]; if (!f) { s.writeHead(404); return s.end(); } s.writeHead(200, { ...headers, 'content-type': f[1] + '; charset=utf-8' }); return s.end(await file('./site/' + f[0])); }
    const body = []; for await (const b of q) body.push(b);
    const r = await door(new Request(url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(body) }));
    s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e); s.writeHead(500); s.end(); }
}).listen(PORT, '127.0.0.1', () => console.log(`Films: http://127.0.0.1:${PORT}${process.env.PLAYTEST_KEY ? '' : `   password for this run: ${key}`}`));
