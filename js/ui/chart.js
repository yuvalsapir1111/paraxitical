// PARAXITICAL — UI, choosing where to go and whom to possess: the star chart, vessel selection, age bars.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { statEstimate } from "../game/game.js";
import { WORLDS, STAT_KEYS, TRAITS, ADVISORS, MISSION_TYPES } from '../game/data.js';
import { planetSVG, advisorFace, vinesSVG, spiresSVG } from './icons.js';
import { portrait } from './portraits.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { CLASSES } from '../game/data.js';
import { GLYPH, tile, level, beard, lifeLevel, whisperTile } from './glyphs.js';
import { esc } from './common.js';

export class UIChart {
  // ---------- star chart ----------
  chart(offers) {
    this.clear();
    const g = this.game;
    this.act('world', (i) => this.app.chooseWorld(+i));
    this.act('ledger', () => this.panelLedger());
    this.act('worm', () => this.panelWorm());
    const lies = g.gate('lies');
    // a world is its picture, its name and what its people are like: icons, not sentences
    const cards = offers.map((o, i) => {
      const w = WORLDS.find(x => x.id === o.id);
      return `<div class="world-card frame ${i === 0 && this.game.run?.tutorial ? 'nudge' : ''}" data-act="world" data-arg="${i}" title="${esc(w.lore)}">
        <div class="planet">${planetSVG(w)}</div>
        <div class="world-name">${w.name}</div><div class="world-epithet">${w.epithet}</div>
        <div class="gtiles wt">${o.whispers.map(wh => whisperTile(wh.attr, wh.text + (lies ? ' (whispers can lie)' : ''))).join('')}${tile(beard((w.life[0] + w.life[1]) / 2), lifeLevel((w.life[0] + w.life[1]) / 2), { key: "life", tip: `They live ${w.life[0]} to ${w.life[1]} years`, num: `${w.life[0]}–${w.life[1]}`, cls: 'k-life' })}</div>
        <div class="world-meta"><span class="gcost" title="Rough price of a body here">${GLYPH.essence}~${o.cost}</span></div>
      </div>`;
    }).join('');
    this.root.innerHTML = `<div class="screen">
      <div class="topbar"><div class="brand">PARAXITICAL</div>${this.plaques()}</div>
      <div class="screen-title" style="top:80px"><span class="t parchment" style="font-size:44px">Pick a world</span></div>
      <div class="chart" style="top:160px">${cards}</div>
      <div class="keyhints"><span class="legend">${lies ? `<span class="lg">${GLYPH.lie} Some whispers lie</span>` : ''}<span class="lg"><span class="arw good"><svg viewBox="0 0 12 8"><path d="M1 7 L6 1 L11 7" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span> good</span><span class="lg"><span class="arw bad"><svg viewBox="0 0 12 8"><path d="M1 1 L6 7 L11 1" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span> bad</span></span><span><button class="btn" data-act="worm">Worm</button>&nbsp;<button class="btn" data-act="ledger">Goal</button></span></div>
    </div>`;
  }

  // ---------- vessel selection ----------
  vessel(offer, cands) {
    this.clear();
    const g = this.game, w = WORLDS.find(x => x.id === offer.id);
    let sel = 0;
    let speech = { who: null, text: '' };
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
    this.act('consult', (arg) => {
      const [ci, id] = arg.split(':');
      const text = g.consult(cands[+ci], id);
      if (!text) { this.toast('Not enough life essence'); SFX.deny(); return; }
      SFX.whisper(); SFX.coin();
      speech = { who: id, text: `${cands[+ci].title}: ${text}` };
      // refresh only the consulted card and the advisors' words, then highlight it
      const card = this.root.querySelectorAll('.vcard')[+ci];
      if (card) { const t = document.createElement('div'); t.innerHTML = cardHtml(cands[+ci], +ci); const n = t.firstElementChild; n.classList.add('noanim', 'revealed'); card.replaceWith(n); }
      const strip = this.root.querySelector('.advisors-strip'); if (strip) strip.innerHTML = advStripHtml();
      this.refreshPlaques?.();
      select(+ci);
    });
    this.act('possess', () => this.app.possess(cands[sel]));
    this.act('backChart', () => this.app.backToChart());
    const lifeMid = (w.life[0] + w.life[1]) / 2;
    const advBtns = (i) => !g.isOpen('advisors') ? '' : Object.keys(ADVISORS).map(id => {
      const un = g.advisorUnlocked(id);
      return un ? `<button class="btn advb" data-act="consult" data-arg="${i}:${id}" title="${esc(ADVISORS[id].name + ': ' + ADVISORS[id].desc)}"><span class="af">${advisorFace(id)}</span><span>${GLYPH.essence}${g.advisorCost(id)}</span></button>` : '';
    }).join('');
    const cardHtml = (h, i) => {
        const img = portrait(h, w);
        const C = CLASSES[h.archetype];
        // each stat is an icon with arrows; a hidden one is a guess, drawn faint with a question mark
        // only what stands out: a stat near the average is left off to keep the card simple
        const stats = STAT_KEYS.map(k => {
          const known = h.revealed[k];
          const [lo, hi] = known ? [h.stats[k], h.stats[k]] : statEstimate(h, k);
          if (level((lo + hi) / 2) === 0) return '';
          return tile(GLYPH[k], level((lo + hi) / 2), { good: k !== 'will', guess: !known, num: known ? h.stats[k] : '', tip: known ? "" : `a guess: ${lo}–${hi}`, cls: "k-" + k, key: k });
        }).join('');
        const fateAge = h.fate.cause === 'age' ? h.lifespan : h.fate.age;
        const lifeEst = h.knowsFate ? fateAge : lifeMid;
        const life = lifeLevel(lifeEst) === 0 ? '' : tile(beard(lifeEst), lifeLevel(lifeEst), { guess: !h.knowsFate, num: h.knowsFate ? '†' + fateAge : '', tip: h.knowsFate ? `dies at ${fateAge}` : 'lifespan unknown', cls: 'k-life', key: 'life' });
        // the life line: how much of their life is already spent
        const spent = Math.min(100, h.age / lifeEst * 100);
        const chips = [
          ...h.revealedTraits.map(t => `<span class="chip ${TRAITS[t].good ? 'good' : 'bad'}" title="${esc(TRAITS[t].desc)}">${TRAITS[t].name}</span>`),
          ...(h.knowsAffinity ? [`<span class="chip good" title="Best mission">▲ ${MISSION_TYPES[h.affinity.best].label}</span>`, `<span class="chip bad" title="Worst mission">▼ ${MISSION_TYPES[h.affinity.worst].label}</span>`] : []),
        ].join('');
        // the tutorial's pick: the strong body glows and is marked, the other two are dimmed (still clickable)
        const guide = cands.some(c => c.guided) ? (h.guided ? 'guided' : 'dimmed') : '';
        return `<div class="vcard ${sel === i ? 'sel' : ''} ${guide}" data-act="selc" data-arg="${i}">
          ${h.guided ? '<div class="v-pick plaque">Take this one</div>' : ''}
          <div class="vportrait"><div class="halo"></div><div class="spires">${spiresSVG()}</div><img src="${img}" alt=""><div class="vclass" title="${C.name}: ${C.desc}">${GLYPH[C.icon]}<span>${C.name}</span></div></div>
          <div class="vinfo parchment">
            <div class="vhead"><div class="vt" title="${esc(h.title)}">${esc(h.name)}</div><div class="vcost" title="Essence to possess this body">${GLYPH.essence}${h.cost}</div></div>
            <div class="gtiles">${stats || life ? stats + life : '<span class="g-avg">An ordinary body</span>'}</div>
            <div class="lifeline ${h.knowsFate ? '' : 'est'}" title="Age ${h.age}${h.knowsFate ? `, dies at ${fateAge}` : ''}"><span class="la">${GLYPH.hourglass}${h.age}</span><div class="lb"><i style="width:${spent}%"></i></div><span class="ld">${h.knowsFate ? '†' + fateAge : '†?'}</span></div>
            ${chips ? `<div class="chips">${chips}</div>` : ''}
            <div class="vadv">${advBtns(i)}</div>
          </div>
        </div>`;
    };
    // the advisors say what they reveal with pictures; their answer replaces it once paid
    const REVEALS = { boneReader: [GLYPH.might, GLYPH.vigor, GLYPH.wits], chronicler: [GLYPH.lock], mourner: [GLYPH.life(1.6), GLYPH.skull], augur: [GLYPH.boss] };
    const SHORT = { boneReader: 'True stats', chronicler: 'A hidden trait', mourner: 'When they die', augur: 'Best and worst mission' };
    const advStripHtml = () => Object.keys(ADVISORS).map(id => {
        const un = g.advisorUnlocked(id);
        const said = speech.who === id ? `<div class="aq">${esc(speech.text)}</div>` : un ? `<div class="arev">${REVEALS[id].join('')}<span>${SHORT[id]}</span></div>` : `<div class="arev">${GLYPH.lock}<span>${ADVISORS[id].unlockAt} missions</span></div>`;
        return `<div class="adv ${un ? '' : 'locked'} ${id === 'mourner' ? 'mourner' : ''}"><div class="face">${advisorFace(id)}</div><div><div class="an">${ADVISORS[id].name}</div>${said}</div></div>`;
      }).join("");
    const draw = () => {
      const cardsHtml = cands.map((h, i) => cardHtml(h, i)).join("");
      const advStrip = advStripHtml();
      this.root.innerHTML = `<div class="vessel">
        <div class="vines">${vinesSVG()}</div>
        <div class="topbar"><div class="brand">PARAXITICAL</div><div id="v-plaques">${this.plaques()}</div></div>
        <div class="screen-title"><span class="t parchment" style="font-size:44px">Pick a body</span></div>
        <div class="world-panel">
          <div class="wp-head frame"><div><div class="small">SELECTED WORLD</div><div class="name">${w.name}</div><div class="meta">${w.epithet}</div></div><div class="seal">${w.name[0]}</div></div>
          <div class="planet wp-planet">${planetSVG(w)}</div>
          <div class="wp-list frame"><div class="gtiles wt">${offer.whispers.map(wh => whisperTile(wh.attr, wh.text)).join('')}${tile(beard(lifeMid), lifeLevel(lifeMid), { key: "life", num: `${w.life[0]}–${w.life[1]}`, tip: `They live ${w.life[0]} to ${w.life[1]} years`, cls: 'k-life' })}</div></div>
        </div>
        <div class="cards">${cardsHtml}</div>
        <div class="advisors-strip frame" ${g.isOpen("advisors") ? "" : "style=\"display:none\""}><div class="adv-label plaque">Advisors</div>${advStrip}</div>
        <div class="keyhints"><span><button class="btn" data-act="backChart">← World</button></span><span><button class="btn green big ${g.run.tutorial ? "nudge" : ""}" data-act="possess"><span class="gl">${goLabel()}</span> <span class="pn" style="display:none">${esc(cands[sel].title)}</span></button></span></div>
      </div>`;
    };
    this.refreshPlaques = () => { const p = this.root.querySelector('#v-plaques'); if (p) p.innerHTML = this.plaques(); };
    this.vesselKeys = (k) => { if (k === 'enter') this.actions.possess(); if (k === 'q' || k === 'escape') this.actions.backChart(); if (k === 'arrowleft') select((sel + 2) % 3); if (k === 'arrowright') select((sel + 1) % 3); };
    draw();
  }

  possessText(h, portrait = false) {
    this.clear();
    const pic = portrait && ART.has('portrait_' + h.archetype) ? `<div class="possess-pic"><img src="${ART.get('portrait_' + h.archetype)}" alt=""><div class="pp-glow"></div></div>` : '';
    this.root.innerHTML = `<div class="screen pass">${pic}<div class="wave-text show" style="top:22%;font-size:34px">YOU ARE ${esc(h.name.toUpperCase())}</div></div>`;
  }

  // ---------- age, drawn ----------
  // the life the host has (always known since December 18; older saves may still hold a guess from its world)
  lifeOf(h) {
    const w = WORLDS.find(x => x.id === h.worldId) || this.game.world;
    if (h.knowsFate) return { age: h.fate.cause === 'age' ? h.lifespan : h.fate.age, known: true };
    return { age: Math.round((w.life[0] + w.life[1]) / 2), known: false };
  }
  // a body greys and yellows as it nears its end
  ageFilter(h) { const k = Math.min(1, Math.max(0, (h.age / this.lifeOf(h).age - 0.45) / 0.55)); return `grayscale(${(k * 0.85).toFixed(2)}) sepia(${(k * 0.45).toFixed(2)}) brightness(${(1 - k * 0.15).toFixed(2)})`; }
  ageBar(h) {
    const L = this.lifeOf(h), spent = Math.min(100, h.age / L.age * 100);
    return `<div class="lifeline dark ${L.known ? '' : 'est'} ${spent > 80 ? 'late' : ''}" title="${L.known ? `Age ${h.age}. Dies at ${L.age}.` : `Age ${h.age}. A guess from their world.`}"><span class="la">${beard(L.age)}${h.age}</span><div class="lb"><i style="width:${spent}%"></i></div><span class="ld">${L.known ? '†' + L.age : '†?'}</span></div>`;
  }
}
