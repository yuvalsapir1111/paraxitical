// PARAXITICAL — UI, the Tower: its door, floors, breaks and end.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { SPELLS } from '../game/data.js';
import { SPELL_ICON } from './icons.js';
import { SFX } from '../engine/audio.js';
import { TOWER, RELICS } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP, gestureSVG, countTo } from './common.js';

export class UITower {
  // ---------- the Tower ----------
  // The Tower's door: the bet, shown. The floors light up by themselves (or under the pointer), and beside them grow the prize and
  // the years it costs; below, what is left of both when the body leaves alive, and when it dies.
  panelTower() {
    const g = this.game, h = g.host, N = TOWER.floors, E = TOWER.relicEvery, span = h.lifespan, SHUT = g.constructor.TOWER_SHUT;
    const pot = [{ le: 0, xp: 0, rel: 0 }]; for (let n = 1; n <= N; n++) { const p = g.towerPrize(n), q = pot[n - 1]; pot.push({ le: q.le + p.le, xp: q.xp + p.xp, rel: q.rel + (p.relic ? 1 : 0) }); }
    this.panel(`<h2 class="tr-h">The Tower</h2>
      <div class="tr-tower"><i class="tr-roof"></i>${Array.from({ length: N }, (_, i) => N - i).map(n => `<div class="tr-f ${n % E ? '' : 'rel'}" data-n="${n}"><i></i>${n % E ? '' : `<b>${GLYPH.relic}</b>`}</div>`).join('')}<i class="tr-door"></i><div class="tr-me">${GLYPH.up}<b></b></div></div>
      <div class="tr-side">
        <div class="tr-pot"><span class="tr-l">Your prize</span><div><i class="e">${GLYPH.essence}</i><b class="p-le">0</b></div><div><i class="x">${GLYPH.xp}</i><b class="p-xp">0</b></div><div class="p-rel"></div></div>
        <div class="tr-age"><span class="tr-l">${GLYPH.hourglass} Age <small>one year a floor</small></span><div class="tr-bar"><i></i><u></u><em>${GLYPH.skull}</em></div><b class="a-n"></b></div>
        <div class="tr-out"><div class="ok"><i class="o-door"></i><b>Leave alive</b><span>you keep ${GLYPH.essence}<b class="p-le">0</b></span></div>
          <div class="no"><i class="o-skull">${GLYPH.skull}</i><b>The body dies</b><span class="t-lost">${GLYPH.essence}<b class="p-le">0</b></span><span class="shut">${GLYPH.lock}${'<i></i>'.repeat(SHUT)}<small>closed ${SHUT} years</small></span></div></div>
        <button class="btn red big" data-act="tower">${GLYPH.up} Climb</button>
      </div>`);
    const el = this.over.firstChild, $t = (s) => el.querySelector(s), age = Math.min(100, h.age / span * 100); el.classList.add('towerp');
    let mine = false, at = 0;
    const show = (n) => {
      const p = pot[n], q = pot[at]; at = n;
      el.querySelectorAll('.tr-f').forEach(f => { f.classList.toggle('lit', +f.dataset.n <= n); f.classList.toggle('at', +f.dataset.n === n); });
      el.querySelectorAll('.p-le').forEach(e => countTo(e, q.le, p.le, 380)); countTo($t('.p-xp'), q.xp, p.xp, 380); if (p.rel !== q.rel) $t('.p-rel').innerHTML = `<i class="r">${GLYPH.relic}</i>`.repeat(p.rel);
      $t('.tr-bar i').style.width = age + '%'; $t('.tr-bar u').style.left = age + '%'; $t('.tr-bar u').style.width = Math.min(100 - age, n / span * 100) + '%'; $t('.a-n').innerHTML = `${h.age} <em>→</em> ${h.age + n}`; $t('.tr-age').classList.toggle('bad', h.age + n >= span * 0.92);
      const f = $t(`.tr-f[data-n="${n}"]`); $t('.tr-me').style.top = f.offsetTop + f.offsetHeight / 2 + 'px'; $t('.tr-me b').textContent = n;
    };
    // up to the second relic and back down to the first, once; then it waits
    show(1); const way = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 10, 10, 5]; let k = 0;
    const iv = setInterval(() => { if (mine || !el.isConnected || k >= way.length) return clearInterval(iv); show(Math.min(N, way[k++])); }, 460);
    el.addEventListener('pointermove', (e) => { const f = e.target.closest?.('.tr-f'); if (f && +f.dataset.n !== at) { mine = true; show(+f.dataset.n); } });
    const no = $t('.tr-out .no'); no.addEventListener('pointerenter', () => { mine = true; el.classList.add('die'); }); no.addEventListener('pointerleave', () => el.classList.remove('die'));
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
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
        </div>
      </div>
      <div class="t-btns">
        <button class="btn big" data-act="tCash">${GLYPH.essence} Cash out</button>
        <button class="btn red big" data-act="tClimb">${GLYPH.up} Floor ${next}${next % TOWER.relicEvery === 0 ? `<b class="t-boss">${GLYPH.boss}BOSS</b>` : ''} <small>${GLYPH.hourglass}+1 · ${GLYPH.essence}+${p.le}${p.relic ? ' · ' + GLYPH.relic : ''}</small></button>
      </div>
    </div></div>`;
    this.act('tClimb', () => { this.over.innerHTML = ''; onClimb(); });
    this.act('tCash', () => { this.over.innerHTML = ''; onCash(); });
  }
  towerEnd(won, t, done) {
    this.over.innerHTML = `<div class="lord tcard-wrap" data-act="tEnd"><div class="tcard">
      <div class="tc-t">${won ? 'YOU CARRY IT DOWN' : 'THE TOWER KEEPS IT ALL'}</div>
      <div class="tc-row ${won ? '' : 'lost'}"><div class="tc-i">${GLYPH.tower}<b>${t.floor}</b><span>floors</span></div><div class="tc-i ess">${GLYPH.essence}<b>${won ? '+' : '✕ '}${t.le}</b><span>essence</span></div><div class="tc-i">${GLYPH.xp}<b>${won ? '+' : '✕ '}${t.xp}</b><span>XP</span></div>${t.relics.map(k => `<div class="tc-i fav">${GLYPH[RELICS[k].icon] || GLYPH.relic}<b>${won ? '' : '✕ '}${esc(RELICS[k].name)}</b><span>${esc(RELICS[k].desc)}</span></div>`).join('')}</div>
    ${won ? '' : `<div class="tw-shut">${GLYPH.lock}${GLYPH.tower}<b>5</b>${GLYPH.hourglass}</div>`}</div><div class="lord-hint">${TAP}</div></div>`;
    this.act('tEnd', () => { this.over.innerHTML = ''; done(); });
  }

  // right after a gift is learned: the gesture played big over a foe, one word, then back to town
  spellDemo(s, done) {
    const WORD = { grasp: 'HOLD', hurl: 'GRAB · THROW', ground: 'SWIPE DOWN', vortex: 'CIRCLE', rend: 'HOLD + SHAKE', leech: 'SWIPE UP', sever: 'SLASH', boil: 'CLICK ×5', smite: 'ZIGZAG', puppet: 'SPIRAL' };
    const foe = `<svg class="sd-foe" viewBox="0 0 40 80"><circle cx="20" cy="12" r="9" fill="#3a2a22"/><path d="M8 26 Q20 20 32 26 L30 56 L26 78 H22 L20 60 L18 78 H14 L10 56 Z" fill="#3a2a22"/></svg>`;
    this.over.innerHTML = `<div class="lord tcard-wrap" data-act="sdNext"><div class="tcard sdemo">
      <div class="tc-t"><span class="sd-ic">${SPELL_ICON[s] || ''}</span>${esc(SPELLS[s].name)}</div>
      <div class="sd-stage">${foe}<div class="sd-ghost">${gestureSVG(s, true)}</div></div>
      <div class="sd-word">${WORD[s] || ''}</div>
    </div><div class="lord-hint">${TAP}</div></div>`;
    SFX.lord();
    clearTimeout(this.autoT); this.autoT = setTimeout(() => this.actions.sdNext?.(), 6000);
    this.act('sdNext', () => { clearTimeout(this.autoT); this.actions.sdNext = null; this.over.innerHTML = ''; done && done(); });
  }
}
