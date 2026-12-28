// The films' store on this computer, for trying the recording out: node tools/playtest/local.mjs
// Then the game with ?rec (http://127.0.0.1:8765/?rec), and the films at http://127.0.0.1:8766. All is forgotten when it stops.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { record, watch } from './core.mjs';
const kept = new Map(), key = process.env.PLAYTEST_KEY || randomBytes(9).toString('hex'), PORT = 8766, GAME = ['http://127.0.0.1:8765', 'http://localhost:8765'];
const store = { // speaks like Netlify's
  async set(k, v) { kept.set(k, v); }, async setJSON(k, v) { kept.set(k, JSON.stringify(v)); }, async delete(k) { kept.delete(k); },
  async get(k, o) { const v = kept.get(k); return v === undefined ? null : o?.type === 'json' ? JSON.parse(v) : v; },
  async getMetadata(k) { return kept.has(k) ? {} : null; },
  async list({ prefix = '', directories } = {}) { const ks = [...kept.keys()].filter(k => k.startsWith(prefix)); return directories ? { blobs: [], directories: [...new Set(ks.map(k => k.split('/')[0]))] } : { blobs: ks.map(key => ({ key })) }; },
};
const KINDS = { '/': ['index.html', 'text/html'], '/watch.js': ['watch.js', 'text/javascript'], '/watch.css': ['watch.css', 'text/css'] };
createServer(async (q, s) => {
  const url = new URL(q.url, `http://127.0.0.1:${PORT}`), door = url.pathname === '/api/rec' ? (r) => record(r, store, GAME) : url.pathname === '/api/watch' ? (r) => watch(r, store, key) : null;
  try {
    if (!door) { const f = KINDS[url.pathname]; if (!f) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': f[1] + '; charset=utf-8' }); return s.end(await readFile(new URL('./site/' + f[0], import.meta.url))); }
    const body = []; for await (const b of q) body.push(b);
    const r = await door(new Request(url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(body) }));
    s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
  } catch (e) { console.error(e); s.writeHead(500); s.end(); }
}).listen(PORT, '127.0.0.1', () => console.log(`Films: http://127.0.0.1:${PORT}${process.env.PLAYTEST_KEY ? '' : `   password for this run: ${key}`}`));
