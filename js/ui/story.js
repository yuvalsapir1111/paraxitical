// PARAXITICAL — UI, the story told in pictures: the fire of the dead that fills the purse, and the goal (BEAT ALL 3): the three children of
// the Lord who betrayed him, and the worms of his soul in their chests, both of the opening (js/tutorial/opening.js). Then the Lord's
// own words, a few fights into the first run, and the three again every time one of them dies and its worm goes home.
// They go on from the opening film (js/tutorial/film.js) and look like it: the Eye, the green threads, the light in the chest that beats like a heart.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, BOSSES } from '../game/data.js';
import { eyeSVG } from './icons.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { bossPortrait, chestIn, eyePicture, portrait, wormStrip } from './portraits.js';
import { lifeCandle } from './bodypage.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP } from './common.js';
import { MOUSE } from '../tutorial/coach.js';

// the Lord's Eye over a scene, with its faces: open, shut by pain, still sore from it, and wide open with rage
const lordsEye = () => {
  const face = (lid, pain, color) => { const u = eyePicture(lid, pain); return u ? `<img src="${u}" alt="">` : eyeSVG(lid, color); };
  return { open: face(1, 0), hurt: face(0.22, 1, '#c43a3a'), sore: face(0.7, 0.45, '#c46a4a'), rage: face(1, 1, '#e0602a') };
};

export class UIStory {
  // ---------- the three traitors ----------
  // The Eye, and under it the three who carry his soul, each with one of his worms deep in the chest: a light that beats in there, and a green thread from it to the Eye.
  // Both scenes of them are made of this. words: what stands between the Eye and the three
  threeScene(cls, words, done) {
    this.stopStory();
    const steps = this.game.decree.steps, el = document.createElement('div'), E = lordsEye(); el.className = 'goal-scene ' + cls;
    const figure = (id) => { // the same body as in the fights, not a painting of it; the paintings stand in until the models are here
      const body = bossPortrait(id, this.game.world), src = body || (ART.has('boss_' + id) ? ART.get('boss_' + id) : ''), at = body && chestIn(id) || { x: 50, y: 42 };
      return `<div class="gs-fig ${body ? 'body' : ''}">${src ? `<img src="${src}" alt="">` : GLYPH.boss}<i class="gs-soul" style="left:${at.x}%;top:${at.y}%"></i></div>`;
    };
    el.innerHTML = `<div class="ob-eye">${E.open}</div><div class="gs-t">${words}</div><div class="gs-row">${steps.map(s => `<div class="gs-boss">${figure(s.boss)}<b>${esc(BOSSES[s.boss]?.name || s.name)}</b></div>`).join('')}</div>
      <svg class="gs-ties" aria-hidden="true">${steps.map(() => '<g><path/><path/></g>').join('')}</svg><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, eye = el.querySelector('.ob-eye'), boss = [...el.querySelectorAll('.gs-boss')], ties = [...el.querySelectorAll('.gs-ties g')], line = el.querySelector('.gs-t');
    const at = (t, f) => S.timers.push(setTimeout(f, t * 1000)), again = (x, c) => { x.classList.remove(c); void x.offsetWidth; x.classList.add(c); };
    const mid = (x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    // the threads hang from the Eye to the three chests, wherever the window puts them
    const tie = () => { const [x0, y0] = mid(eye); boss.forEach((b, i) => { const [x, y] = mid(b.querySelector('.gs-soul')), d = `M${x0} ${y0} Q${x0 + (x - x0) * 0.75} ${y0 + (y - y0) * 0.25} ${x} ${y}`; for (const p of ties[i].children) { p.setAttribute('d', d); p.setAttribute('pathLength', 1); } }); };
    tie(); new ResizeObserver(tie).observe(el);
    const look = (face, c) => { eye.innerHTML = E[face]; eye.classList.remove('pain', 'fed'); if (c) again(eye, c); };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 420); done && done(); };
    const wait = (sec) => { const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > sec * 1000) leave(); }); };
    return { el, eye, boss, ties, line, at, again, look, leave, wait };
  }
  // One of them is dead: its worm tears itself out of the chest and climbs its thread, home into the Eye
  soulHome(fell, done) {
    const steps = this.game.decree.steps, n = steps.length - fell - 1, { el, boss, ties, line, at, again, look, leave, wait } = this.threeScene('short', '', done);
    el.classList.add('say'); look('sore');
    boss.forEach((b, i) => { b.classList.add('in', i < fell ? 'dead' : 'met'); if (i >= fell) { b.classList.add('tied'); ties[i].classList.add('on'); } });
    at(0.5, () => { boss[fell].classList.add('torn'); SFX.heartbeat(1.2); });
    at(1.1, () => {
      const b = boss[fell], strip = wormStrip(), fly = document.createElement('i'), way = `path('${ties[fell].firstChild.getAttribute('d')}')`; b.classList.remove('tied', 'torn', 'met'); b.classList.add('dead');
      SFX.rip(); SFX.splatter(0.9); again(el, 'jolt'); fly.className = 'gs-fly'; if (strip) fly.style.backgroundImage = `url(${strip})`; else fly.innerHTML = GLYPH.soul; el.append(fly); fly.style.offsetPath = way;
      fly.animate([['100%', 1, 1, 0], ['88%', 1, 1.25, 0.25], ['6%', 1, 0.5, 0.94], ['0%', 0, 0.3, 1]].map(([offsetDistance, opacity, k, offset]) => ({ offsetDistance, opacity, transform: `scale(${k})`, offset })), { duration: 1300, easing: 'cubic-bezier(0.5, 0, 0.7, 1)', fill: 'both' });
    });
    at(1.9, () => SFX.whisper?.());
    at(2.4, () => { ties[fell].classList.remove('on'); look('open', 'fed'); SFX.possess(); });
    at(2.8, () => { SFX.lord(); line.innerHTML = n > 1 ? `${['', 'ONE', 'TWO', 'THREE', 'FOUR'][n] || n} MORE.` : n === 1 ? 'ONE MORE.' : 'I AM WHOLE AGAIN.'; again(line, 'in'); });
    at(n ? 5.4 : 6.2, leave); wait(0.5);
  }
  // Three fights into the first run the Lord speaks again: why there is a clock. Who the three are is told by the film and by BEAT ALL 3.
  // o.fell: which of the three has just died; then their scene plays instead
  soulScene(o, done) {
    if (o.fell != null) return this.soulHome(o.fell, done);
    this.stopStory();
    const g = this.game, el = document.createElement('div'), E = lordsEye(); el.className = 'soul-scene';
    el.innerHTML = `<div class="ob-eye">${E.sore}</div><div class="ob-line"></div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, line = el.querySelector('.ob-line'), at = (t, f) => S.timers.push(setTimeout(f, t * 1000));
    const say = (t) => { line.innerHTML = t; line.classList.remove('in'); void line.offsetWidth; line.classList.add('in'); };
    let left = false; const leave = () => { if (left) return; left = true; el.classList.add('out'); this.stopTimers(S); setTimeout(() => this.stopStory(S), 420); done && done(); };
    at(0.4, () => { SFX.lord(); say('I AM FADING, MY SON.'); });
    at(3, () => { SFX.lord(); el.querySelector('.ob-eye').innerHTML = E.open; say(`<span class="ob-years">${GLYPH.hourglass}<b>${RULES.runYears - Math.floor(g.run.year)}</b></span> YEARS TO KILL ALL ${g.decree.steps.length}.`); });
    at(5, () => this.askTap(el));
    const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > 500) leave(); });
  }
  // a scene that explains something never closes by itself: once it has said everything, the hand asks for a click
  // (December 28; the cards of js/ui/lessons.js have waited since December 22)
  askTap(el) { el.classList.add('told-all'); }
  stopTimers(S) { S?.timers.forEach(clearTimeout); }
  stopStory(S = this._story) { if (!S) return; this.stopTimers(S); S.el.remove(); if (this._story === S) this._story = null; }

  // the goal, small enough to be always on screen: one worm of the Lord's soul for each great one, struck out once it is dead
  goalPips() {
    const g = this.game, r = g.run, ic = r.decreeId === 'bells' ? GLYPH.soul : GLYPH.boss;
    return `<span class="goal-pips ${r.decreeId === 'bells' ? 'soul' : ''}">${g.decree.steps.map((s, i) => `<i class="${i < r.decreeStep ? 'dead' : i === r.decreeStep ? 'next' : ''}" title="${esc(s.name)}">${ic}</i>`).join('')}</span>`;
  }

  // ---------- the opening's pay: green fire out of the dead, into the purse ----------
  // spots: where they lie on the screen; the purse counts up from one number to the other as the fire arrives
  fireToPurse(spots, from, to, done) {
    this.stopStory();
    const el = document.createElement('div'); el.className = 'fire-pay'; el.innerHTML = `<div class="fp-purse plaque"><span class="flame"></span><b>${Math.round(from)}</b></div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, num = el.querySelector('b'), purse = el.firstChild, N = 18, r = purse.getBoundingClientRect(), goal = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); num.textContent = Math.round(to); el.classList.add('out'); setTimeout(() => this.stopStory(S), 350); done && done(); };
    for (let i = 0; i < N; i++) {
      const p = spots[i % spots.length], f = document.createElement('i'), t = 0.15 + i * 0.07; f.className = 'flame'; el.appendChild(f);
      const x = p.x + (Math.random() - 0.5) * 50, y = p.y + (Math.random() - 0.5) * 30, mx = (x + goal.x) / 2 + (Math.random() - 0.5) * 260, my = Math.min(y, innerHeight * 0.55) - Math.random() * 90;
      f.animate([{ transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 0 }, { transform: `translate(${x}px, ${y - 26}px) scale(3.4)`, opacity: 1, offset: 0.25 }, { transform: `translate(${mx}px, ${my}px) scale(2.8)`, opacity: 1, offset: 0.65 }, { transform: `translate(${goal.x}px, ${goal.y}px) scale(1.6)`, opacity: 0.9 }], { duration: 900, delay: t * 1000, easing: 'ease-in', fill: 'both' });
      S.timers.push(setTimeout(() => { num.textContent = Math.round(from + (to - from) * (i + 1) / N); purse.classList.remove('hit'); void purse.offsetWidth; purse.classList.add('hit'); SFX.tick(); if (i === N - 1) { SFX.jackpot(1); purse.classList.add('full'); } }, (t + 0.9) * 1000));
    }
    S.timers.push(setTimeout(leave, 3300));
  }

  // ---------- the goal, in one picture ----------
  // and why: one after the other the three stand up under the Eye, a light begins to beat in each chest, where the worm is, and the thread to it drains the Eye.
  // Then BEAT ALL 3, and the first of them is lit: the giant that broke the player's first body
  goalScene(done) {
    const n = this.game.decree.steps.length, { el, boss, ties, at, again, look, leave, wait } = this.threeScene('', `BEAT ALL ${n}<small>RIP MY SOUL OUT OF THEIR HEARTS</small>`, done);
    boss.forEach((b, i) => {
      b.classList.add('dark');
      at(0.7 + i * 1.1, () => { b.classList.add('in'); SFX.thud?.(1); ties[i].classList.add('on'); });
      at(1.05 + i * 1.1, () => { b.classList.add('tied'); SFX.heartbeat(1.3); again(el, 'jolt'); look('hurt', 'pain'); });
      at(1.55 + i * 1.1, () => look('sore'));
    });
    const say = 0.7 + n * 1.1 + 0.25; at(say, () => { look('rage'); el.classList.add('say'); boss[0].classList.replace('dark', 'met'); SFX.slam?.(1); SFX.lord(); });
    for (let i = 0; i < 3; i++) at(say + 1 + i * 0.87, () => SFX.heartbeat(0.8));
    at(say + 2.6, () => this.askTap(el)); wait(1.2);
  }
  // ---------- a body is a candle ----------
  // once, after the first job: the body has grown older, its candle burns down to the end, and the worm crawls on into the next one
  bodyTale(done) {
    this.stopStory();
    const g = this.game, h = g.host, span = h.lifespan, from = Math.max(0, h.age - 2), pic = (x) => portrait(x, g.world, null, true);
    const old = { ...h, name: h.name + ' old', age: span - 1 }, next = { ...h, name: 'the next one', archetype: h.archetype === 'butcher' ? 'guard' : 'butcher', look: 2, weapon: 'cleaver', gear: {}, age: 20 };
    const el = document.createElement('div'); el.className = 'tale';
    el.innerHTML = `<div class="tl-body one"><img class="young" src="${pic(h)}" alt=""><img class="aged" src="${pic(old)}" alt=""><div class="tl-candle"></div></div><div class="tl-body two"><img src="${pic(next)}" alt=""><div class="tl-candle"></div></div>
      <i class="tl-worm" style="background-image:url(${wormStrip()})"></i><div class="tl-line"></div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el); el.style.setProperty('--k', innerHeight * 0.6 / 740);
    const S = this._story = { el, timers: [] }, at = (t, f) => S.timers.push(setTimeout(f, t * 1000)), q = (s) => el.querySelector(s), one = q('.one'), two = q('.two'), line = q('.tl-line'), wax = one.querySelector('.tl-candle');
    const say = (t) => { line.textContent = t; line.classList.remove('in'); void line.offsetWidth; line.classList.add('in'); };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 420); done && done(); };
    let shown = -1; const show = (v) => { v = Math.round(v); if (v !== shown) { shown = v; wax.innerHTML = lifeCandle(v, span, ''); one.style.setProperty('--old', Math.max(0, (v / span - 0.45) / 0.55)); } };
    const burn = (a, b, sec, then) => { const t0 = performance.now(), f = () => { if (left || !el.isConnected) return; const k = Math.min(1, (performance.now() - t0) / 1000 / sec); show(a + (b - a) * k); if (k < 1) requestAnimationFrame(f); else then?.(); }; f(); };
    show(from); two.querySelector('.tl-candle').innerHTML = lifeCandle(20, span, '');
    at(0.5, () => { say('EVERY FIGHT, YOUR BODY GROWS OLD.'); burn(from, h.age, 0.7); SFX.tick(); });
    at(2.4, () => burn(h.age, span, 1.8, () => { one.classList.add('dead'); SFX.hostDeath?.(); }));
    at(4.8, () => { say('YOU TAKE A NEW ONE.'); el.classList.add('crawl'); SFX.squelch?.(0.8); }); at(5.6, () => SFX.squelch?.(0.6));
    at(6.7, () => { two.classList.add('mine'); SFX.possess(); }); at(7.6, () => this.askTap(el));
    const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > 1000) leave(); });
  }
  // one big word in the middle of the fight, gone in a moment
  bigWord(t, cls = '', small = '') { const el = document.createElement('div'); el.className = 'big-word ' + cls; el.textContent = t; if (small) el.appendChild(document.createElement('small')).textContent = small; document.body.appendChild(el); setTimeout(() => el.remove(), cls.includes('long') ? 4700 : cls ? 3300 : 1500); }

  // a movement key was pressed: a picture of the mouse, and that it is all there is
  mouseOnly(small) {
    document.querySelector('.mouse-only')?.remove();
    const el = document.createElement('div'); el.className = 'mouse-only';
    el.innerHTML = `<svg viewBox="-24 -34 48 68">${MOUSE}</svg><div><b>PLAY WITH THE MOUSE</b><small>${small}</small></div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 3200);
  }

  // a weight, for a foe the worm can't lift; the arrow says how to change that, once the worm knows
  weightSVG() { return `<svg viewBox="0 0 60 78"><circle cx="30" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="5"/><path d="M14 22 H46 L56 54 H4 Z" fill="currentColor"/><path class="hm-x" d="M20 31 L40 46 M40 31 L20 46" stroke="#1a0c08" stroke-width="5" stroke-linecap="round"/><path class="hm-down" d="M30 58 V72 M22 65 L30 74 L38 65" fill="none" stroke="#f0c860" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`; }

  // ---------- the opening is over: every place in town lights up ----------
  townOpen() {
    const H = this.root.querySelector('.hamlet'); if (!H) return;
    H.classList.add('all-open'); SFX.lord(); SFX.jackpot(1);
    const el = document.createElement('div'); el.className = 'town-open'; el.textContent = 'THE TOWN IS YOURS';
    document.body.appendChild(el); setTimeout(() => el.remove(), 2600);
  }
}
