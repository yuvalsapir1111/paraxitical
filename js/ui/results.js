// PARAXITICAL — UI, after a fight and after a run: the payout, favour bar, and the end of the run.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, PARASITES, DECREES } from '../game/data.js';
import { eyeSVG, parasiteSVG } from './icons.js';
import { SFX } from '../engine/audio.js';
import { esc, TAP } from './common.js';

export class UIResults {
  // ---------- results ----------
  // The end of a mission is played like the house settling a bet: the stake on the table,
  // the reel spins to the Lord's multiplier, then the essence pours in. Click to skip ahead.
  results(rep, cont) {
    this.clear();
    const m = rep.mission, won = !!rep.won;
    const stake = Math.round(rep.stake || 0), tier = rep.tier;
    const coin = Math.round(rep.coin ?? rep.leDelta ?? 0);
    const xp = Math.round(rep.xp || 0), fav = Math.round(rep.satGain || 0);
    const sign = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
    const fmtM = (v) => '×' + (Math.round(v * 10) / 10);
    const broken = won && !!rep.broken;
    const head = won ? (tier ? 'The Contract Pays' : broken ? 'Contract Broken' : 'Victory') : (stake ? 'The House Takes All' : 'Body Lost');
    const sub = won ? (tier ? `"${rep.contract.text}": honoured.` : broken ? `"${rep.contract.text}": not done. ${stake} essence kept by the Lord.` : '') : (stake ? `${stake} essence, swallowed by the dark.` : '');
    // the reel: a strip of tempting multipliers that settles on the true one
    const pool = ['×0', '×1.5', '×2', '×2.5', '☠', '×1.5', '×2', '×0', '☠', '×2.5'];
    const strip = [];
    for (let i = 0; i < 26; i++) strip.push(pool[Math.floor(Math.random() * pool.length)]);
    strip.push(won ? (broken ? '×0' : fmtM(tier ? tier.mult : 1)) : '☠');
    const chips = Math.min(12, Math.max(stake ? 2 : 0, Math.round(Math.sqrt(stake) / 1.6)));
    const btnTxt = rep.runEnd ? 'The end' : rep.hostDied ? '✚ New body' : '⌂ Home';
    // the first run teaches one reward at a time, each when the place to use it opens, and says where it goes
    const r0 = this.game.run, n = r0?.missionsDone || 0, tut = !!r0?.tutorial;
    const INTRO = { xp: 1, ess: 2, fav: 4 };
    const WHERE = { xp: 'Spend it in the Cathedral: learn a new gift', ess: 'Your life, and your money: spend it at the sellers', fav: 'Please the Lord: fill this to face the next Great One' };
    const shows = (k) => !tut || n >= INTRO[k];
    const cell = (k, html) => !shows(k) ? '' : tut && n === INTRO[k] ? html.replace('class="rcell', 'class="rcell new') + `<div class="rnew">NEW · ${WHERE[k]}</div></div>` : html + '</div>';
    this.act('cont', () => { stop(); cont(); });
    // the favour bar (December 18): fills from before to after, then names what comes next
    const g0 = this.game, D0 = g0.decree, sameStep = (rep.stepBefore ?? r0?.decreeStep) === r0?.decreeStep;
    const st0 = r0 && D0 ? D0.steps[Math.min(r0.decreeStep, D0.steps.length - 1)] : null;
    const favFrom = sameStep ? Math.max(0, rep.satBefore ?? r0?.sat ?? 0) : 0, favTo = Math.max(0, r0?.sat ?? 0), goal = st0?.sat || 1;
    const bossName = st0 ? st0.name : '';
    const favNext = !st0 || (r0.decreeStep >= D0.steps.length) ? '' : favTo >= goal
      ? `<b>GREAT ONE UNLOCKED:</b> ${esc(bossName)}${g0.gate('decree') ? '. Its mission is on the board.' : `. Its mission comes after mission ${5}.`}`
      : `Next unlock: <b>${esc(bossName)}</b> at ${goal} favour (${Math.ceil(goal - favTo)} more)`;
    const favBar = !st0 || !r0 ? '' : `<div class="po-fav ${favTo >= goal ? 'full' : ''}"><div class="pf-h"><span>${eyeSVG(1)} FAVOUR</span><b class="pf-n">${Math.round(favFrom)} / ${goal}</b></div>
      <div class="pf-bar"><i class="pf-new" style="width:${Math.min(100, favFrom / goal * 100)}%"></i><i class="pf-old" style="width:${Math.min(100, favFrom / goal * 100)}%"></i></div>
      <div class="pf-next">${favNext}</div></div>`;
    this.root.innerHTML = `<div class="panel-wrap payout-wrap ${won ? 'won' : 'lost'}"><div class="coinrain"></div>
      <div class="results simple payout parchment ${won ? 'won' : 'lost'} tier-${tier ? rep.contract.kind : 'none'}">
      <div class="po-eye">${eyeSVG(1, won ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${head}</h1>
      <div class="rs">${esc(m.title)} — <i>${sub}</i></div>
      ${rep.hostDied ? `<div class="r-died">☠ ${esc(rep.hostName || 'Your host')} ${{ battle: 'fell in battle', age: 'died of old age', wither: 'withered away', plague: 'died of the plague', heart: 'died: the heart burst' }[rep.cause] || 'died'}</div>` : ''}
      ${stake ? `<div class="po-table">
        <div class="po-stake"><div class="chips">${Array.from({ length: chips }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="po-lbl">Staked</div><div class="po-num">${stake}</div></div>
        <div class="po-reel"><div class="po-win"><div class="po-strip">${strip.map(s => `<div>${s}</div>`).join('')}</div></div><div class="po-lbl">The Lord's ${won ? 'favour' : 'judgement'}</div></div>
        <div class="po-ret"><div class="po-lbl">${won && !broken ? 'Returned' : 'Lost'}</div><div class="po-num">${won && !broken ? (rep.wagerReturn ?? stake) : '0'}</div></div>
      </div>` : ''}
      <div class="rgrid">
        ${cell('xp', `<div class="rcell xp"><div class="rv" data-to="${xp}">0</div><div class="rk">XP</div><div class="rxp-s">learn gifts in the Cathedral</div>`)}
        ${cell('ess', `<div class="rcell ess ${coin < 0 ? 'neg' : ''}"><div class="rv" data-to="${coin}">0</div><div class="rk">Essence</div>`)}
        ${cell('fav', `<div class="rcell fav"><div class="rv" data-to="${fav}">0</div><div class="rk">Favour${won && tier ? ` <b>${fmtM(tier.mult)}</b>` : ''}</div>`)}
      </div>
      ${favBar}
      ${shows('ess') ? `<div class="po-total">Life essence <b class="po-le">${Math.round(rep.leBefore ?? 0)}</b></div>` : '<b class="po-le" hidden></b>'}
      <div class="po-stamp">${won ? (tier ? 'PAID' : broken ? 'BROKEN' : 'SPARED') : 'TAKEN'}</div>
      <div class="acts"><button class="btn big ${won ? 'green' : ''} ${this.game.run?.tutorial ? 'nudge' : ''}" data-act="cont">${btnTxt}</button></div>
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

  // ---------- end of run ----------
  runEnd(summary, again) {
    this.clear();
    const { result, unlocks, decrees, run } = summary;
    // a new parasite gets its own big moment first: what it is, and what it does for you
    if (unlocks.length && !summary.popped) {
      summary.popped = true;
      this.powerPopup(unlocks.map(u => ({ kicker: 'NEW PARASITE UNLOCKED', icon: parasiteSVG(u), title: PARASITES[u].name.toUpperCase(),
        lines: [`Lives in: ${esc(PARASITES[u].where.toLowerCase())}`, `<b>${esc(PARASITES[u].style)}</b>`, 'Pick it when you start your next run: it changes how the whole run plays.'] })), () => this.runEnd(summary, again));
      return;
    }
    const win = result.win;
    const why = { decree: 'The Decree is fulfilled. The Lord is sated, for now. You are permitted to sleep in its gut.', starved: 'Your life essence ran dry. The Lord reels you back, and you will feel every year of eternity.', time: 'Two hundred and fifty years have passed. The Decree is unfulfilled. The Lord opens its mouth.', host: 'No body would have you. The Lord reels you home to burn.' }[result.cause];
    this.act('again', () => again());
    this.root.innerHTML = `<div class="runend ${win ? 'win' : ''}">
      <div class="lord-eye" style="width:300px;height:140px">${eyeSVG(1, win ? '#7fbf8a' : '#c43a3a')}</div>
      <h1>${win ? 'THE LORD IS PLEASED' : 'ETERNAL TORMENT'}</h1>
      <div class="rsub">${why}</div>
      <div class="rsub" style="font-size:16px">Year ${Math.min(RULES.runYears, Math.floor(run.year))} · ${run.hostsUsed} ${run.hostsUsed === 1 ? "host" : "hosts"} · ${run.stats.kills} slain · satisfaction ${Math.round(run.satPeak)} at its peak</div>
      ${unlocks.length ? `<div class="section-h" style="width:600px">New parasites</div><div class="unlock-list">${unlocks.map(u => `<div class="unlock frame">${parasiteSVG(u)}<div class="un">${PARASITES[u].name}</div><div class="ud">${PARASITES[u].style}</div></div>`).join('')}</div>` : '<div class="rsub" style="font-size:15px">No new parasite stirs. Try other paths: old age, rending, puppets, wagers, many bodies, speed.</div>'}
      ${decrees.length ? `<div class="rsub" style="color:var(--gold)">A new Decree is unsealed: ${decrees.map(d => DECREES.find(x => x.id === d).name).join(', ')}</div>` : ''}
      <button class="btn big green" data-act="again">Return to the dark</button>
    </div>`;
  }
}
