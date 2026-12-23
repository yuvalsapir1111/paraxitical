// PARAXITICAL — UI, the Tower: its door, floors, breaks and end.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { SPELLS } from '../game/data.js';
import { lessonScene } from './spellscenes.js';
import { SPELL_ICON } from './icons.js';
import { SFX } from '../engine/audio.js';
import { TOWER, RELICS } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP, gestureSVG } from './common.js';

export class UITower {
  // ---------- the Tower ----------
  // the Tower's door: the rules as a picture, then climb
  panelTower() {
    const g = this.game;
    this.panel(`<h2>${GLYPH.tower} The Tower</h2>
      <div class="tw-panel">${lessonScene('tower')}
        <div class="tw-rules">
          <div><span>${GLYPH.up}</span><b>Climb</b></div>
          <div><span>${GLYPH.hourglass}</span><b>+1</b><small>year a floor</small></div>
          <div class="rel"><span>${GLYPH.relic}</span><b>×5</b><small>relic each 5</small></div>
          <div class="bad"><span>${GLYPH.skull}</span><b>✕</b><small>die = lose all</small><small>shut 5 years</small></div>
        </div>
        <button class="btn red big nudge" data-act="tower">${GLYPH.up} Climb</button>
      </div>`, false);
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
  }

  towerDoor() {
    const g = this.game;
    return g.towerOpen() ? `<div class="tower-door frame" data-act="tower" title="Climb floor after floor. Each floor ages the host 1 year. Cash out between floors. If the host dies in the Tower, the pot is lost.">
          <span class="td-ic">${GLYPH.tower}</span><div class="td-t">The Tower</div>
          <div class="td-i"><span>${GLYPH.hourglass}<b>1</b><small>per floor</small></span><span>${GLYPH.skull}${GLYPH.up}<small>harder</small></span><span class="rel">${GLYPH.relic}<small>every 5</small></span><span class="bad">${GLYPH.skull}<b>=</b>${GLYPH.essence}<b>✕</b><small>die: lose pot</small></span></div>
        </div>` : '';
  }
  relicChip(k) { const d = RELICS[k]; return `<span class="relic-chip" title="${esc(d.name)}: ${esc(d.desc)}">${GLYPH[d.icon] || GLYPH.relic}<b>${esc(d.name)}</b></span>`; }
  towerFloors(done, next) {
    return `<div class="t-floors">${Array.from({ length: TOWER.floors }, (_, i) => { const n = i + 1; return `<i class="${n <= done ? 'done' : n === next ? 'next' : ''} ${n % TOWER.relicEvery === 0 ? 'rel' : ''}">${n % TOWER.relicEvery === 0 ? GLYPH.relic : n}</i>`; }).join('')}</div>`;
  }
  towerBreak(rep, onClimb, onCash) {
    const g = this.game, t = g.run.tower, h = g.host, next = t.floor + 1, p = g.towerPrize(next);
    const life = h.lifespan, left = Math.max(0, life - h.age);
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
        <button class="btn red big" data-act="tClimb">${GLYPH.up} Floor ${next} <small>${GLYPH.hourglass}+1 · ${GLYPH.essence}+${p.le}${p.relic ? ' · ' + GLYPH.relic : ''}</small></button>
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
