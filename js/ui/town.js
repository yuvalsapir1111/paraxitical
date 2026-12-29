// PARAXITICAL — UI, the town screen: places to click, labels over the 3D buildings, coaching nudges, opening a panel.
// These methods are part of the UI class (js/ui/ui.js joins them in with mixin).
import { RULES } from '../game/data.js';
import { portrait } from './portraits.js';
import { SCENE, townRects, townHover, townFlash } from '../world/scenes.js';
import { SFX } from '../engine/audio.js';
import { ART } from '../art/art.js';
import { CLASSES, SELLERS, GEAR } from '../game/data.js';
import { GLYPH } from './glyphs.js';
import { $, esc, BRAND, DEFAULT_TOWN, SHOP_SIGN, SPOTS_DEBUG, towerArt, fetchPics } from './common.js';

export class UITown {
  // ---------- town ----------
  // The hamlet: one painted place, every building visible, click to enter.
  town() {
    this.clear();
    fetchPics(Object.keys(GEAR));
    const g = this.game, h = g.host, w = g.world;
    this.act('tab', (t) => this.openTab(t));
    this.act('leave', () => this.confirmLeave());
    // the painting and where its places are come from assets/town/*-layout.json (see docs/town-art-spec.md);
    // the words are the game's own. Without a layout file the built-in one for the first painting is used.
    const LAY = ART.townLayout || DEFAULT_TOWN;
    const art = LAY.image || ART.get('hamlet') || 'assets/bg/hamlet.png';
    // short names, the same ones in every sign, button and shop (December 25)
    const TXT = {
      leave: ['The Well', 'Leave this body'], missions: ['Fight', 'Pick a place'], worm: ['Learn', 'New powers for the worm'],
      weaponsmith: [SELLERS.weaponsmith.short, 'Hit harder'], armourer: [SELLERS.armourer.short, 'Live longer'], apothecary: [SELLERS.apothecary.short, 'For one fight'],
      advisors: ['Ask', 'Pay the dead for truths'], ledger: ['Goal', 'What you are here for'],
    };
    // the 3D hamlet (scenes.js buildTown3D): the places are where its buildings fall on screen, back ones first
    const T3 = SCENE.kind === 'town3d' ? townRects() : null;
    const SPOTS = T3 ? ['worm', 'apothecary', 'weaponsmith', 'armourer', 'missions', 'leave'].filter(id => T3[id] && !g.constructor.HIDDEN?.has(id)).map(id => ({ id, ...T3[id], name: TXT[id][0], verb: TXT[id][1] }))
      : Object.entries(LAY.spots).filter(([id]) => TXT[id] && !g.constructor.HIDDEN?.has(id)).map(([id, p]) => ({ id, l: p.rect[0], t: p.rect[1], w: p.rect[2], h: p.rect[3], lx: p.label[0], ly: p.label[1], name: TXT[id][0], verb: TXT[id][1] }));
    const TW = T3?.tower ? { rect: [T3.tower.l, T3.tower.t, T3.tower.w, T3.tower.h], label: [T3.tower.lx, T3.tower.ly], drawn: false } : LAY.tower || DEFAULT_TOWN.tower;
    const crop = (s) => T3 ? '' : `background-image:url('${art}');background-size:${10000 / s.w}% ${10000 / s.h}%;background-position:${s.l / (100 - s.w || 1) * 100}% ${s.t / (100 - s.h || 1) * 100}%`;
    // on a first run the places the worm doesn't need yet stay shut in fog (Game.openNext); the newest one pulses until used
    // the one place to go next, on the first run: a big bouncing arrow
    // a place never opened yet glows with NEW until its first visit (js/ui/stations.js)
    const open = (id) => g.isOpen(id), quiet = g.run.tutorial || g.run.slow, fresh = (id) => !quiet && !this.stationSeen(id), coach = (id) => g.needsCoach(id) || fresh(id);
    const spots = SPOTS.map(s => open(s.id)
      ? `<div class="hspot ${coach(s.id) ? 'coach' : ''}" data-act="tab" data-arg="${s.id}" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;height:${s.h}%;${crop(s)}"></div>
      <div class="hlabel ${coach(s.id) ? 'coach' : ''}" id="hl-${s.id}" data-act="tab" data-arg="${s.id}" style="left:${s.lx}%;top:${s.ly}%"><div class="hn plaque">${s.name}</div>${quiet ? '' : `<div class="hv">${fresh(s.id) ? '<b class="hnew">NEW</b> ' : ''}${s.verb}</div>`}</div>`
      : `<div class="hshut" data-id="${s.id}" style="left:${s.l}%;top:${s.t}%;width:${s.w}%;height:${s.h}%"></div>`).join('');
    // the Tower: its own building, open from year 10, shut for a while after a death inside
    const tWait = g.towerWait(), tOpen = tWait === 0;
    const towerSpot = `<div class="tower-spot ${tOpen ? 'open' : 'shut'}" data-act="towerSpot" data-tip="${tOpen ? 'Climb for big prizes' : `Opens in ${tWait} years`}" style="left:${TW.rect[0]}%;top:${TW.rect[1]}%;width:${TW.rect[2]}%;height:${TW.rect[3]}%">${TW.drawn === false ? '' : towerArt(tOpen)}${tOpen ? '' : `<div class="tw-wait">${GLYPH.lock}<b>${tWait}</b>${GLYPH.hourglass}</div>`}</div>
      <div class="hlabel tower-label" data-act="towerSpot" style="left:${TW.label[0]}%;top:${TW.label[1]}%"><div class="hn plaque">Tower</div></div>`;
    requestAnimationFrame(() => this.fitLabels()); document.fonts?.ready.then(() => this.fitLabels()); setTimeout(() => this.fitLabels(), 1300); // again once the title font has loaded and the painting has settled
    this.act('towerSpot', () => { if (!open('tower')) return; g.touch('tower'); this.placeNudge?.(); if (g.towerWait() > 0) { SFX.fizzle?.(); const el = this.root.querySelector('.tower-spot'); el?.classList.remove('shake'); void el?.offsetWidth; el?.classList.add('shake'); return; }
      const seen = g.meta.seenTips; if (!seen.town_tower) { seen.town_tower = true; g.saveMeta(); return this.teachCards(['tower'], () => this.panelTower()); } // how it works, the first time it is opened
      this.panelTower(); });
    const navBtn = (id, label) => open(id) ? `<button class="${coach(id) ? 'coach' : ''}" data-act="tab" data-arg="${id}">${label}</button>` : '';
    const img = portrait(h, w, g.run.parasite);
    this.root.innerHTML = `<div class="hamlet-wrap ${T3 ? 'h3d-wrap' : ''}"><div class="hamlet ${T3 ? 'h3d' : ''} ${SPOTS_DEBUG ? 'spots-debug' : ''}" style="${T3 ? '' : `background-image:url('${art}');aspect-ratio:${LAY.width || 1672} / ${LAY.height || 941}`}">
        <div class="h-eye"></div><div class="h-fog"></div><div class="h-fog b"></div>
        ${T3 && open('tower') ? towerSpot : ''}
        ${spots}
        ${T3 ? '' : Object.entries(LAY.signs || {}).filter(([id]) => open(id)).map(([id, [x, y]]) => `<div class="shop-sign" style="left:${x}%;top:${y}%"><svg viewBox="0 0 54 54">${SHOP_SIGN[id] || ''}</svg></div>`).join('')}
        ${T3 || !open('tower') ? '' : towerSpot}
      </div></div>
      <div class="screen pass">
      <div class="topbar"><div class="brand">${BRAND}</div><div class="stat-plaques" id="town-plaques"></div></div>
      <div class="place-name">${w.name.toUpperCase()} — ${w.epithet.toUpperCase()}</div>
      ${open("host") ? "" : "<!--"}<div class="host-card frame ${coach("host") ? "coach" : ""}" data-act="tab" data-arg="host" style="pointer-events:auto"><div class="hc-img"><img src="${img}" alt="" style="filter:${this.ageFilter(h)}"></div><div><div class="hc-n">${esc(h.name)} <span class="hc-cls" title="${CLASSES[h.archetype].name}: ${CLASSES[h.archetype].desc}">${GLYPH[CLASSES[h.archetype].icon]}</span></div><div id="hc-age">${this.ageBar(h)}</div></div></div>${open("host") ? "" : "-->"}
      <div class="town-nav" style="pointer-events:auto${quiet && !(g.run.slow && open('achievements')) ? ';display:none' : ''}">
        ${navBtn("host", "☩ Body")}
        ${navBtn("missions", "✠ Fight")}
        ${Object.keys(SELLERS).map(k => navBtn(k, `${SELLERS[k].icon} ${SELLERS[k].short}`)).join('')}
        ${navBtn("advisors", "☉ Advisors")}
        ${navBtn("worm", "〰 Learn")}
        ${tOpen && open('tower') ? `<button data-act="towerSpot">▲ Tower</button>` : ""}
        ${navBtn("ledger", "✠ Goal")}
        ${navBtn("achievements", "★ Achievements")}
      </div>
      ${open('missions') ? '<button class="leave-btn fight-btn" style="pointer-events:auto" data-act="tab" data-arg="missions">Fight</button>' : ''}
    </div>`;
    this.refreshTown();
    if (T3) { // hovering a place lights its building
      // (a place's name over it lights the building too: December 22, a tester clicked the names, not the houses)
      this.root.querySelectorAll('.hspot, .hlabel:not(.tower-label)').forEach(el => { el.addEventListener('mouseenter', () => townHover(el.dataset.arg, true)); el.addEventListener('mouseleave', () => townHover(el.dataset.arg, false)); });
      this.root.querySelectorAll('.tower-spot, .tower-label').forEach(ts => { ts.addEventListener('mouseenter', () => townHover('tower', tOpen)); ts.addEventListener('mouseleave', () => townHover('tower', false)); });
      this.town3dSpots = SPOTS;
    }
    this.placeNudge = () => this.nudge(SPOTS);
    this.placeNudge();
    if (SPOTS_DEBUG) {
      const H = this.root.querySelector('.hamlet'), out = document.createElement('div'); out.className = 'spots-readout'; this.root.appendChild(out);
      for (const sp of [...SPOTS, { id: 'tower', l: TW.rect[0], t: TW.rect[1], w: TW.rect[2], h: TW.rect[3], lx: TW.label[0], ly: TW.label[1] }]) {
        H.insertAdjacentHTML('beforeend', `<div class="spot-box" style="left:${sp.l}%;top:${sp.t}%;width:${sp.w}%;height:${sp.h}%"><b>${sp.id}</b></div><div class="spot-dot" style="left:${sp.lx}%;top:${sp.ly}%"></div>`);
      }
      H.addEventListener('mousemove', (e) => { const r = H.getBoundingClientRect(); out.textContent = `x ${((e.clientX - r.left) / r.width * 100).toFixed(1)}%  y ${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`; });
    }
  }
  // The first run: one bouncing arrow over the place that has just opened, then over the way to the next fight. No words: the
  // place is lit, named and pointed at. Moved (not rebuilt) when a panel closes.
  nudge(SPOTS) {
    const g = this.game, H = this.root.querySelector('.hamlet');
    if (!H) return;
    H.querySelectorAll('.nudge-arrow').forEach(e => e.remove());
    const fight = this.root.querySelector('.fight-btn'); fight?.classList.remove('lit');
    if (!g.run.tutorial && !g.run.slow) return;
    const f = g.run.fresh, host = this.root.querySelector('.host-card'); host?.classList.toggle('coach', f === 'host');
    const id = g.run.tutorial ? (g.isOpen('worm') ? 'worm' : 'weaponsmith') : f && !['board', 'host', 'ledger'].includes(f) ? f : 'missions';
    if (id === 'tower') return void this.root.querySelector('.tower-spot')?.insertAdjacentHTML('beforeend', '<div class="nudge-arrow" style="left:50%;top:20%"></div>');
    const s = SPOTS.find(x => x.id === id); if (!s) return;
    if (id === 'missions') fight?.classList.add('lit');
    H.insertAdjacentHTML('beforeend', `<div class="nudge-arrow" style="left:${s.lx}%;top:${s.ly}%"></div>`);
  }
  // XP to spend: the Cathedral flashes gold, with its name and its button, until nothing there can be bought
  // (refreshTown calls this twice a second, so it stops by itself after the last purchase)
  flashCathedral() {
    const what = this.game.xpReady(), lab = document.getElementById('hl-worm');
    townFlash('worm', !!what);
    this.root.querySelectorAll('[data-act=tab][data-arg=worm]').forEach(e => e.classList.toggle('xpready', !!what));
    if (!lab || (lab.dataset.xp || '') === (what || '')) return;
    lab.dataset.xp = what || ''; lab.querySelector('.hxp')?.remove();
    if (what) lab.querySelector('.hn').insertAdjacentHTML('beforebegin', `<div class="hxp">${what === 'gift' ? 'New gift ready' : 'Upgrade ready'}</div>`);
    this.fitLabels();
  }
  refreshTown() {
    const el = $('#town-plaques');
    if (!el) return;
    const g = this.game, h = g.host, r = g.run, count = g.isOpen('ledger') /* the years wait until the Lord has told of them, the favour until the first win after that */, goal = g.bossGoal(), wait = goal.jobs > 0 && goal.frac >= 1; // enough favour, but the next great one still hides
    el.innerHTML = `<div class="sp plaque ${r.le < g.constructor.THIN_PURSE ? 'low' : ''}" title="Life essence is your money and your life. At 0 you die."><span class="flame"></span><b>${Math.round(r.le)}</b><span style="color:var(--bone2)">your life</span></div>
      ${!count ? '' : `<div class="sp plaque" title="Years left in the run. Every job spends years (easy few, hard many) and your body ages with them. At 0 the Lord fades to nothing, and the run is over: kill the 3 great ones first.">${GLYPH.hourglass}<b>${Math.max(0, RULES.runYears - Math.floor(r.year))}</b><span style="color:var(--bone2)">years left</span>${this.goalPips()}</div>`}
      ${count && g.countsFavour() ? `<div class="sp plaque gp" title="${wait ? `The next great one hides. Win ${goal.jobs} more ${goal.jobs > 1 ? 'jobs' : 'job'} to find it` : goal.full ? `The Lord's favour is full: jobs pay no more of it. Kill ${goal.step.name} to earn more` : 'Favour toward the next great one (your goal)'}" data-act="tab" data-arg="ledger">${GLYPH.favour}${wait ? `<b>${goal.jobs}</b><span style="color:var(--bone2)">more ${goal.jobs > 1 ? 'jobs' : 'job'}</span>` : goal.full ? '<b>Full</b>' : `<b>${Math.round(goal.have)}</b><span style="color:var(--bone2)">/ ${goal.need}</span>`}${GLYPH.boss}</div>` : ''}`;
    const a = $('#hc-age'); if (a) a.innerHTML = this.ageBar(h);
    this.flashCathedral();
    this.plagueSign();
  }
  // while the body has the plague, the sign over the potions says the cure is there; once it is cured the usual words are back
  plagueSign() {
    const hv = document.querySelector('#hl-apothecary .hv'), sick = !!this.game.host?.traits.includes('plague');
    if (!hv || hv.classList.contains('cure') === sick) return;
    hv.classList.toggle('cure', sick);
    if (sick) hv.dataset.usual = hv.innerHTML;
    hv.innerHTML = sick ? 'Cure your plague' : hv.dataset.usual;
    this.fitLabels();
  }

  // the 3D hamlet after a resize: its buildings moved on screen, so move the places and labels with them
  relayoutTown3D() {
    if (!this.root.querySelector('.hamlet.h3d')) return;
    const T = townRects(), pct = (v) => v.toFixed(2) + '%';
    const sig = Object.values(T).map(r => `${r.l.toFixed(1)},${r.t.toFixed(1)},${r.lx.toFixed(1)},${r.ly.toFixed(1)}`).join('|');
    if (sig === this._townSig && this.root.querySelector('.hamlet.h3d')?.dataset.laid) return; // nothing moved
    this._townSig = sig; const H = this.root.querySelector('.hamlet.h3d'); if (H) H.dataset.laid = '1';
    for (const [id, r] of Object.entries(T)) {
      const box = id === 'tower' ? this.root.querySelector('.tower-spot') : this.root.querySelector(`.hspot[data-arg="${id}"], .hshut[data-id="${id}"]`);
      const lab = id === 'tower' ? this.root.querySelector('.tower-label') : document.getElementById('hl-' + id);
      if (box) Object.assign(box.style, { left: pct(r.l), top: pct(r.t), width: pct(r.w), height: pct(r.h) });
      if (lab) Object.assign(lab.style, { left: pct(r.lx), top: pct(r.ly) });
      const s = this.town3dSpots?.find(x => x.id === id); if (s) Object.assign(s, r);
    }
    this.placeNudge?.();
    this.fitLabels?.();
  }
  // town labels sit on the painting, whose edges are cropped on narrow screens: slide any label back inside
  fitLabels() {
    // measured from layout (offsetLeft/offsetWidth), never from the screen box: while the town zooms in, the screen box is
    // scaled, and every label looked off-screen and was pushed toward the middle (December 18 playtest)
    const m = 10;
    document.querySelectorAll('.hlabel').forEach(el => {
      const W = el.offsetParent?.clientWidth || innerWidth, w = el.offsetWidth;
      const left = el.offsetLeft - w / 2; let dx = 0; // the label is centred on its anchor
      if (left < m) dx = m - left; else if (left + w > W - m) dx = W - m - (left + w);
      el.style.setProperty('--dx', dx.toFixed(1) + 'px');
      el._box = { el, x: left + dx, w, y: el.offsetTop - el.offsetHeight, h: el.offsetHeight }; // it hangs above its anchor
    });
    // two names over each other (the Weaponsmith and the Armourer stand side by side): the higher one moves up, clear of the lower
    const boxes = [...document.querySelectorAll('.hlabel')].map(el => el._box).filter(b => b.w).sort((a, b) => b.y - a.y), gap = 4;
    boxes.forEach((b, i) => {
      const y0 = b.y;
      for (const o of boxes.slice(0, i)) if (b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h && b.y + b.h + gap > o.y) b.y = o.y - gap - b.h;
      b.el.style.setProperty('--dy', (b.y - y0).toFixed(1) + 'px');
    });
  }
  openTab(t) {
    const g = this.game, r = g.run;
    if (!g.isOpen(t)) return;
    document.querySelectorAll(`[data-arg="${t}"].coach, #hl-${t}.coach`).forEach(e => e.classList.remove('coach'));
    document.querySelector(`#hl-${t} .hnew`)?.remove();
    if (!SELLERS[t] && !r.tutorial) g.touch(t === 'missions' ? 'board' : t); // (the opening's Cathedral goes on calling until a power is bought)
    if (t === 'missions' && r.slow && !r.open.includes('board')) return this.app.quickFight(); // no board yet: straight into a fight
    if (this.stationIntro(t, () => this.openTab(t))) return; // the first visit
    if (SELLERS[t] && !g.meta.skipLessons && !g.meta.seenTips.gearTale) { g.meta.seenTips.gearTale = true; g.saveMeta(); return this.gearTale(() => this.openTab(t)); } // before the first shop of all: gear dies with its body
    if (t === 'missions') this.panelMissions();
    else if (SELLERS[t]) this.panelMarket(t);
    else if (t === 'advisors') this.panelAdvisors();
    else if (t === 'host') this.panelHost();
    else if (t === 'worm') this.panelWorm();
    else if (t === 'ledger') this.panelLedger();
    else if (t === 'achievements') this.panelAchievements();
    else if (t === 'leave') this.confirmLeave();
  }
  panel(html, wide = true) {
    this.act('closeOver', () => { this.over.innerHTML = ''; if (this.game.run?.tutorial && this.app.state === 'town') this.app.openingNext(); else this.placeNudge?.(); }); // (in the opening the next step may be due)
    this.over.innerHTML = `<div class="panel-wrap" data-close="1"><div class="panel frame" ${wide ? '' : 'style="width:760px"'}><button class="btn close" data-act="closeOver">✕</button>${html}</div></div>`;
    this.over.firstChild.addEventListener('mousedown', (e) => {
      if (!e.target.dataset.close) return;
      // the FIGHT button shines through behind an open panel: a click on it means FIGHT, and must not close the map (December 25)
      if (document.elementsFromPoint(e.clientX, e.clientY).some(n => n.classList?.contains('fight-btn'))) { if (!this.over.querySelector('.jmap, .stage')) { this.actions.closeOver(); this.openTab('missions'); } return; }
      this.actions.closeOver();
    });
  }
  get panelOpen() { return this.over.innerHTML !== ''; }
}
