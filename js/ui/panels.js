// PARAXITICAL — UI, the town panels: mission board and contracts, the shops, the host and worm sheets, the goal track, leaving.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, STAT_KEYS, STAT_NAMES, STAT_DESC, TRAITS, SPELLS, PASSIVES, UPGRADES, ADVISORS, MISSION_TYPES, BOSSES, SKILL_TREE } from '../game/data.js';
import { spellScene } from './spellscenes.js';
import { SPELL_ICON, advisorFace } from './icons.js';
import { portrait } from './portraits.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { TRAINING, GEAR, GEAR_SLOTS, GEAR_WORDS, SELLERS } from '../game/data.js';
import { itemSVG } from './doll.js';
import { showHost } from './shopview.js';
import { GLYPH } from './glyphs.js';
import { esc } from './common.js';
import { OPENING_FIGHTS } from '../tutorial/opening.js';

export class UIPanels {
  // ---------- town panels: missions, contracts, shops, the host, the worm, leaving ----------
  panelMissions() {
    const g = this.game;
    if (!this.missions) this.missions = g.makeMissions();
    const ms = this.missions;
    let sel = 0, pick = -1; // pick: which contract card (−1 = none)
    const offers = ms.map(m => g.makeContracts(m)); // fixed per mission while the board is up
    const wagerOpen = g.isOpen('wager') && offers.some(o => o.length);
    const skulls = (m, extra = 0) => { const top = Math.max(...ms.filter(x => !x.decree).map(x => Math.round(x.difficulty))), n = Math.max(1, m.decree ? top + 1 : 0, Math.round(m.difficulty)); /* the great one is the hardest thing on the board */ return Array.from({ length: Math.max(6, n + extra) }, (_, i) => `<i class="${i < n ? 'on' : i < n + extra ? 'wag' : ''}">${GLYPH.skull}</i>`).join(''); };
    const fit = (m) => g.host.knowsAffinity ? (g.host.affinity.best === m.type ? '<span class="chip good">▲</span>' : g.host.affinity.worst === m.type ? '<span class="chip bad">▼</span>' : '') : '';
    const CICON = { elite: GLYPH.boss, grasp: SPELL_ICON.grasp, hurl: SPELL_ICON.hurl, ground: SPELL_ICON.ground, rend: SPELL_ICON.rend, sever: SPELL_ICON.sever, vortex: SPELL_ICON.vortex, boil: SPELL_ICON.boil, leech: SPELL_ICON.leech, smite: SPELL_ICON.smite, puppet: SPELL_ICON.puppet };
    const contracts = () => {
      const list = offers[sel] || [];
      const none = `<div class="ccard none ${pick < 0 ? 'on' : ''}" data-act="cpick" data-arg="-1"><div class="cc-k">No contract</div><div class="cc-t">Just win the fight.</div><div class="cc-p">Free</div></div>`;
      return none + list.map((c, i) => {
        const poor = g.run.le < c.stake;
        return `<div class="ccard k-${c.kind} ${pick === i ? 'on' : ''} ${poor ? 'poor' : ''}" data-act="cpick" data-arg="${i}">
          <div class="cc-k">${esc(c.name)}</div><div class="cc-ic">${CICON[c.icon] || GLYPH.stake}</div><div class="cc-t">${esc(c.text)}</div>
          <div class="cc-p"><span title="Stake: paid now, lost if the contract is broken"><span class="flame"></span>${c.stake}</span> <span class="cc-arr">→</span> <span class="cc-win" title="Paid back if met">${c.stake + c.profit}</span> <span class="cc-fav" title="Favour multiplier">${GLYPH.favour}×${c.fav}</span></div>
          ${poor ? '<div class="sneed">Not enough essence</div>' : ''}</div>`;
      }).join('');
    };
    // danger for THIS host: green / amber / red, recomputed when an elite contract adds a foe
    const RD = { safe: ['You\'ll manage', 'rd-safe'], fight: ['A real fight', 'rd-fight'], deadly: ['Likely death', 'rd-deadly'] };
    const ready = (i) => { const c = i === sel ? offers[i]?.[pick] : null; return g.readiness(c?.elite ? { ...ms[i], elite: c.elite } : ms[i]); };
    const rdHtml = (i) => { const k = ready(i); return `<div class="pready ${RD[k.level][1]}" title="How dangerous this is for you: the worm\'s gifts, then the body and its gear">${RD[k.level][0]}</div>`; };
    const advice = () => {
      const lv = ms.map((m, i) => ({ m, l: ready(i).level }));
      const dec = lv.find(x => x.m.decree), hard = lv.find(x => x.m.tier === 'hard');
      if (dec) return dec.l === 'deadly' ? `<b>Not ready for the Great One.</b> Learn or deepen gifts in the Cathedral, buy armour, then come back.`
        : dec.l === 'fight' ? `<b>The Great One would be a close fight.</b> More armour would make it safer.` : `<b>You are ready for the Great One.</b>`;
      if (hard && hard.l !== 'deadly') return `<b>${esc(g.host.name)} is strong enough for harder work.</b> Hard jobs pay far more.`;
      if (hard) return `Hard jobs would likely kill ${esc(g.host.name)}. Grow the worm in the Cathedral first, then buy gear.`;
      if (!g.run.tutorial && !g.hardOpen()) { const N = g.constructor.HARD_NEEDS, mw = Math.min(N.medium, g.run.mediumWins || 0), ub = Math.min(N.upgrades, g.run.upgradesBought || 0);
        return `${GLYPH.lock} <b>Hard jobs</b> (much bigger pay) open when you have won ${N.medium} medium jobs <b>${mw}/${N.medium}</b> and bought ${N.upgrades} upgrades <b>${ub}/${N.upgrades}</b>.`; }
      return '';
    };
    const refreshReady = () => this.over.querySelectorAll('.poster').forEach((p, k) => { const el = p.querySelector('.pready'); if (el) el.outerHTML = rdHtml(k); });
    const refreshContracts = () => { const el = this.over.querySelector('.contracts'); if (el) el.innerHTML = contracts(); refreshReady(); };
    const draw = () => {
      const posters = ms.map((m, i) => `<div class="poster parchment tier-${m.tier || 'medium'} ${sel === i ? 'sel' : ''}" data-act="msel" data-arg="${i}" title="${esc(m.text)}">
        ${m.decree ? '<div class="seal gold top">✠</div>' : ''}
        <div class="ptier">${m.tierLabel || 'Medium'} ${fit(m)}</div>
        <div class="pt">${esc(m.title)}</div>
        <div class="pic">${this.posterArt(m)}${m.boss ? `<div class="pboss">${GLYPH.boss}${m.decree ? esc(BOSSES[m.boss].name) : '?'}</div>` : ''}</div>
        <div class="pskulls" title="Danger">${skulls(m)}</div>${rdHtml(i)}
        ${m.attrition ? '<div class="plong" title="Many small waves. The body does not heal between them: only foes killed by your gifts, not by its own blade, give health back.">Long fight · gift kills heal</div>' : ''}
        <div class="picons">
          <div title="Years the host ages"><span class="ic age">${GLYPH.hourglass}</span><b>${m.years}</b><small>years pass</small></div>
          <div title="Life essence reward"><span class="ic ess">${GLYPH.essence}</span><b>${Math.round(m.reward ?? m.plunder * 1.5)}</b><small>essence</small></div>
          <div title="The Lord's favour (towards the Decree)"><span class="ic fav">${GLYPH.favour}</span><b>+${m.satBase}</b><small>favour</small></div>
          <div title="Worm XP (plus kills)"><span class="ic xp">${GLYPH.xp}</span><b>+${m.xpBonus ?? '?'}</b><small>XP</small></div>
        </div>
        ${m.boss ? '<div class="seal">☠</div>' : ''}
      </div>`).join('');
      this.panel(`<h2>The Mission Board</h2>
        <div class="posters ${g.needsCoach('tier') && ms.length > 1 ? 'coach' : ''}" data-tag="Pick one">${posters}</div>
        ${advice() ? `<div class="ready-advice">${advice()}</div>` : ''}
        <div class="wager frame ${g.needsCoach('wager') && wagerOpen ? 'coach' : ''}" data-tag="Bet on how you win">
          ${wagerOpen ? `<div><div class="wt"><span class="ic">${GLYPH.stake}</span>The Lord's contracts <small>Bet on how you win. Break it, lose the stake.</small><button class="cc-help" data-act="contractHelp" data-tip="What are contracts?">?</button></div><div class="contracts">${contracts()}</div></div>` : '<div class="wt"></div>'}
          <button class="btn red big go-btn" data-act="embark">⚔ Fight</button>
        </div>`);
    };
    this.act('cpick', (i) => { i = +i; const c = offers[sel]?.[i]; if (c && g.run.le < c.stake) { SFX.deny(); return; } g.touch('wager'); this.over.querySelector('.wager')?.classList.remove('coach'); pick = i; refreshContracts(); });
    this.act('msel', (i) => { g.touch('tier'); this.over.querySelector('.posters')?.classList.remove('coach'); if (+i === sel) return; sel = +i; this.over.querySelectorAll('.poster').forEach((p, k) => p.classList.toggle('sel', k === sel)); pick = -1; refreshContracts(); });
    this.act('embark', () => { this.over.innerHTML = ''; this.app.embark(ms[sel], offers[sel]?.[pick] || null); });
    this.act('tower', () => { this.over.innerHTML = ''; this.app.startTower(); });
    const example = () => offers[sel]?.find(c => c.kind !== 'elite') || offers.flat().find(c => c.kind !== 'elite') || offers.flat()[0];
    this.act('contractHelp', () => this.explainContracts(example()));
    draw();
    // the first time contracts are on the board, explain them in words, with a real card from the board as the example
    const seen = g.meta.seenTips = g.meta.seenTips || {};
    if (wagerOpen && !seen.contractHow) { seen.contractHow = true; g.saveMeta(); setTimeout(() => { if (this.over?.querySelector('.posters')) this.explainContracts(example()); }, 350); }
  }
  // The Lord's contracts, shown (December 18 playtest: "not explained at all"; December 23: too much to read). c: a contract
  // card to use as the example.
  explainContracts(c) {
    document.querySelector('.contract-how')?.remove();
    const F = '<span class="flame"></span>', ex = c && c.kind !== 'elite' ? c : { stake: 40, profit: 60, fav: 1.5, text: 'Slam 3 foes to death' };
    const el = document.createElement('div'); el.className = 'tut-skip-ask contract-how';
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Bet on how you win</div>
      <div class="cw-row"><div class="cw-i">${F}<b>−${ex.stake}</b></div><div class="tc-arrow">➜</div><div class="cw-i ask">“${esc(ex.text)}”</div></div>
      <div class="cw-row"><div class="cw-i good">✓ ${F}<b>+${ex.stake + ex.profit}</b> ${GLYPH.favour}<b>×${ex.fav}</b></div><div class="cw-i bad">✕ ${F}<b>0</b></div></div>
      <div class="tc-btns"><button class="btn green" data-k="y">Got it</button></div></div>`;
    document.body.appendChild(el);
    SFX.lord?.();
    el.addEventListener('click', (e) => { if (e.target.closest('button') || e.target === el) el.remove(); });
  }

  // The market: three swords-and-sandals sellers (weapons, armour, potions). An armourer keeps a tab per body part;
  // the host stands at the counter wearing whatever is picked. Numbers stay hidden: a picture, a line of words, up/down marks.
  panelMarket(seller = 'weaponsmith') {
    const g = this.game, h = g.host, r = g.run, w = g.world, S = SELLERS[seller];
    const slots = GEAR_SLOTS.filter(([s]) => S.slots.includes(s));
    this.marketSlot = this.marketSlot || {};
    let slot = slots.some(([s]) => s === this.marketSlot[seller]) ? this.marketSlot[seller] : slots[0][0];
    const goods = (s) => Object.keys(GEAR).filter(id => GEAR[id].slot === s && (!GEAR[id].starter || g.gearOf(h)[s] === id));
    let sel = null;
    // it opens on something worth having: for armour, the piece that protects most for at most 60% of the purse (a host
    // died with none on, December 18 playtest); for weapons, the dearest this body can pay for. Everything can be picked
    const tut = g.run.tutorial, first = tut && g.run.missionsDone < OPENING_FIGHTS, own = g.gearOf(h);
    const recs = !tut ? [] : Object.keys(GEAR).filter(id => S.slots.includes(GEAR[id].slot) && GEAR[id].slot !== 'potion' && !GEAR[id].starter && GEAR[id].cost <= r.le && (GEAR[own[GEAR[id].slot]]?.cost || 0) < GEAR[id].cost)
      .sort((a, b) => GEAR[b].cost - GEAR[a].cost);
    const pr = (id) => (GEAR[id].stats.guard || 0) * 2 + (GEAR[id].stats.hp || 0);
    const rec = seller !== 'armourer' ? recs[0] : recs.filter(id => pr(id) > 0 && GEAR[id].cost <= r.le * 0.6).sort((a, b) => pr(b) - pr(a))[0] || recs[recs.length - 1];
    if (tut && !rec) g.touch(seller); // nothing affordable: don't keep pointing here
    if (rec) { slot = GEAR[rec].slot; sel = rec; }
    const marks = (it) => Object.entries(it.stats).map(([k, v]) => `<span class="mk-mark ${v > 0 ? 'up' : 'down'}">${v > 0 ? '▲' : '▼'} ${GEAR_WORDS[k] || k}</span>`).join('') || '<span class="mk-mark">Nothing special</span>';
    const state = (id) => {
      const it = GEAR[id], worn = g.gearOf(h)[it.slot] === id;
      if (it.slot === 'potion') return it.stats.cure && h.cured ? 'cured' : h.potion === id ? 'drunk' : null;
      return worn ? 'worn' : null;
    };
    const draw = () => {
      const list = goods(slot);
      if (!sel || GEAR[sel].slot !== slot) sel = list.find(id => state(id)) || list[0];
      const it = GEAR[sel];
      const wear = { ...g.gearOf(h) }; if (it && it.slot !== 'potion') wear[it.slot] = sel;
      const st = it && state(sel);
      const btn = !it ? '' : st === 'worn' ? '<div class="mk-own">Worn</div>' : st === 'drunk' ? '<div class="mk-own">Drunk · lasts one mission</div>' : st === 'cured' ? '<div class="mk-own">Cured</div>'
        : `<button class="btn green mk-buy" data-act="mbuy" data-arg="${sel}" ${r.le < it.cost ? 'disabled' : ''}>${it.slot === 'potion' ? 'Buy & drink' : 'Buy & wear'} · <span class="flame"></span> ${it.cost}</button>${r.le < it.cost ? '<div class="sneed">Not enough essence</div>' : ''}`;
      const tabs = slots.length < 2 ? '' : slots.map(([s, name]) => `<button class="mk-tab ${s === slot ? 'on' : ''}" data-act="mslot" data-arg="${s}">${name}</button>`).join('');
      const cards = list.map(id => { const x = GEAR[id], s2 = state(id); return `<div class="mk-card ${id === sel ? 'sel' : ''} ${s2 ? 'own' : x.cost > r.le ? 'dear' : ''}" data-act="mpick" data-arg="${id}">${itemSVG(id)}<div class="mk-n">${esc(x.name)}</div><div class="mk-c">${s2 ? (s2 === 'worn' ? 'worn' : s2) : x.cost ? `<span class="flame"></span> ${x.cost}` : 'free'}</div></div>`; }).join('');
      this.panel(`<h2>${S.name}</h2><div class="sub">${first ? '' : `${S.sub} <b>${esc(h.name)}</b>. ${seller === 'apothecary' ? 'One draught lasts one mission.' : 'It rots with this body.'} `}<span class="gcost"><span class="flame"></span> ${Math.round(r.le)}</span></div>
        <div class="market ${tabs ? '' : 'one'}">${tabs ? `<div class="mk-tabs">${tabs}</div>` : ''}
          <div class="mk-goods">${cards}</div>
          <div class="mk-counter frame"><div class="mk-doll">${it?.slot === 'potion' ? `<div class="mk-bottle">${itemSVG(sel)}</div>` : ''}</div>
            ${it ? `<div class="mk-name">${esc(it.name)}</div><div class="mk-desc">${esc(it.desc)}</div><div class="mk-marks">${marks(it)}</div>${btn}` : ''}</div></div>`);
      // the host itself, alive at the counter, in the picked piece (the same body as in battle)
      showHost(document.querySelector('.mk-doll'), h, w, r.parasite, wear, { slot: it?.slot });
    };
    this.act('mslot', (s) => { slot = this.marketSlot[seller] = s; sel = null; draw(); });
    this.act('mpick', (id) => { sel = id; draw(); });
    this.act('mbuy', (id) => {
      if (!g.buyGear(id)) return SFX.deny();
      SFX.coin(); SFX.thunk?.(); g.touch(seller); this.app.rebuildHost(); draw(); this.refreshTown(); this.shine(`[data-act=mpick][data-arg="${id}"]`);
      // the opening's first weapon: a moment to see it in the hand, then out, where the way to the fight is lit
      if (first) { document.querySelector('.mk-counter')?.classList.add('armed'); const at = this.over.firstChild; setTimeout(() => { if (this.over.firstChild === at) this.actions.closeOver(); }, 1700); }
    });
    draw();
  }

  panelSmith() {
    const g = this.game, h = g.host;
    // every item shows what it does to this body, in numbers: now → after
    const ICON = { blade: 'dmg', mail: 'vigor', scar: 'armour', draught: 'speed', splint: 'hourglass', leech: 'skull', thorns: 'shield', cup: 'heartUp', banner: 'glory' };
    const effect = (id) => {
      const rank = h.upgrades[id] || 0, U = UPGRADES[id];
      const a = g.hostEffective();
      if (rank >= U.max) return { now: '', next: '' };
      h.upgrades[id] = rank + 1; const b = g.hostEffective(); h.upgrades[id] = rank;
      if (id === 'blade') return { now: Math.round(a.dmg), next: Math.round(b.dmg), unit: 'damage', pct: '+15%' };
      if (id === 'mail') return { now: a.hpMax, next: b.hpMax, unit: 'health', pct: '+15%' };
      if (id === 'scar') return { now: Math.round(a.dmgTaken * 100) + '%', next: Math.round(b.dmgTaken * 100) + '%', unit: 'damage taken', pct: '-10%' };
      if (id === 'draught') return { now: a.atkSpeed.toFixed(2), next: b.atkSpeed.toFixed(2), unit: 'blows a second', pct: '+15%' };
      if (id === 'splint') return { now: '', next: '', unit: 'weakness of old age', pct: '-50%' };
      if (id === 'thorns') return { now: Math.round(a.thorns * 100) + '%', next: Math.round(b.thorns * 100) + '%', unit: 'damage returned', pct: '+25%' };
      if (id === 'cup') return { now: Math.round(a.lifesteal * 100) + '%', next: Math.round(b.lifesteal * 100) + '%', unit: 'of hits healed', pct: '+5%' };
      if (id === 'banner') return { now: a.cleave, next: b.cleave, unit: 'foes per swing', pct: '+1' };
      if (id === 'leech') return { now: '', next: '', unit: 'plague death', pct: h.knowsFate && h.fate.cause === 'plague' ? 'cured' : 'cured (if any)' };
    };
    const draw = () => {
      const items = Object.keys(UPGRADES).filter(id => !(g.run.tutorial && g.run.missionsDone < 5) || id === 'blade' || id === 'mail').map(id => {
        const u = UPGRADES[id], rank = h.upgrades[id] || 0, cost = g.upgradeCost(id), fx = effect(id);
        const nums = fx.now !== '' ? `<span class="sm-now">${fx.now}</span><span class="sm-arr">→</span><span class="sm-next">${fx.next}</span>` : '';
        return `<div class="item smith-item"><div class="sm-ic">${GLYPH[ICON[id]]}</div><div class="in">${u.name}</div>
          <div class="sm-fx">${cost == null ? '<span class="sm-max">Mastered</span>' : `${nums}<span class="sm-pct">${fx.pct}</span><span class="sm-unit">${fx.unit}</span>`}</div>
          <div class="ir"><span class="rank">${Array.from({ length: u.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</span>
          ${cost == null ? '' : `<button class="btn" data-act="buy" data-arg="${id}" ${g.run.le < cost ? "disabled" : ""}><span class="flame"></span> ${cost}</button>`}</div></div>`;
      }).join('');
      this.panel(`<h2>The Smith</h2><div class="sub">For <b>${esc(h.name)}</b> only: it all rots with this body. ${GLYPH.essence ? `<span class="gcost">${GLYPH.essence}${Math.round(g.run.le)}</span>` : ''}</div><div class="shop">${items}</div>`);
    };
    this.act('buy', (id) => { if (g.buyUpgrade(id)) { SFX.coin(); this.app.rebuildHost(); draw(); this.refreshTown(); this.shine(`[data-act=buy][data-arg="${id}"]`); } });
    draw();
  }

  panelAdvisors() {
    const g = this.game, h = g.host;
    let said = '';
    const draw = () => {
      const cards = Object.keys(ADVISORS).map(id => {
        const a = ADVISORS[id], un = g.advisorUnlocked(id);
        return `<div class="adv-card ${un ? '' : 'locked'}"><div class="face">${advisorFace(id)}</div><div class="an">${a.name}</div><div class="ad">${un ? a.desc : 'Arrives after ' + a.unlockAt + ' missions.'}</div>
          ${un ? `<button class="btn" data-act="ask" data-arg="${id}"><span class="flame"></span> ${g.advisorCost(id)} LE</button>` : ''}</div>`;
      }).join('');
      this.panel(`<h2>The Advisor Shrine</h2><div class="sub">The dead see truly. They are not free. Ask about ${esc(h.name)}.</div><div class="adv-grid">${cards}</div><div class="speech frame">${said ? esc(said) : '<span style="color:var(--dim)">Candles gutter. The dead wait.</span>'}</div>`);
    };
    this.act('ask', (id) => { const t = g.consult(h, id); if (!t) { this.toast('Not enough life essence'); SFX.deny(); return; } SFX.whisper(); said = t; draw(); this.refreshTown(); });
    draw();
  }

  panelHost() {
    const g = this.game, h = g.host, w = g.world;
    const eff = g.hostEffective();
    const img = portrait(h, w, g.run.parasite, true);
    const stats = STAT_KEYS.map(k => {
      const kn = h.revealed[k];
      return `<div class="stat-line" title="${STAT_DESC[k]}"><span class="sn">${STAT_NAMES[k]}</span><span class="meter"><i class="${kn ? '' : 'unk'}" style="width:${kn ? Math.min(100, h.stats[k] / 20 * 100) : 100}%"></i></span><span class="sv">${kn ? h.stats[k] : '?'}</span></div>`;
    }).join('');
    const traits = h.traits.map(t => h.revealedTraits.includes(t) ? `<span class="trait ${TRAITS[t].good ? 'good' : 'bad'}" title="${esc(TRAITS[t].desc)}">${TRAITS[t].name}</span>` : `<span class="trait unk">hidden</span>`).join('');
    const lifeKnown = h.knowsFate;
    const fateAge = h.fate.cause === 'age' ? h.lifespan : h.fate.age;
    const ageFrac = Math.min(1, h.age / (lifeKnown ? fateAge : Math.max(h.age + 10, 80)));
    const ups = [...Object.values(g.gearOf(h)).filter(id => GEAR[id] && !GEAR[id].starter).map(id => GEAR[id].name), ...Object.keys(h.upgrades).filter(k => h.upgrades[k]).map(k => `${UPGRADES[k].name} ${'◆'.repeat(h.upgrades[k])}`)].join(', ') || 'None';
    const mins = Math.floor(h.realTime / 60);
    this.panel(`<div class="cols"><div><div class="big-portrait"><img src="${img}" style="filter:${this.ageFilter(h)}"></div></div><div>
      <h2>${esc(h.name)}</h2><div class="sub">${h.title} of ${w.name} · ridden since year ${Math.floor(h.possessedYear)}</div>
      <div class="kv">
        <div class="k">Age</div><div>${h.age} · ${g.agePhase()} ${lifeKnown ? `· dies of ${h.fate.cause === 'age' ? 'old age' : h.fate.cause} near ${fateAge}` : '· lifespan unknown'}<div class="age-bar"><i style="width:${ageFrac * 100}%"></i></div></div>
        <div class="k">Body time</div><div>${mins} of 15 minutes before the body withers</div>
        <div class="k">In battle</div><div>${Math.round(eff.hpMax)} health · ${Math.round(eff.dmg)} damage · ${eff.atkSpeed.toFixed(2)} blows a second · ${Math.round(eff.crit * 100)}% critical</div>
        <div class="k">Upkeep</div><div>${g.upkeepPerYear().toFixed(1)} LE a year</div>
        <div class="k">Past</div><div>${h.knowsPast ? esc(h.past) : '<i style="color:var(--dim)">Unknown (ask the Chronicler)</i>'}</div>
        <div class="k">Omen</div><div><i>“${esc(h.omen)}”</i></div>
        <div class="k">Missions</div><div>${h.knowsAffinity ? `Favoured: ${MISSION_TYPES[h.affinity.best].label} · Ill-suited: ${MISSION_TYPES[h.affinity.worst].label}` : '<i style="color:var(--dim)">Unknown (ask the Augur)</i>'}</div>
        <div class="k">Upgrades</div><div>${ups}</div>
        <div class="k">Slain</div><div>${h.kills} across ${h.missions} missions</div>
      </div>
      <div class="section-h">Body</div>${stats}
      <div class="section-h">Traits</div><div>${traits || '<i style="color:var(--dim)">None</i>'}</div>
    </div></div>`);
  }

  // too heavy to lift: smash it down first, and then it can be thrown (in Ground's place in the Cathedral, instead of words, until it is learned)
  groundRow() { const A = '<div class="tc-arrow">➜</div>'; return `<div class="fg-row"><div class="fg-i heavy">${this.weightSVG()}</div>${A}<div class="fg-i gift">${SPELL_ICON.ground}</div>${A}<div class="fg-i">${SPELL_ICON.hurl}</div></div>`; }
  // The opening's first visit to the Cathedral: one gift, Hurl. It plays in a loop; one click learns it, for the XP the first
  // fight paid. The whole tree waits behind it (panelWorm).
  panelFirstGift() {
    const g = this.game, s = 'hurl', own = g.run.spells[s] > 0, cost = SKILL_TREE[s].cost, A = '<div class="tc-arrow">➜</div>';
    this.panel(`<h2>The Cathedral</h2><div class="first-gift ${own ? 'own' : ''}">
      <div class="fg-row"><div class="fg-i">${SPELL_ICON.grasp}</div>${A}<div class="fg-i gift">${SPELL_ICON[s]}</div></div>
      <div class="fg-scene">${spellScene(s)}</div><div class="fg-n">${SPELLS[s].name}</div>
      ${own ? '<div class="fg-own">✓</div>' : `<button class="btn green big" data-act="fgLearn">Learn · ${GLYPH.xp} ${cost}</button>`}</div>`, false);
    this.act('fgLearn', () => {
      if (!g.learnSpell(s)) return SFX.deny();
      SFX.tithe(); SFX.jackpot(1); this.refreshTown();
      const box = this.over.querySelector('.first-gift'), at = this.over.firstChild; box.classList.add('own', 'got'); box.querySelector('button').outerHTML = '<div class="fg-own">✓</div>';
      setTimeout(() => { if (this.over.firstChild === at) this.actions.closeOver(); }, 1500);
    });
  }

  // The Cathedral: the worm's skill tree. Every gift is bought with XP, each needs the gifts above it.
  panelWorm() {
    const g = this.game, r = g.run;
    const ids = Object.keys(SKILL_TREE);
    let pick = ids.find(s => g.skillState(s) === 'ready') || ids.find(s => g.skillState(s) !== 'owned') || 'grasp';
    const X = (c) => 16 + c * 34, Y = (rw) => 10 + rw * 20; // node centres in % of the tree box
    const treeHtml = () => {
      const lines = ids.flatMap(s => SKILL_TREE[s].req.map(q => {
        const a = SKILL_TREE[q].pos, b = SKILL_TREE[s].pos, lit = r.spells[q] > 0 && r.spells[s] > 0, open = r.spells[q] > 0;
        return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" class="${lit ? 'lit' : open ? 'open' : ''}"/>`;
      })).join('');
      const nodes = ids.map(s => {
        const n = SKILL_TREE[s], st = g.skillState(s), t = r.spells[s] || 0;
        return `<div class="snode ${st} ${pick === s ? 'sel' : ''}" data-act="spick" data-arg="${s}" style="left:${X(n.pos[0])}%;top:${Y(n.pos[1])}%">
          <div class="sic">${SPELL_ICON[s]}</div><div class="snm">${SPELLS[s].name}</div>
          <div class="sco">${st === 'owned' ? '◆'.repeat(t) + '◇'.repeat(3 - t) : n.cost + ' XP'}</div></div>`;
      }).join('');
      return `<svg class="slines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}`;
    };
    const detailHtml = () => {
      const s = pick, S = SPELLS[s], n = SKILL_TREE[s], st = g.skillState(s), t = r.spells[s] || 0, cost = g.tierCost(s);
      const need = n.req.filter(q => !(r.spells[q] > 0)).map(q => SPELLS[q].name);
      let act = '';
      if (st === "ready") act = `<button class="btn green big" data-act="learn" data-arg="${s}">Learn · ${n.cost} XP</button>`;
      else if (st === 'poor') act = `<div class="sneed">Needs ${n.cost} XP · you have ${r.xp}</div>`;
      else if (st === 'locked') act = `<div class="sneed">First learn ${need.join(' and ')}</div>`;
      else if (cost != null) act = `<button class="btn" data-act="tier" data-arg="${s}" ${r.xp < cost ? 'disabled' : ''}>Deepen to tier ${t + 1} · ${cost} XP</button>`;
      else act = `<div class="sneed">Mastered</div>`;
      return `<div class="sdh">${SPELL_ICON[s]} ${S.name}</div>${spellScene(s)}<div class="sdg">${S.gesture}</div>${s === 'ground' && st !== 'owned' ? this.groundRow() : `<div class="sdd">${S.desc}</div>`}
        <div class="sdt">${S.tiers.map((x, i) => `<div class="${i < t ? 'on' : ''}">${i < t ? '◆' : '◇'} ${x}</div>`).join('')}</div>
        ${S.cd ? `<div class="sdc">Recharge ${S.cd}s</div>` : ''}${act}
        ${st === 'owned' && TRAINING[s] && g.host ? `<button class="btn" data-act="practice" data-arg="${s}">${g.meta.trained?.[s] ? 'Practice' : 'Practice ✦ not yet trained'}</button>` : ''}
        ${st === 'owned' && g.host ? Object.keys(TRAINING).filter(k => TRAINING[k].needs?.includes(s) && TRAINING[k].needs.every(q => r.spells[q] > 0)).map(k => `<button class="btn" data-act="practice" data-arg="${k}">Practice: ${esc(TRAINING[k].name)}${g.meta.trained?.[k] ? '' : ' ✦'}</button>`).join('') : ''}`;
    };
    const pasHtml = () => Object.keys(PASSIVES).map(id => {
      const p = PASSIVES[id], rank = r.passives[id] || 0, cost = g.passiveCost(id);
      return `<div class="pas-row ${cost != null && r.xp >= cost ? 'can' : ''}"><div class="pas-top"><b>${p.name}</b><span class="rank">${Array.from({ length: p.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</span>
        ${cost == null ? '<span class="pas-max">Max</span>' : `<button class="btn small" data-act="pas" data-arg="${id}" ${r.xp < cost ? 'disabled' : ''}>${cost} XP</button>`}</div><div class="pas-d">${p.desc}</div></div>`;
    }).join('');
    // only the parts that change are redrawn, so the panel never jumps
    const refresh = () => {
      const q = (c) => this.over.querySelector(c);
      if (!q('.stree')) return;
      q('.stree').innerHTML = treeHtml(); q('.sdetail').innerHTML = detailHtml(); const ps = q('.pas-list'); if (ps) ps.innerHTML = pasHtml();
      q('.wxp').textContent = r.xp;
    };
    // the worm's XP, big and plain (December 19 playtest: the XP text was too small to notice)
    this.panel(`<h2>The Cathedral</h2><div class="xp-big">${GLYPH.xp}<b class="wxp">${r.xp}</b><span class="xp-k">XP</span><span class="xp-s">spend it to learn new gifts</span></div>
      <div class="skillwrap ${!g.passivesOpen() ? '' : 'with-pas'}"><div class="stree">${treeHtml()}</div><div class="sdetail frame">${detailHtml()}</div>
      ${!g.passivesOpen() ? '' : `<div class="pas-col frame"><div class="pas-h">Passives <small>last the whole run</small></div><div class="pas-list">${pasHtml()}</div></div>`}</div>`);
    this.act('spick', (s) => { if (s === pick) return; pick = s; refresh(); });
    // (a gift is chosen by clicking it, never by passing the mouse over it)
    this.act('learn', (s) => { if (g.learnSpell(s)) { SFX.tithe(); SFX.coin(); this.toast(`${SPELLS[s].name}: ${SPELLS[s].gesture}`, 3000); refresh(); this.shine(`[data-act=spick][data-arg="${s}"]`); this.app.tutorialTouch?.('learn'); setTimeout(() => { this.over.innerHTML = ''; const demo = () => this.spellDemo(s, () => { this.app.queuePractice(s); if (Object.keys(SKILL_TREE).some(k => g.skillState(k) === 'ready')) { this.panelWorm(); this.toast('Learn more if you like. Practice comes when you close the Cathedral', 3500); } else if (!this.app.askPending()) this.panelWorm(); }); if (s === 'ground') this.powerPopup({ icon: SPELL_ICON.ground, title: 'GROUND IT', lines: ['<b>Now you can lift heavy enemies.</b>', 'Swipe down on a heavy foe to smash it into the earth. While it is down, grab it and throw it like any other.'] }, demo); else demo(); }, 600); } });
    this.act('practice', (s) => { this.over.innerHTML = ''; this.app.startPractice([s], () => this.app.town()); });
    this.act('tier', (s) => { if (g.upgradeSpell(s)) { SFX.coin(); refresh(); this.shine(`[data-act=spick][data-arg="${s}"]`); } });
    this.act('pas', (id) => { if (g.buyPassive(id)) { SFX.coin(); refresh(); this.shine(document.querySelector(`[data-act=pas][data-arg="${id}"]`)?.closest('.pas') || `[data-act=pas][data-arg="${id}"]`); } });
  }

  // The goal, drawn: the Lord's three great ones on a track, the favour bar to the next, and the years left.
  goalTrack() {
    const g = this.game, r = g.run, d = g.decree;
    const left = Math.max(0, RULES.runYears - Math.floor(r.year)), goal = g.bossGoal();
    const nodes = d.steps.map((s, i) => {
      const done = i < r.decreeStep, next = i === r.decreeStep;
      const art = ART.has('boss_' + s.boss) ? `<img src="${ART.get('boss_' + s.boss)}" alt="">` : GLYPH.boss;
      const frac = done ? 1 : next ? goal.frac : 0;
      return `<div class="gnode ${done ? 'done' : next ? 'next' : 'far'}" title="${esc(s.name)}: ${esc(s.text)}">
        <div class="gport">${art}${done ? '<div class="gx">✓</div>' : ''}</div>
        <div class="gname">${esc(s.name)}</div>
        <div class="gbar"><i style="width:${frac * 100}%"></i></div>
        <div class="gneed">${GLYPH.favour}${done ? '✓' : next && goal.frac >= 1 && goal.jobs ? `${goal.jobs} more ${goal.jobs > 1 ? 'jobs' : 'job'}` : `${next ? Math.min(Math.round(goal.have), s.sat) : 0} / ${s.sat}`}</div>
      </div>`;
    }).join('<div class="glink"></div>');
    return `<div class="goal">
      <div class="gtime" title="Years left before the Lord loses patience"><div class="gt-ic">${GLYPH.hourglass}</div><b>${left}</b><small>years left</small></div>
      <div class="gtrack">${nodes}</div>
      <div class="ghow">${GLYPH.favour}<span>Win missions to earn favour. Enough favour calls out the next great one. Kill all three before the sand runs out.</span></div>
    </div>`;
  }

  panelLedger() {
    const g = this.game, r = g.run, d = g.decree;
    const hosts = r.stats.hosts.map(h => `<div><span class="y">Y${h.from}–${h.to}</span>${esc(h.name)}, ${h.title.toLowerCase()} · ${h.kills} slain · ${{ battle: 'died in battle', age: 'died of old age', wither: 'withered', plague: 'plague', heart: 'heart burst', left: 'abandoned' }[h.cause] || h.cause} at ${h.age}</div>`).join('') || '<div style="color:var(--dim)">None yet.</div>';
    this.panel(`<h2>Your Goal: ${esc(d.name)}</h2>
      ${this.goalTrack()}
      <div class="section-h">Hosts</div><div class="log">${hosts}</div>
      <div class="section-h">Chronicle</div><div class="log">${r.log.map(l => `<div><span class="y">Y${l.year}</span>${esc(l.text)}</div>`).join('')}</div>`);
  }

  confirmLeave() {
    const g = this.game, h = g.host;
    const refund = Math.round(h.cost * RULES.refundRate);
    this.act('doLeave', () => { this.over.innerHTML = ''; this.app.leaveHost(); });
    this.panel(`<h2>Leave this body?</h2><div class="sub">You crawl out through the ear and into the Black Well. ${esc(h.name)} drops dead behind you.</div>
      <div class="kv"><div class="k">Refund</div><div><span class="flame"></span> +${refund} LE (40% of the possession cost)</div><div class="k">Lost</div><div>Every upgrade bought for this body</div></div>
      <div style="display:flex;gap:14px;justify-content:center;margin-top:22px"><button class="btn red big" data-act="doLeave">Leave the body</button><button class="btn" data-act="closeOver">Stay</button></div>`, false);
  }
}
