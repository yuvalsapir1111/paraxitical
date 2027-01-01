// PARAXITICAL — UI, the town panels: the jobs and their contracts, the shops, the host and worm sheets, the goal track, leaving.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, STAT_KEYS, stageOf, SPELLS, THROW, PASSIVES, UPGRADES, MISSION_TYPES, SKILL_TREE } from '../game/data.js';
import { spellClip, rollClip } from './spellscenes.js';
import { SPELL_ICON } from './icons.js';
import { portrait } from './portraits.js';
import { SFX, preloadMusic } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { TRAINING, GEAR, GEAR_SLOTS, GEAR_WORDS, SELLERS, WEIGHT, UPGRADE } from '../game/data.js';
import { stageTag } from './stage.js';
import { showHost } from './shopview.js';
import { GLYPH } from './glyphs.js';
import { GEAR_ICON } from './gearicons.js';
import { lifeCandle, statFlask } from './bodypage.js';
import { esc, TAP, countTo, gearPic } from './common.js';
import { powerRows } from './passives.js';
import { loadSet } from '../world/set25.js';
import { LOOK25 } from '../sculpt/flag.js';
import { startBossFilm, landFilm, hasFilm, filmName } from './bossfilm.js';

export class UIPanels {
  // ---------- town panels: missions, contracts, shops, the host, the worm, leaving ----------
  // The map (js/ui/worldmap.js draws it): pick a job. A click on a place opens the job's own page, with the way back and FIGHT (December 26: the
  // first few used to set out at once). Once the Lord offers contracts (Game.gate) one can be picked there, or none
  panelMissions() {
    const g = this.game;
    // a land has opened since the map was last looked at: first the film of its great one, and the map comes out from under it (js/ui/bossfilm.js)
    if (!g.run.tutorial && startBossFilm(this.app, landFilm(g), { once: true, then: () => this.panelMissions() })) return;
    if (!this.missions) this.missions = g.makeMissions();
    const ms = this.missions;
    let sel = -1, pick = -1; // the job, and which of its contract cards (−1 = none)
    const offers = ms.map(m => g.makeContracts(m)); // fixed per mission while the map is up
    // the danger in skulls: easy 1, medium 2, hard 3, a great one 4 (December 30, Yuval; before, one for each point of difficulty, up to 10, and they stuck out of the card)
    const skulls = (m) => { const n = m.decree ? 4 : { easy: 1, medium: 2, hard: 3 }[m.tier] || 2; return Array.from({ length: 4 }, (_, i) => `<i class="${i < n ? 'on' : ''}">${GLYPH.skull}</i>`).join(''); };
    const fit = (m) => g.host.affinity.best === m.type ? '<span class="chip good" title="This body is made for this kind of job: +10% favour">▲</span>' : '';
    // danger for THIS host: green / amber / red
    const RD = { safe: ['You\'ll manage', 'rd-safe'], fight: ['A real fight', 'rd-fight'], deadly: ['Likely death', 'rd-deadly'] };
    const rdHtml = (i) => { const k = g.readiness(ms[i]); return `<div class="pready ${RD[k.level][1]}" title="How dangerous this is for you: the worm\'s gifts, then the body and its gear">${RD[k.level][0]}</div>`; };
    const paid = (cls, icon, v, tip) => v ? `<div title="${tip}"><span class="ic ${cls}">${icon}</span><b>${v}</b></div>` : '';
    const { room, step: great } = g.bossGoal(), favOf = (m) => m.decree ? m.satBase : Math.min(m.satBase, Math.round(room)); // jobs pay favour only up to the great one's cap
    const pay = (m) => paid('age', GLYPH.hourglass, m.years, 'Years this job takes: the body ages') + paid('ess', GLYPH.essence, Math.round(m.reward ?? m.plunder * 1.5), 'Life essence')
      + paid('fav', GLYPH.favour, String(favOf(m)), favOf(m) < m.satBase ? `The Lord's favour is ${room ? 'almost ' : ''}full. Kill ${esc(great.name)} to earn more` : 'The Lord\'s favour: enough of it calls out the next Great One') + paid('xp', GLYPH.xp, m.xpBonus, 'Worm XP, more for every kill');
    const poster = (m) => `<div class="poster parchment tier-${m.tier || 'medium'} picked" title="${esc(m.text)}">
        ${m.decree ? '<div class="seal gold top">✠</div>' : ''}
        <div class="ptier">${m.tierLabel || 'Medium'} ${fit(m)}</div>
        <div class="pt">${esc(m.title)}</div>
        <div class="pic">${this.posterArt(m)}${m.boss ? `<div class="pboss">${GLYPH.boss}${m.decree ? '' : '?'}</div>` : ''}</div>
        <div class="pskulls" title="Danger">${skulls(m)}</div>${rdHtml(sel)}
        ${m.attrition ? '<div class="plong" title="Many small waves. The body does not heal between them: only foes killed by your gifts, not by its own blade, give health back.">Long fight · gift kills heal</div>' : ''}
        ${m.shade ? '<div class="plong" title="Only a shade: weaker than the great one on the road, and it pays less">Shade of a boss · weaker, pays less</div>' : ''}
        <div class="picons">${pay(m)}</div>
        ${m.boss ? '<div class="seal">☠</div>' : ''}
      </div>`;
    // hard jobs are not open yet: their place on the map, and what is still missing
    const lock = () => { const r = g.run, N = g.constructor.HARD_NEEDS; return g.hardOpen() || !(r.mediumWins > 0 || r.missionsDone >= 3) ? null : { medium: [r.mediumWins || 0, N.medium], upgrades: [r.upgradesBought || 0, N.upgrades] }; };
    const go = () => { this.over.innerHTML = ''; this.app.embark(ms[sel], offers[sel][pick] || null); };
    const seen = g.meta.seenTips = g.meta.seenTips || {}, once = (k) => { if (seen[k]) return false; seen[k] = true; g.saveMeta(); return true; };
    // the first hard job, and the first shade of a great one, are asked about before the body goes
    const fight = () => { const m = ms[sel], k = m.shade ? 'hard_shade' : 'hard_job'; if (m.tier !== 'hard' || !once(k)) return go(); this.warnHard(m, g.readiness(m).level, go); };
    const board = () => { sel = pick = -1; this.missionMap({ ms, skulls, fit, pay, rd: rdHtml, lock: lock() }); };
    // one job: its poster, and the Lord's bets on it
    const cIcon = (c) => c.vow === 'without' ? `<span class="cc-no">${SPELL_ICON[c.spell]}</span>` : c.vow === 'kinds' ? c.icons.map(s => SPELL_ICON[s]).join('') : c.vow ? GLYPH.skull.repeat(3) : SPELL_ICON[c.icon] || GLYPH.stake;
    const cards = () => `<div class="ccard none ${pick < 0 ? 'on' : ''}" data-act="cpick" data-arg="-1"><div class="cc-ic">${GLYPH.might}</div><div class="cc-t">No bet</div></div>` + offers[sel].map((c, i) => `<div class="ccard k-${c.kind} ${pick === i ? 'on' : ''} ${g.run.le < c.stake ? 'poor' : ''}" data-act="cpick" data-arg="${i}">
        <div class="cc-ic">${cIcon(c)}</div><div class="cc-t">${esc(c.text)}</div>
        <div class="cc-p"><span class="cc-pay" title="Paid now, and gone if you don't do it">Pay <span class="flame"></span><b>${c.stake}</b></span><span class="cc-win" title="If you do it and win the fight">Get <span class="flame"></span><b>${c.stake + c.profit}</b></span></div><div class="cc-fav" title="The Lord's favour for this fight, if you do it">${GLYPH.favour}×${c.fav} favour</div></div>`).join('');
    // the body will die of old age at the end of this job: said before it sets out, with the way to another body (December 27)
    const lastJob = (m) => { if (!g.lastJob(m)) return ''; const h = g.host, y = g.yearsOf(m);
      return `<div class="last-job"><i>${GLYPH.skull}</i><div><b>This may be the body's last job</b><span>It is ${h.age}. The job takes ${y} ${y > 1 ? 'years' : 'year'}, and it dies of old age at ${h.lifespan}</span></div><button class="btn" data-act="leave">Change body</button></div>`; };
    // a great one this body is not ready for: what waits in the Tower against it, and the way there (January 1, Ofek: a hard place in the story should send you to the Tower)
    const ready = (m) => { const a = g.towerHelp(m); if (!a) return ''; const A = this.aimOf(a); return `<div class="last-job get-ready"><i>${A.pic}</i><div><b>${A.name}</b><span>${A.says}</span></div><button class="btn" data-act="towerSpot">${GLYPH.tower} Tower</button></div>`; };
    const stage = () => this.panel(`<h2><button class="btn back-btn" data-act="mback">◂</button>${offers[sel].length ? `Bet on it?<button class="cc-help" data-act="contractHelp" data-tip="What is this?">?</button>` : 'Set out?'}</h2>
      <div class="stage">${poster(ms[sel])}<div class="st-side">${lastJob(ms[sel])}${ready(ms[sel])}<div class="contracts">${offers[sel].length ? cards() : ''}</div>${hasFilm(ms[sel]) ? `<button class="btn fall-btn" data-act="fall">▸ ${filmName(ms[sel])}</button>` : ''}<button class="btn red big go-btn" data-act="embark">⚔ Fight</button></div></div>`);
    this.act('msel', (i) => { sel = +i; pick = -1; SFX.thunk(); stage(); if (LOOK25 && ms[sel].place) loadSet(ms[sel].place).catch(() => {}); /* its arena, on the way already */ if (ms[sel].boss && this.app.audioOn) preloadMusic(ms[sel].boss); if (offers[sel].length && once('contracts')) help(); });
    this.act('mback', board);
    this.act('fall', () => startBossFilm(this.app, ms[sel]));
    this.act('cpick', (i) => { i = +i; const c = offers[sel][i]; if (c && g.run.le < c.stake) return SFX.deny(); if (i !== pick) (c ? SFX.coin : SFX.tick)(); pick = i;
      this.over.querySelector('.contracts').innerHTML = cards(); const el = this.over.querySelector('.pready'); if (el) el.outerHTML = rdHtml(sel); });
    this.act('embark', fight);
    const help = () => this.explainContracts(offers[sel].find(c => c.cause) || offers[sel][0]);
    this.act('contractHelp', help);
    board();
  }
  // The Lord's bets, shown, by itself the first time a job offers them, then for whoever asks with the ?. c: a card to use as the example.
  // Three steps, one after the other: what is paid, the deed itself (filmed in the real game), and what comes of it (December 28, Ofek: signs and
  // numbers without a word next to them told nobody anything)
  explainContracts(c) {
    document.querySelector('.contract-how')?.remove();
    const F = '<span class="flame"></span>', ex = c?.cause ? c : { stake: 40, profit: 60, fav: 1.5, text: 'Slam 3 foes to death', icon: 'grasp' };
    const el = document.createElement('div'); el.className = 'tut-skip-ask contract-how';
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Want to bet?</div>
      <div class="cw-steps">
        <div class="cw-s pay"><small>You pay</small><div class="cw-n">${F}<b>${ex.stake}</b></div></div><div class="tc-arrow">➜</div>
        <div class="cw-s deed"><small>Do this in the fight</small><div class="cw-film">${spellClip(ex.icon === 'throw' ? 'grasp' : ex.icon)}</div><p>${esc(ex.text)}</p></div><div class="tc-arrow">➜</div>
        <div class="cw-ends"><div class="cw-s good"><small>✓ You did it</small><div class="cw-n"><em>Get</em>${F}<b>${ex.stake + ex.profit}</b></div></div>
          <div class="cw-s bad"><small>✕ You didn't</small><div class="cw-n"><em>Get</em>${F}<b>0</b></div></div></div>
      </div>
      <div class="cw-free">You can always fight without a bet.</div>
      <div class="tc-btns"><button class="btn green" data-k="y">Got it</button></div></div>`;
    document.body.appendChild(el); rollClip(el);
    SFX.lord?.();
    el.addEventListener('click', (e) => { if (e.target.closest('button') || e.target === el) el.remove(); });
  }

  // before the first hard job (and the first shade): what makes it hard, and a way back
  warnHard(m, level, go) {
    document.querySelector('.hard-warn')?.remove();
    const el = document.createElement('div'); el.className = 'tut-skip-ask hard-warn';
    const row = (icon, t) => `<div class="hw-row"><i>${icon}</i><span>${t}</span></div>`;
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">${m.shade ? 'A boss waits here' : 'This is a hard job'}</div>
      ${m.shade ? row(GLYPH.boss, 'The shade of a Great One. It is weaker than the real one, and it pays less') : ''}
      ${row(GLYPH.skull, `${m.waves.length} waves${m.shade ? ' come before it' : ', one after another'}`)}${row(GLYPH.vigor, 'Wounds do not heal between waves. Only kills made with your gifts heal the body')}
      ${level === 'deadly' ? `<div class="hw-row bad"><i>${GLYPH.skull}</i><span>This body will likely die</span></div>` : ''}
      <div class="tc-btns"><button class="btn" data-k="n">◂ Not yet</button><button class="btn red" data-k="y">⚔ Fight</button></div></div>`;
    document.body.appendChild(el); SFX.lord?.();
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k && e.target !== el) return; el.remove(); if (k === 'y') go(); });
  }

  // before a purchase that leaves the worm next to nothing: essence is its life, and what buys the next body
  warnThin(left, go) {
    document.querySelector('.hard-warn')?.remove();
    const el = document.createElement('div'); el.className = 'tut-skip-ask hard-warn';
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">This leaves you with little life</div>
      <div class="hw-row"><i><span class="flame"></span></i><span>Only ${left} will be left</span></div><div class="hw-row"><i>${GLYPH.skull}</i><span>If this body dies, that may not pay for a new one, and the run ends</span></div>
      <div class="tc-btns"><button class="btn" data-k="n">◂ Keep it</button><button class="btn red" data-k="y">Buy</button></div></div>`;
    document.body.appendChild(el); SFX.lord?.();
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k && e.target !== el) return; el.remove(); if (k === 'y') go(); });
  }

  // before a seller is built up: the things that come onto its wall, what everything will cost less, and that it stays for good
  askBuild(seller, U, go) {
    document.querySelector('.hard-warn')?.remove();
    const g = this.game, S = SELLERS[seller], el = document.createElement('div'), left = Math.round(g.run.le - U.cost), poor = left < 0; el.className = 'tut-skip-ask hard-warn build-ask';
    const news = Object.keys(GEAR).filter(id => GEAR[id].lv === U.lv && S.slots.includes(GEAR[id].slot));
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Build up ${esc(S.name)}</div>
      <div class="ba-new">${news.map(id => `<div>${gearPic(id)}<span>${esc(GEAR[id].name)}</span></div>`).join('')}</div>
      <div class="hw-row"><i>${GLYPH.up}</i><span>New goods, and everything here costs ${U.off * 100}% less</span></div><div class="hw-row"><i>${GLYPH.relic}</i><span>It stays built in every life after this one</span></div>
      ${U.shut ? `<div class="hw-row bad"><i>${GLYPH.boss}</i><span>Kill a boss first</span></div>` : poor ? `<div class="hw-row bad"><i><span class="flame"></span></i><span>You need ${-left} more</span></div>` : left < g.constructor.THIN_PURSE ? `<div class="hw-row bad"><i>${GLYPH.skull}</i><span>Only ${left} will be left. If this body dies, that may not pay for a new one</span></div>` : ''}
      <div class="tc-btns"><button class="btn" data-k="n">◂ Not now</button><button class="btn green" data-k="y" ${U.shut || poor ? 'disabled' : ''}>Build · <span class="flame"></span> ${U.cost}</button></div></div>`;
    document.body.appendChild(el); SFX.lord?.();
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; if (b?.disabled) return; el.remove(); if (b?.dataset.k === 'y') go(); });
  }

  // The shops: an armourer's wall. The goods hang on iron hooks or stand on a shelf, each a photograph of its real model with its
  // price tag; what the body has on carries a wax seal. The host stands in its niche wearing whatever is picked. Under each price is
  // what the piece does to the body's numbers (Game.gearGives), and under the host the same with words. The wall is built once per kind of goods and then only changed in place.
  panelMarket(seller = 'weaponsmith') {
    const g = this.game, h = g.host, r = g.run, w = g.world, S = SELLERS[seller];
    const slots = GEAR_SLOTS.filter(([s]) => S.slots.includes(s) && !(r.tutorial && s === 'charm'));
    this.marketSlot = this.marketSlot || {};
    let slot = slots.some(([s]) => s === this.marketSlot[seller]) ? this.marketSlot[seller] : slots[0][0];
    // the cheapest first. While the first run is still teaching, what a seller has to be built up for is not on the wall at all
    const goods = (s) => Object.keys(GEAR).filter(id => GEAR[id].slot === s && (!GEAR[id].starter || g.gearOf(h)[s] === id) && !((r.tutorial || r.slow) && (GEAR[id].lv || GEAR[id].tower) && g.gearShut(id))).sort((a, b) => GEAR[a].cost - GEAR[b].cost);
    let sel = null, page = 0;
    const PAGE = 8, leaf = (list) => Math.ceil(list.length / Math.ceil(list.length / PAGE)); // more than fit side by side: the wall turns over
    const state = (id) => {
      const it = GEAR[id], worn = g.gearOf(h)[it.slot] === id;
      if (it.slot === 'potion') return h.potion === id ? 'drunk' : null;
      return worn ? 'worn' : null;
    };
    // the opening's one shop, and each shop's first visit in a first run: a hand shows the way, one click on the piece and one
    // on the price. It points at the shop's own simple piece (Game.OPENING), and never at one the body already has or can't
    // pay for: then at the first that can be bought. The shop counts as done once something is bought, or nothing can be
    const tut = r.tutorial, O = g.constructor.OPENING, can = (id) => !state(id) && !g.gearShut(id) && g.gearCost(id) <= r.le;
    const own = slots.flatMap(([s]) => goods(s)), rec = [{ weaponsmith: O.weapon, armourer: O.armour, apothecary: O.potion }[seller], ...own].find(id => own.includes(id) && can(id));
    let demo = !!rec && (tut || r.fresh === seller) && g.needsCoach(seller);
    if (!demo) g.touch(seller);
    if (demo) slot = GEAR[rec].slot;
    const F = '<span class="flame"></span>', OWN = { worn: 'Worn', drunk: 'Drunk' };
    this.panel(`<div class="ar-sign"><b>${S.short}</b></div><div class="ar-purse">${F}<b>${Math.round(r.le)}</b></div>
      ${slots.length < 2 ? '' : `<div class="ar-tabs">${slots.map(([s, name]) => `<button data-act="mslot" data-arg="${s}" title="${name}" aria-label="${name}">${GEAR_ICON[s]}</button>`).join('')}</div>`}
      <div class="ar-wall"></div><div class="ar-niche"><div class="ar-doll"></div></div><div class="ar-info"></div><div class="ar-grow"></div><i class="ar-candle"></i>`);
    const box = this.over.firstChild, $m = (q) => box.querySelector(q), all = (q) => box.querySelectorAll(q); box.classList.add('armoury');
    const tag = (id) => { const st = state(id), x = GEAR[id], c = g.gearCost(id), n = st ? null : g.gearShut(id); return st === 'worn' || st === 'drunk' ? `<i class="ar-seal" title="${OWN[st]}">✓</i>` : n ? `<div class="ar-tag shut">${n.boss ? GLYPH.soul.repeat(n.boss) : n.lv ? `<b>${'◆'.repeat(n.lv)}</b>` : `${GLYPH.tower}<b>${n.tower}</b>`}</div>` : `<div class="ar-tag ${!st && c > r.le ? 'dear' : ''}">${st || (x.cost ? F + c : 'free')}</div>`; };
    // +5, −0.11, +10%: a piece's numbers as the body's page writes them. What isn't one of its four numbers is a share, or only a mark
    const SHARE = ['move', 'gift', 'crit', 'lifesteal', 'thorns', 'hurl', 'nail', 'feed', 'ages', 'quick', 'ward', 'bane'], ICON = { dmg: GLYPH.might, hp: GLYPH.vigor, atk: GLYPH.grace, guard: GLYPH.armour };
    const num = (k, v) => (v > 0 ? '+' : '−') + (k === 'atk' ? (Math.abs(v) / 100).toFixed(2) : Math.abs(v) + (k === 'dmg' || k === 'hp' ? '' : '%')), side = (v, k) => (v > 0) !== (k === 'ages') ? 'up' : 'down', word = (k, v) => k === 'cleave' && v < 0 ? 'Hits only one' : GEAR_WORDS[k] || k;
    const adds = (id) => Object.entries(g.gearGives(id)).map(([k, v]) => `<span class="${side(v)}">${ICON[k]}${num(k, v)}</span>`).join('') + Object.entries(GEAR[id].stats).filter(([k, v]) => !ICON[k] && !(k === 'move' && v === WEIGHT[GEAR[id].weight]?.move)).map(([k, v]) => `<em class="${side(v, k)}">${word(k, v)}</em>`).join('') + (GEAR[id].weight ? `<em class="wt">${KG[GEAR[id].weight]}</em>` : '');
    const KG = { heavy: 'Heavy', light: 'Light' };
    const does = (id) => { const own = g.gearGives(id); return [...Object.entries(own).map(([k, v]) => [k, v, num(k, v)]), ...Object.entries(GEAR[id].stats).filter(([k]) => !ICON[k]).map(([k, v]) => [k, v, SHARE.includes(k) ? num(k, Math.round(v * 100)) : '<i></i>'])]
      .map(([k, v, n]) => `<span class="ar-mark ${side(v, k)}"><b>${n}</b>${word(k, v)}</span>`).join(''); };
    const wall = () => {
      const all_ = goods(slot), per = leaf(all_), pages = Math.ceil(all_.length / per), list = all_.slice(page * per, page * per + per); sel = demo && !sel ? null : list.find(id => state(id)) || list[0];
      $m('.ar-wall').className = `ar-wall ${['weapon', 'chest', 'legs', 'shield'].includes(slot) ? 'hang' : 'shelf'} k-${slot} n${list.length}`;
      $m('.ar-wall').innerHTML = `<div class="ar-beam"></div>${list.map((id, i) => `<div class="ar-item" style="--i:${i}" data-act="mpick" data-arg="${id}"><i class="ar-hook"></i><div class="ar-pic">${gearPic(id)}</div><div class="ar-n">${esc(GEAR[id].name)}</div><div class="ar-t"></div><div class="ar-adds">${adds(id)}</div></div>`).join('')}${pages > 1 ? `<button class="ar-turn" data-act="mturn" aria-label="More">${page ? '‹' : '›'}<span>${page + 1} / ${pages}</span></button>` : ''}`;
      all('.ar-tabs button').forEach(b => b.classList.toggle('on', b.dataset.arg === slot));
      show();
    };
    const show = () => {
      const it = GEAR[sel], st = it && state(sel), shut = it && g.gearShut(sel), lost = demo && (!it || !can(sel)); // lost: nothing to buy is picked, so the hand is on the piece
      const wear = { ...g.gearOf(h) }; if (it && it.slot !== 'potion') wear[it.slot] = sel;
      const marks = !it ? '' : does(sel) + (it.slot === 'potion' ? '<span class="ar-mark"><b>1</b>Fight</span>' : '');
      const other = it?.slot === 'potion' && !st && GEAR[h.potion]; // the body holds one potion at a time
      $m('.ar-info').innerHTML = !it ? '' : `<div class="ar-name" title="${esc(it.desc)}">${esc(it.name)}</div><div class="ar-marks">${marks}</div>${st ? `<div class="ar-own">${OWN[st]}</div>`
        : shut ? `<div class="ar-own">${shut.boss ? `For sale after ${shut.boss > 1 ? `${shut.boss} bosses` : 'your first boss'}` : shut.lv ? `Build up this shop ${'◆'.repeat(shut.lv)}` : `Leave the Tower alive from floor ${shut.tower}`}</div>`
        : `<button class="ar-buy" data-act="mbuy" data-arg="${sel}" ${r.le < g.gearCost(sel) ? 'disabled' : ''}><b>${it.slot === 'potion' ? 'Drink' : 'Take it'}</b><span>${F}${g.gearCost(sel)}</span></button>${other ? `<div class="ar-swap">Replaces your ${esc(other.name)}. Only one potion at a time</div>` : ''}`}`;
      const list = goods(slot); // (the plain weapon a body came with is thrown away for a bought one, not for sale)
      all('.ar-item').forEach(e => { e.classList.toggle('sel', e.dataset.arg === sel); e.classList.toggle('gone', !list.includes(e.dataset.arg)); e.classList.toggle('shut', !state(e.dataset.arg) && !!g.gearShut(e.dataset.arg)); e.querySelector('.ar-t').innerHTML = tag(e.dataset.arg); });
      box.classList.toggle('demo', demo); box.classList.toggle('lost', !!lost); all('.hand').forEach(e => e.remove());
      if (demo) $m(lost ? `.ar-item[data-arg="${rec}"]` : '.ar-buy')?.insertAdjacentHTML('beforeend', `<div class="hand">${TAP}</div>`);
      // the host itself, alive in the niche, in the picked piece (the same body as in battle)
      showHost($m('.ar-doll'), h, w, r.parasite, wear, { slot: it?.slot });
    };
    this.act('mslot', (s) => { if (s === slot) return; slot = this.marketSlot[seller] = s; sel = null; page = 0; SFX.thunk?.(); wall(); });
    this.act('mpick', (id) => { if (id !== sel) SFX.thunk?.(); sel = id; show(); });
    this.act('mbuy', (id) => { if (g.thinPurse(g.gearCost(id))) this.warnThin(Math.round(r.le - g.gearCost(id)), () => buy(id)); else buy(id); });
    this.act('mturn', () => { page = page ? 0 : 1; sel = null; SFX.thunk?.(); wall(); });
    // the shop itself: how far it is built up, and what the next step costs (Game.buildSeller)
    const grow = () => {
      const n = g.sellerLv(seller), U = g.sellerNext(seller), off = n ? `<em>−${UPGRADE[n - 1].off * 100}% prices</em>` : '';
      $m('.ar-grow').innerHTML = !U ? (n ? `<span>${'◆'.repeat(n)}${'◇'.repeat(UPGRADE.length - n)}</span>${off}` : '') : `<button data-act="mgrow" class="${U.shut || r.le < U.cost ? 'dear' : ''}"><span>${'◆'.repeat(n)}${'◇'.repeat(UPGRADE.length - n)}</span><b>Build up</b>${F}<i>${U.cost}</i></button>`;
    };
    this.act('mgrow', () => { const U = g.sellerNext(seller); if (U) this.askBuild(seller, U, () => {
      const had = Math.round(r.le); if (!g.buildSeller(seller)) return SFX.deny();
      SFX.coin(); SFX.jackpot(1); this.app.townGrows?.(seller); this.refreshTown(); countTo($m('.ar-purse b'), had, r.le, 600); grow(); wall();
      box.classList.remove('grown'); void box.offsetWidth; box.classList.add('grown');
    }); });
    const buy = (id) => {
      const had = Math.round(r.le);
      if (!g.buyGear(id)) return SFX.deny();
      const lit = demo; demo = false; g.touch(seller);
      SFX.coin(); SFX.thunk?.(); this.app.rebuildHost(); show(); this.refreshTown(); countTo($m('.ar-purse b'), had, r.le, 600);
      const n = $m('.ar-niche'); n.classList.remove('hit'); void n.offsetWidth; n.classList.add('hit'); $m('.ar-item.sel .ar-seal')?.classList.add('stamp');
      // the opening: a moment to see it on the body, then out, where the next place is lit
      if (lit) setTimeout(() => { if (this.over.firstChild === box) this.actions.closeOver(); }, 1500);
    };
    grow(); wall();
  }

  panelHost() {
    const line = document.getElementById('toast'); if (line) line.style.opacity = 0; // a line still up would lie over the page
    const g = this.game, h = g.host, w = g.world;
    // the same wall as in the shops: the body in its niche with everything it wears hung around it, its life as a candle, and under
    // each stat what it does in battle, so that no line has to be read
    const eff = g.hostEffective(), worn = g.gearOf(h);
    const hang = (s) => { const id = worn[s], it = GEAR[id]; return `<div class="bd-hung ${it ? '' : 'bare'} s-${s}" ${it ? `data-tip="${esc(it.name)}"` : ''}><i class="ar-hook"></i>${it ? gearPic(id) : ''}</div>`; };
    const does = { might: [GLYPH.might, Math.round(eff.dmg), 'damage'], vigor: [GLYPH.vigor, Math.round(eff.hpMax), 'health'], grace: [GLYPH.speed, eff.atkSpeed.toFixed(2), 'hits / sec'] };
    const stats = STAT_KEYS.map(k => `<div class="bd-stat">${statFlask(k, h.stats[k])}<div class="bd-does"><i>${does[k][0]}</i><b>${does[k][1]}</b><span>${does[k][2]}</span></div></div>`).join('');
    const ups = Object.keys(h.upgrades).filter(k => h.upgrades[k]).map(k => `${UPGRADES[k].name} ${'◆'.repeat(h.upgrades[k])}`).join(', ');
    this.panel(`<div class="ar-sign"><b>${esc(h.name)}</b><span>${h.title} of ${w.name}, yours since year ${Math.floor(h.possessedYear)} ${stageTag(h.age)}</span></div>
      <div class="bd-rack">${hang('weapon')}${worn.shield ? hang('shield') : ''}${worn.charm ? hang('charm') : ''}</div><div class="ar-niche"><div class="ar-doll" style="filter:${this.ageFilter(h)}"></div></div><div class="bd-rack r">${['head', 'shoulders', 'chest', 'legs', 'feet'].map(hang).join('')}</div>
      ${lifeCandle(h.age, h.lifespan, `${h.age} years old, ${stageOf(h.age).name.toLowerCase()}. Dies of old age at ${h.lifespan}`)}
      <div class="bd-side"><div class="bd-stats"><div class="bd-shelf"></div>${stats}</div>
        <div class="bd-page"><p>${esc(h.past)}</p><p><i>“${esc(h.omen)}”</i></p>${ups ? `<p>${ups}</p>` : ''}
          <div class="bd-facts"><span data-tip="Missions this body is good at give 10% more favour"><i class="ar-up"></i>${MISSION_TYPES[h.affinity.best].label} <b>+10%</b></span><span>${GLYPH.skull}<b>${h.kills}</b> slain</span><span>${GLYPH.glory}<b>${h.missions}</b> mission${h.missions === 1 ? '' : 's'}</span></div></div></div><i class="ar-candle"></i>`);
    this.over.firstChild.classList.add('armoury', 'bodyroom');
    showHost(this.over.querySelector('.ar-doll'), h, w, g.run.parasite, { ...worn }, { wide: 1.12 });
  }

  // too heavy to lift: smash it down first, and then it can be thrown (in Ground's place in the Cathedral, instead of words, until it is learned)
  groundRow() { const A = '<div class="tc-arrow">➜</div>'; return `<div class="fg-row"><div class="fg-i heavy">${this.weightSVG()}</div>${A}<div class="fg-i fg-gift">${SPELL_ICON.ground}</div>${A}<div class="fg-i">${SPELL_ICON.throw}</div></div>`; }
  // The Cathedral: the worm's skill tree. Every gift is bought with XP, each needs the gifts above it.
  panelWorm() {
    const g = this.game, r = g.run;
    const ids = Object.keys(SKILL_TREE);
    // Grasp is made stronger along two paths, each bought on its own. They hang at its sides in the tree
    const PATHS = [
      { id: 'throw', side: 0.1, icon: SPELL_ICON.throw, name: THROW.name, lv: () => r.throwLv || 0, cost: () => g.throwCost(), next: (t) => THROW.tiers[t], buy: () => g.upgradeThrow() },
      { id: 'grip', side: 2.9, icon: SPELL_ICON.grasp, name: 'Grip', lv: () => (r.spells.grasp || 1) - 1, max: 2, cost: () => g.tierCost('grasp'), next: (t) => SPELLS.grasp.tiers[t + 1], buy: () => g.upgradeSpell('grasp') },
    ];
    const pips = (p) => '◆'.repeat(p.lv()) + '◇'.repeat((p.max || 3) - p.lv()), can = (c) => c != null && r.xp >= c;
    const first = r.tutorial && g.constructor.OPENING.gift; // the opening's last step: this one power and nothing else, with a hand on its price
    // a new player is shown once that what they already have can be made stronger: an arrow over it and a hand on its price (Game.upgradeToShow)
    let show = g.upgradeToShow(), said = false;
    const only = show === 'throw' && !ids.some(s => g.skillState(s) === 'ready'), ARROW = '<div class="up-arrow"><svg viewBox="0 0 24 30"><path d="M12 28 L2 15 H8 V2 H16 V15 H22 Z"/></svg></div>'; // only: nothing else on the page answers until it is bought
    const HAND = `<div class="hand">${TAP}</div>`, shown = (id) => show === id || (show === 'grasp' && id === 'grip');
    let pick = first || ids.find(s => g.skillState(s) === 'ready') || (show === 'throw' ? 'grasp' : show) || (PATHS.some(p => can(p.cost())) ? 'grasp' : ids.find(s => !['owned', 'later'].includes(g.skillState(s)))) || 'grasp';
    const xp = (c) => `<i>${c}</i> XP`, X = (c) => 13 + c * 24.7, Y = (rw) => 13 + rw * 25; // node centres in % of the tree box
    const treeHtml = () => {
      const lines = ids.flatMap(s => SKILL_TREE[s].req.map(q => {
        const a = SKILL_TREE[q].pos, b = SKILL_TREE[s].pos, lit = r.spells[q] > 0 && r.spells[s] > 0, open = r.spells[q] > 0;
        return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" class="${lit ? 'lit' : open ? 'open' : ''}"/>`;
      })).join('');
      const nodes = ids.map(s => {
        const n = SKILL_TREE[s], st = g.skillState(s), t = r.spells[s] || 0;
        return `<div class="snode ${st} ${pick === s ? 'sel' : ''} " data-act="spick" data-arg="${s}" style="left:${X(n.pos[0])}%;top:${Y(n.pos[1])}%">
          <div class="sic">${SPELL_ICON[s]}</div><div class="snm">${SPELLS[s].short || SPELLS[s].name}</div>
          ${show === s && s !== 'grasp' ? ARROW : ''}<div class="sco">${s === 'grasp' ? '' : st === 'owned' ? '◆'.repeat(t) + '◇'.repeat(3 - t) : `${st === 'later' ? GLYPH.boss : ''}<b class="cost">${xp(n.cost)}</b>`}</div></div>`;
      }).join('');
      const at = SKILL_TREE.grasp.pos;
      const arms = PATHS.map(p => `<line x1="${X(at[0])}" y1="${Y(at[1])}" x2="${X(p.side)}" y2="${Y(at[1])}" class="${p.lv() ? 'lit' : 'open'}"/>`).join('');
      const paths = PATHS.map(p => `<div class="spath ${p.lv() ? 'on' : ''} ${can(p.cost()) ? 'can' : ''} ${shown(p.id) ? 'up' : ''}" data-act="spick" data-arg="grasp" style="left:${X(p.side)}%;top:${Y(at[1])}%">${shown(p.id) ? ARROW : ''}${p.icon}<div><b>${p.name}</b><span>${pips(p)}</span>${p.cost() == null ? '' : `<div class="cost">${xp(p.cost())}</div>`}</div></div>`).join('');
      return `<svg class="slines" viewBox="0 0 100 100" preserveAspectRatio="none">${arms}${lines}</svg>${paths}${nodes}`;
    };
    const pathsHtml = () => PATHS.map(p => { const c = p.cost(); return `<div class="gpath ${can(c) ? 'can' : ''}" data-path="${p.id}"><div class="gp-h">${p.icon}<b>${p.name}</b><span>${pips(p)}</span></div>
        ${c == null ? '<div class="gp-n">Mastered</div>' : `<div class="gp-n">${p.next(p.lv())}</div><button class="btn small" data-act="path" data-arg="${p.id}" ${can(c) ? '' : 'disabled'}>${c} XP${shown(p.id) ? HAND : ''}</button>`}</div>`; }).join('');
    const detailHtml = () => {
      const s = pick, S = SPELLS[s], n = SKILL_TREE[s], st = g.skillState(s), t = r.spells[s] || 0, cost = g.tierCost(s);
      const need = n.req.filter(q => !(r.spells[q] > 0)).map(q => SPELLS[q].name);
      let act = '';
      if (st === "ready") act = `<button class="btn green big" data-act="learn" data-arg="${s}">${first ? 'Buy' : 'Learn'} · ${n.cost} XP${first ? `<div class="hand">${TAP}</div>` : ''}</button>`;
      else if (st === 'poor') act = `<div class="sneed">Needs ${n.cost} XP · you have ${r.xp}</div>`;
      else if (st === 'later') act = `<div class="sneed">Opens when the first of the three is dead</div>`;
      else if (st === 'locked') act = `<div class="sneed">First learn ${need.join(' and ')}</div>`;
      else if (s === 'grasp') act = pathsHtml();
      else if (cost != null) act = `<button class="btn" data-act="tier" data-arg="${s}" ${r.xp < cost ? 'disabled' : ''}>Deepen to tier ${t + 1} · ${cost} XP${show === s ? HAND : ''}</button>`;
      else act = `<div class="sneed">Mastered</div>`;
      // the scene and the gesture say what it is; the sentence is there on a hover. The tiers: only the next one is spelled out
      return `<div class="sdh">${SPELL_ICON[s]} ${S.name}</div><div class="sd-scene" title="${esc(S.desc)}">${spellClip(s)}</div><div class="sdg">${S.gesture}</div>${s === 'ground' && st !== 'owned' ? this.groundRow() : ''}
        ${t > 0 && t < 3 && s !== 'grasp' ? `<div class="sdt"><div>◇ ${S.tiers[t]}</div></div>` : ''}
        ${act}${said ? '<div class="up-said">Every move has levels. Come back with more XP</div>' : ''}
        ${st === 'owned' && TRAINING[s] && g.host ? `<button class="btn" data-act="practice" data-arg="${s}">▶ ${g.meta.trained?.[s] ? 'Practice again' : 'Practice ✦'}</button>` : ''}
        ${st === 'owned' && g.host ? Object.keys(TRAINING).filter(k => TRAINING[k].needs?.includes(s) && TRAINING[k].needs.every(q => r.spells[q] > 0)).map(k => `<button class="btn" data-act="practice" data-arg="${k}">▶ Practice${g.meta.trained?.[k] ? ' again' : ''}: ${esc(TRAINING[k].name)}${g.meta.trained?.[k] ? '' : ' ✦'}</button>`).join('') : ''}`;
    };
    // the XP is enough for a passive and for nothing in the tree: the whole column says so
    const onlyPas = () => Object.keys(PASSIVES).some(p => { const c = g.passiveCost(p); return c != null && r.xp >= c; }) && !can(g.throwCost()) && !ids.some(s => g.skillState(s) === 'ready' || (r.spells[s] > 0 && g.tierCost(s) != null && r.xp >= g.tierCost(s)));
    // only the parts that change are redrawn, so the panel never jumps
    const refresh = () => {
      const q = (c) => this.over.querySelector(c), was = show;
      if (!q('.stree')) return;
      show = g.upgradeToShow(); if (was && show !== was) said = true;
      if (show !== 'throw') q('.skillwrap').classList.remove('only-up');
      q('.stree').innerHTML = treeHtml(); const film = q('.sdetail video'); q('.sdetail').innerHTML = detailHtml(); rollClip(q('.sdetail'), film); const ps = q('.pas-list'); if (ps) { ps.innerHTML = powerRows(g); ps.parentNode.classList.toggle('only', onlyPas()); }
      q('.wxp').textContent = r.xp;
    };
    // the worm's XP, big and plain (December 19 playtest: the XP text was too small to notice)
    this.panel(`<h2>The Cathedral</h2><div class="xp-big">${GLYPH.xp}<b class="wxp">${r.xp}</b><span class="xp-k">XP</span></div>
      <div class="skillwrap ${!g.passivesOpen() ? '' : 'with-pas'} ${first ? 'first' : ''} ${only ? 'only-up' : ''}"><div class="stree">${treeHtml()}</div><div class="sdetail frame">${detailHtml()}</div>
      ${!g.passivesOpen() ? '' : `<div class="pas-col frame ${onlyPas() ? 'only' : ''}"><div class="pas-h">Always on<small>No matter <em>which body</em> you are in</small></div><div class="pas-list">${powerRows(g)}</div></div>`}</div>`);
    rollClip(this.over.querySelector('.sdetail'));
    this.act('spick', (s) => { if (s === pick || first || this.over.querySelector('.only-up')) return; pick = s; refresh(); });
    // (a gift is chosen by clicking it, never by passing the mouse over it)
    this.act('learn', (s) => {
      if (!g.learnSpell(s)) return SFX.deny();
      SFX.tithe(); SFX.jackpot(1); refresh(); this.shine(`[data-act=spick][data-arg="${s}"]`); this.app.tutorialTouch?.('learn');
      // the gesture, big, over a foe, and after every new gift the same two buttons: Practice, or Not now (December 28, Ofek)
      setTimeout(() => this.spellDemo(s, (yard) => this.app.learned(s, yard, first)), 600);
    });
    this.act('practice', (s) => { this.over.innerHTML = ''; this.app.startPractice([s], () => this.app.town()); });
    this.act('tier', (s) => { if (g.upgradeSpell(s)) { SFX.coin(); refresh(); this.shine(`[data-act=spick][data-arg="${s}"]`); } });
    this.act('path', (id) => { if (PATHS.find(p => p.id === id)?.buy()) { SFX.tithe(); SFX.jackpot(1); refresh(); this.shine(`[data-path="${id}"]`); this.app.tutorialTouch?.('learn'); } else SFX.deny(); });
    this.act('pas', (id) => { if (g.buyPassive(id)) { SFX.coin(); refresh(); this.shine(`[data-pas="${id}"]`); } });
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
      <div class="gtime" title="Years left before the Lord fades to nothing"><div class="gt-ic">${GLYPH.hourglass}</div><b>${left}</b><small>years left</small></div>
      <div class="gtrack">${nodes}</div>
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
    const A = '<div class="tc-arrow">➜</div>', gear = Object.values(g.gearOf(h)).filter(id => GEAR[id] && !GEAR[id].starter);
    this.panel(`<h2>Leave this body?</h2>
      <div class="tc-row leave-row"><div class="lv-face"><img src="${portrait(h, g.world, g.run.parasite)}" alt="" style="filter:${this.ageFilter(h)}"><i>${GLYPH.skull}</i></div>${A}<div class="tc-i ess">${GLYPH.essence}<b>+${refund}</b></div></div>
      ${gear.length ? `<div class="lv-gear" title="Its gear dies with it">${gear.map(id => `<div>${gearPic(id)}</div>`).join('')}</div>` : ''}
      <div style="display:flex;gap:14px;justify-content:center;margin-top:22px"><button class="btn red big" data-act="doLeave">Leave</button><button class="btn" data-act="closeOver">Stay</button></div>`, false);
  }
}
