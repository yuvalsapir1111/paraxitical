// PARAXITICAL — UI, after a fight and after a run: the payout, favour bar, and the end of the run.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, PARASITES, PARASITE_ORDER, DECREES, stageOf } from '../game/data.js';
import { stageTag } from './stage.js';
import { eyeSVG, wormPic, SPELL_ICON } from './icons.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP, gearPic, countTo } from './common.js';
import { suckDrops } from './drops.js';
import { mealLine } from './passives.js';

// what the first two rows of the board are, told once, under the row itself (results, below)
const told = (name, line, tiles) => `<div class="pr-tell"><h3>${name}</h3>${line ? `<p>${line}</p>` : ''}<div class="pt-row">${tiles.map(([pic, t, s]) => `<div class="pt"><i>${pic}</i><b>${t}</b><span>${s}</span></div>`).join('')}</div><div class="pt-tap">${TAP}</div></div>`;
const PAY_TOLD = [
  () => told('Life Essence', '', [[gearPic('gambeson'), 'Your money', 'Buys gear and new bodies'], [`<u>${GLYPH.skull}</u>`, 'And your life', 'If it runs out, you die']]),
  () => told('XP', 'Spend it in the Cathedral', [[SPELL_ICON.rend || SPELL_ICON.ground, 'New spells', 'More powers'], [SPELL_ICON.throw || SPELL_ICON.grasp, 'Upgrades', 'Stronger powers']]),
];
const FAV_TOLD = () => told("The Lord's Favour", '', [[GLYPH.might, 'Win jobs', 'The bar fills'], [`<u>${GLYPH.boss}</u>`, 'A full bar', 'The next boss shows up']]);

export class UIResults {
  // ---------- results ----------
  // One plain board after every fight (December 27, Ofek): what it paid, large, one thing after the other: the fire, the XP, the years it took,
  // and how near the great one is. With a stake on the table the reel still spins first, to the Lord's multiplier. Click to skip ahead.
  results(rep, cont) {
    this.clear(); this.heldNotes = null;
    const g = this.game, r = g.run, h = g.host, won = !!rep.won, stake = Math.round(rep.stake || 0), tier = rep.tier, broken = won && !!rep.broken;
    const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)), fmtM = (v) => '×' + (Math.round(v * 10) / 10);
    const head = won ? (tier ? 'Bet Won' : broken ? 'Bet Lost' : 'Victory') : (stake ? 'The Lord Takes All' : 'Body Lost');
    const sub = won ? (tier ? `"${rep.contract.text}": done.` : broken ? `"${rep.contract.text}": not done. ${stake} essence kept by the Lord.` : '') : (stake ? `${stake} essence, gone.` : '');
    // the reel: a strip of tempting multipliers that settles on the true one
    const pool = ['×0', '×1.5', '×2', '×2.5', '☠', '×1.5', '×2', '×0', '☠', '×2.5'];
    const strip = Array.from({ length: 26 }, () => pool[Math.floor(Math.random() * pool.length)]);
    strip.push(won ? (broken ? '×0' : fmtM(tier ? tier.mult : 1)) : '☠');
    const chips = Math.min(12, Math.max(stake ? 2 : 0, Math.round(Math.sqrt(stake) / 1.6)));
    // the years: the bar of this body's life, a little fuller
    const aged = rep.years && h && !rep.hostDied, from = aged ? h.age - rep.years : 0;
    // the favour: from before to after, on the way to the great one. On a first run it waits until the Lord has told of the years, or until it is full; the first win after that says what it is
    const D = g.decree, G = r && D ? g.bossGoal() : null, st = r && D ? D.steps[Math.min(r.decreeStep, D.steps.length - 1)] : null, goal = st?.sat || 1, favTo = G?.have ?? 0;
    const favFrom = (rep.stepBefore ?? r?.decreeStep) === r?.decreeStep ? Math.max(0, (rep.satBefore ?? r?.sat ?? 0) - (r?.favBase || 0)) : 0;
    const full = favTo >= goal, calm = won && !rep.runEnd && !rep.hostDied, seen = g.meta.seenTips = g.meta.seenTips || {};
    const first = !!st && calm && !g.countsFavour() && (full || g.isOpen('ledger')), tellFav = first && !seen.favour && !g.meta.skipLessons;
    if (first) { r.favTold = seen.favour = true; g.saveRun(); g.saveMeta(); }
    const early = !!r && !g.countsFavour(), pct = (v) => Math.min(100, v / goal * 100) + '%';
    const next = !st || r.decreeStep >= D.steps.length || !full ? '' : G.jobs ? `<b>${esc(st.name)}</b> still hides: win ${G.jobs} more ${G.jobs > 1 ? 'jobs' : 'job'}` : `<b>GREAT ONE UNLOCKED:</b> ${esc(st.name)}. Find it on the map.`;
    const enough = rep.favFull && r.decreeStep < D.steps.length ? `The Lord's favour is full. Kill <b>${esc(st.name)}</b> to earn more.` : ''; // the cap (DECREES in js/game/data.js)
    const row = (c, icon, v, x = '') => `<div class="pr ${c}">${icon}<b>${v}</b>${x}</div>`, coin = Math.round(rep.coin ?? rep.leDelta ?? 0);
    // what the fire is made of. The board opens on the very number the hand closed on (js/battle/gather.js), and the rest is added to it in sight: the job's pay, the bet, what the body took to live through those years, whatever else was paid or spent
    const souls = Math.round(rep.harvest || 0), job = Math.round(rep.reward || 0), bet = tier ? (rep.profit || 0) : broken ? -stake : 0, body = Math.round(rep.meal || 0), keep = -Math.round(rep.keep || 0), chance = coin - souls - job - bet - body - keep;
    const sums = won ? [[souls, 'souls'], [job, 'job'], [bet, 'bet'], [body, 'old body'], [keep, `for ${rep.years} ${rep.years === 1 ? 'year' : 'years'} of life`], [chance, chance < 0 ? 'Second Chance' : 'more']].filter(([v]) => v) : [], split = sums.length > 1;
    const late = (i, name) => (tier && stake ? name === 'bet' : i > 0) ? 'late' : ''; // (a bet that was won has drops of its own to bring it in)
    const rows = [
      row(coin < 0 ? 'fire neg' : 'fire', '<span class="flame"></span>', sign(split ? sums[0][0] : coin)) + (split ? `<div class="pr-of">${sums.map(([v, name], i) => `<span class="${late(i, name)}"><b>${i ? sign(v) : v}</b> ${name}</span>`).join('')}</div>` : ''),
      row('xp', GLYPH.xp, sign(rep.xp || 0), '<em>XP</em>'),
      aged ? row('age', GLYPH.hourglass, from, `<div class="pr-life"><i style="width:${from / h.lifespan * 100}%"></i></div>${GLYPH.skull}${stageTag(from, 'ink')}`) : '',
      st && !early ? row('fav', eyeSVG(1), sign(rep.satGain || 0), `<div class="pr-fav"><i class="new" style="width:${pct(favFrom)}"></i><i style="width:${pct(favFrom)}"></i></div>${ART.has('boss_' + st.boss) ? `<img src="${ART.get('boss_' + st.boss)}" alt="">` : ''}`) : '',
    ].filter(Boolean);
    // a bet that was won comes in three strengths, by what it multiplies: 1, 2, 3. Until the reel lands nothing on the board says how it went
    const back = rep.wagerReturn ?? stake, big = tier ? (tier.mult >= 2.5 ? 3 : tier.mult >= 2 ? 2 : 1) : 0, open = won && stake;
    this.root.innerHTML = `<div class="panel-wrap payout-wrap ${won ? 'won' : 'lost'} ${big ? `bet-won big${big}` : ''}">${big ? '<div class="bw-rays"></div>' : ''}
      <div class="results simple ${open ? 'secret' : ''} payout parchment plain ${won ? 'won' : 'lost'} tier-${tier ? rep.contract.kind : 'none'} ${stake || rows.length > 3 ? 'many' : ''}">
      <div class="po-eye">${eyeSVG(1, won ? '#7fbf8a' : '#c43a3a')}</div><h1>${open ? `<span class="h-wait">Your bet</span><span class="h-end">${head}</span>` : head}</h1>${sub ? `<div class="rs">${sub}</div>` : ''}
      ${rep.hostDied ? `<div class="r-died">☠ ${esc(rep.hostName || 'Your host')} ${{ battle: 'fell in battle', age: 'died of old age', wither: 'withered away' }[rep.cause] || 'died'}</div>${mealLine(rep.meal)}` : ''}
      ${stake ? `<div class="po-table">
        <div class="po-stake"><div class="chips">${Array.from({ length: chips }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="po-lbl">Staked</div><div class="po-num">${stake}</div></div>
        <div class="po-reel"><div class="po-win"><div class="po-strip">${strip.map(s => `<div>${s}</div>`).join('')}</div></div><div class="po-lbl">The Lord's ${won ? 'favour' : 'judgement'}</div></div>
        <div class="po-ret"><div class="po-lbl">${won && !broken ? 'Returned' : 'Lost'}</div><div class="po-num">${won && !broken ? back : stake}</div>${big ? `<div class="po-plus">+${back - stake}</div>` : ''}</div>
      </div>` : ''}
      <div class="prs">${rows.join('')}</div>${(next || enough) && !early ? `<div class="pr-next">${[enough, enough && G.ready ? 'Find it on the map.' : next].filter(Boolean).join('<br>')}</div>` : ''}
      <div class="acts"><button class="btn big ${won ? 'green' : ''}" data-act="cont">${rep.runEnd ? 'The end' : rep.hostDied ? '✚ New body' : '⌂ Home'}</button></div></div></div>`;
    const wrap = this.root.firstElementChild, el = wrap.querySelector('.payout'), reel = el.querySelector('.po-strip'), R = [...el.querySelectorAll('.pr')], T = [];
    const at = (ms, f) => T.push(setTimeout(f, ms)), stop = () => T.forEach(clearTimeout), landed = `translateY(${-(strip.length - 1)}em)`;
    const of = el.querySelector('.pr-of'), sum0 = R[0].querySelector('b'), whole = () => { if (!split) return; cancelAnimationFrame(sum0.countRaf); sum0.textContent = sign(coin); of.classList.add('in', 'all'); };
    this.act('cont', () => { stop(); cont(); });
    // the win pays out (December 30, Omer): "Returned" counts up, drops of essence burst out of the reel over the whole screen, and every one of them is sucked into the essence sign of the first row,
    // whose number grows from what the fight paid without the bet to all of it
    const profit = back - stake, coin0 = Math.max(0, coin - profit); let hurry = null;
    const pay0 = () => {
      const num = el.querySelector('.po-ret .po-num'), row0 = R[0], sum = row0.querySelector('b'), sign0 = row0.querySelector('.flame');
      num.textContent = stake; el.classList.add('paying'); countTo(num, stake, back, 900); at(950, () => el.classList.add('paid'));
      sum.textContent = sign(coin0); at(250, () => { land(row0, 0); of?.classList.add('in'); });
      let pull = null;
      hurry = suckDrops({ wrap, from: el.querySelector('.po-win'), to: sign0, n: 14 + big * 14, spread: 0.7 + big * 0.1,
        onIn: (k) => { sum.textContent = sign(coin0 + (coin - coin0) * k); SFX.soulIn(k, k === 1); pull?.cancel(); pull = sign0.animate([{ transform: `scale(${1.3 + k * 0.3})` }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }); },
        onAll: () => { row0.classList.add('fed'); of?.classList.add('all'); } });
    };
    // what moves in a row once it stands there: the body a little older, the favour a little fuller
    const live = (q) => {
      if (q.matches('.age')) { if (stageOf(from) !== stageOf(h.age)) { q.querySelector('.lstage').outerHTML = stageTag(h.age, 'ink new'); SFX.thud?.(0.8); } q.querySelector('b').textContent = h.age; q.querySelector('.pr-life i').style.width = Math.min(100, h.age / h.lifespan * 100) + '%'; q.classList.add('tick'); }
      if (q.matches('.fav')) { q.querySelector('.new').style.width = pct(favTo); q.classList.toggle('full', full); if (full) el.classList.add('told'); }
    };
    const settle = this.settleResults = () => { stop(); el.classList.remove('spinning'); el.classList.add('spun', 'counted'); el.classList.remove('secret'); if (big) { wrap.classList.add('burst'); el.classList.add('paying', 'paid'); const num = el.querySelector('.po-ret .po-num'); cancelAnimationFrame(num.countRaf); num.textContent = back; hurry?.(); } if (reel) { reel.style.transition = 'none'; reel.style.transform = landed; } for (const q of R) { q.classList.add('in'); live(q); } whole(); };
    wrap.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) this.settleResults(); });
    // ---- the sequence ----
    const calmer = matchMedia('(prefers-reduced-motion: reduce)').matches;
    SFX.thunk(); let t0 = 500;
    if (stake) {
      at(250, () => el.classList.add('show-stake'));
      at(350, () => {
        el.classList.add('spinning'); reel.style.transform = landed;
        const n = strip.length - 1; for (let i = 1; i <= n; i++) { const k = i / n; at(2100 * (1 - Math.pow(1 - k, 1 / 3.2)), () => SFX.tick(0.6 + k)); } // ticks that slow down with the strip
      });
      at(2550, () => { el.classList.remove('spinning'); el.classList.add('spun'); el.classList.remove('secret');
        if (big) { wrap.classList.add('flash', 'burst'); SFX.slam(); SFX.jackpot(big, false); if (!calmer) pay0(); else { el.classList.add('paying', 'paid'); whole(); } }
        else if (won && !broken) { SFX.jackpot(1); wrap.classList.add('flash'); } });
      t0 = big && !calmer ? 4650 : 3000; // (the first row stands since the reel landed: the others wait for the last drop)
    }
    if (!won || broken) at(stake ? 2550 : 350, () => { SFX.houseWins(); wrap.classList.add('shake'); });
    const land = (q, i) => {
      if (q.classList.contains('in')) return;
      q.classList.add('in'); SFX.thunk(); if (i < 2 && won) SFX.coin?.();
      if (q === R[0] && split && !big) { of.classList.add('in'); setTimeout(() => { if (of.classList.contains('all') || !el.isConnected) return; of.classList.add('all'); SFX.coin?.(); countTo(sum0, sums[0][0], coin, 450, sign); }, 600); }
      if (q.matches('.age, .fav')) at(500, () => { live(q); if (q.matches('.fav') && full) { SFX.lord?.(); } else SFX.tick(); });
    };
    const more = split && !big ? 650 : 0; // (the first number has to be read before the rest is added to it)
    const play = (from, t) => { R.slice(from).forEach((q, i) => at(t + i * 750 + (i && !from ? more : 0), () => land(q, from + i))); at(t + (R.length - from) * 750 + 350 + (from ? 0 : more), () => el.classList.add('counted')); };
    // a new player's first victory (Yuval, December 27): the board stops at the fire and at the XP and says what each of them is. A click goes on
    // Later, on its own, the favour: its row is the last one, so the plate stands above it
    const pay = calm && !stake && !g.meta.skipLessons && !seen.payout;
    if (!pay && !tellFav) return play(0, t0);
    const at0 = pay ? 0 : R.length - 1, plates = pay ? PAY_TOLD : [FAV_TOLD];
    if (pay) { seen.payout = true; g.saveMeta(); }
    R.slice(0, at0).forEach((q, i) => at(t0 + i * 750 + (i ? more : 0), () => land(q, i))); t0 += at0 * 750 + (at0 ? more : 0);
    el.classList.add('teaching'); this.heldNotes = []; // (what was unlocked is told after it)
    let step = -1, since = 0;
    const teach = () => {
      stop(); wrap.querySelector('.pr-tell')?.remove();
      if (++step >= plates.length) { el.classList.remove('teaching'); this.settleResults = settle; R.forEach(q => q.classList.remove('told-of')); play(at0 + step, 150); const held = this.heldNotes; this.heldNotes = null; return this.unlockNote(held, 1.5); }
      R.forEach((q, i) => q.classList.toggle('told-of', i === at0 + step)); land(R[at0 + step], at0 + step); since = performance.now();
      at(450, () => { // (beside the parchment, not in it: its torn edge would cut the plate off)
        wrap.insertAdjacentHTML('beforeend', plates[step]()); const W = wrap.getBoundingClientRect(), Q = R[at0 + step].getBoundingClientRect();
        const P = wrap.lastElementChild; P.classList.toggle('up', !pay); P.style.top = ((pay ? Q.bottom : Q.top) - W.top) / W.height * 100 + '%'; SFX.good?.(); since = performance.now();
      });
    };
    this.settleResults = () => { if (step < 0 || (wrap.querySelector('.pr-tell') && performance.now() - since > 600)) teach(); }; // (the last clicks of the fight don't close it unread)
    at(t0, teach);
  }

  // something was unlocked: a small note at the bottom right says what, and what the player did for it. It never stops the
  // game, and it outlives the screen it came up on (Yuval's wish, December 27). Several come one after the other
  unlockNote(notes, wait = 0) {
    if (!notes.length) return;
    if (this.heldNotes) return void this.heldNotes.push(...notes);
    const box = document.getElementById('unlock-notes') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'unlock-notes' }));
    notes.forEach((n, i) => setTimeout(() => {
      const el = document.createElement('div'); el.className = 'unote';
      el.innerHTML = `<i>${n.icon}</i><div><b>${esc(n.name)}<em>UNLOCKED</em></b><span>${esc(n.did)}</span></div>`;
      box.appendChild(el); SFX.jackpot?.(0.7);
      setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => el.remove(), 6500);
    }, (wait + i * 1.1) * 1000));
  }
  parasiteNote(id) { const p = PARASITES[id]; return { icon: wormPic(id), name: p.name, did: p.task }; }

  // ---------- end of run ----------
  // a won run is not the end of the game: the other goals that are open, then the parasites still asleep and what wakes each (December 27)
  leftToPlay(run, fresh) {
    const m = this.game.meta, card = (cls, icon, name, how) => `<div class="lp-c ${cls}" data-tip="${esc(how)}"><i>${icon}</i><b>${esc(name)}</b><span>${esc(how)}</span></div>`;
    const goals = DECREES.filter(d => d.id !== run.decreeId).map(d => m.decrees.includes(d.id) ? card(fresh.includes(d.id) ? 'open new' : 'open', eyeSVG(1), d.name, fresh.includes(d.id) ? 'New: just opened. Pick it in New Game' : 'Open. Pick it in New Game') : card('', GLYPH.lock, d.name, d.unlock));
    const worms = this.game.achOpen() ? PARASITE_ORDER.filter(k => !m.parasites.includes(k)).map(k => card('', GLYPH.lock, PARASITES[k].name, PARASITES[k].task)) : [];
    return goals.length + worms.length ? `<div class="left-play"><div class="lp-h">Still to play</div><div class="lp-row">${[...goals, ...worms].join('')}</div></div>` : '';
  }
  runEnd(summary, again) {
    if (summary.result.win) return this.victory(summary, again); // (js/ui/victory.js)
    this.clear();
    const { result, unlocks, decrees, run } = summary;
    this.unlockNote([...(summary.untold || []).map(u => this.parasiteNote(u)), ...decrees.map(id => DECREES.find(d => d.id === id)).map(d => ({ icon: eyeSVG(1), name: d.name, did: d.unlock }))], 1.2); // (the ones earned earlier were told on the way)
    const D = DECREES.find(d => d.id === run.decreeId) || DECREES[0], burn = 'The Lord takes you back, to burn forever.';
    const why = { starved: `Your life essence ran out. ${burn}`, time: `Your ${RULES.runYears} years are over, and ${D.lost}. ${burn}`, host: `No body would have you. ${burn}` }[result.cause];
    this.act('again', () => again());
    const bodies = summary.bodies || [];
    this.bindPicture(summary);
    this.root.innerHTML = `<div class="runend">
      <div class="lord-eye" style="width:200px;height:94px">${eyeSVG(1, '#c43a3a')}</div>
      <h1>ETERNAL TORMENT</h1>
      <div class="rsub">${why}</div>
      ${this.galleryHTML(bodies)}
      <div class="rsub rstat">Year ${Math.min(RULES.runYears, Math.floor(run.year))} · ${run.stats.kills} slain · favour ${Math.round(run.satPeak)} at its peak</div>
      ${unlocks.length ? unlocks.map(u => `<div class="rsub rnews">New parasite: ${esc(PARASITES[u].name)}<small>${esc(PARASITES[u].did)}</small></div>`).join('') : ''}
      ${decrees.map(id => DECREES.find(x => x.id === id)).map(d => `<div class="rsub rnews">A new Decree is unsealed: ${esc(d.name)}<small>${esc(d.did)}</small></div>`).join('')}
      <div class="rbtns"><button class="btn big green" data-act="again">Return to the dark</button>${bodies.length ? this.pictureButtons() : ''}</div>
    </div>`;
    this.playGallery();
  }
}
