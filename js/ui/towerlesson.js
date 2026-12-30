// PARAXITICAL — the Tower's practice climb: about ten seconds on the Tower's own pages, where the player presses the real buttons and sees what they do, and nothing is at stake
// (December 30. Omer on the tour in words: "all just text"; on the film: "it doesn't explain the actual buttons"; on a practice climb with sentences: "way too much text", but "to actually guide
// through clicking is really nice". Ofek on the one with 10 clicks and four clips: laggy, really long, and the point is still not clear). So: FIVE CLICKS, FOUR WORDS AT MOST, ONE POINT:
// climb for a bigger prize, or leave and keep what you have. The same choice is made twice, badly hurt with the same prize: climbing on loses it all, leaving keeps it all.
// It plays the first time the Tower's door is opened (UI.panelTower), and again for whoever presses ▶ beside its name. It never touches the run: the pages are given numbers of their own.
// To stay smooth: no film; the town behind holds still (App.still); and what moves here moves by opacity and transform alone, so the page is never painted again just to glow.
import { TOWER } from '../game/data.js';
import { SFX } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { TAP } from './common.js';

const GUARD = 350, HURT = 0.18; // GUARD: ms in which a click still belongs to what came before; HURT: the health the body has left when the choice comes
let live = false;
export async function towerLesson(ui) {
  if (live) return; live = true; ui.app.still = true;
  const g = ui.game, h = g.host, E = TOWER.relicEvery;
  const pot = { floor: E, le: 0, xp: 0, relics: [], hpFrac: HURT }; for (let i = 1; i <= E; i++) { const p = g.towerPrize(i, 0); pot.le += p.le; pot.xp += p.xp; if (p.relic) pot.relics.push(p.relic); }
  const el = document.createElement('div'); el.className = 'tg'; el.innerHTML = `<div class="tg-hole"><div class="hand">${TAP}</div></div><div class="tg-say"></div><div class="tg-top"><b>Practice</b><div class="tg-dots"></div></div><button class="btn tg-skip">Skip ▸▸</button>`;
  const $ = (s) => el.querySelector(s), hole = $('.tg-hole'), say = $('.tg-say'); document.body.append(el);
  let step = null, over = false, born = 0, raf = 0, gone = 0, timers = [], was = '';
  const every = (ms, f) => { const id = setInterval(f, ms); timers.push(id); return id; }, still = () => { timers.forEach(clearInterval); timers = []; };

  // the light follows its thing, and the line stands where there is room beside it
  const at = () => step && ui.over.querySelector(step.at);
  const place = () => {
    raf = requestAnimationFrame(place); if (!step) return;
    const o = at(); if (!o) { if (++gone > 60) stop(); return; } gone = 0; // (something else took the page's place)
    const r = o.getBoundingClientRect(), key = [r.left, r.top, r.width, r.height, innerWidth, innerHeight, say.textContent].join(); if (key === was) return; was = key;
    const P = 8, W = innerWidth, H = innerHeight, x = r.left - P, y = r.top - P, w = r.width + P * 2, ht = r.height + P * 2;
    Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: ht + 'px' });
    const sw = say.offsetWidth, sh = say.offsetHeight, G = 26, T = 70, cx = Math.max(12, Math.min(W - sw - 12, r.left + r.width / 2 - sw / 2)), cy = Math.max(T, Math.min(H - sh - 12, r.top + r.height / 2 - sh / 2));
    const spots = { under: [cx, y + ht + G], over: [cx, y - sh - G], right: [x + w + G * 2, cy], left: [x - sw - G, cy] }, fits = ([a, b]) => a >= 8 && a + sw <= W - 8 && b >= T - 8 && b + sh <= H - 8;
    const s = [step.side, 'under', 'over', 'right', 'left'].map(k => spots[k]).find(p => p && fits(p)) || [cx, H - sh - 12]; say.style.left = s[0] + 'px'; say.style.top = s[1] + 'px';
  };
  let resolve = null, reject = null;
  const STOP = Symbol('stop'), stop = () => { if (over) return; over = true; reject?.(STOP); };
  const next = () => { if (!resolve || performance.now() - born < GUARD) return; const f = resolve; resolve = reject = null; SFX.good?.(); f(); };
  const nudge = () => { if (!resolve || performance.now() - born < GUARD) return; el.classList.remove('tg-wrong'); void el.offsetWidth; el.classList.add('tg-wrong'); };
  let k = 0; const N = 5;
  const light = (S, press) => { still(); step = S; born = performance.now(); gone = 0; el.classList.remove('tg-wrong'); el.classList.toggle('tg-press', press); say.innerHTML = S.t || ''; say.classList.remove('in'); void say.offsetWidth; say.classList.toggle('in', !!S.t); };
  // one click: at = what is lit, t = its few words
  const click = (at, t, side, cls = '') => new Promise((ok, no) => {
    if (over) return no(STOP); say.className = 'tg-say ' + cls; light({ at, t, side }, true); resolve = ok; reject = no;
    $('.tg-dots').innerHTML = Array.from({ length: N }, (_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join(''); k++;
  });
  // what the click did: for a moment the light stands on the thing that changes
  const look = (at, ms, f) => new Promise((ok, no) => { if (over) return no(STOP); light({ at }, false); reject = no; f?.(); setTimeout(ok, ms); });
  const keys = (e) => { e.stopImmediatePropagation(); if (e.key === 'Escape') return stop(); if (['Enter', ' '].includes(e.key)) { e.preventDefault(); if (!e.repeat && step) next(); } };
  el.addEventListener('pointerdown', (e) => { e.stopPropagation(); ui.app.wakeAudio(); });
  el.addEventListener('click', (e) => {
    e.stopPropagation(); if (e.target.closest('.tg-skip')) return stop(); if (!step) return;
    const r = hole.getBoundingClientRect(), on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; on ? next() : nudge();
  });
  window.addEventListener('keydown', keys, true); place();

  const page = () => { ui.over.innerHTML = ''; ui.towerBreak(null, () => {}, () => {}, { t: pot, age: h.age + E }); }, end = (won) => { ui.over.innerHTML = ''; ui.towerEnd(won, pot, () => {}); };
  // the health falls from full to what is left of it
  const drop = () => { const b = ui.over.querySelector('.tb-body .t-hp .bar i'); b.animate([{ transform: `scaleX(${1 / HURT})` }, { transform: 'none' }], { duration: 800, easing: 'ease-in', fill: 'backwards' }); SFX.thunk(); };
  try {
    ui.over.innerHTML = ''; const show = ui.panelTower(true);
    await click('[data-act="tower"]', 'Climb: bigger prize', 'over');
    await look('.towerp .panel', E * 230 + 700, () => { let n = 0; every(230, () => { if (n < E) { show(++n); SFX.tick(0.6 + n / E); } }); });
    page(); await look('.tb-body', 1200, drop);
    await click('.tb-way.no', 'Badly hurt. Climb on?', 'left', 'no');
    SFX.houseWins(); end(false); await click('.tcard', 'Died: all lost', 'under', 'no');
    page(); await click('.tb-way.ok', 'Leave: keep it', 'right', 'ok');
    SFX.jackpot(1); end(true); await click('.tcard', 'All yours', 'under', 'ok');
  } catch (e) { if (e !== STOP) console.error(e); }
  // over, or skipped: the real door
  live = false; over = true; step = null; resolve = null; still(); cancelAnimationFrame(raf); window.removeEventListener('keydown', keys, true); el.remove(); ui.app.still = false;
  ui.firstTime('towerLesson'); if (ui.app.state === 'town') { ui.over.innerHTML = ''; ui.panelTower(); }
}
