// The two doors on Cloudflare: the pictures in a private R2 bucket, the list of films in a D1 database (core.mjs).
import { record, watch } from './core.mjs';

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url), rec = pathname === '/api/rec';
    if (!rec && pathname !== '/api/watch') return new Response('not found', { status: 404 });
    const { success } = await (rec ? env.REC : env.WATCH).limit({ key: req.headers.get('cf-connecting-ip') || 'nobody' });
    if (!success) return new Response('{"error":"too often"}', { status: 429, headers: { 'content-type': 'application/json' } });
    const store = { files: env.FILMS, db: env.DB };
    return rec ? record(req, store) : watch(req, store, env.PLAYTEST_KEY);
  },
};
