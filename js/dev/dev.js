// PARAXITICAL — the team's QA panel: give yourself anything, jump anywhere, reset everything; and the tuning sliders.
// Opens with the DEV tab on the right edge, the key left of 1 (`), or F2. On this computer always, on the live site only
// with ?dev in the address (js/main.js). Shift + a number runs the common ones without opening it (HOTKEYS below).
import { TUNE, TUNE_DEFAULTS, TUNE_SPEC, BOSSES, ENEMIES, SPELLS, SPELL_ORDER, STAT_KEYS, SKILL_TREE, RULES } from '../game/data.js';
import { startRescue } from '../tutorial/rescue.js';

const PRESET_KEY = 'hostbound_dev_presets', SLOT_KEY = 'hostbound_dev_slot';
// by the key's place on the board, so they work in a Hebrew layout too. [key, action, argument, what it says]
const HOTKEYS = [
  ['Digit1', 'add', 'le:1000', '+1000 essence'], ['Digit2', 'add', 'xp:500', '+500 XP'], ['Digit3', 'favour', '', 'favour → boss'],
  ['Digit4', 'spells', '1', 'all gifts'], ['Digit5', 'nocd', '', 'no recharge'], ['Digit6', 'god', '', 'body can\'t be hurt'],
  ['Digit7', 'win', '', 'win the fight'], ['Digit8', 'heal', '', 'heal'], ['Digit9', 'bossFight', '', 'next boss fight'],
  ['Delete', 'resetAll', '', 'reset everything (twice)'],
];
// what a run looks like after each of the opening's fights, for jumping into the middle of it
const OPENING_AT = { 1: { xp: 69, le: 187, sat: 6, opPaid: 37 }, 2: { xp: 84, le: 245, sat: 13, opPaid: 95 }, 3: { xp: 121, le: 283, sat: 20, opPaid: 133 } };
const OPENING_STEPS = [['crawl', 'Crawl'], ['story', 'Story'], ['town1', 'Town 1'], ['fight2', 'Fight 2'], ['town2', 'Town 2'], ['fight3', 'Fight 3'], ['saviour', 'Saviour'], ['choice', 'New body'], ['town3', 'Town 3']];

export function initDev(app) {
  const el = document.getElementById('dev');
  const saved = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}');
  if (saved.__live) Object.assign(TUNE, saved.__live);
  const G = app.game, B = () => app.battle, toast = (t) => app.ui.toast(t, 2200);
  let speed = 1, tuningOpen = false, sureUntil = 0;

  const fmt = (v, unit) => unit === '%' ? Math.round(v * 100) + '%' : unit === 'x' ? (+v).toFixed(2) + 'x' : String(Math.round(v));
  const persist = () => { saved.__live = { ...TUNE }; localStorage.setItem(PRESET_KEY, JSON.stringify(saved)); };

  // ---------- the fight's clock ----------
  const updateBattle = app.updateBattle.bind(app);
  app.updateBattle = (dt) => {
    if (speed <= 1) { if (speed > 0) updateBattle(dt * speed); return; }
    for (let i = 0; i < speed && app.battle && app.state === 'battle'; i++) updateBattle(dt);
  };

  // ---------- the values that can be typed in ----------
  const step = () => { const d = G.decree; return d.steps[Math.min(G.run.decreeStep, d.steps.length - 1)]; };
  const VALUES = {
    le: { label: 'Essence', get: () => G.run?.le, set: (v) => { G.run.le = v; }, add: [100, 1000] },
    xp: { label: 'XP', get: () => G.run?.xp, set: (v) => { G.run.xp = Math.max(0, v); }, add: [50, 500] },
    sat: { label: 'Favour', get: () => G.run?.sat, set: (v) => { G.run.sat = Math.max(0, v); G.run.satPeak = Math.max(G.run.satPeak || 0, G.run.sat); }, add: [10, 50], of: () => G.run && step().sat },
    year: { label: 'Year', get: () => G.run?.year, set: (v) => { G.run.year = Math.max(0, v); }, add: [10, 50], of: () => RULES.runYears },
    age: { label: 'Body age', get: () => G.host?.age, set: (v) => { if (G.host) G.host.age = Math.max(1, v); }, add: [5, 20], of: () => G.host?.lifespan },
    missions: { label: 'Fights won', get: () => G.run?.missionsDone, set: (v) => { G.run.missionsDone = Math.max(0, v); }, add: [1, 5] },
  };
  // show a change on the screen that is up now
  const refresh = () => {
    G.saveRun(); app.ui.missions = null; // the board is made again for the new state
    if (app.state === 'town') { if (app.ui.panelOpen) app.ui.refreshTown(); else app.ui.town(); }
    else if (app.state === 'chart') app.ui.chart(app.offers);
    values();
  };
  const values = () => {
    for (const [k, V] of Object.entries(VALUES)) {
      const i = el.querySelector(`input[data-val="${k}"]`); if (!i) continue;
      const v = V.get(), of = V.of?.();
      if (document.activeElement !== i) i.value = v == null ? '' : Math.round(v);
      i.disabled = v == null; el.querySelector(`[data-of="${k}"]`).textContent = of ? '/ ' + Math.round(of) : '';
    }
    const s = el.querySelector('.d-state'); if (s) s.textContent = `${app.state}${G.run ? ` · ${G.host ? G.host.name : 'no body'}${G.run.tutorial ? ' · opening' : ''}` : ' · no run'}`;
  };

  // ---------- getting from any screen to any other ----------
  const leave = () => { app.held = false; app.training = null; app.ui.over.innerHTML = ''; app.stopOpening(); app.ui.clear(); document.querySelectorAll('.tut-skip-ask').forEach(e => e.remove()); };
  const needRun = () => { if (!G.run) quickRun(false); if (!G.host) takeBody(); };
  const takeBody = () => {
    const offers = app.offers = G.offerWorlds(), o = app.offer = offers[0], c = app.cands = G.makeCandidates(o);
    c.sort((a, b) => a.cost - b.cost); G.run.le = Math.max(G.run.le, c[0].cost + 200);
    G.possess(c[0], c);
  };
  const quickRun = (show = true) => {
    leave(); G.meta.skipLessons = true; G.saveMeta(); G.clearRun(); app.news = []; app.ui.missions = null;
    G.newRun('vermis', 'bells', false); takeBody(); G.saveRun();
    if (show) { app.town(); toast('A new run, already in a body'); }
  };
  const freeRun = () => { if (G.run?.tutorial) { G.endTutorial(true); app.basicsTrained(); } };
  const toOpening = (where) => {
    leave(); G.resetTutorial(); G.clearRun(); app.news = []; app.ui.missions = null;
    G.newRun('vermis', 'bells', true);
    const r = G.run, n = { crawl: 0, story: 1, town1: 1, fight2: 1, town2: 2, fight3: 2, saviour: 2, choice: 3, town3: 3 }[where];
    if (n) { Object.assign(r, OPENING_AT[n], { missionsDone: n, year: n, xpTotal: OPENING_AT[n].xp, bellsTold: where !== 'story' }); G.host.age += n; }
    if (n > 1 || where === 'fight2') r.spells.hurl = 1;
    if (where === 'fight2') r.xp -= SKILL_TREE.hurl.cost;
    if (n === 3) { G.endHost('age'); G.openingPurse(); }
    app.basicsTrained(); G.saveRun(); // (the opening's fights do this: no practice yard is offered in the middle of it)
    if (where === 'crawl') app.startOpening(1);
    else if (where === 'story') { app.state = 'results'; app.bells(); }
    else if (where === 'fight2') app.startOpening(2);
    else if (where === 'fight3' || where === 'saviour') {
      app.startOpening(3);
      if (where === 'saviour') { const w = setInterval(() => { if (app.battle && app.state === 'battle') { clearInterval(w); startRescue(app, () => app.bodyDies()); } }, 100); }
    } else if (where === 'choice') app.changeBody(null);
    else { if (where === 'town3') { const c = G.openingBodies(); G.possess(c[1], c); } app.town(); }
  };
  const hudAgain = () => { const b = B(); if (b && app.state === 'battle' && !app.intro) app.ui.battleHUD(b); }; // the row of gifts is made when a fight starts

  // ---------- the panel ----------
  const btn = (act, label, arg = '', cls = '') => `<button data-dev="${act}" data-arg="${arg}" class="${cls}">${label}</button>`;
  const key = (act, arg = '') => { const h = HOTKEYS.find(h => h[1] === act && (h[2] === String(arg) || !h[2])); return h ? ` <kbd>⇧${h[0].replace('Digit', '').replace('Delete', 'Del')}</kbd>` : ''; };
  function draw() {
    const rows = Object.entries(VALUES).map(([k, V]) => `<div class="d-val"><label>${V.label}</label><input type="number" data-val="${k}"><small data-of="${k}"></small>
      <span>${V.add.map(n => btn('add', '+' + n + key('add', `${k}:${n}`), `${k}:${n}`)).join('')}${k === 'sat' ? btn('favour', '→ boss' + key('favour'), '', 'hot') : btn('zero', '0', k)}</span></div>`).join('');
    const gifts = SPELL_ORDER.map(s => { const t = G.run?.spells[s] || 0; return btn('gift', `${SPELLS[s].name}<i>${'●'.repeat(t)}${'○'.repeat(3 - t)}</i>`, s, t ? 'on' : ''); }).join('');
    const steps = G.run ? G.decree.steps : [];
    const sliders = TUNE_SPEC.map(([k, label, min, max, st, unit]) => `<div class="dr"><label>${label}</label>
      <input type="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${TUNE[k]}"><span class="dv" id="dv-${k}">${fmt(TUNE[k], unit)}</span></div>`).join('');
    const presets = Object.keys(saved).filter(k => k !== '__live').map(k => btn('load', `Load “${k}”`, k)).join('');
    el.innerHTML = `<h3>QA TOOLS ${btn('close', '✕')}</h3><div class="d-state"></div><div class="dnote">⇧ = Shift + number, works with this closed. Open and close: F2 or the key left of 1.</div>
      <h4>Values <small>type a number, Enter</small></h4>${rows}
      <h4>Gifts <small>click: level 1 → 2 → 3 → none</small></h4><div class="d-gifts">${gifts}</div>
      <div class="db">${btn('spells', 'All' + key('spells', 1), 1)}${btn('spells', 'All, level 3', 3)}${btn('spells', 'Only Grasp', 0)}${btn('nocd', 'No recharge' + key('nocd'), '', G.devNoCd ? 'on' : '')}${btn('keys', 'Cast by keys', '', G.devAllSpells ? 'on' : '')}</div>
      <h4>Body</h4><div class="db">${btn('god', 'Can\'t be hurt' + key('god'), '', G.devGod ? 'on' : '')}${btn('heal', 'Heal' + key('heal'))}${btn('reveal', 'Reveal all')}${btn('newBody', 'Leave it, pick another')}</div>
      <h4>Fight</h4><div class="db">${[0, 0.5, 1, 2, 4].map(s => btn('speed', s ? '×' + s : '❚❚', s, speed === s ? 'on' : '')).join('')}</div>
      <div class="db">${btn('kill', 'Kill all')}${btn('win', 'Win' + key('win'))}${btn('lose', 'Lose')}</div>
      <div class="db"><select id="d-foe">${Object.keys(ENEMIES).map(k => `<option value="${k}">${ENEMIES[k].name}</option>`).join('')}</select>${btn('spawn', 'Add foe')}</div>
      <div class="db"><select id="d-boss">${Object.keys(BOSSES).map(k => `<option value="${k}">${BOSSES[k].name}</option>`).join('')}</select>${btn('boss', 'Add boss')}</div>
      <h4>Go to</h4><div class="db">${btn('quick', 'New run, in town', '', 'hot')}${steps.map((s, i) => btn('bossFight', `Boss ${i + 1}: ${s.name}${i === Math.min(G.run.decreeStep, steps.length - 1) ? key('bossFight') : ''}`, i)).join('')}${btn('years', '10 years pass')}</div>
      <h4>The opening</h4><div class="db">${OPENING_STEPS.map(([k, l]) => btn('opening', l, k)).join('')}</div>
      <h4>Saves</h4><div class="db">${btn('slotSave', 'Keep this moment')}${btn('slotLoad', 'Go back to it', '', localStorage.getItem(SLOT_KEY) ? '' : 'off')}${btn('meta', 'Unlock all worms')}</div>
      <div class="db">${btn('resetRun', 'End this run')}${btn('resetAll', 'RESET EVERYTHING' + key('resetAll'), '', 'red')}</div>
      <details ${tuningOpen ? 'open' : ''}><summary>Tuning sliders</summary>${sliders}
        <div class="db">${btn('reset', 'Reset sliders')}${btn('save', 'Save preset…')}${presets}${btn('export', 'Export')}${btn('import', 'Import')}</div>
        <textarea id="dev-json" placeholder="preset JSON"></textarea>
        <div class="dnote">Sliders apply at once and stay after a reload. Count and stat sliders change the next wave or mission.</div></details>`;
    el.querySelectorAll('input[type=range]').forEach(inp => inp.addEventListener('input', () => {
      const k = inp.dataset.k, spec = TUNE_SPEC.find(s => s[0] === k);
      TUNE[k] = +inp.value;
      document.getElementById('dv-' + k).textContent = fmt(TUNE[k], spec[5]);
      persist();
    }));
    el.querySelector('details').addEventListener('toggle', (e) => { tuningOpen = e.target.open; });
    el.querySelectorAll('input[data-val]').forEach(inp => {
      const put = () => { if (inp.value === '' || !G.run || +inp.value === Math.round(VALUES[inp.dataset.val].get())) return; VALUES[inp.dataset.val].set(+inp.value); refresh(); };
      inp.addEventListener('change', put); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); e.stopPropagation(); });
    });
    values(); marks();
  }
  // what is switched on is written on the tab, so nobody tests with it on and forgets
  const tab = document.createElement('button'); tab.id = 'dev-tab'; tab.type = 'button'; document.body.appendChild(tab);
  const marks = () => { const on = [G.devGod && 'GOD', G.devNoCd && 'NO CD', speed !== 1 && (speed ? '×' + speed : 'PAUSED')].filter(Boolean); tab.textContent = on.length ? 'DEV · ' + on.join(' · ') : 'DEV'; tab.classList.toggle('on', on.length > 0); };
  const open = (on = el.classList.contains('hidden')) => { if (on) draw(); el.classList.toggle('hidden', !on); };
  tab.addEventListener('click', () => { open(); tab.blur(); });
  setInterval(() => { if (!el.classList.contains('hidden')) values(); }, 400);

  const actions = {
    close: () => open(false),
    add: (a) => { const [k, n] = a.split(':'); needRun(); VALUES[k].set((VALUES[k].get() || 0) + +n); refresh(); toast(`${VALUES[k].label} +${n}`); },
    zero: (k) => { needRun(); VALUES[k].set(0); refresh(); },
    favour: () => { needRun(); freeRun(); VALUES.sat.set(Math.max(G.run.sat, step().sat)); refresh(); toast(`Favour ${Math.round(G.run.sat)}: ${step().name} is on the Mission Board`); },
    gift: (s) => { needRun(); const t = ((G.run.spells[s] || 0) + 1) % 4; if (t) G.run.spells[s] = t; else delete G.run.spells[s]; refresh(); hudAgain(); },
    spells: (lv) => { needRun(); for (const s of SPELL_ORDER) if (+lv || s !== 'grasp') { if (+lv) G.run.spells[s] = Math.max(G.run.spells[s] || 0, +lv); else delete G.run.spells[s]; } if (!+lv) G.run.spells.grasp = 1; refresh(); hudAgain(); toast(+lv ? `All gifts, level ${lv}` : 'Only Grasp'); },
    nocd: () => { G.devNoCd = !G.devNoCd; toast(G.devNoCd ? 'No recharge' : 'Recharge is back'); },
    keys: () => { G.devAllSpells = !G.devAllSpells; hudAgain(); toast(G.devAllSpells ? 'All gifts are cast by their letter keys' : 'Gifts are gestures again'); },
    god: () => { G.devGod = !G.devGod; toast(G.devGod ? 'The body can\'t be hurt' : 'The body can be hurt'); },
    heal: () => { const b = B(); if (b) { b.host.hp = b.host.hpMax; toast('Healed'); } else toast('Only in a fight'); },
    reveal: () => { const h = G.host; if (!h) return; for (const k of STAT_KEYS) h.revealed[k] = true; h.revealedTraits = h.traits.slice(); h.knowsFate = h.knowsPast = h.knowsAffinity = true; refresh(); toast('Everything about this body is known'); },
    newBody: () => { if (!G.run) return; freeRun(); leave(); if (G.host) G.endHost('left'); G.saveRun(); app.chart(); },
    speed: (s) => { speed = +s; },
    kill: () => { const b = B(); if (!b) return toast('Only in a fight'); b.spawnQueue.length = 0; for (const e of b.enemies) if (!e.dead && !(e.ally > 0)) b.kill(e, 'dev'); },
    win: () => { const b = B(); if (!b || app.intro) return toast('Only in a fight'); b.spawnQueue.length = 0; for (const e of b.enemies) if (!e.dead) b.kill(e, 'dev'); b.win(); },
    lose: () => { const b = B(); if (!b || b.result) return toast('Only in a fight'); b.host.hp = 0; b.hostDies?.(b.host); b.lose(); },
    spawn: () => { const b = B(); if (!b) return toast('Only in a fight'); b.spawnEnemy(document.getElementById('d-foe').value, Math.random() < 0.5 ? 1 : -1); },
    boss: () => { const b = B(); if (!b) return toast('Only in a fight'); b.bossEntrance(document.getElementById('d-boss').value); },
    quick: () => quickRun(),
    // the decree's own boss mission, as the board would offer it, without the waves before the boss
    bossFight: (i) => {
      needRun(); freeRun(); const r = G.run, n = i === '' || i == null ? Math.min(r.decreeStep, G.decree.steps.length - 1) : +i, s = G.decree.steps[n];
      leave(); r.decreeStep = n; VALUES.sat.set(Math.max(r.sat, s.sat)); G.saveRun();
      const m = G.makeMission({ decree: true, boss: s.boss, name: s.name, text: s.text, difficulty: 3 + n * 1.5 + (1 + r.year / 55) * 0.4 });
      m.waves = []; // the boss comes by itself after the last wave
      app.embark(m, null);
    },
    years: () => { if (!G.run || !G.host) return toast('Needs a run and a body'); G.passYears(10); refresh(); toast('10 years pass'); },
    opening: (where) => toOpening(where),
    slotSave: () => { if (!G.run) return toast('No run to keep'); if (app.state === 'town' || app.state === 'chart') G.saveRun(); localStorage.setItem(SLOT_KEY, JSON.stringify({ meta: G.meta, run: localStorage.getItem('hostbound_run_v1') })); toast(app.state === 'battle' ? 'Kept: just before this fight' : 'Kept'); },
    slotLoad: () => { const s = JSON.parse(localStorage.getItem(SLOT_KEY) || 'null'); if (!s?.run) return toast('Nothing kept yet'); leave(); localStorage.setItem('hostbound_run_v1', s.run); G.meta = s.meta; G.saveMeta(); app.continueRun(); },
    meta: () => { const m = G.meta; m.parasites = ['vermis', 'heartwyrm', 'graftedHand', 'crown', 'spineLeech', 'gutMother', 'eyeSwarm']; m.decrees = ['bells', 'skulls', 'saints']; G.saveMeta(); toast('All worms and decrees unlocked'); },
    resetRun: () => { leave(); G.clearRun(); app.title(); },
    // as if the game was never played here: progress, tips, settings and sliders. Kept: slider presets and "this moment"
    resetAll: () => {
      if (performance.now() > sureUntil) { sureUntil = performance.now() + 3000; toast('Press again to reset EVERYTHING'); const b = el.querySelector('[data-dev=resetAll]'); if (b) b.textContent = 'SURE? PRESS AGAIN'; setTimeout(() => { if (!el.classList.contains('hidden')) draw(); }, 3050); return true; }
      G.saveRun = G.saveMeta = () => {}; // nothing is written back on the way out
      for (const k of Object.keys(localStorage)) if (k.startsWith('hostbound_') && k !== SLOT_KEY && k !== PRESET_KEY) localStorage.removeItem(k);
      delete saved.__live; localStorage.setItem(PRESET_KEY, JSON.stringify(saved));
      location.reload(); return true;
    },
    reset: () => { Object.assign(TUNE, TUNE_DEFAULTS); persist(); },
    save: () => { const n = prompt('Preset name?'); if (!n) return; saved[n] = { ...TUNE }; localStorage.setItem(PRESET_KEY, JSON.stringify(saved)); },
    load: (n) => { Object.assign(TUNE, saved[n]); persist(); },
    export: () => { document.getElementById('dev-json').value = JSON.stringify(TUNE, null, 1); return true; },
    import: () => { try { Object.assign(TUNE, JSON.parse(document.getElementById('dev-json').value)); persist(); } catch (e) { alert('Bad JSON'); return true; } },
  };
  // an action that returns true has already drawn the panel the way it wants it
  const run = (act, arg) => { let keep; try { keep = actions[act]?.(arg); } catch (e) { console.error('dev', act, e); toast('That did not work here: see the console'); } if (keep !== true && !el.classList.contains('hidden')) { const y = el.scrollTop, foe = el.querySelector('#d-foe')?.value, boss = el.querySelector('#d-boss')?.value; draw(); el.scrollTop = y; if (foe) el.querySelector('#d-foe').value = foe; if (boss) el.querySelector('#d-boss').value = boss; } marks(); };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-dev]'); if (b) { run(b.dataset.dev, b.dataset.arg); b.blur?.(); } });
  window.addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Backquote' || e.code === 'F2') { e.preventDefault(); open(); return; }
    const h = e.shiftKey && !e.repeat && HOTKEYS.find(h => h[0] === e.code);
    if (h) { e.preventDefault(); e.stopImmediatePropagation(); run(h[1], h[2]); }
  }, true);
  marks();
}
