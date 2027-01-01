// PARAXITICAL — the UI: every screen and the battle HUD, drawn as HTML over the WebGL canvas.
// The UI class is split by feature. This file holds its core (layout and scaling, buttons, toasts, the title, full
// screen, Settings, How to Play, the top plaques); setup, lessons, tower, chart, town, panels, hud, trail and
// results add the rest.
import { TUNE, RULES, SPELLS, SPELL_ORDER } from '../game/data.js';
import { stageTag, stageRoad } from './stage.js';
import { SPELL_ICON } from './icons.js';
import { SFX, AUDIO, setVolume } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { GFX } from '../engine/gfx.js';
import { statsOn, setStats } from '../engine/stats.js';
import { $, SHOP_SIGN } from './common.js';
import { UISetup } from './setup.js';
import { UILessons } from './lessons.js';
import { UITower } from './tower.js';
import { UIChart } from './chart.js';
import { UITombs } from './tombs.js';
import { UIGates } from './gates.js';
import { UIBodyRoom } from './bodyroom.js';
import { UITown } from './town.js';
import { UIPanels } from './panels.js';
import { UIHud } from './hud.js';
import { UITrail } from './trail.js';
import { UIResults } from './results.js';
import { UIStations } from './stations.js';
import { UIAchievements } from './achievements.js';
import { UIGallery } from './gallery.js';
import { UIVictory } from './victory.js';
import { UIWorldMap } from './worldmap.js';
import { UIStory } from './story.js';
import { UIPause } from './pause.js';
import { mixin } from '../engine/mixin.js';

export class UI {
  constructor(app) {
    this.app = app;
    this.root = $('#ui');
    this.over = $('#overlay');
    this.actions = {};
    this.trailCanvas = $('#trail');
    this.tctx = this.trailCanvas.getContext('2d');
    this.trails = [];
    this.resizeTrail();
    window.addEventListener('resize', () => { this.resizeTrail(); this.relayoutTown3D(); this.fitLabels(); });
    this.initFullscreen();
    // one shared hover tip for anything with data-tip, kept inside the screen
    const tip = document.createElement('div'); tip.id = 'tipbox'; document.body.appendChild(tip); let tipEl = null;
    setInterval(() => { if (tipEl && !tipEl.isConnected) { tipEl = null; tip.classList.remove('on'); } }, 250); // the screen changed under the tip
    const placeTip = (el) => {
      tipEl = el; const s = el?.dataset.tip; if (!s) { tip.classList.remove('on'); return; }
      tip.textContent = s; tip.classList.add('on');
      const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, m = 8;
      let x = r.left + r.width / 2 - w / 2, y = r.top - h - 8;
      if (y < m) y = r.bottom + 8; // no room above: show below
      x = Math.max(m, Math.min(innerWidth - w - m, x)); y = Math.max(m, Math.min(innerHeight - h - m, y));
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
    };
    document.addEventListener('mouseover', (e) => placeTip(e.target.closest?.('[data-tip]')));
    document.addEventListener('pointerdown', () => tip.classList.remove('on'));
    // every screen is laid out at 1600x900 and scaled to the window, so nothing is cropped on any size or rotation
    this.fit();
    window.addEventListener('resize', () => this.fit());
    window.addEventListener('orientationchange', () => setTimeout(() => this.fit(), 200));
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const fn = this.actions[el.dataset.act];
      if (fn) { SFX.ui(); this.clickT = performance.now(); fn(el.dataset.arg, el, e); }
    });
    // a soft tick when the cursor finds something clickable. Keyed by what the thing is (action + arg), not the element:
    // a panel that redraws under a still cursor makes new elements, and that must not tick again
    let lastHover = null;
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest?.('[data-act]:not(:disabled), .btn:not(:disabled)');
      const key = el ? (el.dataset.act || '') + '|' + (el.dataset.arg || '') + '|' + (el.dataset.act ? '' : el.textContent) : null;
      const t = performance.now();
      if (key && key !== lastHover && t - (this.hoverT || 0) > 60 && t - (this.clickT || 0) > 250) { this.hoverT = t; SFX.hover(); }
      lastHover = key;
    });
  }
  fit() {
    // portrait screens have height to spare, so they get a narrower layout and bigger text
    const dw = innerHeight > innerWidth ? 1250 : 1600;
    const z = Math.max(0.3, Math.min(innerWidth / dw, innerHeight / 900, 1.6));
    document.documentElement.style.setProperty('--z', z.toFixed(4));
    this.zoom = z;
    document.body.classList.toggle("portrait", dw < 1600);
  }
  get game() { return this.app.game; }
  act(name, fn) { this.actions[name] = fn; return name; }
  clear() { this.app?.unpause(); this.root.innerHTML = ''; this.over.innerHTML = ''; this.hudEl = null; this.clearGhost(); this.hintFor = null; $('#labels').innerHTML = ''; this.veil(); this.settleResults = null; }
  // every screen change dips through black like a candle guttering
  veil() { const v = $('#veil'); if (!v) return; v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); this.root.classList.remove('enter'); void this.root.offsetWidth; this.root.classList.add('enter'); }
  // a themed wait between scenes: the turning sigil and one line
  loading(on, text = 'Gathering the enemy') {
    let el = document.getElementById('loadveil');
    if (!el) { el = document.createElement('div'); el.id = 'loadveil'; el.innerHTML = '<div class="boot-sig"><i></i><i></i><div class="boot-eye"></div></div><div class="lv-t"></div>'; document.body.appendChild(el); }
    el.querySelector('.lv-t').textContent = text;
    el.classList.toggle('on', !!on);
  }
  toast(t, ms = 1800) { const el = $('#toast'); el.textContent = t; el.style.opacity = 1; clearTimeout(this.toastT); this.toastT = setTimeout(() => el.style.opacity = 0, ms); }

  // ---------- title ----------
  title() {
    this.clear();
    const g = this.game;
    const cont = g.hasSavedRun(), body = cont && g.savedHost();
    this.act('continue', () => this.app.continueRun());
    this.act('new', () => this.runSetup());
    this.act('how', () => this.howToPlay());
    this.act('settings', () => this.settings());
    // asks once more before it erases
    this.act('forget', (_, el) => {
      if (!el.dataset.sure) {
        el.dataset.sure = 1; el.textContent = 'Sure? Press again'; el.classList.add('sure');
        setTimeout(() => { if (el.isConnected) { delete el.dataset.sure; el.textContent = 'Reset Memory'; el.classList.remove('sure'); } }, 3500);
        return;
      }
      g.forget(); location.reload();
    });
    this.root.innerHTML = `
      <div class="title-screen ts2">
        <div class="ts-col">
          <h1 class="logo"><img src="assets/ui/logo.webp" width="1200" height="566" alt="PARAXITICAL"></h1>
          <div class="logo-sub">a parasite's gamble</div>
          <div class="orn" style="width:100%"><span class="diamond"></span></div>
          <div class="title-menu">
            ${cont ? `<button class="btn big green" data-act="continue">▶ Continue${body?.age ? `<small>${stageTag(body.age)}Age ${body.age}</small>` : ''}</button>` : ''}
            <button class="btn big ${cont ? '' : 'green nudge'}" data-act="new">${cont ? '' : '▶ '}New Game</button>
            <button class="btn" data-act="how">How to Play</button>
            <button class="btn" data-act="settings">Settings</button>
            <button class="btn forget" data-act="forget">Reset Memory</button>
          </div>
          <label class="ts-vol iron-set"><span>Volume</span>${this.dial('t-vol', 'volume')}</label>
          <div class="title-foot">Runs ${g.meta.runs} · Decrees ${g.meta.wins}</div>
        </div>
        ${this.app.dev ? `<label class="ts-dev"><span>Dev Mode</span><input type="checkbox" id="t-dev" ${this.app.dev.on ? 'checked' : ''}><i></i></label>` : ''}
      </div>`;
    this.bindDials(this.root);
    $('#t-dev')?.addEventListener('change', (e) => { SFX.click?.(); this.app.dev.set(e.target.checked); e.target.blur(); });
  }

  // ---------- full screen: a corner button on every screen, the F key, and a line in Settings ----------
  fsSupported() { const d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); }
  isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  toggleFullscreen() {
    const d = document.documentElement;
    try {
      const done = () => setTimeout(() => this.fsSync?.(), 50);
      if (this.isFullscreen()) { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); p?.then ? p.then(done, done) : done(); }
      else { const p = (d.requestFullscreen || d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); p?.then ? p.then(done, () => { done(); this.toast('Full screen is not allowed here', 2500); }) : done(); }
    } catch (e) { this.toast('Full screen is not allowed here', 2500); }
  }
  initFullscreen() {
    if (!this.fsSupported()) return;
    const ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
    const OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg>';
    const b = document.createElement('button'); b.id = 'fs-btn'; b.type = 'button';
    const sync = () => { const on = this.isFullscreen(); b.innerHTML = on ? OFF : ON; b.dataset.tip = on ? 'Leave full screen (F)' : 'Full screen (F)'; document.body.classList.toggle('is-fs', on); const c = $('#s-fs'); if (c) c.checked = on; };
    b.addEventListener('pointerdown', (e) => e.stopPropagation()); // never a grab or a stroke in a fight
    b.addEventListener('click', (e) => { e.stopPropagation(); SFX.click?.(); this.toggleFullscreen(); b.blur(); });
    this.fsSync = sync;
    document.addEventListener('fullscreenchange', sync); document.addEventListener('webkitfullscreenchange', sync); window.addEventListener('resize', sync);
    document.body.appendChild(b); sync();
  }
  // a volume slider: k is one of AUDIO's (volume, music, sfx). Every slider of the same k on the page moves together
  dial(id, k) { return `<input type="range" min="0" max="1" step="0.05" value="${AUDIO[k]}" id="${id}" data-dial="${k}" style="--v:${AUDIO[k] * 100}%">`; }
  bindDials(box) {
    box.querySelectorAll('[data-dial]').forEach(el => el.addEventListener('input', () => {
      const k = el.dataset.dial; setVolume(k, +el.value);
      document.querySelectorAll(`[data-dial=${k}]`).forEach(o => { o.value = AUDIO[k]; o.style.setProperty('--v', AUDIO[k] * 100 + '%'); });
    }));
  }
  replayOpening(el) {
    if (this.game.hasSavedRun() && !el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Your saved run ends. Sure?'; return; }
    this.over.innerHTML = ''; this.app.startRun('vermis', 'bells', true);
  }
  settings() {
    this.act('closeOver', () => this.over.innerHTML = '');
    // the first run's opening, for anyone who wants to see it (again): it is a new run, so a saved one is asked about first
    this.act('replayOpening', (_, el) => this.replayOpening(el));
    const pickOne = (id, now, list) => `<div class="ir-seg" id="${id}">${list.map(([v, name]) => `<button type="button" data-v="${v}" class="${v === now ? 'on' : ''}">${name}</button>`).join('')}</div>`;
    const drops = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${[[12, 1], [5, 0.72], [19, 0.72]].slice(0, n).map(([x, k]) => `<path transform="translate(${x} ${12 + (1 - k) * 8}) scale(${k})" d="M0 -10 C4 -4 7 0 7 4 A7 7 0 0 1 -7 4 C-7 0 -4 -4 0 -10Z" fill="currentColor"/>`).join('')}${n ? '' : '<path d="M4 20 L20 4 M12 3 C16 9 19 12 19 16 A7 7 0 0 1 5 16 C5 12 8 9 12 3Z" fill="none" stroke="currentColor" stroke-width="2"/>'}</svg>`;
    const title = this.app?.state === 'title';
    this.over.innerHTML = `<div class="panel-wrap iron-set"><div class="panel frame">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>Settings</h2>
      <div class="kv">
        <div class="k">Game volume</div>${this.dial('s-vol', 'volume')}
        <div class="k">Music volume</div>${this.dial('s-mus', 'music')}
        <div class="k">Effects volume</div>${this.dial('s-sfx', 'sfx')}
        ${this.fsSupported() ? `<div class="k">Full screen</div><label class="fs-row" title="F key or the corner button"><input type="checkbox" id="s-fs" ${this.isFullscreen() ? 'checked' : ''}></label>` : ''}
        <div class="k">Magic hints</div>${pickOne('s-hints', this.game.meta.noHints ? '0' : '1', [['1', 'On'], ['0', 'Off']])}
        <div class="k">Gore</div>${pickOne('s-gore', TUNE.gore >= 1 ? '1' : TUNE.gore > 0 ? '0.4' : '0', [['1', drops(3) + 'Full'], ['0.4', drops(1) + 'Less'], ['0', drops(0) + 'Off']])}
        <div class="k">Graphics</div><div>${pickOne('s-gfx', GFX.pref, [['auto', 'Auto'], ['high', 'High'], ['mid', 'Medium'], ['low', 'Low']])}<div class="gfx-note" id="s-gfx-note"></div></div>
        <div class="k">Anonymous statistics</div>${pickOne('s-stats', statsOn() ? '1' : '0', [['1', 'On'], ['0', 'Off']])}
        ${title ? `<div class="k">The opening</div><div><button class="btn" data-act="replayOpening">▶ Play it again</button></div>
        <div class="k">Speed test</div><div><button class="btn" type="button" id="s-speed" title="F2 shows the frame rate at any time">Run it</button><div class="gfx-note">Fourteen fights by themselves, about two minutes, then the frame rate.</div></div>` : ''}
      </div>
      <p>PARAXITICAL contains explicit dismemberment. Recommended for ages 18 and over.</p>
    </div></div>`;
    this.bindDials(this.over);
    $('#s-fs')?.addEventListener('change', (e) => { if (e.target.checked !== this.isFullscreen()) this.toggleFullscreen(); });
    const choose = (id, fn) => $('#' + id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; SFX.thunk?.(); b.parentNode.querySelectorAll('button').forEach(o => o.classList.toggle('on', o === b)); fn(b.dataset.v); });
    const note = () => { $('#s-gfx-note').textContent = GFX.pref === 'auto' ? `Now: ${{ high: 'High', mid: 'Medium', low: 'Low' }[GFX.level]}. When fights run slowly, Auto goes down to Medium, and to Low only if it must.` : GFX.mid ? 'The full look with fewer pixels, softer shadows and fewer particles.' : GFX.low ? 'Lower resolution, no shadows or glow, fewer particles.' : 'Shadows, glow and full detail.'; };
    choose('s-hints', (v) => { const m = this.game.meta; m.noHints = v === '0'; this.game.saveMeta(); if (m.noHints) this.app?.teach?.clear(); }); choose('s-gore', (v) => { TUNE.gore = +v; }); choose('s-stats', (v) => setStats(v === '1')); choose('s-gfx', (v) => { GFX.set(v); note(); }); note();
    $('#s-speed')?.addEventListener('click', () => { this.over.innerHTML = ''; this.app.speed.start(); });
  }

  // the opening's own pictures on one page, and the way to play it again. Nothing here has to be read
  howToPlay() {
    this.act('closeOver', () => this.over.innerHTML = '');
    this.act('replayOpening', (_, el) => this.replayOpening(el));
    const G = '#9dffb0', B = '#c9beaa', worm = (x, y) => `<path d="M${x} ${y} q5 -9 10 0 t10 0 t10 0" fill="none" stroke="${G}" stroke-width="6" stroke-linecap="round"/>`;
    const man = (x, y, c, k = 1, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0 -26 a8 8 0 1 1 0.1 0 M-10 -6 L10 -6 L8 16 L12 34 L4 34 L0 20 L-4 34 L-12 34 L-8 16 Z" fill="${c}"/>`;
    const mouse = (x, y, on) => `<g transform="translate(${x} ${y})"><rect x="-11" y="-17" width="22" height="34" rx="11" fill="#10160f" stroke="#f2ecd8" stroke-width="2.4"/>${on ? `<path d="M-1 -15 V-4 H-10 V-6 A10 10 0 0 1 -1 -15 Z" fill="${G}"/>` : ''}<path d="M0 -17 V-3 M-11 -3 H11" stroke="#f2ecd8" stroke-width="1.8"/></g>`;
    const tiles = [
      ['YOU', `${man(80, 62, '#54665a')}${worm(66, 30)}<path d="M80 4 V16 M74 11 L80 18 L86 11" stroke="${G}" stroke-width="4" fill="none"/>`],
      ['HOLD', `${man(66, 58, '#d8a24a')}<circle cx="66" cy="54" r="38" fill="none" stroke="${G}" stroke-width="4"/>${mouse(126, 58, true)}`],
      ['THROW!', `${man(40, 66, '#d8a24a', 0.9, -30)}${man(130, 64, '#d8a24a')}<path d="M48 40 Q84 4 118 34 M106 34 L119 36 L118 22" stroke="${G}" stroke-width="4" fill="none"/>${mouse(78, 78, false)}`],
      ['FIGHT', `${man(56, 62, '#54665a')}<path d="M70 58 L96 34" stroke="#f2ecd8" stroke-width="5"/><text x="124" y="76" font-size="34" text-anchor="middle" fill="${G}">♦</text>`],
      ['WEAPONS', `<g transform="translate(53 26) scale(1.05)">${SHOP_SIGN.weaponsmith}</g>`],
      ['KILL THE 3', [[38, 0.95], [80, 1.25], [124, 0.95]].map(([x, k], i) => man(x, 62, i === 1 ? '#b5503a' : '#2a2f2b', k)).join('')],
    ].map(([w, svg]) => `<div class="how-t"><svg viewBox="0 0 160 110" aria-hidden="true">${svg}</svg><b>${w}</b></div>`).join('');
    const gifts = SPELL_ORDER.map(s => `<div class="how-g"><i>${SPELL_ICON[s]}</i><b>${SPELLS[s].name}</b><span>${SPELLS[s].gesture}</span></div>`).join('');
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame how">
      <button class="btn close" data-act="closeOver">✕</button><h2>How to play</h2>
      <div class="how-row">${tiles}</div>
      ${stageRoad()}
      <button class="btn green big" data-act="replayOpening">▶ Play the tutorial</button>
      <div class="section-h">Powers</div><div class="how-gs">${gifts}</div></div></div>`;
  }

  // ---------- top plaques ----------
  plaques(extra = '') {
    const r = this.game.run;
    return `<div class="stat-plaques">
      <div class="sp plaque" title="Life essence: your money and your life"><span class="flame"></span><b>${Math.round(r.le)}</b></div>
      <div class="sp plaque" title="Years left in the run. Every job spends years (easy few, hard many) and your body ages with them. At 0 the Lord ends the run: kill the 3 great ones first.">${GLYPH.hourglass}<b>${Math.max(0, RULES.runYears - Math.floor(r.year))}</b><span style="color:var(--bone2)">years left</span></div>
      ${extra}</div>`;
  }
}
mixin(UI, UISetup, UILessons, UITower, UIChart, UITombs, UIGates, UIBodyRoom, UITown, UIPanels, UIHud, UITrail, UIResults, UIStations, UIAchievements, UIGallery, UIVictory, UIStory, UIWorldMap, UIPause);
