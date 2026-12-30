// PARAXITICAL — the team's Dev Tool: give yourself anything, jump anywhere, reset the game; and the tuning sliders.
// It opens only with the DEV TOOL button in the top right corner: no keys, so nothing is set off by accident in a fight.
// On this computer the button is always there, on the live site only with ?dev in the address (js/main.js).
import { TUNE, TUNE_DEFAULTS, TUNE_SPEC, BOSSES, ENEMIES, SPELLS, SPELL_ORDER, GEAR, RULES } from '../game/data.js';
import { startGiant } from '../tutorial/giant.js';
import { crawlTo } from '../tutorial/crawl.js';
import { startBossFilm, hasFilm } from '../ui/bossfilm.js';

const PRESET_KEY = 'hostbound_dev_presets', SLOT_KEY = 'hostbound_dev_slot';
// the opening's steps, in order: [name, label, fights behind it] (js/tutorial/opening.js)
const OPENING_STEPS = [['crawl', 'Crawl', 0], ['hold', 'Hold + throw', 0], ['giant', 'Giant + mage', 0], ['fight2', 'Fight 2', 1], ['weapon', 'Weapons', 2], ['goal', 'Beat all 3', 2], ['power', 'Buy a power', 2], ['slow', 'First town', 2]];

const MODE_KEY = 'paraxitical.dev'; // Dev Mode, the switch on the main menu: off until somebody turns it on, and remembered on this computer (December 30, Ofek)
export function initDev(app) {
  const el = document.getElementById('dev');
  const saved = JSON.parse(localStorage.getItem(PRESET_KEY) || '{}');
  // (sliders kept from before December 29: the whispers are gone, and a year costs what a strong Will used to add)
  const old = saved.__live; if (old && 'whisperAccuracy' in old) { delete old.whisperAccuracy; if (old.upkeep) old.upkeep = Math.round(old.upkeep * 1.25); }
  let mode = false; try { mode = localStorage.getItem(MODE_KEY) === '1'; } catch (e) { /* private mode: off */ }
  if (old && mode) Object.assign(TUNE, old);
  const G = app.game, B = () => app.battle, toast = (t) => app.ui.toast(t, 2200);
  let speed = 1, tuningOpen = false, sureUntil = 0;

  const fmt = (v, unit) => unit === '%' ? Math.round(v * 100) + '%' : unit === 'x' ? (+v).toFixed(2) + 'x' : String(Math.round(v));
  const persist = () => { saved.__live = { ...TUNE }; localStorage.setItem(PRESET_KEY, JSON.stringify(saved)); };

  // ---------- the fight's clock ----------
  const updateBattle = app.updateBattle.bind(app);
  app.updateBattle = (dt) => {
    if (arena && app.battle === arena.b) stock(dt);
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
    if (app.state === 'town') { if (document.body.classList.contains('in-crypt')) app.ui.openBody(); else if (app.ui.panelOpen) app.ui.refreshTown(); else app.ui.town(); }
    else if (app.state === 'vessel') app.ui.priceTombs?.();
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
  const leave = () => { arenaOff(); app.held = false; app.training = null; app.ui.over.innerHTML = ''; app.stopOpening(); app.ui.clear(); document.querySelectorAll('.tut-skip-ask').forEach(e => e.remove()); };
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
  const freeRun = () => { if (G.run?.tutorial) { G.endTutorial(true); app.basicsTrained(); } if (G.run) G.run.slow = false; };
  const toOpening = (where) => {
    leave(); G.resetTutorial(); G.clearRun(); app.news = []; app.ui.missions = null;
    G.newRun('vermis', 'bells', true);
    const r = G.run, n = OPENING_STEPS.find(o => o[0] === where)[2], O = G.constructor.OPENING;
    r.missionsDone = n;
    if (n > 1) r.le = O.le + O.pay;
    if (['goal', 'power', 'slow'].includes(where)) { r.le -= GEAR[O.weapon].cost; G.gearOf(G.host)[GEAR[O.weapon].slot] = O.weapon; r.tut = { weaponsmith: true }; }
    if (where === 'power') return void (app.basicsTrained(), app.openingPower());
    if (where === 'slow') r.spells[O.gift] = 1;
    r.film = ['hold', 'giant'].includes(where); app.basicsTrained(); G.saveRun();
    if (n === 0) app.startOpening();
    if (['hold', 'giant'].includes(where)) { // straight into the body, and on
      const w = setInterval(() => {
        if (app.state === 'crawl') return crawlTo(app, 0); if (!app.battle || app.state !== 'battle' || app.intro) return;
        clearInterval(w);
        if (where === 'giant') startGiant(app, () => app.bodyRose());
      }, 100);
    } else if (where === 'slow') app.openingOver();
    else if (n) app.resumeOpening();
  };
  // ---------- the arena: every gift, nothing recharges, and foes that only stand there (like the practice yard, js/tutorial/practice.js) ----------
  // Whatever happens in it is forgotten: the run, the body and the profile are put back as they were on the way out, and nothing is saved meanwhile
  let arena = null;
  const FOES = ['fast', 'soldier', 'tough', 'soldier', 'big', 'shooter'], SPOTS = [-2.4, -0.2, 2, 4.2, 6.4, 8.6];
  const level = (lv) => { for (const s of SPELL_ORDER) G.run.spells[s] = lv; G.run.throwLv = lv; hudAgain(); arenaBar(lv); };
  const arenaBar = (lv) => {
    const bar = document.getElementById('train-bar') || document.getElementById('ui').appendChild(Object.assign(document.createElement('div'), { id: 'train-bar' }));
    bar.innerHTML = `<div class="tb-t"><span>ARENA</span></div>${[1, 2, 3].map(n => `<button class="btn tb-later ${n === lv ? 'green' : ''}" data-lv="${n}">Level ${n}</button>`).join('')}<button class="btn tb-later" data-lv="0">Leave ▸</button>`;
    bar.onclick = (e) => { const n = e.target.closest('button')?.dataset.lv; if (n === '0') arenaLeave(); else if (n) level(+n); };
  };
  const arenaLeave = () => { if (!arena) return; leave(); app.town(); };
  function arenaOff() {
    if (!arena) return; const k = arena.keep; arena = null;
    delete G.saveRun; delete G.saveMeta; G.run = k.run; G.host = k.host; G.meta = k.meta; document.getElementById('train-bar')?.remove();
  }
  const startArena = () => {
    needRun(); if (G.run.tutorial) freeRun(); leave(); G.saveRun();
    const mine = arena = { b: null, wait: 0, keep: JSON.parse(JSON.stringify({ run: G.run, host: G.host, meta: G.meta })) };
    G.saveRun = G.saveMeta = () => {}; // (own properties: removed again by arenaOff)
    G.run.le = Math.max(G.run.le, 5000); // (nothing here should fail for want of essence)
    const m = G.makeMission({ type: 'purge', tier: 'easy', difficulty: 1 }); m.waves = [[]]; m.title = 'Arena';
    app.training = { spell: 'arena', ended: true }; app.embark(m, null); // (a yard that has ended: no lesson runs in it)
    const ready = () => {
      if (arena !== mine) return; const b = app.battle; if (!b) return void setTimeout(ready, 60); // (its place may still be loading)
      arena.b = b; arena.foes = b.foesFor(FOES); b.nextWave = () => {}; b.hurtHost = () => {}; b.hostDies = () => {}; b.win = b.lose = () => arenaLeave(); b.cdMul = () => 0; b.earned = () => {}; b.hostPassive = true; b.host.pos.x = -6;
      const spawn = b.spawnEnemy.bind(b);
      b.spawnEnemy = (...a) => { const e = spawn(...a), taken = b.enemies.filter(o => o !== e && !o.dead).map(o => o.slot); e.slot = SPOTS.find(x => !taken.includes(x)) ?? 9.5; e.pos.x = e.slot; e.pos.z = 0; e.entering = 0; e.dummy = true; e.dmg = 0; e.hpMax *= 20; e.hp = e.hpMax; return e; };
      document.getElementById('wpips')?.replaceChildren(); level(3);
    };
    ready();
  };
  // nobody wears down, and whoever was torn apart is replaced at once
  const stock = (dt) => {
    const b = arena.b, alive = b.enemies.filter(e => !e.dead && !(e.ally > 0)); for (const e of alive) if (e.dummy) e.hp = e.hpMax;
    if ((arena.wait -= dt) > 0 || alive.length + b.spawnQueue.length >= FOES.length) return;
    const need = arena.foes.slice(); for (const k of [...alive.map(e => e.kind), ...b.spawnQueue.map(q => q.type)]) { const i = need.indexOf(k); if (i >= 0) need.splice(i, 1); }
    arena.wait = 0.35; b.spawnQueue.push({ t: 0.1, type: need[0], side: 1 });
  };
  const hudAgain = () => { const b = B(); if (b && app.state === 'battle' && !app.intro) app.ui.battleHUD(b); }; // the row of gifts is made when a fight starts

  // ---------- the panel ----------
  const btn = (act, label, arg = '', cls = '') => `<button data-dev="${act}" data-arg="${arg}" class="${cls}">${label}</button>`;
  function draw() {
    const rows = Object.entries(VALUES).map(([k, V]) => `<div class="d-val"><label>${V.label}</label><input type="number" data-val="${k}"><small data-of="${k}"></small>
      <span>${V.add.map(n => btn('add', '+' + n, `${k}:${n}`)).join('')}${k === 'sat' ? btn('favour', '→ boss', '', 'hot') : btn('zero', '0', k)}</span></div>`).join('');
    const gifts = SPELL_ORDER.map(s => { const t = G.run?.spells[s] || 0; return btn('gift', `${SPELLS[s].name}<i>${'●'.repeat(t)}${'○'.repeat(3 - t)}</i>`, s, t ? 'on' : ''); }).join('') + btn('throwLv', `Grasp: throw<i>${'●'.repeat(G.run?.throwLv || 0)}${'○'.repeat(3 - (G.run?.throwLv || 0))}</i>`, '', G.run?.throwLv ? 'on' : '');
    const steps = G.run ? G.decree.steps : [];
    const sliders = TUNE_SPEC.map(([k, label, min, max, st, unit]) => `<div class="dr"><label>${label}</label>
      <input type="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${TUNE[k]}"><span class="dv" id="dv-${k}">${fmt(TUNE[k], unit)}</span></div>`).join('');
    const presets = Object.keys(saved).filter(k => k !== '__live').map(k => btn('load', `Load “${k}”`, k)).join('');
    el.innerHTML = `<h3>DEV TOOL ${btn('close', '✕')}</h3><div class="d-state"></div>
      <div class="d-top">${btn('add', '+1000 Essence', 'le:1000')}${btn('add', '+500 XP', 'xp:500')}${btn('favour', 'Favour → boss')}${btn('resetAll', 'RESET GAME', '', 'red')}</div>
      <div class="db">${btn('arena', 'ARENA: all spells, foes that stand still', '', 'hot')}</div>
      <h4>Values <small>type a number, Enter</small></h4>${rows}
      <h4>Gifts <small>click: level 1 → 2 → 3 → none</small></h4><div class="d-gifts">${gifts}</div>
      <div class="db">${btn('spells', 'All', 1)}${btn('spells', 'All, level 3', 3)}${btn('spells', 'Only Grasp', 0)}${btn('nocd', 'No recharge', '', G.devNoCd ? 'on' : '')}${btn('keys', 'Cast by keys', '', G.devAllSpells ? 'on' : '')}</div>
      <h4>Body</h4><div class="db">${btn('god', 'Can\'t be hurt', '', G.devGod ? 'on' : '')}${btn('heal', 'Heal')}${btn('newBody', 'Leave it, pick another')}</div>
      <h4>Fight</h4><div class="db">${[0, 0.5, 1, 2, 4].map(s => btn('speed', s ? '×' + s : '❚❚', s, speed === s ? 'on' : '')).join('')}</div>
      <div class="db">${btn('kill', 'Kill all')}${btn('win', 'Win')}${btn('lose', 'Lose')}</div>
      <div class="db"><select id="d-foe">${Object.keys(ENEMIES).map(k => `<option value="${k}">${ENEMIES[k].name}</option>`).join('')}</select>${btn('spawn', 'Add foe')}</div>
      <div class="db"><select id="d-boss">${Object.keys(BOSSES).map(k => `<option value="${k}">${BOSSES[k].name}</option>`).join('')}</select>${btn('boss', 'Add boss')}</div>
      <h4>Go to</h4><div class="db">${btn('quick', 'New run, in town', '', 'hot')}${steps.map((s, i) => btn('bossFight', `Boss ${i + 1}: ${s.name}`, i)).join('')}${btn('years', '10 years pass')}</div>
      <h4>Watch a film</h4><div class="db">${Object.keys(BOSSES).filter(k => hasFilm({ decree: true, boss: k })).map(k => btn('film', BOSSES[k].name, k)).join('')}</div>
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
  const open = (on = el.classList.contains('hidden')) => { if (on) draw(); el.classList.toggle('hidden', !on); tab.classList.toggle('hidden', on || !mode); };
  tab.addEventListener('click', () => { open(); tab.blur(); });
  setInterval(() => { if (!el.classList.contains('hidden')) values(); }, 400);

  const actions = {
    close: () => open(false),
    add: (a) => { const [k, n] = a.split(':'); needRun(); VALUES[k].set((VALUES[k].get() || 0) + +n); refresh(); toast(`${VALUES[k].label} +${n}`); },
    zero: (k) => { needRun(); VALUES[k].set(0); refresh(); },
    favour: () => { needRun(); freeRun(); if (G.run.decreeStep) G.run.jobsSinceBoss = Math.max(3, G.run.jobsSinceBoss || 0); VALUES.sat.set(Math.max(G.bossGoal().have, step().sat)); refresh(); toast(`Favour ${Math.round(G.run.sat)}: ${step().name} is on the Mission Board`); },
    gift: (s) => { needRun(); const t = ((G.run.spells[s] || 0) + 1) % 4; if (t) G.run.spells[s] = t; else delete G.run.spells[s]; refresh(); hudAgain(); },
    throwLv: () => { needRun(); G.run.throwLv = ((G.run.throwLv || 0) + 1) % 4; refresh(); },
    spells: (lv) => { needRun(); G.run.throwLv = +lv ? Math.max(G.run.throwLv || 0, +lv) : 0; for (const s of SPELL_ORDER) if (+lv || s !== 'grasp') { if (+lv) G.run.spells[s] = Math.max(G.run.spells[s] || 0, +lv); else delete G.run.spells[s]; } if (!+lv) G.run.spells.grasp = 1; refresh(); hudAgain(); toast(+lv ? `All gifts, level ${lv}` : 'Only Grasp'); },
    nocd: () => { G.devNoCd = !G.devNoCd; toast(G.devNoCd ? 'No recharge' : 'Recharge is back'); },
    keys: () => { G.devAllSpells = !G.devAllSpells; hudAgain(); toast(G.devAllSpells ? 'All gifts are cast by their letter keys' : 'Gifts are gestures again'); },
    god: () => { G.devGod = !G.devGod; toast(G.devGod ? 'The body can\'t be hurt' : 'The body can be hurt'); },
    heal: () => { const b = B(); if (b) { b.host.hp = b.host.hpMax; toast('Healed'); } else toast('Only in a fight'); },
    newBody: () => { if (!G.run) return; freeRun(); leave(); if (G.host) G.endHost('left'); G.saveRun(); app.chart(); },
    speed: (s) => { speed = +s; },
    kill: () => { const b = B(); if (!b) return toast('Only in a fight'); b.spawnQueue.length = 0; for (const e of b.enemies) if (!e.dead && !(e.ally > 0)) b.kill(e, 'dev'); },
    win: () => { const b = B(); if (!b || app.intro) return toast('Only in a fight'); b.spawnQueue.length = 0; for (const e of b.enemies) if (!e.dead) b.kill(e, 'dev'); b.win(); },
    lose: () => { const b = B(); if (!b || b.result) return toast('Only in a fight'); b.host.hp = 0; b.hostDies?.(b.host); b.lose(); },
    spawn: () => { const b = B(); if (!b) return toast('Only in a fight'); b.spawnEnemy(document.getElementById('d-foe').value, Math.random() < 0.5 ? 1 : -1); },
    boss: () => { const b = B(); if (!b) return toast('Only in a fight'); b.bossEntrance(document.getElementById('d-boss').value); },
    quick: () => quickRun(),
    arena: () => { startArena(); open(false); return true; },
    // the decree's own boss mission, as the board would offer it, without the waves before the boss
    bossFight: (i) => {
      needRun(); freeRun(); const r = G.run, n = i === '' || i == null ? Math.min(r.decreeStep, G.decree.steps.length - 1) : +i, s = G.decree.steps[n];
      leave(); r.decreeStep = n; VALUES.sat.set(Math.max(G.bossGoal().have, s.sat)); G.saveRun();
      const m = G.makeMission({ decree: true, step: s, boss: s.boss, name: s.name, text: s.text, difficulty: 3 + n * 1.5 + (1 + r.year / RULES.yearStep) * 0.4 });
      m.waves = []; // the boss comes by itself after the last wave
      app.embark(m, null);
    },
    film: (id) => { open(false); if (!startBossFilm(app, { decree: true, boss: id })) toast('No film to show here'); return true; },
    years: () => { if (!G.run || !G.host) return toast('Needs a run and a body'); G.passYears(10); refresh(); toast('10 years pass'); },
    opening: (where) => toOpening(where),
    slotSave: () => { if (!G.run) return toast('No run to keep'); if (app.state === 'town' || app.state === 'chart') G.saveRun(); localStorage.setItem(SLOT_KEY, JSON.stringify({ meta: G.meta, run: localStorage.getItem('hostbound_run_v1') })); toast(app.state === 'battle' ? 'Kept: just before this fight' : 'Kept'); },
    slotLoad: () => { const s = JSON.parse(localStorage.getItem(SLOT_KEY) || 'null'); if (!s?.run) return toast('Nothing kept yet'); leave(); localStorage.setItem('hostbound_run_v1', s.run); G.meta = s.meta; G.saveMeta(); app.continueRun(); },
    meta: () => { const m = G.meta; m.parasites = ['vermis', 'heartwyrm', 'graftedHand', 'crown', 'spineLeech', 'gutMother', 'eyeSwarm']; m.decrees = ['bells', 'skulls', 'saints']; m.achievements = true; G.saveMeta(); toast('All worms and decrees unlocked'); },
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
  // off is the game as players have it: no button, no cheat left on, and the sliders at their own values (what was set in them waits for the next on)
  app.dev = {
    get on() { return mode; },
    set(on) {
      mode = on; try { localStorage.setItem(MODE_KEY, on ? '1' : '0'); } catch (e) { /* this session only */ }
      const gore = TUNE.gore; Object.assign(TUNE, TUNE_DEFAULTS, on ? saved.__live : null); if (!on) TUNE.gore = gore; // (Gore is also in Settings)
      if (!on) { G.devGod = G.devNoCd = G.devAllSpells = false; speed = 1; }
      marks(); open(false);
    },
  };
  marks(); open(false);
}
