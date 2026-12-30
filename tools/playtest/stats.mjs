// The game's counts on their way to Mixpanel (js/engine/stats.js sends them). This door holds the project's token, so it is not in the
// game's code, and lets through only what is on this list: anybody on the internet can knock here. The player's address is not passed on.
const PLAYERS = ['https://yuvalsapir1111.github.io']; // only the game's own page
const HOSTS = ['api.mixpanel.com', 'api-eu.mixpanel.com', 'api-in.mixpanel.com'];
const KNOWN = new Set(['game_open', 'run_start', 'opening_step', 'opening_skip', 'opening_done', 'body_taken', 'body_lost', 'fight_start', 'fight_end', 'fight_left', 'tutorial_move', 'town_first', 'buy_weapon', 'buy_shield', 'buy_armour', 'buy_potion', 'buy_passive', 'bought', 'run_end', 'leave']);
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/, KEY = /^[a-z][a-zA-Z_]{0,31}$/, WORD = /^[\w .:/-]{0,40}$/;
const TOKEN = /^[0-9a-f]{32}$/; // Mixpanel says yes to any token at all, and what comes with a wrong one is lost: better to say no here
const SIZE = 24000, EVENTS = 30, PROPS = 60, OLD = 6 * 3600e3; // bytes a letter, events in it, properties of one, ms an event may have waited
const say = (body, status = 200, more = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...more } });

// numbers, yes/no and short plain words; anything else is dropped
const clean = (p) => Object.fromEntries(Object.entries(p && typeof p === 'object' && !Array.isArray(p) ? p : {}).slice(0, PROPS)
  .filter(([k, v]) => KEY.test(k) && k !== 'token' && k !== 'time' && k !== 'ip' && (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && WORD.test(v)))));

export async function stats(req, { token, host }, players = PLAYERS, send = fetch) {
  const from = req.headers.get('origin');
  if (!players.includes(from)) return say({ error: 'not from the game' }, 403);
  const open = { 'access-control-allow-origin': from, vary: 'origin' };
  if (req.method !== 'POST') return say({ error: 'only POST' }, 405, open);
  if (!TOKEN.test((token || '').trim()) || !HOSTS.includes(host)) return say({ error: 'not connected yet' }, 503, open);
  if (+(req.headers.get('content-length') || 0) > SIZE) return say({ error: 'too big' }, 413, open);
  let d; try { const t = await req.text(); if (t.length > SIZE) return say({ error: 'too big' }, 413, open); d = JSON.parse(t); } catch { return say({ error: 'bad letter' }, 400, open); }
  if (!d || !ID.test(d.who) || !Array.isArray(d.ev)) return say({ error: 'bad letter' }, 400, open);
  const now = Date.now(), visit = ID.test(d.visit) ? d.visit : 'none';
  const events = d.ev.slice(0, EVENTS).filter((e) => Array.isArray(e) && KNOWN.has(e[0])).map(([event, ago, props]) => ({
    event, properties: { ...clean(props), token: token.trim(), distinct_id: d.who, visit, time: now - Math.min(OLD, Math.max(0, Math.round(+ago) || 0)), $insert_id: crypto.randomUUID() },
  }));
  if (!events.length) return say({ ok: true, taken: 0 }, 200, open);
  try { // ip=0: Mixpanel makes no place out of an address
    const r = await send(`https://${host}/track?verbose=1&ip=0`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'text/plain' }, body: JSON.stringify(events) });
    const a = await r.json().catch(() => ({}));
    if (!r.ok || a.status !== 1) { console.error('Mixpanel said', r.status, String(a.error || '').slice(0, 200)); return say({ error: 'not taken' }, 502, open); }
  } catch (e) { console.error('Mixpanel is away', e.message); return say({ error: 'not taken' }, 502, open); }
  return say({ ok: true, taken: events.length }, 200, open);
}
