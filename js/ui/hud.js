// PARAXITICAL — UI, the battle HUD: health, waves, boss bar, banners, combo, fight-time tutorial hints and practice prompts.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { Game } from "../game/game.js";
import { RULES, SPELLS, SPELL_ORDER, LORD, BOSSES } from '../game/data.js';
import { SPELL_ICON, eyeSVG, posterPic } from './icons.js';
import { portrait } from './portraits.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { ENEMIES, TRAINING } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { $, esc, TAP, pick } from './common.js';

export class UIHud {
  // ---------- battle HUD ----------
  battleHUD(battle) {
    this.clear();
    const g = this.game;
    const img = portrait(g.host, g.world, g.run.parasite);
    const spells = SPELL_ORDER.filter(s => g.run.spells[s] || g.devAllSpells).map(s => `<div class="spell" id="sp-${s}"><div class="dia">${SPELL_ICON[s]}<div class="cdv"></div></div><div class="cdn"></div><div class="sl">${SPELLS[s].name}</div></div>`).join('');
    const stake = battle.stake;
    this.root.innerHTML = `<div class="screen pass" id="hud">
      <div class="hud-host"><div class="hud-portrait"><img src="${img}" style="filter:${this.ageFilter(g.host)}"></div>
        <div class="bars">
          <div class="bar-row"><span class="hv">${GLYPH.vigor}</span><span id="h-hp">0 / 0</span></div><div class="bar hp"><i class="lag" id="h-lag"></i><i id="h-hpb"></i></div>${this.ageBar(g.host)}</div></div>
      <div class="hud-center"><div id="wpips" class="wpips"></div><div class="hud-year" title="Every job spends years. At 0 the Lord ends the run.">${GLYPH.hourglass}${Math.max(0, RULES.runYears - Math.floor(g.run.year))} YEARS LEFT<small>to kill the 3 great ones</small></div><div class="hud-le"><span class="flame"></span><b id="h-le">0</b></div></div>
      <div class="hud-sat"><div class="eye-icon">${eyeSVG(1)}</div><div class="sat-wrap"><div class="sat-label"><span>FAVOUR</span><small id="h-satn"></small></div><div class="segbar" id="h-seg">${'<i></i>'.repeat(12)}</div></div></div>
      <div class="boss-bar hidden" id="bossbar"><img class="bb-img" id="bb-img" alt=""><div class="bn" id="bb-n"></div><div class="bt" id="bb-t"></div><div class="bar"><i id="bb-b" style="width:100%"></i></div></div>
      <div class="wave-text" id="wave"></div>
      <div class="lord-say" id="lordsay"></div>
      <div class="combo" id="combo"><div class="n" id="combo-n">3</div><div class="w">CARNAGE</div></div>
      <div class="hint frame" id="hint"></div>
      <div class="spellbar">${spells}</div>
      <div class="hud-brand">PARAXITICAL</div>
      <div class="hud-wager">${esc(battle.mission.title)}<br><span id="h-contract">${battle.contract ? this.contractLine(battle.contract) : 'No contract'}</span></div>
    </div>`;
    this.hudEl = { hp: $('#h-hp'), hpb: $('#h-hpb'), lag: $('#h-lag'), le: $('#h-le'), seg: $('#h-seg'), satn: $('#h-satn') };
    this.hudSpells = SPELL_ORDER.map(s => [s, document.getElementById('sp-' + s)]).filter(x => x[1]);
    this._cdEls = null;
  }

  contractLine(c) {
    const met = c.elite ? c.eliteDead : c.got >= c.n;
    return `<span class="hc-c ${met ? 'met' : ''}">${GLYPH.stake} ${esc(c.text)} ${c.elite ? (met ? '✓' : '') : `<b>${c.got} / ${c.n}</b>`} · <span class="flame"></span>${c.stake}</span>`;
  }
  contractHUD(c) { const el = $('#h-contract'); if (el) el.innerHTML = this.contractLine(c); }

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
    const d = g.decree, step = d.steps[Math.min(g.run.decreeStep, d.steps.length - 1)];
    const frac = Math.min(1, g.run.sat / step.sat);
    if (this._lastFrac !== frac) {
      this._lastFrac = frac;
      const segs = H.seg.children, n = segs.length;
      for (let i = 0; i < n; i++) { const k = frac * n - i; segs[i].className = k >= 1 ? 'on' : k > 0 ? 'part' : ''; if (k > 0 && k < 1) segs[i].style.setProperty('--p', (k * 100) + '%'); }
      H.satn.textContent = `${Math.round(g.run.sat)} / ${step.sat}`;
    }
    // each icon carries its own recharge dial; Grasp's dial drains while you hold
    if (!this._cdEls) this._cdEls = new Map();
    for (const [s, el] of this.hudSpells) {
      let c = this._cdEls.get(el);
      if (!c) { c = { v: el.querySelector('.cdv'), n: el.querySelector('.cdn'), last: '' }; this._cdEls.set(el, c); }
      const key = s === 'hurl' ? 'grasp' : s;
      let frac = b.cdFrac(key), left = b.cds[key] || 0, held = false, ready;
      if (s === 'grasp' && b.grab) { held = true; frac = Math.min(1, b.grab.t / b.holdMax()); left = 0; ready = true; }
      else if (s === 'hurl' || s === 'rend') ready = !!b.grab && (s === 'hurl' || frac <= 0);
      else ready = frac <= 0;
      const sig = `${ready}|${held}|${Math.round(frac * 60)}|${left > 0 ? Math.ceil(left) : ''}`;
      if (sig === c.last) continue;
      c.last = sig;
      el.classList.toggle('ready', ready);
      el.classList.toggle('low', !ready);
      el.classList.toggle('held', held);
      const cool = frac > 0 && !held;
      if (c.cool && !cool && s !== 'rend') { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); if (!b.result) SFX.ready?.(); }
      c.cool = cool;
      el.classList.toggle('cooling', cool);
      c.v.style.setProperty('--p', (frac * 100).toFixed(1) + '%');
      c.n.textContent = left > 0.05 && s !== 'rend' ? Math.ceil(left) : '';
    }
  }
  waveText(t) { const el = $('#wave'); if (!el) return; el.textContent = t; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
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
    $('#bb-b').style.width = `calc(${Math.max(0, frac) * 100}% - 2px)`;
    if (frac <= 0) setTimeout(() => el.classList.add('hidden'), 1500);
  }
  // A painted card slides in from the side when a great one arrives.
  bossIntro(id) {
    const B = BOSSES[id], hud = $('#hud'); if (!hud) return;
    this.bossMet(id);
    hud.querySelector('.boss-intro')?.remove();
    const card = document.createElement('div');
    card.className = 'boss-intro';
    card.innerHTML = `${ART.has('boss_' + id) ? `<div class="bi-art"><img src="${ART.get('boss_' + id)}" alt=""></div>` : ''}
      <div class="bi-text"><div class="bi-kicker">A GREAT ONE STIRS</div><div class="bi-name">${esc(B.name)}</div><div class="bi-title">${esc(B.title)}</div><div class="bi-desc">${esc(B.desc)}</div></div>`;
    hud.appendChild(card);
    requestAnimationFrame(() => card.classList.add('show'));
    setTimeout(() => { card.classList.remove('show'); setTimeout(() => card.remove(), 700); }, 4200);
  }
  bossMet(id) { const m = this.game.meta; if (!m.bossesSeen.includes(id)) { m.bossesSeen.push(id); this.game.saveMeta(); } }
  // A staged entrance (js/battle/entrance.js): the HUD steps aside, black bars close in, then the name lands with the roar.
  bossStage(id) {
    const hud = $('#hud'); if (!hud) return;
    this.bossMet(id);
    const B = BOSSES[id];
    hud.querySelector('.boss-stage')?.remove();
    hud.insertAdjacentHTML('beforeend', `<div class="boss-stage"><i class="bs-bar top"></i><i class="bs-bar bot"></i>
      <div class="bs-name"><div class="bs-k">A GREAT ONE STIRS</div><div class="bs-n">${esc(B.name)}</div><div class="bs-t">${esc(B.title)}</div></div></div>`);
    void hud.offsetWidth;
    hud.classList.add('staged');
  }
  bossNamed() { document.querySelector('#hud .boss-stage')?.classList.add('named'); }
  bossStageEnd() {
    const hud = $('#hud'), s = hud?.querySelector('.boss-stage'); if (!s) return;
    hud.classList.remove('staged'); s.classList.remove('named');
    setTimeout(() => s.remove(), 600);
  }
  // Poster picture: the boss (shadowed if never met) or the mission's most common foe.
  posterArt(m) {
    if (m.boss && ART.has('boss_' + m.boss)) {
      const known = m.decree || this.game.meta.bossesSeen.includes(m.boss);
      return `<img src="${ART.get('boss_' + m.boss)}" class="${known ? '' : 'unknown'}" alt="">`;
    }
    const count = {};
    for (const t of (m.waves || []).flat()) count[t] = (count[t] || 0) + 1;
    const main = Object.keys(count).sort((a, b) => count[b] - count[a])[0];
    if (main && ART.has('enemy_' + main)) return `<img src="${ART.get('enemy_' + main)}" alt="">`;
    return posterPic(m.type, !!m.boss);
  }
  bestiaryHTML() {
    const seen = this.game.meta.bossesSeen;
    const foes = Object.keys(ENEMIES).map(k => { const E = ENEMIES[k]; return `<div class="beast">${ART.has('enemy_' + k) ? `<img src="${ART.get('enemy_' + k)}" alt="">` : ''}<div class="bn">${E.name}</div><div class="bd">${E.lore ? E.lore + ' ' : ''}${E.weight === 'heavy' ? (this.game.run?.spells?.ground ? 'Heavy: ground it before you lift it.' : 'Heavy: too big to lift.') : E.ranged ? 'Shoots from afar.' : 'Light: lift and throw.'} ${E.hp} health.</div></div>`; }).join('');
    const bosses = Object.keys(BOSSES).map(k => { const B = BOSSES[k], s = seen.includes(k); return `<div class="beast boss">${ART.has('boss_' + k) ? `<img src="${ART.get('boss_' + k)}" class="${s ? '' : 'unknown'}" alt="">` : ''}<div class="bn">${s ? B.name : 'Unknown Great One'}</div><div class="bd">${s ? esc(B.desc) : 'Not yet met.'}</div></div>`; }).join('');
    return `<div class="section-h">Bestiary</div><div class="bestiary">${foes}</div><div class="bestiary bosses">${bosses}</div>`;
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
    const H = { watch: 'WATCH', grasp: 'HOLD', hurl: 'HOLD, FLICK, LET GO', ground: 'SWIPE DOWN', vortex: 'DRAW A CIRCLE', rend: 'HOLD + SHAKE', sever: 'SLASH', leech: 'SWIPE UP', smite: 'ZIGZAG', boil: 'CLICK ×5', puppet: 'SPIRAL' }[id];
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
    if (this.hintFor === id || (id === 'hurl' && this.hintFor === 'grasp' && !this.game.run.spells.hurl)) {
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
  // too early: a draining clock under the cursor and a shaking icon say "wait" without words
  onCooldown(id, left) {
    const b = this.app.battle, P = b?.pointer, frac = b ? b.cdFrac(id) : 0;
    const el = document.createElement('div'); el.className = 'cdclock';
    el.style.left = (P ? P.x : innerWidth / 2) + 'px'; el.style.top = (P ? P.y : innerHeight / 2) + 'px';
    el.style.setProperty('--f', frac); el.style.setProperty('--t', left + 's');
    el.innerHTML = `<div class="cdi">${SPELL_ICON[id] || ''}</div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 900);
    const sp = $('#sp-' + id); if (sp) { sp.classList.remove('shake'); void sp.offsetWidth; sp.classList.add('shake'); }
    this.app.trainingFizzle?.(id);
  }
  // the cooldown lesson: the world stops, the screen flashes red, the gift's icon burns: ON COOLDOWN
  cooldownLesson(id) {
    SFX.fizzle(); SFX.deny();
    const el = document.createElement('div'); el.className = 'cd-lesson';
    el.innerHTML = `<div class="cdl-ic">${SPELL_ICON[id] || ''}</div><div class="cdl-t">ON COOLDOWN</div>`;
    document.body.appendChild(el); setTimeout(() => el.remove(), 1700);
    const sp = $('#sp-' + id); if (sp) { sp.classList.remove('cd-red'); void sp.offsetWidth; sp.classList.add('cd-red'); setTimeout(() => sp.classList.remove('cd-red'), 3200); }
  }
  // the tutorial badge: in a corner for the whole tutorial run, one pip per mission, and a way out
  tutBadge(on) {
    const r = this.game.run, want = on && !!r?.tutorial;
    let el = document.getElementById('tut-badge');
    if (!want) { el?.remove(); return; }
    const N = Game.TUT_END, key = String(r.missionsDone);
    if (el && el.dataset.k === key) return;
    if (!el) {
      el = document.createElement('div'); el.id = 'tut-badge'; document.body.appendChild(el);
      el.addEventListener('click', (e) => { if (e.target.closest('.tb-skip')) this.confirmSkipTutorial(); });
    }
    el.dataset.k = key;
    el.innerHTML = `<b>TUTORIAL</b><span class="tbp">${Array.from({ length: N }, (_, i) => `<i class="${i < r.missionsDone ? 'on' : ''}"></i>`).join('')}</span><button class="tb-skip">Skip ▸</button>`;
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
      <div class="tsa-t">${esc(title || `Practise ${said}?`)}</div>${list.length > 1 ? `<div class="pa-s">One after another. Skip any time.</div>` : ''}
      <div class="pa-s">A safe yard: nothing can hurt you, and no years pass.</div>
      <div class="tc-btns"><button class="btn green" data-k="y">▶ Practise</button><button class="btn" data-k="n">Not now</button></div></div>`;
    document.body.appendChild(el);
    SFX.lord?.();
    el.addEventListener('click', (e) => {
      const k = e.target.closest('button')?.dataset.k; if (!k) return;
      el.remove();
      if (k === 'y') yes && yes();
      else { this.toast('Practise it any time in the Cathedral', 3000); no && no(); }
    });
  }
  confirmSkipTutorial() {
    if (document.querySelector('.tut-skip-ask')) return;
    const el = document.createElement('div'); el.className = 'tut-skip-ask';
    el.innerHTML = `<div class="tsa frame"><div class="tsa-t">Skip the tutorial?</div><div class="tc-btns"><button class="btn green" data-k="y">Skip</button><button class="btn" data-k="n">Keep learning</button></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.k; if (!k && e.target !== el) return; el.remove(); if (k === 'y') this.app.skipTutorial(); });
  }
  // the tutorial is over: a full-screen beat, then the run simply goes on
  tutorialComplete(done) {
    SFX.lord();
    this.over.innerHTML = `<div class="lord your-turn tut-done" data-act="tdNext"><div class="yt-k">Tutorial</div><div class="yt-t">COMPLETE</div><div class="yt-s">Everything is open. Your run goes on.</div><div class="lord-hint">${TAP}</div></div>`;
    this.act('tdNext', () => { this.over.innerHTML = ''; done && done(); });
  }
  // the practice yard's progress: the gift, one pip per clean cast, and (after a while) a quiet way out
  trainingBar(spell, n, goal, later = false, pos = '') {
    let el = $('#train-bar');
    if (!el) { el = document.createElement('div'); el.id = 'train-bar'; $('#ui').appendChild(el); }
    const pips = Array.from({ length: goal }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    el.innerHTML = `<div class="tb-t">${SPELL_ICON[TRAINING[spell]?.icon || spell] || ''}<span>PRACTICE${pos ? ' ' + pos : ''} · ${esc((TRAINING[spell]?.name || SPELLS[spell].name).toUpperCase())}</span></div>
      <div class="tb-p">${pips}</div>${later ? '<button class="btn tb-later" data-act="trainLater">Skip ▸</button>' : ''}`;
  }
  trainingBarRemove() { $('#train-bar')?.remove(); }
}
