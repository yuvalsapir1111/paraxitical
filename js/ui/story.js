// PARAXITICAL — UI, the story told in pictures: the fire of the dead that fills the purse, and the goal (BEAT ALL 3): the three bells
// that burn the Lord, and who rings them, both of the opening (js/tutorial/opening.js). Then the Lord's own first words, a few
// fights into the first run, and the bells again every time one of the great ones dies.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, BOSSES } from '../game/data.js';
import { eyeSVG } from './icons.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { bossPortrait, eyePicture, portrait, wormStrip } from './portraits.js';
import { lifeCandle } from './bodypage.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP } from './common.js';
import { MOUSE } from '../tutorial/coach.js';

const BELL = `<svg viewBox="0 0 120 140" aria-hidden="true">
  <path class="ob-chain" d="M60 0 V20" stroke-width="5"/>
  <g class="ob-body"><path d="M60 14 C36 14 30 36 29 66 C28 88 20 98 12 106 L108 106 C100 98 92 88 91 66 C90 36 84 14 60 14 Z"/>
    <path class="ob-shine" d="M44 30 C38 44 38 66 36 84" fill="none" stroke-width="5" stroke-linecap="round"/>
    <path class="ob-rim" d="M10 106 H110 V114 H10 Z"/><circle class="ob-tongue" cx="60" cy="122" r="9"/>
    <path class="ob-crack" d="M66 14 L58 36 L70 52 L55 74 L68 90 L60 114" fill="none" stroke-width="5" stroke-linejoin="bevel"/></g></svg>`;

// the Lord's Eye over a scene, with three faces: open, shut by a toll, and still sore from it
const lordsEye = () => {
  const face = (lid, pain, color) => { const u = eyePicture(lid, pain); return u ? `<img src="${u}" alt="">` : eyeSVG(lid, color); };
  return { open: face(1, 0), hurt: face(0.22, 1, '#c43a3a'), sore: face(0.7, 0.45, '#c46a4a') };
};

export class UIStory {
  // ---------- the three bells ----------
  // o.fell: which bell has just fallen silent (a great one died). Without it, three fights into the first run, the Lord speaks for the
  // first time: who it is, and how long the worm has. Who the three are and why they must die is told once, by BEAT ALL 3 (December 27).
  bellsScene(o, done) {
    this.stopStory();
    const g = this.game, r = g.run, steps = g.decree.steps, fell = o.fell ?? -1;
    const el = document.createElement('div'); el.className = 'bells-scene ' + (fell >= 0 ? 'short' : 'first');
    // the same bodies as in the fights and in BEAT ALL 3; the paintings stand in until the models are here
    const pic = (id) => { const body = bossPortrait(id, g.world), src = body || (ART.has('boss_' + id) ? ART.get('boss_' + id) : ''); return src ? `<img ${body ? 'class="body" ' : ''}src="${src}" alt="">` : GLYPH.boss; };
    const bells = steps.map((s, i) => `<div class="ob-bell ${i < fell ? 'dead' : ''}" style="--i:${i}"><div class="ob-swing">${BELL}</div><i class="ob-wave"></i>
      <div class="ob-boss">${pic(s.boss)}</div><div class="ob-name">${esc(BOSSES[s.boss]?.name || s.name)}</div></div>`).join('');
    const E = lordsEye();
    el.innerHTML = `<div class="ob-eye">${E.open}</div><div class="ob-line"></div>${fell >= 0 ? `<div class="ob-bells">${bells}</div>` : ''}<div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, bell = [...el.querySelectorAll('.ob-bell')], line = el.querySelector('.ob-line');
    const at = (t, f) => S.timers.push(setTimeout(f, t * 1000));
    const again = (n, c) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
    const say = (t) => { line.innerHTML = t; again(line, 'in'); };
    let left = false;
    const leave = () => { if (left) return; left = true; el.classList.add('out'); this.stopTimers(S); setTimeout(() => this.stopStory(S), 420); done && done(); };
    if (fell >= 0) { // one of them is dead: its bell cracks and goes dark
      bell.forEach(b => b.classList.add('up', 'who'));
      at(0.7, () => { again(bell[fell], 'break'); bell[fell].classList.add('dead'); SFX.slam(); SFX.bell(0.5); again(el, 'jolt'); });
      at(1.5, () => { const n = steps.length - fell - 1; SFX.lord(); say(n > 1 ? `${['', 'ONE', 'TWO', 'THREE', 'FOUR'][n] || n} MORE.` : n === 1 ? 'ONE MORE.' : 'SILENCE.'); });
      at(4, leave);
    } else {
      at(0.4, () => { SFX.lord(); say('WORM. I AM YOUR LORD.'); });
      at(3, () => { SFX.lord(); el.classList.add('time'); say(`<span class="ob-years">${GLYPH.hourglass}<b>${RULES.runYears - Math.floor(r.year)}</b></span> YEARS TO BEAT ALL ${steps.length}.`); });
      at(6.6, leave);
    }
    const born = performance.now();
    el.addEventListener('click', () => { if (performance.now() - born > 500) leave(); });
  }
  stopTimers(S) { S?.timers.forEach(clearTimeout); }
  stopStory(S = this._story) { if (!S) return; this.stopTimers(S); S.el.remove(); if (this._story === S) this._story = null; }

  // the goal, small enough to be always on screen: one bell for each great one, dark once it is dead
  bellPips() {
    const g = this.game, r = g.run, ic = r.decreeId === 'bells' ? GLYPH.bell : GLYPH.boss;
    return `<span class="bell-pips">${g.decree.steps.map((s, i) => `<i class="${i < r.decreeStep ? 'dead' : i === r.decreeStep ? 'next' : ''}" title="${esc(s.name)}">${ic}</i>`).join('')}</span>`;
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
  // and why: every great one stands under its bell, and every toll burns the Eye above them. Then BEAT ALL 3, and the first of them is
  // lit: the giant that broke the player's first body. The only place where the three are told (December 27, Ofek)
  goalScene(done) {
    this.stopStory();
    const pic = (id) => { const body = bossPortrait(id, this.game.world), src = body || (ART.has('boss_' + id) ? ART.get('boss_' + id) : ''); return src ? `<img ${body ? 'class="body" ' : ''}src="${src}" alt="">` : GLYPH.boss; }; // (the same body that broke theirs, not a painting of it)
    const E = lordsEye(), steps = this.game.decree.steps, n = steps.length, el = document.createElement('div'); el.className = 'goal-scene';
    el.innerHTML = `<div class="ob-eye">${E.open}</div><b class="gs-t">BEAT ALL ${n}</b><div class="gs-row">${steps.map((s, i) => `<div class="gs-boss dark"><div class="ob-swing">${BELL}</div><i class="ob-wave"></i>${pic(s.boss)}<b>${i + 1}</b></div>`).join('')}</div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, at = (t, f) => S.timers.push(setTimeout(f, t * 1000)), boss = [...el.querySelectorAll('.gs-boss')], eye = el.querySelector('.ob-eye'), again = (x, c) => { x.classList.remove(c); void x.offsetWidth; x.classList.add(c); };
    let left = false; const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 420); done && done(); };
    // a bell tolls: it swings, the sound goes out as a ring, and the Eye above shuts in pain
    const toll = (i) => { boss[i].classList.add('in'); again(boss[i], 'toll'); SFX.bell(1 + i * 0.08); again(el, 'jolt'); eye.innerHTML = E.hurt; again(eye, 'pain'); at(0.55, () => { eye.innerHTML = E.sore; }); };
    boss.forEach((b, i) => at(0.7 + i * 0.95, () => toll(i)));
    const say = 0.7 + n * 0.95 + 0.15; at(say, () => { eye.innerHTML = E.open; eye.classList.remove('pain'); el.classList.add('say'); boss[0].classList.replace('dark', 'met'); SFX.slam?.(1); SFX.lord(); });
    at(say + 3.3, leave);
    const born = performance.now(); el.addEventListener('click', () => { if (performance.now() - born > 1200) leave(); });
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
    at(6.7, () => { two.classList.add('mine'); SFX.possess(); }); at(8.6, leave);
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
