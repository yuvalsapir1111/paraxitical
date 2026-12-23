// PARAXITICAL — developer tuning panel. Toggle with the backtick key (`). Changes apply live.
import { TUNE, TUNE_DEFAULTS, TUNE_SPEC, BOSSES, SPELL_ORDER, STAT_KEYS } from '../game/data.js';

const PRESET_KEY = 'hostbound_dev_presets';

export function initDev(app) {
  const el = document.getElementById('dev');
  const saved = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}');
  if (saved.__live) Object.assign(TUNE, saved.__live);

  const fmt = (v, unit) => unit === '%' ? Math.round(v * 100) + '%' : unit === 'x' ? (+v).toFixed(2) + 'x' : String(Math.round(v));
  const persist = () => { saved.__live = { ...TUNE }; localStorage.setItem(PRESET_KEY, JSON.stringify(saved)); };

  function draw() {
    const rows = TUNE_SPEC.map(([k, label, min, max, step, unit]) => `<div class="dr"><label>${label}</label>
      <input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${TUNE[k]}"><span class="dv" id="dv-${k}">${fmt(TUNE[k], unit)}</span></div>`).join('');
    const bosses = Object.keys(BOSSES).map(b => `<button data-dev="boss" data-arg="${b}">Boss: ${BOSSES[b].name}</button>`).join('');
    const presets = Object.keys(saved).filter(k => k !== '__live').map(k => `<button data-dev="load" data-arg="${k}">Load “${k}”</button>`).join('');
    el.innerHTML = `<h3>DEV TUNING <span style="float:right;cursor:pointer" data-dev="close">✕</span></h3>
      ${rows}
      <div class="db">
        <button data-dev="reset">Reset sliders</button>
        <button data-dev="spells">Unlock all spells</button>
        <button data-dev="focus">${app.game.devNoCd ? 'Cooldowns ON' : 'No cooldowns'}</button>
        <button data-dev="le">+1000 LE</button>
        <button data-dev="xp">+500 XP</button>
        <button data-dev="sat">+50 satisfaction</button>
        <button data-dev="years">Skip 10 years</button>
        <button data-dev="reveal">Reveal host</button>

        <button data-dev="kill">Kill all enemies</button>
        <button data-dev="heal">Heal host</button>
        <button data-dev="win">Win mission</button>
        <button data-dev="lose">Lose mission</button>
        <button data-dev="tut">Skip tutorial gates</button>
        <button data-dev="meta">Unlock all parasites</button>
        <button data-dev="wipe">Wipe saves</button>
      </div>
      <div class="db">${bosses}</div>
      <div class="db"><button data-dev="save">Save preset…</button>${presets}<button data-dev="export">Export</button><button data-dev="import">Import</button></div>
      <textarea id="dev-json" placeholder="preset JSON"></textarea>
      <div class="dnote">Sliders apply immediately. Count and stat sliders affect the next wave or mission. Settings persist across reloads.</div>`;
    el.querySelectorAll('input[type=range]').forEach(inp => inp.addEventListener('input', () => {
      const k = inp.dataset.k, spec = TUNE_SPEC.find(s => s[0] === k);
      TUNE[k] = +inp.value;
      document.getElementById('dv-' + k).textContent = fmt(TUNE[k], spec[5]);
      persist();
    }));
  }

  const g = () => app.game;
  const B = () => app.battle;
  const refresh = () => { if (app.state === 'town') app.ui.refreshTown(); };
  const actions = {
    close: () => el.classList.add('hidden'),
    reset: () => { Object.assign(TUNE, TUNE_DEFAULTS); persist(); draw(); },
    spells: () => { const r = g().run; if (!r) return; for (const s of SPELL_ORDER) r.spells[s] = Math.max(r.spells[s] || 0, 1); g().devAllSpells = true; g().saveRun(); app.ui.toast('All spells unlocked (re-enter battle for the spell bar)'); },
    focus: () => { g().devNoCd = !g().devNoCd; draw(); },
    le: () => { if (g().run) { g().run.le += 1000; refresh(); } },
    xp: () => { if (g().run) g().run.xp += 500; },
    sat: () => { if (g().run) g().addSat(50); },
    years: () => { const G = g(); if (G.run && G.host) { G.passYears(10); refresh(); app.ui.toast('10 years pass'); } },
    reveal: () => { const h = g().host; if (!h) return; for (const k of STAT_KEYS) h.revealed[k] = true; h.revealedTraits = h.traits.slice(); h.knowsFate = h.knowsPast = h.knowsAffinity = true; app.ui.toast('Host revealed'); },

    kill: () => { const b = B(); if (!b) return; b.spawnQueue.length = 0; for (const e of b.enemies) if (!e.dead && !(e.ally > 0)) b.kill(e, 'dev'); },
    heal: () => { const b = B(); if (b) b.host.hp = b.host.hpMax; },
    win: () => { const b = B(); if (b) { b.spawnQueue.length = 0; for (const e of b.enemies) if (!e.dead) b.kill(e, 'dev'); b.win(); } },
    lose: () => { const b = B(); if (b && !b.result) { b.host.hp = 0; b.hostDies?.(b.host); b.lose(); } },
    tut: () => { if (g().run) { g().run.tutorial = false; for (const s of ['grasp', 'hurl', 'ground']) g().run.spells[s] = Math.max(1, g().run.spells[s] || 0); g().saveRun(); app.ui.toast('Tutorial gates removed'); } },
    meta: () => { const m = g().meta; m.parasites = ['vermis', 'heartwyrm', 'graftedHand', 'crown', 'spineLeech', 'gutMother', 'eyeSwarm']; m.decrees = ['bells', 'skulls', 'saints']; g().saveMeta(); app.ui.toast('All parasites and decrees unlocked'); },
    wipe: () => { if (!confirm('Wipe all PARAXITICAL saves (run and unlocks)?')) return; localStorage.removeItem('hostbound_meta_v1'); localStorage.removeItem('hostbound_run_v1'); location.reload(); },
    boss: (id) => { const b = B(); if (b) b.bossEntrance(id); else app.ui.toast('Start a mission first'); },
    save: () => { const n = prompt('Preset name?'); if (!n) return; saved[n] = { ...TUNE }; localStorage.setItem(PRESET_KEY, JSON.stringify(saved)); draw(); },
    load: (n) => { Object.assign(TUNE, saved[n]); persist(); draw(); },
    export: () => { document.getElementById('dev-json').value = JSON.stringify(TUNE, null, 1); },
    import: () => { try { Object.assign(TUNE, JSON.parse(document.getElementById('dev-json').value)); persist(); draw(); } catch (e) { alert('Bad JSON'); } },
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dev]');
    if (!b) return;
    actions[b.dataset.dev]?.(b.dataset.arg);
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === '`' || e.key === '~') {
      if (el.classList.contains('hidden')) { draw(); el.classList.remove('hidden'); } else el.classList.add('hidden');
    }
  });
}
