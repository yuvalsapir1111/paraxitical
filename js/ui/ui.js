// PARAXITICAL — the UI: every screen and the battle HUD, drawn as HTML over the WebGL canvas.
// The UI class is split by feature. This file holds its core (layout and scaling, buttons, toasts, the title, full
// screen, Settings, How to Play, the top plaques); setup, lessons, tower, chart, town, panels, hud, trail and
// results add the rest.
import { TUNE, RULES, SPELLS, SPELL_ORDER, PARASITE_ORDER } from '../game/data.js';
import { SPELL_ICON } from './icons.js';
import { SFX, AUDIO, setVolumes } from '../engine/audio.js';
import { GLYPH } from './glyphs.js';
import { GFX } from '../engine/gfx.js';
import { $ } from './common.js';
import { UISetup } from './setup.js';
import { UILessons } from './lessons.js';
import { UITower } from './tower.js';
import { UIChart } from './chart.js';
import { UITown } from './town.js';
import { UIPanels } from './panels.js';
import { UIHud } from './hud.js';
import { UITrail } from './trail.js';
import { UIResults } from './results.js';
import { UIStations } from './stations.js';
import { UIGallery } from './gallery.js';
import { UIStory } from './story.js';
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
  clear() { this.root.innerHTML = ''; this.over.innerHTML = ''; this.hudEl = null; this.clearGhost(); this.hintFor = null; $('#labels').innerHTML = ''; this.veil(); this.settleResults = null; }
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
    const cont = g.hasSavedRun();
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
            ${cont ? `<button class="btn big green" data-act="continue">▶ Continue</button>` : ''}
            <button class="btn big ${cont ? '' : 'green nudge'}" data-act="new">${cont ? '' : '▶ '}New Game</button>
            <button class="btn" data-act="how">How to Play</button>
            <button class="btn" data-act="settings">Settings</button>
            <button class="btn forget" data-act="forget">Reset Memory</button>
          </div>
          <div class="title-foot">Runs ${g.meta.runs} · Decrees ${g.meta.wins} · Parasites ${g.meta.parasites.length} / ${PARASITE_ORDER.length}</div>
        </div>
      </div>`;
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
  settings() {
    this.act('closeOver', () => this.over.innerHTML = '');
    // the first run's opening, for anyone who wants to see it (again): it is a new run, so a saved one is asked about first
    this.act('replayOpening', (_, el) => {
      if (this.game.hasSavedRun() && !el.dataset.sure) { el.dataset.sure = 1; el.textContent = 'Your saved run ends. Sure?'; return; }
      this.over.innerHTML = ''; this.app.startRun('vermis', 'bells', true);
    });
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame" style="width:520px">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>Settings</h2><div class="sub">Sound, screen and gore</div>
      <div class="kv" style="grid-template-columns:160px 1fr">
        <div class="k">Master volume</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.volume}" id="s-vol">
        <div class="k">Music</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.music}" id="s-mus">
        <div class="k">Effects</div><input type="range" min="0" max="1" step="0.05" value="${AUDIO.sfx}" id="s-sfx">
        ${this.fsSupported() ? `<div class="k">Full screen</div><label class="fs-row"><input type="checkbox" id="s-fs" ${this.isFullscreen() ? 'checked' : ''}> <span>F key or the corner button</span></label>` : ''}
        <div class="k">Gore</div><select id="s-gore" class="btn" style="padding:6px"><option value="1">Full</option><option value="0.4">Reduced</option><option value="0">Off</option></select>
        <div class="k">Graphics</div><div><select id="s-gfx" class="btn" style="padding:6px"><option value="auto">Auto</option><option value="high">High</option><option value="low">Low (for slow computers)</option></select>
          <div class="gfx-note" id="s-gfx-note"></div></div>
        ${this.app?.state === 'title' ? `<div class="k">The opening</div><div><button class="btn" style="padding:6px 14px" data-act="replayOpening">▶ Play it again</button></div>` : ''}
        ${this.app?.state === 'title' ? '<div class="k">Speed test</div><div><button class="btn" type="button" id="s-speed" style="padding:6px 14px">Run it</button><div class="gfx-note">Plays a fight in each of the seven worlds by itself (about two minutes), then shows the frame rate. F2 shows it at any time.</div></div>' : ''}
      </div>
      <p style="color:var(--dim);font-style:italic;margin-top:18px">PARAXITICAL contains explicit dismemberment. Recommended for ages 18 and over.</p>
    </div></div>`;
    const bind = (id, k) => $('#' + id).addEventListener('input', (e) => { AUDIO[k] = +e.target.value; setVolumes(); });
    bind('s-vol', 'volume'); bind('s-mus', 'music'); bind('s-sfx', 'sfx');
    $('#s-fs')?.addEventListener('change', (e) => { if (e.target.checked !== this.isFullscreen()) this.toggleFullscreen(); });
    const gs = $('#s-gore'); gs.value = TUNE.gore >= 1 ? '1' : TUNE.gore > 0 ? '0.4' : '0';
    gs.addEventListener('change', (e) => { TUNE.gore = +e.target.value; });
    const gx = $('#s-gfx'), note = () => { $('#s-gfx-note').textContent = GFX.pref === 'auto' ? `Now: ${GFX.low ? 'Low' : 'High'}. Auto picks Low on slow computers, or when fights run slowly.` : GFX.low ? 'Lower resolution, no shadows or glow, fewer particles.' : 'Shadows, glow and full detail.'; };
    $('#s-speed')?.addEventListener('click', () => { this.over.innerHTML = ''; this.app.speed.start(); });
    gx.value = GFX.pref; note();
    gx.addEventListener('change', (e) => { GFX.set(e.target.value); note(); });
  }

  howToPlay() {
    this.act('closeOver', () => this.over.innerHTML = '');
    const sp = SPELL_ORDER.map(s => `<div class="tnode"><div class="tn">${SPELL_ICON[s]}${SPELLS[s].name}</div><div class="tg">${SPELLS[s].gesture}</div><div class="tt">${SPELLS[s].desc}</div></div>`).join('');
    this.over.innerHTML = `<div class="panel-wrap"><div class="panel frame">
      <button class="btn close" data-act="closeOver">✕</button>
      <h2>The Worm's Catechism</h2><div class="sub">You are a parasite in service of a god. You have 250 years.</div>
      <div class="kv">
        <div class="k">The gamble</div><div>Pick a world by its whispers, then a body by its omen. You only see faint truths.</div>
        <div class="k">Life essence</div><div>Your life and your only money. Possessing costs essence, riding a host costs essence every year, and you can wager essence on missions. At zero, you are dragged to eternal torment.</div>
        <div class="k">Missions</div><div>You steer the body, and it strikes by itself at whoever is close: <b>W A S D</b> or the arrows to move, <b>Space</b> to dodge. Leave the keys alone and it fights on its own. You fight with your mind: the mouse is telekinesis. Win, and the Lord's favour grows.</div>
        <div class="k">Contracts</div><div>Optional bets on the Mission Board. Pay a card's stake, then win the way it asks (for example "Slam 3 foes to death"): you get the stake back with profit, and more favour. Fail, and the stake is lost.</div>
        <div class="k">Aging</div><div>Every mission costs years. Hosts grow, peak and decline, then die of age. No host lasts more than about 15 minutes of play. Leave a host in town, at the Black Well, for a partial refund.</div>
        <div class="k">The Decree</div><div>Reach the Lord's satisfaction thresholds to unlock Decree missions. Fulfil all three before year 250.</div>
        <div class="k">Growth</div><div>Gear from the Weaponsmith and Armourer dies with the host; the Apothecary's draughts last one mission. Worm XP buys spell tiers and passives that last the whole run. Finished runs unlock new parasites.</div>
      </div>
      <div class="section-h">Spells</div><div class="tree">${sp}</div>
      <p style="color:var(--dim);font-style:italic">C: Cocoon (once unlocked). Backtick (\`): developer tuning panel.</p>
    </div></div>`;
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
mixin(UI, UISetup, UILessons, UITower, UIChart, UITown, UIPanels, UIHud, UITrail, UIResults, UIStations, UIGallery, UIStory);
