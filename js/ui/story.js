// PARAXITICAL — UI, the story told in pictures: the three bells that burn the Lord (why you fight), what a fight paid and
// what it cost, the body's age running out, and the tags over the bodies the worm can choose from.
// Used by the opening (js/tutorial/opening.js); the bells come back every time one of the great ones dies.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, BOSSES } from '../game/data.js';
import { eyeSVG } from './icons.js';
import { portrait } from './portraits.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP } from './common.js';

const BELL = `<svg viewBox="0 0 120 140" aria-hidden="true">
  <path class="ob-chain" d="M60 0 V20" stroke-width="5"/>
  <g class="ob-body"><path d="M60 14 C36 14 30 36 29 66 C28 88 20 98 12 106 L108 106 C100 98 92 88 91 66 C90 36 84 14 60 14 Z"/>
    <path class="ob-shine" d="M44 30 C38 44 38 66 36 84" fill="none" stroke-width="5" stroke-linecap="round"/>
    <path class="ob-rim" d="M10 106 H110 V114 H10 Z"/><circle class="ob-tongue" cx="60" cy="122" r="9"/>
    <path class="ob-crack" d="M66 14 L58 36 L70 52 L55 74 L68 90 L60 114" fill="none" stroke-width="5" stroke-linejoin="bevel"/></g></svg>`;

export class UIStory {
  // ---------- the three bells ----------
  // o.fell: which bell has just fallen silent (a great one died); without it, the whole story from the start.
  bellsScene(o, done) {
    this.stopStory();
    const g = this.game, r = g.run, steps = g.decree.steps, fell = o.fell ?? -1;
    const el = document.createElement('div'); el.className = 'bells-scene' + (fell >= 0 ? ' short' : '');
    const bells = steps.map((s, i) => `<div class="ob-bell ${i < fell ? 'dead' : ''}" style="--i:${i}"><div class="ob-swing">${BELL}</div><i class="ob-wave"></i>
      <div class="ob-boss">${ART.has('boss_' + s.boss) ? `<img src="${ART.get('boss_' + s.boss)}" alt="">` : GLYPH.boss}</div><div class="ob-name">${esc(BOSSES[s.boss]?.name || s.name)}</div></div>`).join('');
    el.innerHTML = `<div class="ob-eye">${eyeSVG(1)}</div><div class="ob-line"></div><div class="ob-bells">${bells}</div><div class="ob-tap">${TAP}</div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, bell = [...el.querySelectorAll('.ob-bell')], line = el.querySelector('.ob-line'), eye = el.querySelector('.ob-eye');
    const at = (t, f) => S.timers.push(setTimeout(f, t * 1000));
    const again = (n, c) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
    const say = (t) => { line.innerHTML = t; again(line, 'in'); };
    let left = false;
    const leave = () => { if (left) return; left = true; el.classList.add('out'); this.stopTimers(S); setTimeout(() => this.stopStory(S), 420); done && done(); };
    // a bell tolls: it swings, the sound goes out as a ring, and the Eye above shuts in pain
    const toll = (i, k = 1) => {
      bell[i].classList.add('up'); again(bell[i], 'toll'); SFX.bell(k); again(el, 'jolt');
      eye.innerHTML = eyeSVG(0.22, '#c43a3a'); again(eye, 'pain');
      S.timers.push(setTimeout(() => { eye.innerHTML = eyeSVG(0.7, '#c46a4a'); }, 520));
    };
    if (fell >= 0) { // one of them is dead: its bell cracks and goes dark
      bell.forEach(b => b.classList.add('up', 'who'));
      at(0.7, () => { again(bell[fell], 'break'); bell[fell].classList.add('dead'); SFX.slam(); SFX.bell(0.5); again(el, 'jolt'); });
      at(1.5, () => { const n = steps.length - fell - 1; eye.innerHTML = eyeSVG(1); SFX.lord(); say(n > 1 ? `${['', 'ONE', 'TWO', 'THREE', 'FOUR'][n] || n} MORE.` : n === 1 ? 'ONE MORE.' : 'SILENCE.'); });
      at(4, leave);
    } else {
      at(0.7, () => { toll(0); say('WORM. THE BELLS BURN ME.'); });
      at(1.8, () => toll(1));
      at(2.8, () => toll(2, 1.15));
      at(4, () => { bell.forEach((b, i) => S.timers.push(setTimeout(() => { b.classList.add('who'); SFX.thunk(); }, i * 260))); say('KILL THE THREE WHO RING THEM.'); eye.innerHTML = eyeSVG(1, '#c46a4a'); });
      at(6.6, () => { eye.innerHTML = eyeSVG(1); SFX.lord(); el.classList.add('time'); say(`<span class="ob-years">${GLYPH.hourglass}<b>${RULES.runYears - Math.floor(r.year)}</b></span> YEARS. NO MORE.`); });
      at(9.2, leave);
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

  // ---------- after a scripted fight: what it paid, and the years it took ----------
  // o.gift: the picture of what this pay is just enough for; its bar fills with the pay and the gift lights up at the end
  spoils(o, done) {
    this.stopStory();
    const g = this.game, h = o.host, L = this.lifeOf(h).age, img = portrait(h, g.world, g.run.parasite), pct = (a) => Math.min(100, a / L * 100);
    const old = this.ageFilter({ ...h, age: o.from }), now = this.ageFilter(h);
    const el = document.createElement('div'); el.className = 'spoils';
    el.innerHTML = `<div class="sp-card frame"><div class="sp-side"><div class="sp-face"><img src="${img}" alt="" style="filter:${old}"></div>
        <div class="sp-age"><span class="sp-glass">${GLYPH.hourglass}</span><b>${o.from}</b></div>
        <div class="sp-life"><i style="width:${pct(o.from)}%"></i><em style="left:${pct(o.from)}%"></em><span>${GLYPH.skull}</span></div></div>
      <div class="sp-side pay k-${o.icon}"><div class="sp-ic">${GLYPH[o.icon]}</div><b class="sp-n">0</b>${o.gift ? `<div class="sp-gift"><i></i><span>${o.gift}</span></div>` : ''}</div></div>`;
    document.body.appendChild(el);
    const S = this._story = { el, timers: [] }, at = (t, f) => S.timers.push(setTimeout(f, t * 1000));
    const age = el.querySelector('.sp-age b'), num = el.querySelector('.sp-n');
    let left = false;
    const leave = () => { if (left) return; left = true; this.stopTimers(S); el.classList.add('out'); setTimeout(() => this.stopStory(S), 350); done && done(); };
    // first the pay, counted in; then the price: the glass turns and the years go by one at a time
    const N = 14, bar = el.querySelector('.sp-gift i'), step = bar ? 0.075 : 0.04, t1 = 0.35 + N * step + (bar ? 0.9 : 0.44);
    for (let k = 1; k <= N; k++) at(0.35 + k * step, () => { num.textContent = '+' + Math.round(o.n * k / N); if (bar) bar.style.width = k / N * 100 + '%'; if (k % 2) SFX.tick(); if (k === N) { SFX.coin(); if (bar) SFX.jackpot(1); el.classList.add('paid'); } });
    const years = o.to - o.from;
    at(t1, () => { el.classList.add('turn'); SFX.thunk(); const f = el.querySelector('.sp-face img'); f.style.filter = now; el.querySelector('.sp-life i').style.width = pct(o.to) + '%'; });
    for (let y = 1; y <= years; y++) at(t1 + 0.15 + y * 0.3, () => { age.textContent = o.from + y; age.classList.remove('beat'); void age.offsetWidth; age.classList.add('beat'); SFX.tick(1.6); });
    at(t1 + 0.15 + years * 0.3 + 1.1, leave);
    const born = performance.now();
    el.addEventListener('click', () => { if (performance.now() - born > 400) leave(); });
  }

  // ---------- the body's last years, over its head ----------
  ageCount(age, dead = false) { return dead ? `<span class="ac-skull">${GLYPH.skull}</span>` : `<span class="ac-glass">${GLYPH.hourglass}</span><b>${age}</b>`; }

  // ---------- choosing a body on the field ----------
  purseTag(le) { return `<div class="ob-purse plaque"><span class="flame"></span><b>${Math.round(le)}</b></div>`; }
  bodyTag(c, i) {
    const pips = (v) => { const n = Math.max(1, Math.min(5, Math.round(v / 3.8))); return Array.from({ length: 5 }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join(''); };
    const L = this.lifeOf(c).age, left = L - c.age, k = this.game.ageMul(c); // an old body is weaker than it was
    return `<div class="ob-tag frame" data-act="obPick" data-arg="${i}"><div class="ot-n">${esc(c.title.replace(/^The /, ''))}</div>
      <div class="ot-r" title="How hard it hits">${GLYPH.might}<span class="ot-p">${pips(c.stats.might * k)}</span></div>
      <div class="ot-r" title="How much it can take">${GLYPH.vigor}<span class="ot-p">${pips(c.stats.vigor * k)}</span></div>
      <div class="ot-r ${left < 16 ? 'late' : ''}" title="${left} years left to live">${GLYPH.hourglass}<span class="ot-life"><i style="width:${Math.min(100, left / 52 * 100)}%"></i></span><b>${left}</b></div>
      ${c.cost ? `<div class="ot-c"><span class="flame"></span> ${c.cost}</div>` : ''}</div>`;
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
