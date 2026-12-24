// PARAXITICAL — the team's Dev Tool: give yourself anything, jump anywhere, reset the game; and the tuning sliders.
// It opens only with the DEV TOOL button in the top right corner: no keys, so nothing is set off by accident in a fight.
// On this computer the button is always there, on the live site only with ?dev in the address (js/main.js).
import { TUNE, TUNE_DEFAULTS, TUNE_SPEC, BOSSES, ENEMIES, SPELLS, SPELL_ORDER, STAT_KEYS, GEAR, RULES } from '../game/data.js';
import { startRescue } from '../tutorial/rescue.js';
import { crawlTo } from '../tutorial/crawl.js';

const PRESET_KEY = 'hostbound_dev_presets', SLOT_KEY = 'hostbound_dev_slot';
// the opening's steps, in order: [name, label, fights behind it] (js/tutorial/opening.js)
const OPENING_STEPS = [['crawl', 'Crawl', 0], ['grasp', 'Grasp', 0], ['saviour', 'Saviour', 0], ['body1', 'Old bodies', 1], ['job', 'Board', 1], ['fight2', 'Fight 2', 1], ['shops', 'Shops', 2], ['fight3', 'Fight 3', 2],
  ['gift', 'First gift', 3], ['yard', 'Practice', 3], ['oldAge', 'Old age', 3], ['body2', 'Real bodies', 3], ['well', 'Well', 3], ['bells', 'Bells', 3]];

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
    sat: { label: 'Favour', get: () => G.run && G.bossGoal().have, set: (v) => { G.run.sat = Math.max(0, v) + (G.run.favBase || 0); G.run.satPeak = Math.max(G.run.satPeak || 0, G.run.sat); }, add: [10, 50], of: () => G.run && step().sat },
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
    const r = G.run, n = OPENING_STEPS.find(o => o[0] === where)[2], O = G.constructor.OPENING;
    const wear = (id) => { G.gearOf(G.host)[GEAR[id].slot] = id; };
    const inFight = (f) => { const w = setInterval(() => { if (app.battle && ['battle', 'training'].includes(app.state) && !app.intro) { clearInterval(w); f(); } }, 100); };
    r.missionsDone = r.year = n;
    if (n) { const c = G.oldBodies(); G.possess(c[1], c); G.host.age += n - 1; }
    if (n > 1) r.le += O.pay[2].le;
    if (n > 2) { r.le -= GEAR[O.weapon].cost + GEAR[O.armour].cost; wear(O.weapon); wear(O.armour); r.xp = O.pay[3].xp; }
    if (['yard', 'oldAge', 'body2', 'well', 'bells'].includes(where)) { r.xp = 0; r.spells.hurl = 1; }
    if (['body2', 'well', 'bells'].includes(where)) { G.endHost('age'); G.openingPurse(); }
    if (['well', 'bells'].includes(where)) { const c = G.openingBodies(); G.possess(c[1], c); r.reborn = true; }
    if (where === 'body1') G.endHost('battle');
    app.basicsTrained(); G.saveRun(); // (the opening's fights do this: no practice yard is offered in the middle of it)
    if (where === 'crawl') app.startOpening();
    else if (where === 'grasp' || where === 'saviour') { // straight into the body, and on
      app.startOpening();
      const w = setInterval(() => { if (app.state === 'crawl') return crawlTo(app, 0); if (!app.battle || app.state !== 'battle' || app.intro) return; clearInterval(w); if (where === 'grasp') app.openingBeat('gift'); else startRescue(app, () => app.bodyFell()); }, 100);
    }
    else if (where === 'fight2' || where === 'fight3') app.embark(app.openingMission(), null);
    else if (where === 'body1' || where === 'body2') app.changeBody(null);
    else if (where === 'yard') app.openingYard();
    else if (where === 'oldAge') { app.openingYard(); inFight(() => app.endTraining(true)); }
    else if (where === 'bells') app.openingOver();
    else app.town();
  };
  const hudAgain = () => { const b = B(); if (b && app.state === 'battle' && !app.intro) app.ui.battleHUD(b); }; // the row of gifts is made when a fight starts

  // ---------- the panel ----------
  const btn = (act, label, arg = '', cls = '') => `<button data-dev="${act}" data-arg="${arg}" class="${cls}">${label}</button>`;
  function draw() {
    const rows = Object.entries(VALUES).map(([k, V]) => `<div class="d-val"><label>${V.label}</label><input type="number" data-val="${k}"><small data-of="${k}"></small>
      <span>${V.add.map(n => btn('add', '+' + n, `${k}:${n}`)).join('')}${k === 'sat' ? btn('favour', '→ boss', '', 'hot') : btn('zero', '0', k)}</span></div>`).join('');
    const gifts = SPELL_ORDER.map(s => { const t = G.run?.spells[s] || 0; return btn('gift', `${SPELLS[s].name}<i>${'●'.repeat(t)}${'○'.repeat(3 - t)}</i>`, s, t ? 'on' : ''); }).join('');
    const steps = G.run ? G.decree.steps : [];
    const sliders = TUNE_SPEC.map(([k, label, min, max, st, unit]) => `<div class="dr"><label>${label}</label>
      <input type="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${TUNE[k]}"><span class="dv" id="dv-${k}">${fmt(TUNE[k], unit)}</span></div>`).join('');
    const presets = Object.keys(saved).filter(k => k !== '__live').map(k => btn('load', `Load “${k}”`, k)).join('');
    el.innerHTML = `<h3>DEV TOOL ${btn('close', '✕')}</h3><div class="d-state"></div>
      <div class="d-top">${btn('add', '+1000 Essence', 'le:1000')}${btn('add', '+500 XP', 'xp:500')}${btn('favour', 'Favour → boss')}${btn('resetAll', 'RESET GAME', '', 'red')}</div>
      <h4>Values <small>type a number, Enter</small></h4>${rows}
      <h4>Gifts <small>click: level 1 → 2 → 3 → none</small></h4><div class="d-gifts">${gifts}</div>
      <div class="db">${btn('spells', 'All', 1)}${btn('spells', 'All, level 3', 3)}${btn('spells', 'Only Grasp', 0)}${btn('nocd', 'No recharge', '', G.devNoCd ? 'on' : '')}${btn('keys', 'Cast by keys', '', G.devAllSpells ? 'on' : '')}</div>
      <h4>Body</h4><div class="db">${btn('god', 'Can\'t be hurt', '', G.devGod ? 'on' : '')}${btn('heal', 'Heal')}${btn('reveal', 'Reveal all')}${btn('newBody', 'Leave it, pick another')}</div>
      <h4>Fight</h4><div class="db">${[0, 0.5, 1, 2, 4].map(s => btn('speed', s ? '×' + s : '❚❚', s, speed === s ? 'on' : '')).join('')}</div>
      <div class="db">${btn('kill', 'Kill all')}${btn('win', 'Win')}${btn('lose', 'Lose')}</div>
      <div class="db"><select id="d-foe">${Object.keys(ENEMIES).map(k => `<option value="${k}">${ENEMIES[k].name}</option>`).join('')}</select>${btn('spawn', 'Add foe')}</div>
      <div class="db"><select id="d-boss">${Object.keys(BOSSES).map(k => `<option value="${k}">${BOSSES[k].name}</option>`).join('')}</select>${btn('boss', 'Add boss')}</div>
      <h4>Go to</h4><div class="db">${btn('quick', 'New run, in town', '', 'hot')}${steps.map((s, i) => btn('bossFight', `Boss ${i + 1}: ${s.name}`, i)).join('')}${btn('years', '10 years pass')}</div>
      <h4>The opening</h4><div class="db">${OPENING_STEPS.map(([k, l]) => btn('opening', l, k)).join('')}</div>
      <h4>Saves</h4><div class="db">${btn('slotSave', 'Keep this moment')}${btn('slotLoad', 'Go back to it', '', localStorage.getItem(SLOT_KEY) ? '' : 'off')}${btn('resetRun', 'End this run')}${btn('meta', 'Unlock all worms')}</div>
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
  // what is switched on is written on the button, so nobody tests with it on and forgets
  const tab = document.createElement('button'); tab.id = 'dev-tab'; tab.type = 'button'; document.body.appendChild(tab);
  const marks = () => { const on = [G.devGod && 'GOD', G.devNoCd && 'NO CD', speed !== 1 && (speed ? '×' + speed : 'PAUSED')].filter(Boolean); tab.textContent = ['DEV TOOL', ...on].join(' · '); tab.classList.toggle('on', on.length > 0); };
  const open = (on = el.classList.contains('hidden')) => { if (on) draw(); el.classList.toggle('hidden', !on); tab.classList.toggle('hidden', on); };
  tab.addEventListener('click', () => { open(); tab.blur(); });
  setInterval(() => { if (!el.classList.contains('hidden')) values(); }, 400);

  const actions = {
    close: () => open(false),
    add: (a) => { const [k, n] = a.split(':'); needRun(); VALUES[k].set((VALUES[k].get() || 0) + +n); refresh(); toast(`${VALUES[k].label} +${n}`); },
    zero: (k) => { needRun(); VALUES[k].set(0); refresh(); },
    favour: () => { needRun(); freeRun(); if (G.run.decreeStep) G.run.jobsSinceBoss = Math.max(3, G.run.jobsSinceBoss || 0); VALUES.sat.set(Math.max(G.bossGoal().have, step().sat)); refresh(); toast(`Favour ${Math.round(G.run.sat)}: ${step().name} is on the Mission Board`); },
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
      leave(); r.decreeStep = n; VALUES.sat.set(Math.max(G.bossGoal().have, s.sat)); G.saveRun();
      const m = G.makeMission({ decree: true, step: s, boss: s.boss, name: s.name, text: s.text, difficulty: 3 + n * 1.5 + (1 + r.year / 55) * 0.4 });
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
      if (performance.now() > sureUntil) { sureUntil = performance.now() + 3000; toast('Press again to reset the whole game'); const b = el.querySelector('[data-dev=resetAll]'); if (b) b.textContent = 'SURE? AGAIN'; setTimeout(() => { if (!el.classList.contains('hidden')) draw(); }, 3050); return true; }
      G.forget();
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
  marks();
}
