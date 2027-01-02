// PARAXITICAL — UI, the battle HUD: health, waves, boss bar, banners, combo, fight-time tutorial hints and practice prompts.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES, SPELLS, SPELL_ORDER, LORD, BOSSES, landAt } from '../game/data.js';
import { SPELL_ICON, eyeSVG, posterPic } from './icons.js';
import { landInk } from './mapland.js';
import { portrait } from './portraits.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { TRAINING } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { signBadge } from './passives.js';
import { $, esc, BRAND, pick } from './common.js';

// the skull on the bar of a great one that changes (bossMark), in two halves
const BOSS_MARK = `<div class="bb-m" id="bb-m"><svg viewBox="0 0 32 32">
  <g class="l"><path d="M16 3C9 3 5 8 5 14.5C5 18.5 7 20.5 9 21.5V26H12.5V24H14.5V26H16L14.6 21 L17.4 16.5 L14.4 11 L16.8 7Z"/><ellipse cx="10.9" cy="14.6" rx="3" ry="3.4"/></g>
  <g class="r"><path d="M16 3C23 3 27 8 27 14.5C27 18.5 25 20.5 23 21.5V26H19.5V24H17.5V26H16L14.6 21 L17.4 16.5 L14.4 11 L16.8 7Z"/><ellipse cx="21.1" cy="14.6" rx="3" ry="3.4"/></g></svg></div>`;

export class UIHud {
  // ---------- battle HUD ----------
  battleHUD(battle) {
    this.clear();
    const g = this.game;
    const img = portrait(g.host, g.world, g.run.parasite, 'face');
    const spells = SPELL_ORDER.filter(s => g.run.spells[s] || g.devAllSpells).map(s => this.spellSlot(s, battle.contract?.vow === 'without' && battle.contract.spell === s ? 'barred' : '')).join(''); // (barred: the bet is to win without it)
    this.root.innerHTML = `<div class="screen pass ${g.run.tutorial ? `op op-${g.run.missionsDone + 1}` : `${g.isOpen('ledger') ? '' : 'op slow'} ${g.countsFavour() ? '' : 'nofav'}`}" id="hud">
      <div class="hud-host"><div class="hud-portrait"><img src="${img}" style="filter:${this.ageFilter(g.host)}"></div>
        <div class="bars">
          <div class="bar-row"><span class="hv">${GLYPH.vigor}</span><span id="h-hp">0 / 0</span></div><div class="bar hp"><i class="lag" id="h-lag"></i><i id="h-hpb"></i></div>${this.ageBar(g.host)}</div></div>
      <div class="hud-center"><div id="wpips" class="wpips"></div><div class="hud-year" title="Every job spends years. At 0 the Lord fades to nothing, and the run is over.">${GLYPH.hourglass}${Math.max(0, RULES.runYears - Math.floor(g.run.year))}${this.goalPips()}</div><div class="hud-le" title="Life essence is the worm's own life, and its only money. At 0 the run is over."><span class="flame"></span><b id="h-le">0</b><small>YOUR LIFE</small></div></div>
      <div class="hud-sat"><div class="eye-icon">${eyeSVG(1)}</div><div class="sat-wrap"><div class="sat-label"><span>FAVOUR</span><small id="h-satn"></small></div><div class="segbar" id="h-seg">${'<i></i>'.repeat(12)}</div></div></div>
      <div class="boss-bar hidden" id="bossbar"><img class="bb-img" id="bb-img" alt=""><div class="bn" id="bb-n"></div><div class="bt" id="bb-t"></div><div class="bar"><i class="lag" id="bb-lag" style="width:100%"></i><i id="bb-b" style="width:100%"></i></div>${BOSS_MARK}</div>
      <div class="wave-text" id="wave"></div>
      <div class="lord-say" id="lordsay"></div>
      <div class="combo" id="combo"><div class="n" id="combo-n">3</div><div class="w">CARNAGE</div></div>
      <div class="hint frame" id="hint"></div>
      <div class="spellbar">${spells}</div>
      <div class="hud-brand">${BRAND}</div>
      <div class="hud-wager">${esc(battle.mission.title)}<br><span id="h-contract">${battle.contract ? this.contractLine(battle.contract) : ''}</span></div>
    </div>`;
    this.hudEl = { hp: $('#h-hp'), hpb: $('#h-hpb'), lag: $('#h-lag'), le: $('#h-le'), seg: $('#h-seg'), satn: $('#h-satn') };
    this.hudSpells = SPELL_ORDER.map(s => [s, document.getElementById('sp-' + s)]).filter(x => x[1]);
    this._cdEls = null;
  }

  spellSlot(s, cls = '') { return `<div class="spell ${cls}" id="sp-${s}"><div class="dia">${SPELL_ICON[s]}<div class="cdv"></div></div><div class="cdn"></div><div class="sl">${SPELLS[s].short || SPELLS[s].name}</div></div>`; }

  contractLine(c) {
    const met = c.n && c.got >= c.n;
    return `<span class="hc-c ${met ? 'met' : c.broken ? 'broken' : ''}">${GLYPH.stake} ${esc(c.text)} ${c.n ? `<b>${c.got} / ${c.n}</b>` : c.broken ? '✕' : ''} · <span class="flame"></span>${c.stake}</span>`;
  }
  contractHUD(c) { const el = $('#h-contract'); if (el) el.innerHTML = this.contractLine(c); if (c.broken) document.querySelector('.spell.barred')?.classList.remove('barred'); }

  hud(b) {
    const H = this.hudEl;
    if (!H) return;
    const h = b.host, g = this.game;
    const hp = Math.max(0, h.hp);
    // written only when they change: a write makes the browser lay the page out again, every frame
    if (H.lastHp !== hp || H.lastMax !== h.hpMax) {
      H.lastHp = hp; H.lastMax = h.hpMax;
      H.hp.textContent = `${Math.ceil(hp)} / ${h.hpMax}`;
      H.hpb.style.width = H.lag.style.width = `calc(${hp / h.hpMax * 100}% - 2px)`;
    }
    const le = Math.round(g.run.le); if (H.lastLe !== le) H.le.textContent = H.lastLe = le;
    const goal = g.bossGoal(), frac = goal.frac;
    if (this._lastFrac !== frac) {
      this._lastFrac = frac;
      const segs = H.seg.children, n = segs.length;
      for (let i = 0; i < n; i++) { const k = frac * n - i; segs[i].className = k >= 1 ? 'on' : k > 0 ? 'part' : ''; if (k > 0 && k < 1) segs[i].style.setProperty('--p', (k * 100) + '%'); }
      H.satn.textContent = `${Math.round(goal.have)} / ${goal.need}`;
    }
    // each icon carries its own recharge dial; Grasp's dial drains while you hold (unless it is recharging: then its clock stays)
    if (!this._cdEls) this._cdEls = new Map();
    for (const [s, el] of this.hudSpells) {
      let c = this._cdEls.get(el);
      if (!c) { c = { v: el.querySelector('.cdv'), n: el.querySelector('.cdn'), last: '' }; this._cdEls.set(el, c); }
      let frac = b.cdFrac(s), left = b.cds[s] || 0, held = false;
      const ready = frac <= 0;
      if (s === 'grasp' && b.grab && ready) { held = true; frac = Math.min(1, b.grab.t / b.holdMax()); }
      const sig = `${ready}|${held}|${Math.round(frac * 60)}|${left > 0 ? Math.ceil(left) : ''}`;
      if (sig === c.last) continue;
      c.last = sig;
      el.classList.toggle('ready', ready);
      el.classList.toggle('low', !ready);
      el.classList.toggle('held', held);
      const cool = frac > 0 && !held;
      if (c.cool && !cool) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); if (!b.result) SFX.ready?.(); }
      c.cool = cool;
      el.classList.toggle('cooling', cool);
      c.v.style.setProperty('--p', (frac * 100).toFixed(1) + '%');
      c.n.textContent = left > 0.05 ? Math.ceil(left) : '';
    }
  }
  // The souls of the dead come to the hand (js/battle/gather.js): the HUD steps aside, and the essence is counted over the palm
  soulCount(from) {
    const hud = $('#hud'); if (!hud) return; hud.classList.add('gathering'); hud.querySelector('.soul-count')?.remove();
    hud.insertAdjacentHTML('beforeend', `<div class="soul-count"><div class="sc-in"><span class="flame"></span><b>${Math.round(from)}</b><em></em></div></div>`);
    const el = hud.lastElementChild; this._souls = { el, in: el.firstChild, n: el.querySelector('b'), more: el.querySelector('em'), v: null, x: null, y: null };
  }
  soulCountAt(x, y, v, more, on) {
    const S = this._souls; if (!S) return; const h = S.el.offsetHeight || 60, w = (S.el.offsetWidth || 160) / 2;
    const z = this.zoom || 1, X = Math.max(w + 8, Math.min(innerWidth / z - w - 8, x / z)), Y = Math.max(h + 10, (y - innerHeight * 0.075) / z); // over the hand; it follows the body, not every tremble of the fingers
    S.x = S.x == null ? X : S.x + (X - S.x) * 0.3; S.y = S.y == null ? Y : S.y + (Y - S.y) * 0.1; S.el.style.transform = `translate(${S.x.toFixed(1)}px, ${S.y.toFixed(1)}px) translate(-50%, -100%)`;
    if (on !== S.on) { S.on = on; S.el.classList.toggle('on', on); }
    if (S.v !== v) { S.v = v; S.n.textContent = v; S.more.textContent = more > 0 ? '+' + more : ''; }
  }
  soulCountHit(big) { this._souls?.in.animate?.([{ transform: `scale(${big ? 1.32 : 1.17})`, filter: 'brightness(1.7)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: big ? 300 : 190, easing: 'cubic-bezier(.2, .8, .3, 1)' }); }
  soulCountEnd() { this._souls?.el.classList.add('full'); }
  waveText(t) { const el = $('#wave'); if (!el) return; el.textContent = t; el.classList.toggle('long', t.length > 26); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
  wavePips(i, n, boss) { const el = $('#wpips'); if (!el) return; el.innerHTML = Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'done' : k === i ? 'now' : ''} ${boss && k === n - 1 ? 'boss' : ''}">${boss && k === n - 1 ? GLYPH.skull : ''}</i>`).join(''); }
  bossBar(name, title, frac, card = true) { // card: the painted card slides in too (not for a great one met before that made a staged entrance)
    const el = $('#bossbar'); if (!el) return;
    el.classList.remove('hidden');
    if (name) {
      $('#bb-n').textContent = name.toUpperCase(); $('#bb-t').textContent = title;
      const id = Object.keys(BOSSES).find(k => BOSSES[k].name === name);
      const img = $('#bb-img');
      if (id && ART.has('boss_' + id)) { img.src = ART.get('boss_' + id); img.style.display = ''; } else img.style.display = 'none';
      if (id && card) this.bossIntro(id);
      el.classList.remove('fill'); void el.offsetWidth; el.classList.add('fill'); // its health fills up as the fight begins
    }
    $('#bb-b').style.width = $('#bb-lag').style.width = `calc(${Math.max(0, frac) * 100}% - 2px)`; // (what was just lost stays pale for a moment, then drains)
    this.bossMark(frac);
    if (frac <= 0) setTimeout(() => el.classList.add('hidden'), 1500);
  }
  // The skull at half of the bar: here a great one changes (js/battle/phase2.js). Its eyes light up as the moment comes near, and it cracks when
  // it has come. A shade, and the one of the opening, stay as they are, so they have none
  bossMark(frac = 1) {
    const el = $('#bb-m'), B = this.app.battle, e = B?.bossActor; if (!el || !e?.boss) return;
    const broke = !!(e.boss.turn || e.boss.second);
    el.classList.toggle('on', broke || !!B.canTurn(e)); el.classList.toggle('near', !broke && frac < 0.6); el.classList.toggle('broke', broke);
  }
  // A painted card slides in from the side when a great one arrives.
  bossIntro(id) {
    const B = BOSSES[id], hud = $('#hud'); if (!hud) return;
    this.bossMet(id);
    hud.querySelector('.boss-intro')?.remove();
    const card = document.createElement('div');
    card.className = 'boss-intro';
    card.innerHTML = `${ART.has('boss_' + id) ? `<div class="bi-art"><img src="${ART.get('boss_' + id)}" alt=""></div>` : ''}
      <div class="bi-text"><div class="bi-kicker">${this.bossKicker()}</div><div class="bi-name">${esc(B.name)}</div><div class="bi-title">${esc(B.title)}</div><div class="bi-desc">${esc(B.desc)}</div></div>`;
    hud.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));
    setTimeout(() => { card.classList.remove('show'); setTimeout(() => card.remove(), 700); }, 4200);
  }
  // the real one, or the shade of it that walks in Hard jobs and in the Tower (killing that gives back no soul)
  bossKicker() { const g = this.game; return this.app.battle?.mission.decree ? g.decree.steps[g.run.decreeStep]?.kin || 'A GREAT ONE STIRS' : 'THE SHADE OF'; }
  bossMet(id) { const m = this.game.meta; if (!m.bossesSeen.includes(id)) { m.bossesSeen.push(id); this.game.saveMeta(); } }
  // A staged entrance (js/battle/entrance.js): the HUD steps aside, black bars close in, then the name lands with the roar.
  bossStage(id) {
    const hud = $('#hud'); if (!hud) return;
    this.bossMet(id);
    const B = BOSSES[id];
    hud.querySelector('.boss-stage')?.remove();
    hud.insertAdjacentHTML('beforeend', `<div class="boss-stage"><i class="bs-bar top"></i><i class="bs-bar bot"></i>
      <div class="bs-name"><div class="bs-k">${this.bossKicker()}</div><div class="bs-n">${esc(B.name)}</div><div class="bs-t">${esc(B.title)}</div></div><div class="bs-skip">CLICK AGAIN TO SKIP</div></div>`);
    void hud.offsetWidth;
    hud.classList.add('staged');
  }
  bossNamed() { document.querySelector('#hud .boss-stage')?.classList.add('named'); }
  bossStageAsk(on) { document.querySelector('#hud .boss-stage')?.classList.toggle('asked', on); } // (js/battle/harvest.js)
  // what a great one says while it changes, large over the lower bar (js/battle/phase2.js)
  bossStageSay(text, cls = '') { const s = document.querySelector('#hud .boss-stage'); if (!s) return; s.querySelector('.bs-say')?.remove(); const el = document.createElement('div'); el.className = 'bs-say ' + cls; el.textContent = text; s.append(el); }
  bossStageEnd() {
    const hud = $('#hud'), s = hud?.querySelector('.boss-stage'); if (!s) return;
    hud.classList.remove('staged'); s.classList.remove('named', 'asked');
    this.bossMark(); // (it changed behind the black bars: the skull cracks as the bar comes back)
    setTimeout(() => s.remove(), 600);
  }
  // Poster picture: the boss (shadowed if never met) or the mission's most common foe.
  // the picture of a job: what kind of job it is, in the ink of its land (December 30, Yuval; before, a portrait of its commonest foe).
  // Only a great one's own job shows a face: a shade is a crowned stranger
  posterArt(m) {
    if (m.decree && ART.has('boss_' + m.boss)) return `<img src="${ART.get('boss_' + m.boss)}" alt="">`;
    return posterPic(m.boss ? 'shade' : m.type, landInk(landAt(m.place)));
  }
  banner(name, sub) { this.waveText(name.toUpperCase()); }
  hint(html, secs = 5, svg = '') {
    const el = $('#hint'); if (!el) return;
    el.innerHTML = `${svg}<div class="ht">${html}</div>`;
    el.classList.add('show');
    clearTimeout(this.hintT);
    if (secs < 900) this.hintT = setTimeout(() => el.classList.remove('show'), secs * 1000);
    this.hintFor = null;
  }
  // Battle teaching: a few words, the gesture drawn as a ghost over a real enemy, and the spell icon pulsing.
  tutorialHint(id) {
    // one or two words; the hand over the enemy shows the rest
    const H = { watch: 'WATCH', grasp: 'HOLD · THROW', ground: 'SWIPE DOWN', vortex: 'DRAW A CIRCLE', rend: 'HOLD + SHAKE', sever: 'SLASH', leech: 'SWIPE UP', smite: 'ZIGZAG', boil: 'CLICK FAST', puppet: 'SPIRAL', blink: 'DRAW A V' }[id];
    if (!H) return;
    if (id === 'watch') { this.hint(`<b>${H}</b>`, 5, `<div class="hwatch">${GLYPH.might}</div>`); this.hintFor = id; return; }
    // the shape to trace, drawn in gold on the foe itself (js/tutorial/teach.js); nothing slows here
    const T = this.app.teach; if (!T) return;
    T.clear(); T.hintId = id; T.show(id, T.targetFor(id)); T.words(`<b>${H}</b>`);
    this.hintFor = id;
  }
  updateGhost() {} // the trace path follows its foe in Teacher.update
  clearGhost() { this.app.teach?.clearGhost(); document.querySelectorAll('.spell.coach').forEach(e => e.classList.remove('coach')); }
  clearHint() { const el = $('#hint'); if (el) el.classList.remove('show'); this.hintFor = null; this.clearGhost(); document.querySelectorAll('.spell.coach').forEach(s => s.classList.remove('coach')); }
  tutorialDone(id) {
    const meta = this.game.meta, training = !!this.app.training;
    if (SPELLS[id]) this.castN = (this.castN || 0) + 1; // lets a stroke know whether it did anything
    if (!this.app.intro) this.app.teach?.cast(id);
    this.app.trainingCast?.(id);
    // in real fights a gift's tip keeps coming back until it has worked three times (training casts don't count)
    const need = 1; // one real cast and the tip is learned for this profile
    const tc = meta.tipCasts = meta.tipCasts || {};
    if (!training && SPELLS[id] && (tc[id] || 0) < need) { tc[id] = (tc[id] || 0) + 1; this.game.saveMeta(); }
    if (this.hintFor === id) {
      const el = $('#hint'); if (el) el.classList.remove('show');
      if (!training && (!SPELLS[id] || (tc[id] || 0) >= need)) meta.seenTips[id] = true;
      this.game.saveMeta();
      this.hintFor = null;
      this.clearGhost();
    }
  }
  combo(n) {
    const el = $('#combo'); if (!el) return;
    $('#combo-n').textContent = 'x' + n;
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    el.dataset.tier = n >= 12 ? 3 : n >= 8 ? 2 : n >= 5 ? 1 : 0;
    el.style.opacity = 1;
    el.querySelector('.w').textContent = n >= 12 ? 'SLAUGHTER' : n >= 8 ? 'MASSACRE' : n >= 5 ? 'BUTCHERY' : 'CARNAGE';
    clearTimeout(this.comboT);
    this.comboT = setTimeout(() => el.style.opacity = 0, 1800);
  }
  lordSay(kind) {
    const el = $('#lordsay'); if (!el) return;
    const line = Array.isArray(kind) ? pick(kind) : (LORD[kind] ? pick(LORD[kind]) : kind);
    el.textContent = line;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    SFX.lord();
  }
  // a heavy blow: the edges of sight flash dark red and the view jolts
  bigHurt(k = 1) {
    const el = $('#hurt-big'); if (!el) return;
    el.classList.remove('on'); void el.offsetWidth; el.style.setProperty('--k', k.toFixed(2)); el.classList.add('on');
  }
  // something new was just gained: a band of light sweeps across it
  shine(sel) {
    requestAnimationFrame(() => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.classList.remove('shine'); void el.offsetWidth; el.classList.add('shine'); setTimeout(() => el.classList.remove('shine'), 3200); });
  }
  hurtFlash(k) { const el = $('#hurt'); el.style.transition = 'none'; el.style.opacity = k; requestAnimationFrame(() => { el.style.transition = 'opacity 0.6s'; el.style.opacity = 0; }); }
  // too early: how long is left, in words, where the gift was drawn ("3 more seconds"); its icon in the row shakes, so it is clear which one
  onCooldown(id, left) {
    const P = this.app.battle?.pointer, n = Math.max(1, Math.ceil(left));
    const words = `<div class="cdw-n">${n}</div><div class="cdw-t">more second${n > 1 ? 's' : ''}</div>`;
    const sp = $('#sp-' + id); if (sp) { sp.classList.remove('shake'); void sp.offsetWidth; sp.classList.add('shake'); }
    // the first time it ever happens in a fight, the world stops for it, once (nothing recharges in the practice yards)
    const m = this.game.meta, tips = m.seenTips = m.seenTips || {};
    if (!tips.cooldown && !this.game.run?.tutorial) { tips.cooldown = true; this.game.saveMeta(); this.app.freezeT = Math.max(this.app.freezeT || 0, 1.6); return this.cooldownLesson(id, words); }
    document.querySelector('.cdwait')?.remove();
    const el = document.createElement('div'); el.className = 'cdwait'; el.innerHTML = `<div class="cdw">${words}</div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 1300);
    // near an edge the words are pushed in, so they can always be read
    const w = el.offsetWidth / 2 + 12, h = el.offsetHeight / 2 + 12, x = P ? P.x : innerWidth / 2, y = P ? P.y : innerHeight / 2;
    el.style.left = Math.min(innerWidth - w, Math.max(w, x)) + 'px'; el.style.top = Math.min(innerHeight - h, Math.max(h, y)) + 'px';
  }
  // the cooldown lesson: the world stops, the screen flashes red, and the same words stand large in the middle
  cooldownLesson(id, words) {
    SFX.fizzle(); SFX.deny();
    const el = document.createElement('div'); el.className = 'cd-lesson'; el.innerHTML = `<div class="cdw">${words}</div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
    const sp = $('#sp-' + id); if (sp) { sp.classList.remove('cd-red'); void sp.offsetWidth; sp.classList.add('cd-red'); setTimeout(() => sp.classList.remove('cd-red'), 3200); }
  }
  // a way out of the opening, small and in a corner until it is over
  tutBadge(on) {
    const r = this.game.run, want = on && !!r?.tutorial;
    let el = document.getElementById('tut-badge');
    if (!want) { el?.remove(); return; }
    if (el) return;
    el = document.createElement('div'); el.id = 'tut-badge'; document.body.appendChild(el);
    el.innerHTML = '<button class="tb-skip">Skip tutorial ▸▸</button>';
    el.addEventListener('click', () => this.confirmSkipTutorial());
  }
  // after a new gift: practise it now in the safe yard, or not. "Not now" is fine: the Cathedral has a Practice button
  // spell: one gift, or a list of gifts practised together, one yard after another
  askPractice(spell, yes, no, title) {
    document.querySelector('.practice-ask')?.remove();
    const list = Array.isArray(spell) ? spell : [spell];
    const names = list.map(s => TRAINING[s]?.name || SPELLS[s]?.name || 'this gift');
    const said = names.length < 2 ? names[0] : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    const icons = list.map(s => SPELL_ICON[TRAINING[s]?.icon || s]).filter(Boolean).map(ic => `<div class="pa-ic">${ic}</div>`).join('');
    const el = document.createElement('div'); el.className = 'tut-skip-ask practice-ask';
    el.innerHTML = `<div class="tsa frame">${icons ? `<div class="pa-ics">${icons}</div>` : ''}
      <div class="tsa-t">${esc(title || said)}</div>
      <div class="tc-btns"><button class="btn green" data-k="y">▶ Practice</button><button class="btn" data-k="n">Not now</button></div></div>`;
    document.body.appendChild(el);
    SFX.lord?.();
    el.addEventListener('click', (e) => {
      const k = e.target.closest('button')?.dataset.k; if (!k) return;
      el.remove();
      if (k === 'y') yes && yes();
      else no && no();
    });
  }
  // a yard is done: the same gift once more, or on
  askAgain(spell, next, again, on) {
    document.querySelector('.practice-ask')?.remove();
    const name = (s) => TRAINING[s]?.name || SPELLS[s]?.name;
    const el = document.createElement('div'); el.className = 'tut-skip-ask practice-ask';
    el.innerHTML = `<div class="tsa frame"><div class="pa-ics"><div class="pa-ic">${SPELL_ICON[TRAINING[spell]?.icon || spell] || ''}</div></div>
      <div class="tsa-t">${esc(name(spell))}: learned</div>
      <div class="tc-btns"><button class="btn" data-k="a">↻ Practice again</button><button class="btn green" data-k="o">${next ? `Next: ${esc(name(next))}` : 'Done'} ▸</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k) return; el.remove(); (k === 'a' ? again : on)(); });
  }
  // the body fell and Second Chance can bring it back: Yes and what it costs, or No. The first half second takes no click,
  // or one that was meant for a foe would answer
  chanceAsk(cost, done) {
    const el = document.createElement('div'), t0 = performance.now(); el.className = 'tut-skip-ask chance-ask';
    el.innerHTML = `<div class="tsa frame">${signBadge('secondChance')}<div class="tsa-t">Second Chance</div><div class="ca-w">Back at <em>half health</em>?</div>
      <div class="tc-btns"><button class="btn green big" data-k="y">Yes <b>−${cost}</b><span class="flame"></span></button><button class="btn big" data-k="n">No</button></div></div>`;
    document.body.appendChild(el); SFX.lord?.();
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k || performance.now() - t0 < 500) return; el.remove(); done(k === 'y'); });
  }
  confirmSkipTutorial() {
    if (document.querySelector('.tut-skip-ask')) return;
    const el = document.createElement('div'); el.className = 'tut-skip-ask';
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Skip the whole tutorial?</div><div class="tc-btns"><button class="btn green" data-k="n">Keep learning</button><button class="btn" data-k="y">Skip it</button></div></div>`;
    document.body.appendChild(el); this.app.held = true;
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k && e.target !== el) return; el.remove(); this.app.held = false; if (k === 'y') this.app.skipTutorial(); });
  }
  // the practice yard's progress: the gift, one pip per clean cast, and (after a while) a quiet way out
  trainingBar(spell, n, goal, later = false, pos = '') {
    let el = $('#train-bar');
    if (!el) { el = document.createElement('div'); el.id = 'train-bar'; $('#ui').appendChild(el); }
    const pips = Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    el.innerHTML = `<div class="tb-t">${SPELL_ICON[TRAINING[spell]?.icon || spell] || ''}<span>PRACTICE${pos ? ' ' + pos : ''} · ${esc((TRAINING[spell]?.name || SPELLS[spell].name).toUpperCase())}</span></div>
      <div class="tb-p">${pips}</div>${later && !this.game.run?.tutorial ? '<button class="btn tb-later" data-act="trainLater">Skip ▸</button>' : ''}`;
  }
  trainingBarRemove() { $('#train-bar')?.remove(); }
}
