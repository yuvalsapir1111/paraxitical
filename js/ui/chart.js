// PARAXITICAL — UI, choosing where to go and whom to possess: the star chart, vessel selection, age bars.
// The cards here are the classic look's; in the reliquary look it is a place: three gates (gates.js), then three tombs (tombs.js).
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { WORLDS, STAT_KEYS, ageLook } from '../game/data.js';
import { planetSVG, vinesSVG, spiresSVG } from './icons.js';
import { portrait } from './portraits.js';
import { ART } from '../art/art.js';
import { CLASSES } from '../game/data.js';
import { GLYPH, STAT_WORD, tile, level, beard, lifeLevel } from './glyphs.js';
import { esc, BRAND } from './common.js';
import { LOOK25 } from '../sculpt/flag.js';
import { stageTag, stageStrip } from './stage.js';

// what the people of a world are like: more or less than others of each number
const likeTiles = (w) => STAT_KEYS.filter(k => w.like[k]).map(k => tile(GLYPH[k], w.like[k] > 0 ? 2 : -2, { cls: 'k-' + k, key: k })).join('');

export class UIChart {
  // ---------- star chart ----------
  chart(offers) {
    this.clear(); if (LOOK25) return this.openGates(offers);
    this.act('world', (i) => this.app.chooseWorld(+i));
    this.act('ledger', () => this.panelLedger());
    this.act('worm', () => this.panelWorm());
    // a world is its picture, its name and what its people are like: icons, not sentences
    const cards = offers.map((o, i) => {
      const w = WORLDS.find(x => x.id === o.id);
      return `<div class="world-card frame" data-act="world" data-arg="${i}" title="${esc(w.lore)}">
        <div class="planet">${planetSVG(w)}</div>
        <div class="world-name">${w.name}</div><div class="world-epithet">${w.epithet}</div>
        <div class="gtiles wt">${likeTiles(w)}${tile(beard((w.life[0] + w.life[1]) / 2), lifeLevel((w.life[0] + w.life[1]) / 2), { key: "life", tip: `They live ${w.life[0]} to ${w.life[1]} years`, num: `${w.life[0]}–${w.life[1]}`, cls: 'k-life' })}</div>
        <div class="world-meta"><span class="gcost" title="Rough price of a body here">${GLYPH.essence}~${o.cost}</span></div>
      </div>`;
    }).join('');
    this.root.innerHTML = `<div class="screen">
      <div class="topbar"><div class="brand">${BRAND}</div>${this.plaques()}</div>
      <div class="screen-title" style="top:80px"><span class="t parchment" style="font-size:44px">Pick a world</span></div>
      <div class="chart" style="top:160px">${cards}</div>
      <div class="keyhints"><span class="legend"><span class="lg"><span class="arw good"><svg viewBox="0 0 12 8"><path d="M1 7 L6 1 L11 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span> good</span><span class="lg"><span class="arw bad"><svg viewBox="0 0 12 8"><path d="M1 1 L6 7 L11 1" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span> bad</span></span><span><button class="btn" data-act="worm">Worm</button>&nbsp;<button class="btn" data-act="ledger">Goal</button></span></div>
    </div>`;
  }

  // ---------- vessel selection ----------
  vessel(offer, cands) {
    this.clear(); if (LOOK25) return this.openTombs(cands);
    const g = this.game, w = WORLDS.find(x => x.id === offer.id);
    let sel = 0;
    // picking a card only moves the highlight; the screen itself stays put
    const select = (i) => {
      sel = i;
      this.root.querySelectorAll('.vcard').forEach((c, k) => c.classList.toggle('sel', k === sel));
      const pb = this.root.querySelector('[data-act=possess] .pn'); if (pb) pb.textContent = cands[sel].title;
      const gl = this.root.querySelector('[data-act=possess] .gl'); if (gl) gl.innerHTML = goLabel();
    };
    // nothing affordable: the Go button offers the last chance (all the essence for a body at least half paid for)
    const goLabel = () => { const c = cands[sel], le = g.run.le;
      return g.lastChance(c, cands) ? `▶ Last chance: give all <span class="flame"></span> ${le}` : le < c.cost ? '✕ Too dear' : '▶ Go'; };
    this.act('selc', (i) => { if (+i !== sel) { select(+i); } });
    this.act('possess', () => this.app.possess(cands[sel]));
    this.act('backChart', () => this.app.backToChart());
    const lifeMid = (w.life[0] + w.life[1]) / 2;
    const cardHtml = (h, i) => {
        const img = portrait(h, w);
        const C = CLASSES[h.archetype];
        // every stat, average ones too, so bodies can be compared at a glance: an icon, arrows and the number
        const stats = STAT_KEYS.map(k => tile(GLYPH[k], level(h.stats[k]), { num: h.stats[k], cls: 'k-' + k, key: k })).join('');
        const L = h.lifespan, life = tile(beard(L), lifeLevel(L), { num: '†' + L, tip: `dies of old age at ${L}`, cls: 'k-life', key: 'life' });
        // the life line: how much of their life is already spent
        const spent = Math.min(100, h.age / L * 100);
        return `<div class="vcard ${sel === i ? 'sel' : ''}" data-act="selc" data-arg="${i}">
          <div class="vportrait"><div class="halo"></div><div class="spires">${spiresSVG()}</div><img src="${img}" alt=""><div class="vclass" title="${C.name}: ${C.desc}">${GLYPH[C.icon]}<span>${C.name}</span></div></div>
          <div class="vinfo parchment">
            <div class="vhead"><div class="vt" title="${esc(h.title)}">${esc(h.name)}</div><div class="vcost" title="Essence to possess this body">${GLYPH.essence}${h.cost}</div></div>
            <div class="gtiles">${stats + life}</div>
            <div class="lifeline" title="Age ${h.age}, dies of old age at ${L}">${stageTag(h.age, 'ink')}<span class="la">${GLYPH.hourglass}${h.age}</span><div class="lb" style="background:${stageStrip(L)}"><i style="width:${spent}%"></i></div><span class="ld">†${L}</span></div>
          </div>
        </div>`;
    };
    const draw = () => {
      const cardsHtml = cands.map((h, i) => cardHtml(h, i)).join("");
      this.root.innerHTML = `<div class="vessel">
        <div class="vines">${vinesSVG()}</div>
        <div class="topbar"><div class="brand">${BRAND}</div><div id="v-plaques">${this.plaques()}</div></div>
        <div class="screen-title"><span class="t parchment" style="font-size:44px">Pick a body</span></div>
        <div class="world-panel">
          <div class="wp-head frame"><div><div class="small">SELECTED WORLD</div><div class="name">${w.name}</div><div class="meta">${w.epithet}</div></div><div class="seal">${w.name[0]}</div></div>
          <div class="planet wp-planet">${planetSVG(w)}</div>
          <div class="wp-list frame"><div class="gtiles wt">${likeTiles(w)}${tile(beard(lifeMid), lifeLevel(lifeMid), { key: "life", num: `${w.life[0]}–${w.life[1]}`, tip: `They live ${w.life[0]} to ${w.life[1]} years`, cls: 'k-life' })}</div></div>
        </div>
        <div class="cards">${cardsHtml}</div>
        <div class="keyhints"><span><button class="btn" data-act="backChart">← World</button></span><span><button class="btn green big" data-act="possess"><span class="gl">${goLabel()}</span> <span class="pn" style="display:none">${esc(cands[sel].title)}</span></button></span></div>
      </div>`;
    };
    this.refreshPlaques = () => { const p = this.root.querySelector('#v-plaques'); if (p) p.innerHTML = this.plaques(); };
    this.vesselKeys = (k) => { if (k === 'enter') this.actions.possess(); if (k === 'q' || k === 'escape') this.actions.backChart(); if (k === 'arrowleft') select((sel + 2) % 3); if (k === 'arrowright') select((sel + 1) % 3); };
    draw();
  }

  // the same choice in a player's first run: three cards, three bars each, the years left and the price. What hurts a body is still said
  vesselSimple(cands) {
    this.clear(); if (LOOK25) return this.openTombs(cands, true);
    const g = this.game, had = g.run.stats?.hosts?.at(-1);
    let sel = 0;
    const pay = (c) => c.cost <= g.run.le || g.lastChance(c, cands);
    const go = () => { const c = cands[sel]; return g.lastChance(c, cands) ? `▶ Last chance: give all <span class="flame"></span> ${Math.round(g.run.le)}` : pay(c) ? '▶ Take this body' : '✕ Too dear'; };
    const card = (h, i) => {
      const best = Math.max(h.stats.might, h.stats.vigor, h.stats.grace), left = h.lifespan - h.age;
      const bars = ['might', 'vigor', 'grace'].map(k => `<div class="vs-bar ${h.stats[k] === best ? 'best' : ''}">${GLYPH[k]}<em>${STAT_WORD[k][0]}</em><i><u style="width:${h.stats[k] * 5}%"></u></i></div>`).join('');
      return `<div class="vcard" data-act="selc" data-arg="${i}">
        <div class="vportrait"><div class="halo"></div><div class="spires">${spiresSVG()}</div><img src="${portrait(h, WORLDS.find(w => w.id === h.worldId))}" alt=""></div>
        <div class="vinfo parchment"><div class="vhead"><div class="vt">${esc(h.title)}</div><div class="vcost" title="Life essence to take this body">${GLYPH.essence}${h.cost}</div></div>
          ${bars}<div class="vs-left">${GLYPH.hourglass}<b>${left}</b> years left ${stageTag(h.age, 'ink')}</div></div></div>`;
    };
    this.root.innerHTML = `<div class="vessel first-pick"><div class="vines">${vinesSVG()}</div>
      <div class="topbar"><div class="brand">${BRAND}</div><div id="v-plaques">${this.plaques()}</div></div>
      <div class="screen-title"><span class="t parchment">Take a new body</span></div>
      <div class="vs-say">${had && had.cause !== 'left' ? 'Your body is dead, but you are the worm, and you live on. ' : ''}You change bodies only here: when one dies, or when you leave it</div>
      <div class="cards">${cands.map(card).join('')}</div>
      <div class="keyhints"><span></span><span><button class="btn green big" data-act="possess"></button></span></div></div>`;
    const select = (i) => { sel = i; this.root.querySelectorAll('.vcard').forEach((c, k) => c.classList.toggle('sel', k === i)); this.root.querySelector('[data-act=possess]').innerHTML = go(); };
    this.act('selc', (i) => select(+i));
    this.act('possess', () => this.app.possess(cands[sel]));
    this.vesselKeys = (k) => { if (k === 'enter') this.actions.possess(); if (k === 'arrowleft') select((sel + 2) % 3); if (k === 'arrowright') select((sel + 1) % 3); };
    select(Math.max(0, cands.findIndex(pay)));
  }

  possessText(h, portrait = false) {
    this.clear();
    const pic = portrait && ART.has('portrait_' + h.archetype) ? `<div class="possess-pic"><img src="${ART.get('portrait_' + h.archetype)}" alt=""><div class="pp-glow"></div></div>` : '';
    this.root.innerHTML = `<div class="screen pass">${pic}<div class="wave-text show" style="top:22%;font-size:34px">YOU ARE ${esc(h.name.toUpperCase())}</div></div>`;
  }

  // ---------- age, drawn ----------
  // a body greys and yellows as it nears its end
  ageFilter(h) { const k = ageLook(h.age); return `grayscale(${(k * 0.85).toFixed(2)}) sepia(${(k * 0.45).toFixed(2)}) brightness(${(1 - k * 0.15).toFixed(2)})`; }
  ageBar(h) {
    const L = h.lifespan, spent = Math.min(100, h.age / L * 100);
    return `<div class="lifeline dark ${spent > 80 ? 'late' : ''}" title="Age ${h.age}. Dies of old age at ${L}.">${stageTag(h.age)}<span class="la">${h.age}</span><div class="lb" style="background:${stageStrip(L)}"><i style="width:${spent}%"></i></div><span class="ld">†${L}</span></div>`;
  }
}
