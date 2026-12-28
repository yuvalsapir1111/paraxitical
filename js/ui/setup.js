// PARAXITICAL — UI, the start of a run: choosing the parasite and decree, the Lord speaking, the Lord's boons.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, PARASITES, PARASITE_ORDER, DECREES } from '../game/data.js';
import { eyeSVG, wormPic } from './icons.js';
import { showGifts } from './giftscenes.js';
import { SFX } from '../engine/audio.js';
import { RELICS, BOONS } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP } from './common.js';

export class UISetup {
  // ---------- run setup: parasite and decree ----------
  runSetup() {
    this.clear();
    const g = this.game;
    const fresh = (g.meta.newParasites || []).filter(id => g.meta.parasites.includes(id));
    const same = g.unfinishedWorm(); // a game that is not over yet: the new one goes on as the same worm
    let para = same || fresh[fresh.length - 1] || 'vermis'; // the newest gift is offered first
    let dec = 'bells';
    // only one worm is known at first: nothing to choose, so go straight in
    // (the tutorial plays by itself on a profile's first run; after that it is offered here)
    const again = g.meta.tutorialDone || g.meta.skipLessons, learned = g.meta.runs > 0; // (whoever has not yet finished a run is offered the tutorial first)
    this.act('tutorial', () => { this.over.innerHTML = ''; this.app.startRun('vermis', 'bells', true); });
    this.act('back', () => this.title());
    if (same || g.meta.parasites.length <= 1) {
      if (!again) return this.app.startRun(para, dec);
      this.act('begin', () => this.app.startRun(para, dec));
      this.root.innerHTML = `<div class="panel-wrap" style="background:rgba(0,0,0,.4)"><div class="panel frame new-ask"><button class="btn close" data-act="back">✕</button><h2>New Game</h2>
        <div class="na-btns">${learned ? '<button class="btn big green nudge" data-act="begin">▶ Play</button><button class="btn big" data-act="tutorial">Play the tutorial</button>'
          : '<button class="btn big green nudge" data-act="tutorial">▶ Play the tutorial</button><button class="btn big" data-act="begin">Play without it</button>'}</div></div></div>`;
      return;
    }
    const draw = () => {
      const pc = PARASITE_ORDER.map(id => {
        const P = PARASITES[id], un = g.meta.parasites.includes(id);
        const isNew = fresh.includes(id);
        return `<div class="para ${un ? '' : 'locked'} ${para === id ? 'sel' : ''} ${isNew ? 'is-new' : ''}" style="position:relative" ${un ? `data-act="para" data-arg="${id}"` : ''}>
          ${isNew ? '<span class="p-new">NEW</span>' : ''}${wormPic(id)}<div class="pn">${un ? P.name : 'Unknown Parasite'}</div><div class="pw">${un ? P.where : '???'}</div>
          <div class="ps">${un ? P.style : ''}</div><div class="pu">${un ? '' : P.task}</div></div>`;
      }).join('');
      const dc = DECREES.map(d => {
        const un = g.meta.decrees.includes(d.id);
        return `<div class="dstep ${dec === d.id ? 'next' : ''}" ${un ? `data-act="dec" data-arg="${d.id}"` : ''} style="cursor:${un ? 'pointer' : 'default'};opacity:${un ? 1 : 0.4}">
          <div class="dn">${un ? d.name : 'Sealed Decree'}</div><div class="dd">${un ? d.steps.map(s => s.name).join(' · ') : d.unlock}</div></div>`;
      }).join('');
      this.root.innerHTML = `<div class="panel-wrap" style="background:rgba(0,0,0,.4)"><div class="panel frame">
        <button class="btn close" data-act="back">✕</button>
        <h2>Choose your parasite</h2><div class="sub">Each lives in a different part of the host, and gives the run its own shape.</div>
        <div class="para-grid">${pc}</div>
        <div class="section-h">The Decree</div><div class="decree-steps">${dc}</div>
        <div class="na-btns"><button class="btn big green nudge" data-act="begin">▶ Play</button>${again ? '<button class="btn" data-act="tutorial">Play the tutorial</button>' : ''}</div>
      </div></div>`;
    };
    this.act('para', (id) => { para = id; draw(); });
    this.act('dec', (id) => { dec = id; draw(); });
    this.act('begin', () => { g.meta.newParasites = []; g.saveMeta(); this.app.startRun(para, dec); });
    draw();
  }

  // ---------- the Lord speaks ----------
  lordSpeech(lines, done) {
    let i = 0;
    SFX.lord();
    const show = () => {
      this.over.innerHTML = `<div class="lord" data-act="lordNext"><div class="lord-eye">${eyeSVG(1)}</div><div class="lord-line">${[...lines[i]].map((c, k) => `<span class="ch" style="animation-delay:${k * 0.05}s">${esc(c)}</span>`).join('')}</div><div class="lord-hint">${TAP}</div></div>`;
      clearTimeout(this.autoT); const n0 = i; this.autoT = setTimeout(() => { if (i === n0 && this.over.querySelector('[data-act=lordNext]')) this.actions.lordNext(); }, lines[i].length * 50 + 4000); // December 18: a little slower
    };
    this.act('lordNext', () => {
      clearTimeout(this.autoT); i++;
      if (i >= lines.length) { this.over.innerHTML = ''; done && done(); }
      else { show(); if (Math.random() < 0.5) SFX.whisper(); }
    });
    show();
  }

  // ---------- the Lord's boons ----------
  // The eye opens over the hamlet and deals three gifts, face up: the thing itself behind a window (js/ui/giftscenes.js), its name,
  // and what it changes, now and after. The worm must take one. Repeats while boons are pending.
  boonChoice(done) {
    const g = this.game, r = g.run, h = g.host;
    if (!(r.boonsPending > 0)) { done && done(); return; }
    const offers = g.boonOffers();
    const NUM = { bellShard: ['100%', '115%'], hookChain: ['+0', '+3 s'], choirTongue: ['100%', '120%'], rivalEye: ['+0', '+8%'], ashHeart: ['100%', '115%'], saintBone: ['100%', '85%'] }; // (as in RELICS, js/game/data.js)
    const card = (b, i) => {
      const relic = b.kind === 'relic' && RELICS[b.relic], span = h?.lifespan || 60;
      const [name, icon] = relic ? [relic.name, relic.icon] : [BOONS[b.kind].name, BOONS[b.kind].icon];
      const [a, z] = relic ? NUM[b.relic] : b.kind === 'essence' ? [Math.round(r.le), Math.round(r.le) + b.amount] : b.kind === 'youth' ? [h.age, Math.max(16, h.age - b.amount)] : [Math.round(r.xp), Math.round(r.xp) + b.amount];
      const word = relic ? relic.desc.replace(/\.$/, '') : { essence: 'Life essence, now', youth: 'This body grows younger', xp: 'Worm XP, now' }[b.kind];
      const bar = b.kind === 'youth' ? `<div class="gf-bar"><i style="width:${Math.min(100, a / span * 100)}%"></i><u style="left:${z / span * 100}%;width:${(a - z) / span * 100}%"></u></div>` : '';
      return `<div class="gift k-${b.kind}" data-act="boonTake" data-arg="${i}" style="--i:${i}"><div class="gf-win"><canvas></canvas>${b.relic === 'saintBone' ? '<div class="gf-two"><span>now</span><span>with it</span></div>' : ''}</div>
        <div class="gf-name">${esc(name)}</div><div class="gf-num"><i>${GLYPH[icon] || GLYPH.relic}</i><s>${a}</s><em></em><b>${z}</b></div>${bar}<div class="gf-word">${esc(word)}</div><div class="gf-wax">✓</div></div>`;
    };
    SFX.lord(); SFX.tithe?.();
    this.over.innerHTML = `<div class="lord boon-wrap"><div class="lord-eye">${eyeSVG(1)}</div>
      <div class="lord-line">CHOOSE ONE GIFT</div><div class="boons">${offers.map(card).join('')}</div>
      ${g.countsFavour() ? `<div class="bo-note">Gifts come each time you earn ${RULES.boonEvery} favour.</div>` : ''}</div>`;
    const box = this.over.firstChild; showGifts([...box.querySelectorAll('.gift canvas')], offers.map(b => b.relic || b.kind));
    let taken = false;
    this.act('boonTake', (i) => {
      if (taken || !g.takeBoon(offers[+i])) return;
      taken = true; SFX.coin(); SFX.jackpot?.(1); SFX.thunk?.();
      box.classList.add('chosen'); box.querySelectorAll('.gift').forEach((e, j) => e.classList.add(j === +i ? 'took' : 'ash')); // the seal comes down on one, the others fall to ash
      setTimeout(() => { if (this.over.firstChild !== box) return done?.(); this.over.innerHTML = ''; this.refreshTown?.(); this.boonChoice(done); }, 1100);
    });
  }
}
