// PARAXITICAL — what players do, counted for the team in Mixpanel (December 30, Ofek): where a new player stops, which fights
// are lost, what is bought. Counts only: no name, no picture, no address, nothing typed. A player is a random number that
// this browser made up, and Settings turns it off.
// It goes to our own door on Cloudflare (tools/playtest/stats.mjs), which holds the project's token and passes it on: the token is
// not in the game, and nothing of Mixpanel's runs in the page.
// Never counted: this computer, the team's ?dev link, the speed test, a scripted browser. On this computer ?stats sends to
// tools/playtest/local.mjs, which prints it.
// A new event or a new property: send it with stat() and add the event's name to KNOWN in tools/playtest/stats.mjs.
const HERE = ['localhost', '127.0.0.1'].includes(location.hostname), Q = new URLSearchParams(location.search);
const API = HERE ? 'http://127.0.0.1:8766/api/stats' : 'https://paraxitical-playtest.paraxitical.workers.dev/api/stats';
const WHO = 'paraxitical.player', OFF = 'paraxitical.noStats', EVERY = 20000, FULL = 25, LONGEST = 200; // ms between two letters; events in one; events that may wait
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* no memory in this browser */ } };

const team = HERE ? !Q.has('stats') : Q.has('dev') || navigator.webdriver || Q.has('bench') || location.hash === '#bench';
const asked = navigator.globalPrivacyControl || navigator.doNotTrack === '1'; // the browser itself says: do not follow me
let off = team || asked || read(OFF) === '1', closed = false; // closed: the door said no, so this visit is not counted
let line = [], who = null, tally = null;
const visit = crypto.randomUUID?.() || String(Math.random()), born = performance.now();

export const statsOn = () => !off || (team && read(OFF) !== '1' && !asked); // (what Settings shows)
export function setStats(on) { keep(OFF, on ? null : '1'); if (!on) { line = []; keep(WHO, null); who = null; } off = team || asked || !on; }

// one thing that happened. props: numbers, yes/no and short words
export function stat(ev, props = {}) {
  if (off || closed) return;
  line.push([ev, performance.now(), props]); if (line.length > LONGEST) line.shift();
  if (line.length >= FULL) post();
}
function post(last = false) {
  if (off || closed || !line.length) return;
  const old = !!read(WHO); who ||= read(WHO) || crypto.randomUUID?.(); if (!who) { closed = true; return; } if (!old) keep(WHO, who);
  const now = performance.now(), sent = line.splice(0, FULL);
  const body = JSON.stringify({ who, visit, ev: sent.map(([ev, t, p]) => [ev, Math.round(now - t), p]) }); // (how long ago: a computer's clock may be wrong)
  if (last) { navigator.sendBeacon?.(API, body); return; }
  fetch(API, { method: 'POST', body, keepalive: true }).then((r) => {
    if (r.ok) return; if (r.status !== 429 && r.status !== 502) closed = true; else throw r.status;
  }).catch(() => { line = sent.concat(line).slice(-LONGEST); }); // (no line, or too busy: the next letter takes it along)
}

// the game's own notes (log() in js/tutorial/teach.js): the opening's steps go out one by one, gifts are only added up for the fight
const seen = new Set();
export function noted(ev, d) {
  if (off || closed) return;
  if (ev === 'opening') { const step = `${d.fight ? d.fight + ' ' : ''}${d.beat}`; if (d.beat === 'over') stat('opening_done', { secs: Math.round((performance.now() - born) / 1000) }); else if (!seen.has(step)) { seen.add(step); stat('opening_step', { step }); } }
  else if (ev === 'move') { if (!seen.has('move ' + d.id)) { seen.add('move ' + d.id); stat('tutorial_move', { move: d.id }); } } // the first time each one works
  else if (ev === 'opening_skip') stat('opening_skip', { step: String(d.step ?? ''), state: d.state });
  else if (tally) {
    if (ev === 'cast') tally['cast_' + d.id] = (tally['cast_' + d.id] || 0) + 1;
    else if (ev === 'fizzle') tally.missed_strokes++;
    else if (ev === 'hint') tally.hints++;
  }
}

// a fight: from here to fightEnd. mission: the job; g: the game (js/game/game.js)
export function fightStart(g, m, place, lesson) {
  tally = null; if (off || closed) return;
  const h = g.host, what = { job: m.tower ? 'tower' : lesson ? 'opening' : m.boss ? 'boss' : m.type, tier: m.tier || 'none', place, boss: m.boss || 'none', floor: m.tower || 0, jobs_done: g.run.missionsDone, bosses_dead: g.run.decreeStep, body: h?.archetype || 'none', weapon: h?.weapon || 'none', run: (g.meta.runs || 0) + 1 };
  stat('fight_start', what); tally = { ...what, missed_strokes: 0, hints: 0 };
}
export function fightEnd(b, more = {}) {
  if (!tally || !b) return;
  const h = b.host; stat('fight_end', { ...tally, won: !!b.result?.win, secs: Math.round(b.t || 0), kills: b.stats.kills, health_left: Math.round(100 * Math.max(0, h.hp) / (h.hpMax || 1)), ...more }); tally = null;
}

// app: where the player is when the page closes
export function startStats(app) {
  if (off) return;
  const phone = matchMedia('(pointer: coarse)').matches;
  stat('game_open', { returning: !!read(WHO), runs: app.game.meta.runs || 0, device: phone ? 'phone' : 'computer', width: innerWidth, height: innerHeight, saved_run: !!app.game.hasSavedRun?.() });
  setInterval(post, EVERY);
  let left = false;
  window.addEventListener('pagehide', () => { if (!left) { left = true; stat('leave', { where: app.film ? 'film' : app.giant ? 'giant' : app.training ? 'practice' : app.state, jobs_done: app.game.run?.missionsDone ?? 0, tutorial: !!app.game.run?.tutorial, secs: Math.round((performance.now() - born) / 1000) }); } while (line.length && !off && !closed) post(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) post(true); }); // (a phone may never say goodbye)
}
