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
const seen = new Set(); let stepT = born; // stepT: when the last step came (secs: how long the player was in the one before)
export function noted(ev, d) {
  if (off || closed) return;
  if (ev === 'opening') { const step = `${d.fight ? d.fight + ' ' : ''}${d.beat}`; if (d.beat === 'over') stat('opening_done', { secs: Math.round((performance.now() - born) / 1000) }); else if (!seen.has(step)) { seen.add(step); const now = performance.now(); stat('opening_step', { step, secs: Math.round((now - stepT) / 1000) }); stepT = now; } }
  else if (ev === 'move') { if (!seen.has('move ' + d.id)) { seen.add('move ' + d.id); stat('tutorial_move', { move: d.id }); } } // the first time each one works
  else if (ev === 'opening_skip') stat('opening_skip', { step: String(d.step ?? ''), state: d.state });
  else if (tally) {
    if (ev === 'cast') tally['cast_' + d.id] = (tally['cast_' + d.id] || 0) + 1;
    else if (ev === 'fizzle') tally.missed_strokes++;
    else if (ev === 'hint') tally.hints++;
  }
}

// a fight: from here to fightEnd. mission: the job; g: the game (js/game/game.js)
// For the balance: what the game itself promised (readiness: safe, fight, deadly) stands beside how the fight went (feel), with how
// strong the player was and which foe did the harm. hurts: harm by each kind of foe, in health; low: the least health there was, 0 to 1
let hurts = {}, low = 1, last = 'none', hits = 0;
const pct = (v) => Math.round(100 * Math.max(0, v));
export function fightStart(g, m, place, lesson) {
  tally = null; if (off || closed) return;
  const h = g.host, r = g.run, e = g.hostEffective(), odds = lesson ? null : g.readiness(m), start = m.tower ? r.tower?.hpFrac ?? 1 : 1, gifts = Object.values(r.spells || {}).filter((t) => t > 0);
  const what = { job: m.tower ? 'tower' : lesson ? 'opening' : m.boss ? 'boss' : m.type, tier: m.tier || 'none', place, boss: m.boss || 'none', floor: m.tower || 0, jobs_done: r.missionsDone, bosses_dead: r.decreeStep, body: h?.archetype || 'none', weapon: h?.weapon || 'none', run: (g.meta.runs || 0) + 1,
    expected: odds?.level || 'none', odds: odds ? Math.round(Math.min(9, odds.ratio) * 10) / 10 : 0, age: Math.round(h?.age || 0), health_max: Math.round(e.hpMax), health_start: pct(start), gifts: gifts.length, gift_levels: gifts.reduce((n, t) => n + t, 0), purse: Math.round(r.le) };
  hurts = {}; low = start; last = 'none'; hits = 0;
  stat('fight_start', what); tally = { ...what, missed_strokes: 0, hints: 0 };
}
// a blow landed on the player's body (hurtHost in js/battle/combat.js). No src: an arrow, a fire, a puddle. What the last blow had too much is not counted
export function fightHurt(h, dmg, src) {
  if (!tally) return;
  last = src?.kind || 'shot_or_fire'; hurts[last] = (hurts[last] || 0) + dmg + Math.min(0, h.hp); hits++; low = Math.min(low, Math.max(0, h.hp) / (h.hpMax || 1));
}
function fightSum(b) {
  const h = b.host, all = Object.entries(hurts).sort((x, y) => y[1] - x[1]), great = b.enemies.find((e) => e.boss);
  return { ...tally, secs: Math.round(b.t || 0), kills: b.stats.kills, health_left: pct(h.hp / (h.hpMax || 1)), lowest_health: pct(low), harm: pct(all.reduce((n, x) => n + x[1], 0) / (h.hpMax || 1)), hits, worst_foe: all[0]?.[0] || 'none', wave: Math.max(0, b.waveIdx) + 1, waves: b.waves.length + (b.mission.boss ? 1 : 0), boss_left: great ? pct(great.hp / (great.hpMax || 1)) : b.mission.boss && !b.result?.win ? 100 : 0 };
}
// feel, by the least health in the fight: 70% and more was too easy, under 30% was close. The opening can't be lost, so it says nothing
export function fightEnd(b, more = {}) {
  if (!tally || !b) return;
  const won = !!b.result?.win, s = fightSum(b); s.wave = Math.min(s.wave, s.waves);
  stat('fight_end', { ...s, won, feel: s.job === 'opening' ? 'none' : !won ? 'lost' : low >= 0.7 ? 'too_easy' : low >= 0.3 ? 'fair' : 'close', killed_by: won ? 'none' : last, ...more }); tally = null;
}

// app: where the player is when the page closes
export function startStats(app) {
  if (off) return;
  const phone = matchMedia('(pointer: coarse)').matches;
  stat('game_open', { returning: !!read(WHO), runs: app.game.meta.runs || 0, device: phone ? 'phone' : 'computer', width: innerWidth, height: innerHeight, saved_run: !!app.game.hasSavedRun?.() });
  setInterval(post, EVERY);
  let left = false;
  window.addEventListener('pagehide', () => { if (!left) { left = true; if (tally && app.battle && !app.battle.result) stat('fight_left', fightSum(app.battle)); stat('leave', { where: app.film ? 'film' : app.giant ? 'giant' : app.training ? 'practice' : app.state, jobs_done: app.game.run?.missionsDone ?? 0, tutorial: !!app.game.run?.tutorial, secs: Math.round((performance.now() - born) / 1000) }); } while (line.length && !off && !closed) post(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) post(true); }); // (a phone may never say goodbye)
}
