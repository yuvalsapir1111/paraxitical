// PARAXITICAL — the Tower's practice climb: a minute and a half on the Tower's own pages, where the player presses every button and sees what it does, and nothing is at stake
// (December 30. Omer on the tour in words: "all just text"; the team on the film that came next: "it doesn't explain the actual buttons of the game and what each thing means").
// One thing is lit at a time, with a line of what it is. Up two floors, a death that empties the prize, and the same floor again with Leave, so that both ends have been seen.
// Between the pages a few seconds of film show what the button did (assets/film/tower-*.mp4; without them the pages simply follow each other).
// It plays the first time the Tower's door is opened (UI.panelTower), and again for whoever presses "How it works" there. It never touches the run: the pages are given numbers of their own.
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
const word = (icon, name, what, cls = '') => `<div class="tg-word ${cls}"><i>${icon}</i><b>${name}</b><span>${what}</span></div>`;

export async function towerLesson(ui) {
  if (live) return; live = true;
  const g = ui.game, h = g.host, SHUT = g.constructor.TOWER_SHUT, E = TOWER.relicEvery, films = load();
  const pot = (n) => { let le = 0, xp = 0; for (let i = 1; i <= n; i++) { const p = g.towerPrize(i); le += p.le; xp += p.xp; } return { floor: n, le, xp, relics: [], hpFrac: n === 1 ? 0.8 : 0.55 }; };
  const el = document.createElement('div'); el.className = 'tg'; el.innerHTML = `<div class="tg-hole"><div class="hand">${TAP}</div></div><div class="tg-say"><p></p><div class="tg-more"></div><button class="btn green tg-ok">Got it ▸</button></div><div class="tg-top"><b>Practice</b><span>Nothing here is real yet</span><div class="tg-dots"></div></div><button class="btn tg-skip">Skip ▸▸</button>`;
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
  const next = () => { if (!resolve || performance.now() - born < GUARD) return; const f = resolve; resolve = reject = null; (step.press ? SFX.good : SFX.tick)?.(); f(); };
  const nudge = () => { if (performance.now() - born < GUARD) return; el.classList.remove('tg-wrong'); void el.offsetWidth; el.classList.add('tg-wrong'); };
  // S: { at: what is lit, t: the line, more: the words of its signs, press: true = the thing itself is pressed (or else "Got it"), show: what moves while it is lit }
  let k = 0; const N = 14;
  const tell = (S) => new Promise((ok, no) => {
    if (over) return no(STOP); still(); step = S; resolve = ok; reject = no; born = performance.now(); gone = 0; el.classList.remove('tg-wrong');
    el.classList.toggle('tg-press', !!S.press); $('p').innerHTML = S.t; $('.tg-more').innerHTML = S.more || ''; $('.tg-ok').textContent = S.ok || 'Got it ▸'; $('.tg-dots').innerHTML = Array.from({ length: N }, (_, i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join(''); k++;
    say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); S.show?.();
  });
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
    e.stopPropagation(); if (e.target.closest('.tg-skip')) return stop(); if (!step) return; if (e.target.closest('.tg-ok')) return next();
    const r = hole.getBoundingClientRect(), on = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; on ? next() : nudge();
  });
  window.addEventListener('keydown', keys, true); place();

  const E1 = g.towerPrize(1), one = pot(1), two = pot(2), page = (t) => { ui.over.innerHTML = ''; ui.towerBreak(null, () => {}, () => {}, { t, age: h.age + t.floor }); }, end = (won) => { ui.over.innerHTML = ''; ui.towerEnd(won, two, () => {}); };
  try {
    const door = () => { ui.over.innerHTML = ''; return ui.panelTower(true); };
    let show = door(); const rise = (a, z, ms = 420) => () => { let n = a; show(n); every(ms, () => { if (n < z) show(++n); }); };
    await tell({ at: '.tr-f[data-n="1"]', press: true, side: 'right', t: `The Tower has ${TOWER.floors} floors. Every floor is one fight.<br><u>Click floor 1.</u>` });
    show(1);
    await tell({ at: '.tr-pot', t: `Win floor 1, and this goes into your prize.`, more: word(GLYPH.essence, 'Essence', 'your life and your money', 'e') + word(GLYPH.xp, 'XP', 'for learning new gifts, your powers', 'x') });
    await tell({ at: `.tr-f[data-n="${E}"]`, press: true, side: 'right', t: `Higher floors add more.<br><u>Click floor ${E}.</u>` });
    rise(1, E, 260)(); await tell({ at: '.tr-pot', t: `See? A bigger prize. Every ${E}th floor has a stronger foe, and also gives a relic.`, more: word(GLYPH.relic, 'Relic', 'a power that stays until this run ends', 'r'), show: rise(1, E, 260) });
    await tell({ at: '.tr-age', t: 'Every floor makes your body one year older. If the bar reaches the skull, the body dies of old age.', show: () => { let n = 1; every(520, () => { n = n >= E ? 1 : n + 1; show(n); }); } });
    show(1); await tell({ at: '[data-act="tower"]', press: true, t: '<u>Press Climb</u> to go in.' });
    await film('win', 0, one.le, 1.8);
    page(one); await tell({ at: '.tb-prize', t: `You won floor 1. This is your prize so far, but it is <b>not yours yet</b>.` });
    await tell({ at: '.tb-body', t: 'Look at your body after every floor.', more: word(GLYPH.vigor, 'Health', 'wounds stay, only a little heals', 'h') + word(GLYPH.hourglass, 'Age', 'one more year each floor', 'a') });
    await tell({ at: '.tb-way.no', press: true, side: 'left', t: `<b class="no">Climb</b> is one more fight, for a bigger prize.<br><u>Press it.</u>` });
    await film('up', one.le, two.le, 2.87);
    page(two); await tell({ at: '.tb-way.no', press: true, side: 'left', t: `Your prize grew to ${two.le}. Now see what happens if you <b class="no">die</b>.<br><u>Press Climb again.</u>` });
    await film('die', two.le, 0, 2.85, 'gone');
    end(false); await tell({ at: '.tcard', side: 'under', t: `You died. <b class="no">The whole prize is gone</b>, this body too, and the Tower is closed for ${SHUT} years.`, ok: 'Go back and try Leave ▸' });
    page(two); await tell({ at: '.tb-way.ok', press: true, side: 'right', t: `Same floor, same prize. This time<br><u>press <b class="ok">Leave</b>.</u>` });
    await film('leave', two.le, two.le, 1.25, 'kept');
    end(true); await tell({ at: '.tcard', side: 'under', t: `You walked out alive. <b class="ok">Now all of it is yours.</b> Climb for more, but leave before you die.` });
    door()(1); await tell({ at: '.tr-how', side: 'under', t: 'That is the whole Tower. To practice again, press this.<br>Next time you press Climb, <b class="no">the fight is real</b>.', ok: 'I am ready ▸' });
  } catch (e) { if (e !== STOP) console.error(e); }
  // over, or skipped: the real door
  live = false; over = true; step = null; still(); cancelAnimationFrame(raf); window.removeEventListener('keydown', keys, true); for (const c of Object.values(films)) c.pause(); el.remove();
  ui.firstTime('towerLesson'); if (ui.app.state === 'town') { ui.over.innerHTML = ''; ui.panelTower(); }
}
