// PARAXITICAL — the Tower's practice climb: under a minute on the Tower's own pages, where the player presses every button and sees what it does, and nothing is at stake
// (December 30. Omer on the tour in words: "all just text"; on the film that came next: "it doesn't explain the actual buttons"; on a first practice climb with a sentence or two at every step:
// "way too much text", but "to actually guide through clicking is really nice"). So: EVERY STEP IS A CLICK, WITH FOUR WORDS AT MOST. What a thing means is shown by what moves when it is pressed.
// Between the pages a few seconds of film show what the button did (assets/film/tower-*.mp4; without them the pages simply follow each other).
// It plays the first time the Tower's door is opened (UI.panelTower), and again for whoever presses ▶ beside its name. It never touches the run: the pages are given numbers of their own.
import { TOWER } from '../game/data.js';
import { AUDIO, SFX } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { TAP } from './common.js';

const CLIPS = ['win', 'up', 'die', 'leave'], PATIENCE = 4, GUARD = 350; // PATIENCE: seconds a clip that stands still is waited for; GUARD: ms in which a click still belongs to what came before
let clips = null, live = false;
export function preloadTowerLesson(game) { if (!game.meta.seenTips?.towerLesson) load(); }
function load() {
  if (clips) return clips; clips = {};
  for (const k of CLIPS) { const v = document.createElement('video'); if (!v.canPlayType?.('video/mp4; codecs="avc1.64001f, mp4a.40.2"')) break; v.preload = 'auto'; v.playsInline = true; v.disablePictureInPicture = true; v.src = `assets/film/tower-${k}.mp4`; v.load(); clips[k] = v; }
  return clips;
}
export async function towerLesson(ui) {
  if (live) return; live = true;
  const g = ui.game, h = g.host, SHUT = g.constructor.TOWER_SHUT, E = TOWER.relicEvery, films = load();
  const pot = (n) => { let le = 0, xp = 0; for (let i = 1; i <= n; i++) { const p = g.towerPrize(i); le += p.le; xp += p.xp; } return { floor: n, le, xp, relics: [], hpFrac: n === 1 ? 0.8 : 0.55 }; };
  const el = document.createElement('div'); el.className = 'tg'; el.innerHTML = `<div class="tg-hole"><div class="hand">${TAP}</div></div><div class="tg-say"></div><div class="tg-top"><b>Practice</b><div class="tg-dots"></div></div><button class="btn tg-skip">Skip ▸▸</button>`;
  const $ = (s) => el.querySelector(s), hole = $('.tg-hole'), say = $('.tg-say'); document.body.append(el);
  let step = null, over = false, born = 0, raf = 0, gone = 0, timers = [];
  const every = (ms, f) => { const id = setInterval(f, ms); timers.push(id); return id; }, still = () => { timers.forEach(clearInterval); timers = []; };

  // the light follows its thing, and the line stands where there is room beside it
  const at = () => step && ui.over.querySelector(step.at);
  const place = () => {
    raf = requestAnimationFrame(place); if (!step) return;
    const o = at(); if (!o) { if (++gone > 60) stop(); return; } gone = 0; // (something else took the page's place)
    const r = o.getBoundingClientRect(), P = step.pad ?? 8, W = innerWidth, H = innerHeight, x = r.left - P, y = r.top - P, w = r.width + P * 2, ht = r.height + P * 2;
    Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: ht + 'px' });
    const sw = say.offsetWidth, sh = say.offsetHeight, G = 26, T = 70, cx = Math.max(12, Math.min(W - sw - 12, r.left + r.width / 2 - sw / 2)), cy = Math.max(T, Math.min(H - sh - 12, r.top + r.height / 2 - sh / 2));
    const spots = { under: [cx, y + ht + G], over: [cx, y - sh - G], right: [x + w + G * 2, cy], left: [x - sw - G, cy] }, fits = ([a, b]) => a >= 8 && a + sw <= W - 8 && b >= T - 8 && b + sh <= H - 8;
    const s = [step.side, 'under', 'over', 'right', 'left'].map(k => spots[k]).find(p => p && fits(p)) || [cx, H - sh - 12]; say.style.left = s[0] + 'px'; say.style.top = s[1] + 'px';
  };
  let resolve = null, reject = null;
  const STOP = Symbol('stop'), stop = () => { if (over) return; over = true; reject?.(STOP); };
  const next = () => { if (!resolve || performance.now() - born < GUARD) return; const f = resolve; resolve = reject = null; SFX.good?.(); f(); };
  const nudge = () => { if (!resolve || performance.now() - born < GUARD) return; el.classList.remove('tg-wrong'); void el.offsetWidth; el.classList.add('tg-wrong'); };
  let k = 0; const N = 10;
  const light = (S, press) => { still(); step = S; born = performance.now(); gone = 0; el.classList.remove('tg-wrong'); el.classList.toggle('tg-press', press); say.innerHTML = S.t || ''; say.classList.remove('in'); void say.offsetWidth; say.classList.toggle('in', !!S.t); };
  // one click: at = what is lit, t = its few words
  const click = (at, t, side, cls = '') => new Promise((ok, no) => {
    if (over) return no(STOP); say.className = 'tg-say ' + cls; light({ at, t, side }, true); resolve = ok; reject = no;
    $('.tg-dots').innerHTML = Array.from({ length: N }, (_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join(''); k++;
  });
  // what the click did: for a moment the light stands on the thing that changes
  const look = (at, ms, f) => new Promise((ok, no) => { if (over) return no(STOP); light({ at }, false); reject = no; f?.(); setTimeout(ok, ms); });
  // a few seconds of film: what the button did. a, z: the prize before and after, and when it changes
  const film = (id, a, z, when, cls = '') => new Promise((ok, no) => {
    if (over) return no(STOP); still(); step = null; const v = films[id]; if (!v || v.error) return ok();
    const box = document.createElement('div'); box.className = 'tg-film'; box.append(v); box.insertAdjacentHTML('beforeend', `<div class="tf-prize"><small>Prize</small><i>${GLYPH.essence}</i><b>${a}</b><em>✓</em></div>`); el.append(box); reject = no;
    let last = -1, wait = 0, done = false, bus = null; const p = box.querySelector('.tf-prize'), end = () => { if (done) return; done = true; clearInterval(iv); v.pause(); setTimeout(() => { box.remove(); bus?.disconnect(); }, 260); box.classList.add('out'); born = performance.now(); ok(); };
    v.currentTime = 0; if (AUDIO.ctx) try { bus = AUDIO.ctx.createGain(); bus.gain.value = AUDIO.sfx; bus.connect(AUDIO.master); (v.node ||= AUDIO.ctx.createMediaElementSource(v)).disconnect(); v.node.connect(bus); } catch (e) { bus = null; }
    const iv = setInterval(() => { if (over || v.error || v.ended) return end(); if (!document.hidden && v.currentTime === last) { if ((wait += 0.05) > PATIENCE) return end(); } else wait = 0; last = v.currentTime; if (last >= when && !p.dataset.on) { p.dataset.on = 1; p.querySelector('b').textContent = z; p.classList.add(cls || 'up'); } }, 50);
    v.play().catch(end);
  });

  const keys = (e) => { e.stopImmediatePropagation(); if (e.key === 'Escape') return stop(); if (['Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat && step) next(); } };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); ui.app.wakeAudio(); });
  el.addEventListener('click', (e) => {
    e.stopPropagation(); if (e.target.closest('.tg-skip')) return stop(); if (!step) return;
    const r = hole.getBoundingClientRect(), on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; on ? next() : nudge();
  });
  window.addEventListener('keydown', keys, true); place();

  const one = pot(1), two = pot(2), page = (t) => { ui.over.innerHTML = ''; ui.towerBreak(null, () => {}, () => {}, { t, age: h.age + t.floor }); }, end = (won) => { ui.over.innerHTML = ''; ui.towerEnd(won, two, () => {}); };
  // a bar that moves from where it was to where it is now
  const drop = (from) => { const b = ui.over.querySelector('.tb-body .t-hp .bar i'), to = b.style.width; b.style.transition = 'none'; b.style.width = from * 100 + '%'; void b.offsetWidth; b.style.transition = 'width 0.8s 0.15s'; b.style.width = to; };
  try {
    ui.over.innerHTML = ''; const show = ui.panelTower(true), CLIMB = '.tb-way.no', LEAVE = '.tb-way.ok';
    await click('.tr-f[data-n="1"]', '1 floor = 1 fight', 'right');
    await look('.tr-pot', 1300, () => show(1));
    await click(`.tr-f[data-n="${E}"]`, 'Higher = more', 'right');
    await look('.tr-pot', 1900, () => { let n = 1; every(230, () => { if (n < E) show(++n); }); });
    await click('.tr-age', '1 floor = 1 year');
    await look('.tr-age', 2300, () => { let n = 0; show(0); every(100, () => { if (n < TOWER.floors) show(++n); }); });
    show(1); await click('[data-act="tower"]', 'Go in', 'over');
    await film('win', 0, one.le, 1.8);
    page(one); await look('.tb-prize', 1300); await click('.tb-body', 'Wounds stay', 'under'); await look('.tb-body', 1200, () => drop(1));
    await click(CLIMB, 'Win more', 'left');
    await film('up', one.le, two.le, 2.87);
    page(two); await look('.tb-prize', 1300); await click(CLIMB, 'And if you die?', 'left', 'no');
    await film('die', two.le, 0, 2.85, 'gone');
    end(false); await click('.tcard', 'All gone', 'under', 'no');
    page(two); await click(LEAVE, 'Now leave', 'right', 'ok');
    await film('leave', two.le, two.le, 1.25, 'kept');
    end(true); await click('.tcard', 'All yours', 'under', 'ok');
  } catch (e) { if (e !== STOP) console.error(e); }
  // over, or skipped: the real door
  live = false; over = true; step = null; resolve = null; still(); cancelAnimationFrame(raf); window.removeEventListener('keydown', keys, true); for (const c of Object.values(films)) c.pause(); el.remove();
  ui.firstTime('towerLesson'); if (ui.app.state === 'town') { ui.over.innerHTML = ''; ui.panelTower(); }
}
