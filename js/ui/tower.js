// PARAXITICAL — UI, the Tower: its door, floors, breaks and end.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { SPELLS, TRAINING } from '../game/data.js';
import { SPELL_ICON } from './icons.js';
import { SFX } from '../engine/audio.js';
import { towerLesson } from './towerlesson.js';
import { TOWER, RELICS, GEAR, GEAR_WORDS, SELLERS } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP, gestureSVG, countTo, gearPic } from './common.js';
import { mealLine } from './passives.js';
import { drawnRight } from '../battle/strokes.js';

export class UITower {
  // ---------- the Tower ----------
  // one thing that waits up there, a piece of the Templar's arms or a relic: its picture, its name and the one line of what it is for
  aimOf(a) { const G = a.relic ? RELICS[a.relic] : GEAR[a.id]; return { pic: a.relic ? GLYPH[G.icon] || GLYPH.relic : gearPic(a.id), name: esc(G.name), says: a.relic ? esc(G.desc) : GEAR_WORDS[G.stats.ward ? 'ward' : 'bane'] }; }
  // The Tower's door: the bet, shown. The floors light up by themselves (or under the pointer), and beside them grow the prize and
  // the years it costs; below, what is left of both when the body leaves alive, and when it dies.
  // practice: the page as the practice climb shows it, from floor 1 and without the lesson. Gives back show(n), which lights n floors
  panelTower(practice = false) {
    const g = this.game, h = g.host, N = TOWER.floors, E = TOWER.relicEvery, span = h.lifespan, SHUT = g.constructor.TOWER_SHUT, base = practice ? 0 : g.towerFrom(); // base: the floors already climbed, which pay nothing now
    const pot = [{ le: 0, xp: 0, rel: 0 }]; for (let n = 1; n <= N; n++) { const p = n > base ? g.towerPrize(n, base) : { le: 0, xp: 0 }, q = pot[n - 1]; pot.push({ le: q.le + p.le, xp: q.xp + p.xp, rel: q.rel + (p.relic ? 1 : 0) }); }
    const aims = g.towerAims(base), goal = aims.find(a => a.relic), top = g.towerTop(), arms = Object.keys(GEAR).filter(id => GEAR[id].tower > top && GEAR[id].slot !== 'charm'); // aims: the reasons to climb, by name. arms: what of the Templar's is still up there
    this.panel(`<h2 class="tr-h">The Tower<button class="btn tr-how" data-act="towerHelp" data-tip="Practice" aria-label="Practice">▶</button></h2>
      <div class="tr-tower"><i class="tr-roof"></i>${Array.from({ length: N }, (_, i) => N - i).map(n => `<div class="tr-f ${n % E ? '' : 'rel'} ${goal?.floor === n ? 'goal' : ''}" data-n="${n}"><i></i>${n % E ? '' : `<b>${GLYPH.relic}</b>`}${arms.filter(id => GEAR[id].tower === n).map(id => `<span class="tr-arm" data-tip="${esc(GEAR[id].name)}">${gearPic(id)}</span>`).join('')}</div>`).join('')}<i class="tr-door"></i><div class="tr-me">${GLYPH.up}<b></b></div></div>
      <div class="tr-side">
        ${aims.length ? `<div class="tr-whys">${aims.map(a => { const A = this.aimOf(a); return `<div class="tr-why ${a.id ? 'arm' : ''}" data-f="${a.floor}"><i>${A.pic}</i><div><b>${A.name}</b><span>${A.says}</span><em>Floor ${a.floor}</em></div></div>`; }).join('')}</div>` : ''}
        <div class="tr-pot"><span class="tr-l">Your prize</span><div data-tip="Essence: your life and your money"><i class="e">${GLYPH.essence}</i><b class="p-le">0</b><small>essence</small></div><div data-tip="XP: for learning new gifts, your powers"><i class="x">${GLYPH.xp}</i><b class="p-xp">0</b><small>XP</small></div><div class="p-rel" data-tip="Relic: a power that stays until this run ends"></div></div>
        <div class="tr-age" data-tip="At the skull the body dies of old age"><span class="tr-l">${GLYPH.hourglass} Age</span><div class="tr-bar"><i></i><u></u><em>${GLYPH.skull}</em></div><b class="a-n"></b></div>
        <div class="tr-out"><div class="ok"><b>Leave</b><span>${GLYPH.essence}<b class="p-le">0</b> ✓</span></div>
          <div class="no"><b>Die</b><span><span class="t-lost">${GLYPH.essence}<b class="p-le">0</b></span></span><span class="shut" data-tip="The Tower closes for ${SHUT} years">${GLYPH.lock} ${SHUT} ${GLYPH.hourglass}</span></div></div>
        <button class="btn red big" data-act="tower">${GLYPH.up} ${base ? `Climb from floor ${base + 1}` : 'Climb'}</button>${base ? '<button class="btn tr-fresh" data-act="towerFresh">Start from floor 1</button>' : ''}
      </div>`);
    const el = this.over.firstChild, $t = (s) => el.querySelector(s), age = Math.min(100, h.age / span * 100); el.classList.add('towerp');
    let mine = false, at = base;
    const show = (n) => {
      const p = pot[n], q = pot[at]; at = n;
      el.querySelectorAll('.tr-f').forEach(f => { f.classList.toggle('lit', +f.dataset.n <= n); f.classList.toggle('past', +f.dataset.n <= base); f.classList.toggle('at', +f.dataset.n === n); });
      el.querySelectorAll('.p-le').forEach(e => countTo(e, q.le, p.le, 380)); countTo($t('.p-xp'), q.xp, p.xp, 380); $t('.p-rel').innerHTML = `<i class="r">${GLYPH.relic}</i>`.repeat(p.rel) + arms.filter(id => GEAR[id].tower <= n).map(gearPic).join('');
      $t('.tr-bar i').style.width = age + '%'; $t('.tr-bar u').style.left = age + '%'; $t('.tr-bar u').style.width = Math.min(100 - age, (n - base) / span * 100) + '%'; $t('.a-n').innerHTML = `${h.age} <em>→</em> ${h.age + n - base}`; $t('.tr-age').classList.toggle('bad', h.age + n - base >= span * 0.92); el.querySelectorAll('.tr-why').forEach(e => e.classList.toggle('won', n >= +e.dataset.f));
      const f = $t(`.tr-f[data-n="${Math.max(1, n)}"]`); $t('.tr-me').style.top = f.offsetTop + f.offsetHeight / 2 + 'px'; $t('.tr-me b').textContent = n;
    };
    // up to the second relic and back down to the first, once; then it waits
    show(base + 1); const way = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 10, 5]; let k = 0;
    const iv = setInterval(() => { if (mine || !el.isConnected || k >= way.length) return clearInterval(iv); show(Math.min(N, base + way[k++])); }, 460);
    el.addEventListener('pointermove', (e) => { const f = e.target.closest?.('.tr-f'); if (f && +f.dataset.n !== at && +f.dataset.n > base) { mine = true; show(+f.dataset.n); } });
    const no = $t('.tr-out .no'); no.addEventListener('pointerenter', () => { mine = true; el.classList.add('die'); }); no.addEventListener('pointerleave', () => el.classList.remove('die'));
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
    this.act('towerFresh', () => { this.over.innerHTML = ''; this.app.startTower(true); });
    this.act('towerHelp', () => towerLesson(this));
    if (practice) { mine = true; clearInterval(iv); show(0); } else if (!g.meta.seenTips?.towerLesson) towerLesson(this);
    return show;
  }

  // ---------- the Tower's lesson ----------
  // A practice climb at the door, once per profile and for whoever asks (js/ui/towerlesson.js, December 30)
  firstTime(k) { const g = this.game, seen = g.meta.seenTips = g.meta.seenTips || {}; if (seen[k]) return false; seen[k] = true; g.saveMeta(); return true; }

  relicChip(k) { const d = RELICS[k]; return `<span class="relic-chip" title="${esc(d.name)}: ${esc(d.desc)}">${GLYPH[d.icon] || GLYPH.relic}<b>${esc(d.name)}</b></span>`; }
  towerFloors(done, next) {
    return `<div class="t-floors">${Array.from({ length: TOWER.floors }, (_, i) => { const n = i + 1; return `<i class="${n <= done ? 'done' : n === next ? 'next' : ''} ${n % TOWER.relicEvery === 0 ? 'rel' : ''}">${n % TOWER.relicEvery === 0 ? GLYPH.relic : n}</i>`; }).join('')}</div>`;
  }
  // after a floor: the choice, as two pictures out of the film: what each does with the prize
  // P: { t, age } of the practice climb, in place of the run's own
  towerBreak(rep, onClimb, onCash, P = null) {
    const g = this.game, t = P?.t || g.run.tower, h = g.host, age = P?.age ?? h.age, next = t.floor + 1, p = g.towerPrize(next, t.floor), boss = next % TOWER.relicEvery === 0 ? (g.towerBosses().length ? 'BOSS' : 'ELITE') : '', old = !P && g.lastJob({ tower: next, years: 1 }), goal = P ? null : g.towerAims(t.floor)[0], far = goal && goal.floor - t.floor, aim = goal && this.aimOf(goal), prize = rep?.prize || 0;
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame tower-panel">
      <h2>${GLYPH.tower} Floor ${t.floor} won</h2>
      <div class="tb-prize"><span>Your prize</span><div class="tp-i ess" data-tip="Essence: your life and your money">${GLYPH.essence}<b>${t.le - prize}</b><small>essence</small>${prize ? `<u class="tb-plus">+${prize}</u>` : ''}</div><div class="tp-i xp" data-tip="XP: for learning new gifts, your powers">${GLYPH.xp}<b>${t.xp}</b><small>XP</small></div>${t.relics.map(k => this.relicChip(k)).join('')}</div>
      <div class="tb-ways">
        <button class="tb-way ok" data-act="tCash"><i class="tb-pic"></i><strong>Leave</strong><em>${GLYPH.essence}${t.le} ✓</em></button>
        <button class="tb-way no" data-act="tClimb"><i class="tb-pic"></i><strong>Climb${boss ? `<b class="t-boss">${GLYPH.boss}${boss}</b>` : ''}</strong>${old ? `<span class="tb-old">${GLYPH.hourglass} Too old: it will die</span>` : `<em class="win">${GLYPH.essence}+${p.le}</em>`}${goal && !old ? `<span class="tb-rel" data-tip="${aim.says}">${aim.pic}<b>${aim.name}</b>${far > 1 ? `in ${far} floors` : 'now'}</span>` : ''}<em class="lose">${GLYPH.skull} <s>${GLYPH.essence}${t.le}</s></em></button>
      </div>
      <div class="tb-body"><div class="t-hp" data-tip="Wounds stay. Only a little heals between floors"><span>${GLYPH.vigor}</span><div class="bar"><i style="width:${Math.round(t.hpFrac * 100)}%"></i></div></div><div class="t-hp"><span>${GLYPH.hourglass}</span><small>Age</small><b>${age}</b><small>of ~${h.lifespan}</small></div></div>
    </div></div>`;
    // the pot opens on the number the hand closed on (js/battle/gather.js), and the floor's prize is added to it in sight
    if (prize) setTimeout(() => { const q = this.over.querySelector('.tb-prize .ess'); if (!q) return; q.classList.add('paid'); SFX.coin?.(); countTo(q.querySelector('b'), t.le - prize, t.le, 450); }, 700);
    this.act('tClimb', () => { this.over.innerHTML = ''; onClimb(); });
    this.act('tCash', () => { this.over.innerHTML = ''; onCash(); });
  }
  towerEnd(won, t, done) {
    this.over.innerHTML = `<div class="lord tcard-wrap" data-act="tEnd"><div class="tcard">
      <div class="tc-t">${won ? 'YOU CARRY IT DOWN' : 'THE TOWER KEEPS IT ALL'}</div>
      <div class="tc-row ${won ? '' : 'lost'}"><div class="tc-i">${GLYPH.tower}<b>${t.floor}</b><span>floors</span></div><div class="tc-i ess">${GLYPH.essence}<b>${won ? '+' : '✕ '}${t.le}</b><span>essence</span></div><div class="tc-i">${GLYPH.xp}<b>${won ? '+' : '✕ '}${t.xp}</b><span>XP</span></div>${t.relics.map(k => `<div class="tc-i fav">${GLYPH[RELICS[k].icon] || GLYPH.relic}<b>${won ? '' : '✕ '}${esc(RELICS[k].name)}</b><span>${esc(RELICS[k].desc)}</span></div>`).join('')}</div>
      ${t.opened?.length ? `<div class="tc-row charms">${t.opened.map(id => `<div class="tc-i">${gearPic(id)}<b>${esc(GEAR[id].name)}</b><span>now at ${SELLERS[this.game.sellerOf(GEAR[id].slot)].name.replace('The', 'the')}</span></div>`).join('')}</div>` : ''}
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
