// PARAXITICAL — UI, the Tower: its door, floors, breaks and end.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { SPELLS, TRAINING } from '../game/data.js';
import { SPELL_ICON } from './icons.js';
import { SFX } from '../engine/audio.js';
import { TOWER, RELICS } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP, gestureSVG, countTo } from './common.js';
import { mealLine } from './passives.js';
import { drawnRight } from '../battle/strokes.js';

export class UITower {
  // ---------- the Tower ----------
  // The Tower's door: the bet, shown. The floors light up by themselves (or under the pointer), and beside them grow the prize and
  // the years it costs; below, what is left of both when the body leaves alive, and when it dies.
  panelTower() {
    const g = this.game, h = g.host, N = TOWER.floors, E = TOWER.relicEvery, span = h.lifespan, SHUT = g.constructor.TOWER_SHUT, base = g.towerFrom(); // base: the floors already climbed, which pay nothing now
    const pot = [{ le: 0, xp: 0, rel: 0 }]; for (let n = 1; n <= N; n++) { const p = n > base ? g.towerPrize(n) : { le: 0, xp: 0 }, q = pot[n - 1]; pot.push({ le: q.le + p.le, xp: q.xp + p.xp, rel: q.rel + (p.relic ? 1 : 0) }); }
    this.panel(`<h2 class="tr-h">The Tower<button class="cc-help" data-act="towerHelp" data-tip="How does it work?">?</button></h2>
      <div class="tr-tower"><i class="tr-roof"></i>${Array.from({ length: N }, (_, i) => N - i).map(n => `<div class="tr-f ${n % E ? '' : 'rel'}" data-n="${n}"><i></i>${n % E ? '' : `<b>${GLYPH.relic}</b>`}</div>`).join('')}<i class="tr-door"></i><div class="tr-me">${GLYPH.up}<b></b></div></div>
      <div class="tr-side">
        <div class="tr-pot"><span class="tr-l">Your prize</span><div><i class="e">${GLYPH.essence}</i><b class="p-le">0</b></div><div><i class="x">${GLYPH.xp}</i><b class="p-xp">0</b></div><div class="p-rel"></div></div>
        <div class="tr-age"><span class="tr-l">${GLYPH.hourglass} Age <small>one year a floor</small></span><div class="tr-bar"><i></i><u></u><em>${GLYPH.skull}</em></div><b class="a-n"></b></div>
        <div class="tr-out"><div class="ok"><i class="o-door"></i><b>Leave alive</b><span>you keep ${GLYPH.essence}<b class="p-le">0</b></span></div>
          <div class="no"><i class="o-skull">${GLYPH.skull}</i><b>The body dies</b><span class="t-lost">${GLYPH.essence}<b class="p-le">0</b></span><span class="shut">${GLYPH.lock}${'<i></i>'.repeat(SHUT)}<small>closed ${SHUT} years</small></span></div></div>
        <button class="btn red big" data-act="tower">${GLYPH.up} ${base ? `Climb from floor ${base + 1}` : 'Climb'}</button>${base ? '<button class="btn tr-fresh" data-act="towerFresh">Start from floor 1</button>' : ''}
      </div>`);
    const el = this.over.firstChild, $t = (s) => el.querySelector(s), age = Math.min(100, h.age / span * 100); el.classList.add('towerp');
    let mine = false, at = base;
    const show = (n) => {
      const p = pot[n], q = pot[at]; at = n;
      el.querySelectorAll('.tr-f').forEach(f => { f.classList.toggle('lit', +f.dataset.n <= n); f.classList.toggle('past', +f.dataset.n <= base); f.classList.toggle('at', +f.dataset.n === n); });
      el.querySelectorAll('.p-le').forEach(e => countTo(e, q.le, p.le, 380)); countTo($t('.p-xp'), q.xp, p.xp, 380); if (p.rel !== q.rel) $t('.p-rel').innerHTML = `<i class="r">${GLYPH.relic}</i>`.repeat(p.rel);
      $t('.tr-bar i').style.width = age + '%'; $t('.tr-bar u').style.left = age + '%'; $t('.tr-bar u').style.width = Math.min(100 - age, (n - base) / span * 100) + '%'; $t('.a-n').innerHTML = `${h.age} <em>→</em> ${h.age + n - base}`; $t('.tr-age').classList.toggle('bad', h.age + n >= span * 0.92);
      const f = $t(`.tr-f[data-n="${n}"]`); $t('.tr-me').style.top = f.offsetTop + f.offsetHeight / 2 + 'px'; $t('.tr-me b').textContent = n;
    };
    // up to the second relic and back down to the first, once; then it waits
    show(base + 1); const way = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 10, 5]; let k = 0;
    const iv = setInterval(() => { if (mine || !el.isConnected || k >= way.length) return clearInterval(iv); show(Math.min(N, base + way[k++])); }, 460);
    el.addEventListener('pointermove', (e) => { const f = e.target.closest?.('.tr-f'); if (f && +f.dataset.n !== at && +f.dataset.n > base) { mine = true; show(+f.dataset.n); } });
    const no = $t('.tr-out .no'); no.addEventListener('pointerenter', () => { mine = true; el.classList.add('die'); }); no.addEventListener('pointerleave', () => el.classList.remove('die'));
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
    this.act('towerFresh', () => { this.over.innerHTML = ''; this.app.startTower(true); });
    const help = () => { mine = true; clearInterval(iv); this.doorTour(el, show, base); };
    this.act('towerHelp', help);
    if (this.firstTime('towerDoor')) help();
  }

  // ---------- the Tower's lesson ----------
  // Told on the real pages, one thing lit at a time: the bet at the door, the first time it is opened (and for whoever presses the ?), then the
  // choice itself after the first floor won. Each once per profile (December 29; before it one small card said "climb, cash out")
  firstTime(k) { const g = this.game, seen = g.meta.seenTips = g.meta.seenTips || {}; if (seen[k]) return false; seen[k] = true; g.saveMeta(); return true; }
  doorTour(el, show, base) {
    const N = TOWER.floors, top = Math.min(N, (Math.floor(base / TOWER.relicEvery) + 1) * TOWER.relicEvery), SHUT = this.game.constructor.TOWER_SHUT; // top: the next relic
    let t = 0; const rise = () => { clearInterval(t); let n = base; const up = () => { show(++n); if (n >= top) clearInterval(t); }; up(); if (n < top) t = setInterval(() => el.isConnected ? up() : clearInterval(t), 300); };
    this.tour(el.querySelector('.panel'), [
      { at: '.tr-tower', t: `The Tower has ${N} floors. Each floor is a fight.`, on: () => show(base + 1) },
      { at: '.tr-pot', t: 'Every floor you win makes your prize bigger.', s: `Floor ${top} also gives a relic: a power for the rest of this run.`, on: rise },
      { at: '.tr-age', t: 'Every floor makes your body one year older.', on: rise },
      { at: '.tr-out .ok', t: 'Leave alive, and you keep the whole prize.' },
      { at: '.tr-out .no', t: 'If the body dies inside, the prize is gone.', s: `And the Tower stays closed for ${SHUT} years.`, on: () => el.classList.add('die'), off: () => el.classList.remove('die') },
      { at: '[data-act="tower"]', t: 'After every floor you choose: leave, or climb higher.', hand: true },
    ], () => { clearInterval(t); show(base + 1); });
  }
  breakTour(panel) {
    this.tour(panel, [
      { at: '.t-pot', t: 'This is your prize so far. It is not yours yet.' },
      { at: '.t-hp', t: 'Wounds stay. Only a little heals between floors.' },
      { at: '.t-btns', t: 'Cash out: leave now and keep the prize.', s: 'Or climb one more floor for a bigger one. If the body dies, all of it is gone.' },
    ]);
  }
  // box: the page. steps: { at: what is lit, t: the line, s: a smaller one under it, on/off: when it comes and goes, hand: the hand points at it }.
  // A click anywhere goes on; at the last step a click on a lit button also presses it
  tour(box, steps, done) {
    box.querySelector('.tt')?.remove();
    const el = document.createElement('div'); el.className = 'tt'; el.innerHTML = `<div class="tt-hole"></div><div class="tt-say"><p></p><small></small><div class="tt-foot"><button class="tt-skip">Skip</button><span>${steps.map(() => '<i></i>').join('')}</span>${TAP}</div></div>`;
    box.scrollTop = 0; box.classList.add('touring'); box.append(el);
    const $e = (s) => el.querySelector(s), hole = $e('.tt-hole'), say = $e('.tt-say'); let i = -1, born = 0;
    const place = (o) => { let x = 0, y = 0; for (let n = o; n && n !== box; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return { x, y, w: o.offsetWidth, h: o.offsetHeight }; };
    const end = () => { steps[i]?.off?.(); el.remove(); box.classList.remove('touring'); done?.(); };
    const go = () => {
      steps[i]?.off?.(); const S = steps[++i]; if (!S) return end();
      const o = box.querySelector(S.at), R = place(o), P = 12, W = box.clientWidth, H = box.clientHeight; born = performance.now();
      Object.assign(hole.style, { left: R.x - P + 'px', top: R.y - P + 'px', width: R.w + P * 2 + 'px', height: R.h + P * 2 + 'px' }); hole.innerHTML = S.hand ? `<div class="hand">${TAP}</div>` : '';
      $e('p').textContent = S.t; $e('small').textContent = S.s || ''; el.querySelectorAll('.tt-foot i').forEach((d, k) => d.classList.toggle('on', k <= i));
      const w = say.offsetWidth, h = say.offsetHeight, G = 34, side = R.h > H * 0.6; // beside a tall thing, under a high one, over a low one
      say.style.left = (side ? R.x + R.w + G * 3 : Math.max(20, Math.min(W - w - 20, R.x + R.w / 2 - w / 2))) + 'px';
      say.style.top = (side ? H / 2 - h / 2 : R.y + R.h / 2 < H / 2 ? R.y + R.h + G : R.y - h - G) + 'px';
      say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); S.on?.(); SFX.tick?.();
    };
    el.addEventListener('click', (e) => {
      e.stopPropagation(); if (e.target.closest('.tt-skip')) return end();
      if (performance.now() - born < 350) return; // (meant for what came before)
      if (i < steps.length - 1) return go();
      const b = [...box.querySelectorAll(`${steps[i].at}, ${steps[i].at} button`)].find(o => { const r = o.getBoundingClientRect(); return o.tagName === 'BUTTON' && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
      end(); b?.click();
    });
    SFX.lord(); go();
  }

  relicChip(k) { const d = RELICS[k]; return `<span class="relic-chip" title="${esc(d.name)}: ${esc(d.desc)}">${GLYPH[d.icon] || GLYPH.relic}<b>${esc(d.name)}</b></span>`; }
  towerFloors(done, next) {
    return `<div class="t-floors">${Array.from({ length: TOWER.floors }, (_, i) => { const n = i + 1; return `<i class="${n <= done ? 'done' : n === next ? 'next' : ''} ${n % TOWER.relicEvery === 0 ? 'rel' : ''}">${n % TOWER.relicEvery === 0 ? GLYPH.relic : n}</i>`; }).join('')}</div>`;
  }
  towerBreak(rep, onClimb, onCash) {
    const g = this.game, t = g.run.tower, h = g.host, next = t.floor + 1, p = g.towerPrize(next);
    const life = h.lifespan;
    const pot = `<div class="t-pot"><div class="tp-i ess">${GLYPH.essence}<b>${t.le}</b></div><div class="tp-i xp">${GLYPH.xp}<b>${t.xp}</b></div>${t.relics.map(k => this.relicChip(k)).join('')}</div>`;
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame tower-panel">
      <h2>${GLYPH.tower} Floor ${t.floor} cleared</h2>
      ${rep?.relic ? `<div class="t-new">${GLYPH.relic} ${this.relicChip(rep.relic)}</div>` : ''}
      ${this.towerFloors(t.floor, next)}
      <div class="t-cols">
        <div class="t-col"><div class="t-lab">The pot</div>${pot}<div class="t-warn">${GLYPH.skull} host dies → pot lost</div></div>
        <div class="t-col"><div class="t-lab">${esc(h.name)}</div>
          <div class="t-hp"><span>${GLYPH.vigor}</span><div class="bar"><i style="width:${Math.round(t.hpFrac * 100)}%"></i></div></div>
          <div class="t-hp"><span>${GLYPH.hourglass}</span><b>${h.age}</b><small>of ~${life}</small></div>
          ${g.lastJob({ tower: next, years: 1 }) ? `<div class="t-warn t-old">${GLYPH.skull} One more floor and the body dies of old age. The pot is lost with it</div>` : ''}
        </div>
      </div>
      <div class="t-btns">
        <button class="btn big" data-act="tCash">${GLYPH.essence} Cash out</button>
        <button class="btn red big" data-act="tClimb">${GLYPH.up} Floor ${next}${next % TOWER.relicEvery === 0 ? `<b class="t-boss">${GLYPH.boss}${g.towerBosses().length ? 'BOSS' : 'ELITE'}</b>` : ''} <small>${GLYPH.hourglass}+1 · ${GLYPH.essence}+${p.le}${p.relic ? ' · ' + GLYPH.relic : ''}</small></button>
      </div>
    </div></div>`;
    this.act('tClimb', () => { this.over.innerHTML = ''; onClimb(); });
    this.act('tCash', () => { this.over.innerHTML = ''; onCash(); });
    if (this.firstTime('towerBreak')) this.breakTour(this.over.querySelector('.tower-panel'));
  }
  towerEnd(won, t, done) {
    this.over.innerHTML = `<div class="lord tcard-wrap" data-act="tEnd"><div class="tcard">
      <div class="tc-t">${won ? 'YOU CARRY IT DOWN' : 'THE TOWER KEEPS IT ALL'}</div>
      <div class="tc-row ${won ? '' : 'lost'}"><div class="tc-i">${GLYPH.tower}<b>${t.floor}</b><span>floors</span></div><div class="tc-i ess">${GLYPH.essence}<b>${won ? '+' : '✕ '}${t.le}</b><span>essence</span></div><div class="tc-i">${GLYPH.xp}<b>${won ? '+' : '✕ '}${t.xp}</b><span>XP</span></div>${t.relics.map(k => `<div class="tc-i fav">${GLYPH[RELICS[k].icon] || GLYPH.relic}<b>${won ? '' : '✕ '}${esc(RELICS[k].name)}</b><span>${esc(RELICS[k].desc)}</span></div>`).join('')}</div>
    ${won ? '' : `<div class="tw-shut">${GLYPH.lock}${GLYPH.tower}<b>5</b>${GLYPH.hourglass}</div>${mealLine(t.meal)}`}</div><div class="lord-hint">${TAP}</div></div>`;
    this.act('tEnd', () => { this.over.innerHTML = ''; done(); });
  }

  // right after a gift is learned: the gesture played big over a foe, one word, and two buttons: Practice, or Not now (December 28, Ofek).
  // A gift that is drawn can be tried right here (December 27): the window reads it as a fight would. done(true): to the yard
  spellDemo(s, done) {
    const WORD = { grasp: 'HOLD · THROW', ground: 'SWIPE DOWN', vortex: 'CIRCLE', rend: 'HOLD + SHAKE', leech: 'SWIPE UP', sever: 'SLASH', boil: 'CLICK FAST', smite: 'ZIGZAG', puppet: 'SPIRAL', blink: 'DRAW A V' };
    const SHAPE = { ground: 'swipeDown', leech: 'swipeUp', sever: 'slash', vortex: 'circle', smite: 'zigzag', puppet: 'spiral', blink: 'vee' }, want = SHAPE[s], yard = TRAINING[s] && this.game.host; // (no body, no yard)
    document.querySelectorAll('.big-word').forEach(e => e.remove()); // (BUY YOUR FIRST POWER may still hang there)
    const foe = `<svg class="sd-foe" viewBox="0 0 40 80"><circle cx="20" cy="12" r="9" fill="#3a2a22"/><path d="M8 26 Q20 20 32 26 L30 56 L26 78 H22 L20 60 L18 78 H14 L10 56 Z" fill="#3a2a22"/></svg>`;
    this.over.innerHTML = `<div class="lord tcard-wrap ${want ? 'draw' : ''}"><div class="tcard sdemo">
      <div class="tc-t"><span class="sd-ic">${SPELL_ICON[s] || ''}</span>${esc(SPELLS[s].name)}</div>
      <div class="sd-stage">${foe}<div class="sd-ghost">${gestureSVG(s, true)}</div></div>
      <div class="sd-word">${want ? 'NOW YOU: ' : ''}${WORD[s] || ''}</div>
    </div>${want ? '<svg class="sd-pad" preserveAspectRatio="none"><polyline/></svg>' : ''}
      <div class="sd-btns">${yard ? '<button class="btn green big" data-act="sdNext" data-arg="yard">▶ Practice</button>' : ''}<button class="btn big" data-act="sdNext">${yard ? 'Not now' : 'Go on'}</button></div></div>`;
    SFX.lord();
    this.act('sdNext', (go) => { this.actions.sdNext = null; this.over.innerHTML = ''; done && done(go === 'yard'); });
    if (want) this.drawPad(want, WORD[s]);
  }
  // the whole screen is the paper: the line follows the mouse, green when it is the shape, grey when it is not. After two misses the shape is
  // shown bigger and slower
  drawPad(want, word) {
    const box = this.over.firstChild, pad = box.querySelector('.sd-pad'), line = pad.firstChild, w = box.querySelector('.sd-word');
    let pts = null, right = false, t = 0, miss = 0;
    const add = (e) => { pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); const r = pad.getBoundingClientRect(); pad.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`); /* (the screen may be drawn scaled) */ line.setAttribute('points', pts.map(p => `${(p.x - r.left).toFixed(1)},${(p.y - r.top).toFixed(1)}`).join(' ')); };
    const say = (cls, text) => { clearTimeout(t); box.classList.remove('yes', 'no'); void box.offsetWidth; box.classList.add(cls); w.textContent = text; };
    pad.addEventListener('pointerdown', (e) => { if (right) return; e.preventDefault(); pad.setPointerCapture?.(e.pointerId); box.classList.remove('no'); box.classList.add('drawing'); pts = []; add(e); });
    pad.addEventListener('pointermove', (e) => { if (pts && !right) add(e); });
    const up = (e) => {
      if (!pts || right) return;
      add(e); const p = pts; pts = null; box.classList.remove('drawing');
      const far = Math.max(...p.map(q => Math.hypot(q.x - p[0].x, q.y - p[0].y)));
      if (far < 34) return line.setAttribute('points', ''); // a click is no try
      if (drawnRight(p, want)) { right = true; say('yes', 'YES!'); SFX.good(); return; } // (and the two buttons wait)
      say('no', 'NOT YET'); SFX.fizzle(); if (++miss === 2) { const g = box.querySelector('.sd-ghost'); g.innerHTML = g.innerHTML.replace(/dur="([\d.]+)s"/g, (_, d) => `dur="${d * 1.7}s"`); box.classList.add('easy'); } t = setTimeout(() => { box.classList.remove('no'); w.textContent = word; line.setAttribute('points', ''); }, 1100);
    };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', () => { pts = null; box.classList.remove('drawing'); line.setAttribute('points', ''); });
  }
}
