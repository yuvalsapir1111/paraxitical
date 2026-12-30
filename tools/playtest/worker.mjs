// The two doors on Cloudflare: the pictures in a private R2 bucket, the list of films in a D1 database (core.mjs).
// And a third: the game's counts, on their way to Mixpanel (stats.mjs).
import { record, watch } from './core.mjs';
import { stats } from './stats.mjs';

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url), rec = pathname === '/api/rec', count = pathname === '/api/stats';
    if (!rec && !count && pathname !== '/api/watch') return new Response('not found', { status: 404 });
    const { success } = await (rec ? env.REC : count ? env.STATS : env.WATCH).limit({ key: req.headers.get('cf-connecting-ip') || 'nobody' });
    if (!success) return new Response('{"error":"too often"}', { status: 429, headers: { 'content-type': 'application/json' } });
    if (count) return stats(req, { token: env.MIXPANEL_TOKEN, host: env.MIXPANEL_HOST });
    const store = { files: env.FILMS, db: env.DB };
    return rec ? record(req, store) : watch(req, store, env.PLAYTEST_KEY);
  },
};
