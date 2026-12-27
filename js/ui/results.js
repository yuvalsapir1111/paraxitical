// PARAXITICAL — UI, after a fight and after a run: the payout, favour bar, and the end of the run.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, PARASITES, PARASITE_ORDER, DECREES } from '../game/data.js';
import { eyeSVG, parasiteSVG } from './icons.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { GLYPH } from './glyphs.js';
import { esc, TAP } from './common.js';

export class UIResults {
  // ---------- results ----------
  // The end of a mission is played like the house settling a bet: the stake on the table,
  // the reel spins to the Lord's multiplier, then the essence pours in. Click to skip ahead.
  results(rep, cont) {
    if (this.plainPay(rep)) return this.plainResults(rep, cont);
    this.clear();
    const m = rep.mission, won = !!rep.won;
    const stake = Math.round(rep.stake || 0), tier = rep.tier;
    const coin = Math.round(rep.coin ?? rep.leDelta ?? 0);
    const xp = Math.round(rep.xp || 0), fav = Math.round(rep.satGain || 0);
    const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
    const fmtM = (v) => '×' + (Math.round(v * 10) / 10);
    const broken = won && !!rep.broken;
    const head = won ? (tier ? 'The Contract Pays' : broken ? 'Contract Broken' : 'Victory') : (stake ? 'The Lord Takes All' : 'Body Lost');
    const sub = won ? (tier ? `"${rep.contract.text}": honoured.` : broken ? `"${rep.contract.text}": not done. ${stake} essence kept by the Lord.` : '') : (stake ? `${stake} essence, gone.` : '');
    // the reel: a strip of tempting multipliers that settles on the true one
    const pool = ['×0', '×1.5', '×2', '×2.5', '☠', '×1.5', '×2', '×0', '☠', '×2.5'];
    const strip = [];
    for (let i = 0; i < 26; i++) strip.push(pool[Math.floor(Math.random() * pool.length)]);
    strip.push(won ? (broken ? '×0' : fmtM(tier ? tier.mult : 1)) : '☠');
    const chips = Math.min(12, Math.max(stake ? 2 : 0, Math.round(Math.sqrt(stake) / 1.6)));
    const btnTxt = rep.runEnd ? 'The end' : rep.hostDied ? '✚ New body' : '⌂ Home';
    const r0 = this.game.run, h0 = this.game.host;
    this.act('cont', () => { stop(); cont(); });
    // the favour bar (December 18): fills from before to after, then names what comes next
    const g0 = this.game, D0 = g0.decree, sameStep = (rep.stepBefore ?? r0?.decreeStep) === r0?.decreeStep;
    const st0 = r0 && D0 ? D0.steps[Math.min(r0.decreeStep, D0.steps.length - 1)] : null;
    const favFrom = sameStep ? Math.max(0, (rep.satBefore ?? r0?.sat ?? 0) - (r0?.favBase || 0)) : 0, G0 = r0 && D0 ? g0.bossGoal() : null, favTo = G0?.have ?? 0, goal = st0?.sat || 1;
    const bossName = st0 ? st0.name : '';
    const favNext = !st0 || (r0.decreeStep >= D0.steps.length) ? '' : favTo >= goal && G0.jobs ? `<b>${esc(bossName)}</b> still hides: win ${G0.jobs} more ${G0.jobs > 1 ? 'jobs' : 'job'}`
      : favTo >= goal ? `<b>GREAT ONE UNLOCKED:</b> ${esc(bossName)}. Find it on the map.`
      : ''; // (the bar and the face at its end say the rest)
    const favBar = !st0 || !r0 ? '' : `<div class="po-fav ${favTo >= goal ? 'full' : ''}"><div class="pf-h"><span>${eyeSVG(1)} FAVOUR</span><b class="pf-n">${Math.round(favFrom)} / ${goal}</b></div>
      <div class="pf-row"><div class="pf-bar"><i class="pf-new" style="width:${Math.min(100, favFrom / goal * 100)}%"></i><i class="pf-old" style="width:${Math.min(100, favFrom / goal * 100)}%"></i></div>${ART.has('boss_' + st0.boss) ? `<img class="pf-boss" src="${ART.get('boss_' + st0.boss)}" alt="">` : ''}</div>
      ${favNext ? `<div class="pf-next">${favNext}</div>` : ''}</div>`;
    this.root.innerHTML = `<div class="panel-wrap payout-wrap ${won ? 'won' : 'lost'}"><div class="coinrain"></div>
      <div class="results simple payout parchment ${won ? 'won' : 'lost'} tier-${tier ? rep.contract.kind : 'none'}">
      <div class="po-eye">${eyeSVG(1, won ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${head}</h1>
      <div class="rs">${esc(m.title)}${sub ? ` — <i>${sub}</i>` : ''}</div>
      ${rep.hostDied ? `<div class="r-died">☠ ${esc(rep.hostName || 'Your host')} ${{ battle: 'fell in battle', age: 'died of old age', wither: 'withered away' }[rep.cause] || 'died'}</div>` : ''}
      ${stake ? `<div class="po-table">
        <div class="po-stake"><div class="chips">${Array.from({ length: chips }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="po-lbl">Staked</div><div class="po-num">${stake}</div></div>
        <div class="po-reel"><div class="po-win"><div class="po-strip">${strip.map(s => `<div>${s}</div>`).join('')}</div></div><div class="po-lbl">The Lord's ${won ? 'favour' : 'judgement'}</div></div>
        <div class="po-ret"><div class="po-lbl">${won && !broken ? 'Returned' : 'Lost'}</div><div class="po-num">${won && !broken ? (rep.wagerReturn ?? stake) : '0'}</div></div>
      </div>` : ''}
      <div class="rgrid">
        <div class="rcell xp"><div class="rv" data-to="${xp}">0</div><div class="rk">XP</div></div>
        <div class="rcell ess ${coin < 0 ? 'neg' : ''}"><div class="rv" data-to="${coin}">0</div><div class="rk">Essence</div></div>
        <div class="rcell fav"><div class="rv" data-to="${fav}">0</div><div class="rk">Favour${won && tier ? ` <b>${fmtM(tier.mult)}</b>` : ''}</div></div>
      </div>
      ${rep.years && h0 && !rep.hostDied ? `<div class="po-age" title="The body grows older with every job">${GLYPH.hourglass}<b>${h0.age - rep.years}</b><span>➜</span><b>${h0.age}</b><div class="pa-life"><i style="width:${Math.min(100, h0.age / h0.lifespan * 100)}%"></i></div>${GLYPH.skull}</div>` : ''}
      ${favBar}
      <div class="po-total">Life essence <b class="po-le">${Math.round(rep.leBefore ?? 0)}</b></div>
      <div class="po-stamp">${won ? (tier ? 'PAID' : broken ? 'BROKEN' : 'SPARED') : 'TAKEN'}</div>
      <div class="acts"><button class="btn big ${won ? 'green' : ''} " data-act="cont">${btnTxt}</button></div>
      <div class="po-skip">${TAP}</div>
    </div></div>`;
    const el = this.root.querySelector('.payout'), wrap = this.root.querySelector('.payout-wrap');
    const timers = [], raf = new Set();
    let done = false;
    const at = (ms, f) => timers.push(setTimeout(() => { if (!done) f(); }, ms));
    const stop = () => { done = true; timers.forEach(clearTimeout); raf.forEach(cancelAnimationFrame); };
    const count = (node, from, to, ms, onStep) => new Promise(res => {
      const t0 = performance.now();
      let last = from;
      const step = (now) => {
        const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
        const v = Math.round(from + (to - from) * e);
        if (v !== last) { onStep?.(v, last); last = v; }
        node.textContent = node.classList.contains('po-le') ? String(v) : sign(v);
        if (k < 1 && !done) raf.add(requestAnimationFrame(step)); else res();
      };
      raf.add(requestAnimationFrame(step));
    });
    const rain = (n, gold) => {
      const box = wrap.querySelector('.coinrain');
      for (let i = 0; i < n; i++) {
        const c = document.createElement('i');
        c.className = gold ? 'gold' : '';
        c.style.cssText = `left:${Math.random() * 100}%;--d:${(0.9 + Math.random() * 1.3).toFixed(2)}s;--dl:${(Math.random() * 0.9).toFixed(2)}s;--r:${Math.round(Math.random() * 720 - 360)}deg;--s:${(0.6 + Math.random() * 0.8).toFixed(2)}`;
        box.appendChild(c);
        setTimeout(() => c.remove(), 3400);
      }
    };
    const cells = [...el.querySelectorAll('.rcell')];
    const settle = () => {
      if (done) return;
      stop();
      el.classList.add('spun', 'stamped', 'counted');
      const st = el.querySelector('.po-strip');
      if (st) { st.style.transition = 'none'; st.style.transform = `translateY(${-(strip.length - 1)}em)`; }
      for (const c of cells) { c.classList.add('in'); const v = c.querySelector('.rv'); v.textContent = sign(+v.dataset.to); }
      el.querySelector('.po-le').textContent = Math.round(rep.leAfter ?? 0);
      favEnd();
    };
    const favEnd = () => { const f = el.querySelector('.po-fav'); if (!f) return; f.querySelector('.pf-new').style.width = Math.min(100, favTo / goal * 100) + '%'; f.querySelector('.pf-n').textContent = `${Math.round(favTo)} / ${goal}`; f.classList.add('grown', 'told'); };
    wrap.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) settle(); });
    this.settleResults = settle;
    // ---- the sequence ----
    SFX.thunk();
    let tReel = 350;
    if (stake) {
      at(250, () => el.classList.add('show-stake'));
      at(tReel, () => {
        const st = el.querySelector('.po-strip');
        el.classList.add('spinning');
        st.style.transform = `translateY(${-(strip.length - 1)}em)`;
        // decelerating ticks that follow the strip
        const n = strip.length - 1, dur = 2100;
        for (let i = 1; i <= n; i++) { const k = i / n; const t = dur * (1 - Math.pow(1 - k, 1 / 3.2)); at(tReel + t, () => SFX.tick(0.6 + k)); }
      });
      tReel += 2200;
    }
    at(tReel, () => {
      el.classList.remove('spinning'); el.classList.add('spun', 'stamped');
      if (won && !broken) { SFX.jackpot(tier ? (tier.mult >= 5 ? 3 : tier.mult >= 2.5 ? 2 : 1) : 1); rain(tier ? 30 + tier.mult * 14 : 18, !!tier); wrap.classList.add('flash'); }
      else { SFX.houseWins(); wrap.classList.add('shake'); }
    });
    // the three numbers roll in one after another
    cells.forEach((c, i) => at(tReel + 450 + i * 520, () => {
      c.classList.add('in');
      const v = c.querySelector('.rv'), to = +v.dataset.to;
      count(v, 0, to, 700 + Math.min(700, Math.abs(to) * 2), (nv, ov) => {
        if (c.classList.contains('ess') && to > 0 && Math.floor(nv / 8) !== Math.floor(ov / 8)) { SFX.pour(0.6); if (Math.random() < 0.35) rain(1, true); }
        else if (Math.abs(nv - ov) && Math.random() < 0.25) SFX.tick(0.5);
      });
    }));
    // the favour bar grows, then says what is next
    at(tReel + 450 + cells.length * 520 + 200, () => {
      const f = el.querySelector('.po-fav'); if (!f) return;
      f.classList.add('grown'); f.querySelector('.pf-new').style.width = Math.min(100, favTo / goal * 100) + '%';
      const n = f.querySelector('.pf-n'), t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / 1100), v = Math.round(favFrom + (favTo - favFrom) * (1 - Math.pow(1 - k, 3)));
        n.textContent = `${v} / ${goal}`;
        if (k < 1 && !done) return raf.add(requestAnimationFrame(step));
        n.textContent = `${Math.round(favTo)} / ${goal}`; f.classList.add('told');
        if (favTo >= goal) { SFX.lord?.(); rain(12, true); } else SFX.tick?.(0.8);
      };
      raf.add(requestAnimationFrame(step));
    });
    at(tReel + 450 + cells.length * 520 + 300, () => {
      const le = el.querySelector('.po-le');
      count(le, Math.round(rep.leBefore ?? 0), Math.round(rep.leAfter ?? 0), 900).then(() => { if (!done) { el.classList.add('counted'); if (won) SFX.coin(); done = true; } });
    });
  }

  // The first three jobs of a new player, won and with nothing staked: three things only, one after the other and large. The fire, the XP,
  // and the years it took. Favour and the great one come in once the Lord has spoken of them. (What a job pays is the same on both screens)
  plainPay(rep) {
    const g = this.game, r = g.run, st = r && g.decree?.steps[r.decreeStep];
    return !!(rep.won && r?.slow && r.missionsDone <= 3 && rep.years && g.host && !rep.hostDied && !rep.runEnd && !rep.tier && !rep.broken && !rep.stake && st && (g.bossGoal()?.have ?? 0) < (st.sat || 1));
  }
  plainResults(rep, cont) {
    this.clear();
    const h = this.game.host, from = h.age - rep.years, T = [], at = (t, f) => T.push(setTimeout(f, t * 1000)), row = (c, icon, v, x = '') => `<div class="pr ${c}">${icon}<b>${v}</b>${x}</div>`;
    this.act('cont', () => { T.forEach(clearTimeout); cont(); });
    this.root.innerHTML = `<div class="panel-wrap payout-wrap won"><div class="results simple payout parchment won plain"><div class="po-eye">${eyeSVG(1, '#7fbf8a')}</div><h1>Victory</h1>
      ${row('fire', '<span class="flame"></span>', '+' + Math.round(rep.coin ?? rep.leDelta ?? 0))}${row('xp', GLYPH.xp, '+' + Math.round(rep.xp || 0), '<em>XP</em>')}
      ${row('age', GLYPH.hourglass, from, `<div class="pr-life"><i style="width:${from / h.lifespan * 100}%"></i></div>${GLYPH.skull}`)}
      <div class="acts"><button class="btn big green" data-act="cont">⌂ Home</button></div></div></div>`;
    const el = this.root.querySelector('.plain'), R = [...el.querySelectorAll('.pr')], older = () => { R[2].querySelector('b').textContent = h.age; R[2].querySelector('.pr-life i').style.width = Math.min(100, h.age / h.lifespan * 100) + '%'; R[2].classList.add('tick'); };
    R.forEach((r, i) => at(0.5 + i * 0.85, () => { r.classList.add('in'); SFX.thunk(); if (i < 2) SFX.coin?.(); }));
    at(2.8, () => { older(); SFX.tick(); }); at(3.3, () => el.classList.add('counted'));
    this.settleResults = () => { T.forEach(clearTimeout); R.forEach(r => r.classList.add('in')); older(); el.classList.add('counted'); };
    this.root.firstElementChild.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) this.settleResults(); });
  }

  // something was unlocked: a small note at the bottom right says what, and what the player did for it. It never stops the
  // game, and it outlives the screen it came up on (Yuval's wish, December 27). Several come one after the other
  unlockNote(notes, wait = 0) {
    if (!notes.length) return;
    const box = document.getElementById('unlock-notes') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'unlock-notes' }));
    notes.forEach((n, i) => setTimeout(() => {
      const el = document.createElement('div'); el.className = 'unote';
      el.innerHTML = `<i>${n.icon}</i><div><b>${esc(n.name)}<em>UNLOCKED</em></b><span>${esc(n.did)}</span></div>`;
      box.appendChild(el); SFX.jackpot?.(0.7);
      setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => el.remove(), 6500);
    }, (wait + i * 1.1) * 1000));
  }
  parasiteNote(id) { const p = PARASITES[id]; return { icon: parasiteSVG(id), name: p.name, did: p.unlock }; }

  // ---------- end of run ----------
  // a won run is not the end of the game: the other goals that are open, then the parasites still asleep and what wakes each (December 27)
  leftToPlay(run, fresh) {
    const m = this.game.meta, card = (cls, icon, name, how) => `<div class="lp-c ${cls}"><i>${icon}</i><b>${esc(name)}</b><span>${esc(how)}</span></div>`;
    const goals = DECREES.filter(d => d.id !== run.decreeId).map(d => m.decrees.includes(d.id) ? card(fresh.includes(d.id) ? 'open new' : 'open', eyeSVG(1), d.name, fresh.includes(d.id) ? 'New: just opened. Pick it in New Game' : 'Open. Pick it in New Game') : card('', GLYPH.lock, d.name, d.unlock));
    const worms = PARASITE_ORDER.filter(k => !m.parasites.includes(k)).map(k => card('', GLYPH.lock, PARASITES[k].name, PARASITES[k].unlock));
    return goals.length + worms.length ? `<div class="left-play"><div class="lp-h">Still to play</div><div class="lp-row">${[...goals, ...worms].join('')}</div></div>` : '';
  }
  runEnd(summary, again) {
    this.clear();
    const { result, unlocks, decrees, run } = summary;
    this.unlockNote([...(summary.untold || []).map(u => this.parasiteNote(u)), ...decrees.map(id => DECREES.find(d => d.id === id)).map(d => ({ icon: eyeSVG(1), name: d.name, did: d.unlock }))], 1.2); // (the ones earned earlier were told on the way)
    const win = result.win;
    const D = DECREES.find(d => d.id === run.decreeId) || DECREES[0], burn = 'The Lord takes you back, to burn forever.';
    const why = { decree: D.won, starved: `Your life essence ran out. ${burn}`, time: `Your ${RULES.runYears} years are over, and ${D.lost}. ${burn}`, host: `No body would have you. ${burn}` }[result.cause];
    this.act('again', () => again());
    const bodies = summary.bodies || [];
    this.bindPicture(summary);
    this.root.innerHTML = `<div class="runend ${win ? 'win' : ''}">
      <div class="lord-eye" style="width:200px;height:94px">${eyeSVG(1, win ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${win ? 'THE LORD IS PLEASED' : 'ETERNAL TORMENT'}</h1>
      <div class="rsub">${why}</div>
      ${this.galleryHTML(bodies)}
      <div class="rsub rstat">Year ${Math.min(RULES.runYears, Math.floor(run.year))} · ${run.stats.kills} slain · favour ${Math.round(run.satPeak)} at its peak</div>
      ${unlocks.length ? unlocks.map(u => `<div class="rsub rnews">New parasite: ${esc(PARASITES[u].name)}<small>${esc(PARASITES[u].did)}</small></div>`).join('') : win ? '' : '<div class="rsub rtry">No new parasite stirs. Try other paths: old age, rending, puppets, wagers, many bodies, speed.</div>'}
      ${(win ? [] : decrees).map(id => DECREES.find(x => x.id === id)).map(d => `<div class="rsub rnews">A new Decree is unsealed: ${esc(d.name)}<small>${esc(d.did)}</small></div>`).join('')}
      ${win ? this.leftToPlay(run, decrees) : ''}
      <div class="rbtns"><button class="btn big green" data-act="again">Return to the dark</button>${bodies.length ? this.pictureButtons() : ''}</div>
    </div>`;
    this.playGallery();
  }
}
