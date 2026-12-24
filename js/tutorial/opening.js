// PARAXITICAL — the App, the opening: about five minutes of play that show the whole game without explaining it
// (December 23, modelled on Swords and Sandals; the order below is Ofek's of December 24: one thing at a time, hardly any text).
//   Fight 1   you are a worm on the floor. A body lies there: crawl in, it gets up. It strikes by itself; you walk it
//             (WASD), dodge with it (Space). Then the world stops and the worm's own gift, Grasp, is shown: what it is and
//             how it is done; and you do it: pick a foe up and let go. Then a swarm no body could beat, and one of the
//             Lord's own comes down and ends it (rescue.js). The body is dead.
//   Choice    three bodies fall from the sky, free and all of them old. Crawl into one.
//   Fight 2   the Mission Board, with one job on it. It pays the essence for the two shops.
//   Town      one weapon, then one piece of armour: two clicks each, shown by a hand.
//   Fight 3   with both on. It pays the XP for the first gift, Hurl, and nothing more.
//   Town      only the Cathedral is lit: learn it, and straight into the practice yard with it.
//   Old age   the body dies of its years, there in the yard. Three real bodies fall, each with its price.
//   Town      the Black Well shows how to leave a body before that happens. Then the Lord says what the run is for (three
//             bells, 250 years), the whole town opens, and the run starts at year 0 like any other (Game.beginRun).
// It plays on a profile's first run, and again from Settings.
// It shows the game and does not speed it up: every fight in it pays what the next step costs (Game.OPENING.pay), and all of
// it but Hurl is gone at the end. The rest is shown when it comes: contracts after a few fights (Game.gate), and the first
// heavy foe a worm with Ground meets is where Ground and the lift are taught (heavyTeach).
// These methods are part of the App class (js/main.js joins them in with mixin).
import * as THREE from 'three';
import { R, setView, worldToScreen, addShake } from '../engine/render.js';
import { FX, clearFX, ring, dustFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { buildArena } from '../world/scenes.js';
import { loadSet, setNow } from '../world/set25.js';
import { makeHostBody } from '../battle/actors.js';
import { Actor, flat } from '../battle/parts.js';
import { BAKED } from '../sculpt/dress25.js';
import { TRAINING } from '../game/data.js';
import { SPELL_ICON } from '../ui/icons.js';
import { log } from './teach.js';
import { startRescue, stopRescue } from './rescue.js';
import { startCrawl, endCrawl, newWorm, wormShown, skyBeam, crawlTo } from './crawl.js';

export const OPENING_FIGHTS = 3;
// what each fight sends once its script lets the waves go (the knight of the third is what the new weapon is for)
const FIGHT = {
  1: [['grunt', 'ghoul', 'grunt']],
  2: [['grunt', 'ghoul'], ['grunt', 'ghoul', 'grunt']],
  3: [['grunt', 'ghoul', 'grunt'], ['knight', 'grunt', 'ghoul']],
};
// how near the lens comes: over the crawling worm, to the dying body, and back for the three new ones
const NEAR = LOOK25 ? { start: 1.6, crawl: 1.3, age: 1.45, pick: 0.78 } : { start: BATTLE_ZOOM * 1.9, crawl: BATTLE_ZOOM * 1.55, age: BATTLE_ZOOM * 1.75, pick: BATTLE_ZOOM * 1.02 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class AppOpening {
  // where a saved opening goes on from
  resumeOpening() {
    const g = this.game, step = g.openStep();
    if (!g.host) return this.changeBody(null);
    if (step === 'crawl') return this.startOpening();
    if (step === 'yard') return this.openingYard();
    this.town();
  }
  // the next scripted fight, as the Mission Board shows it: what it pays is what the step after it costs
  openingMission() {
    const g = this.game, n = (g.run.missionsDone || 0) + 1, pay = g.constructor.OPENING.pay[n] || {};
    const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1, small: true });
    return Object.assign(m, { waves: FIGHT[n].map(w => w.slice()), lesson: n, boss: null, elite: null, tomeChance: 0, years: 1, reward: pay.le || 0, xpBonus: pay.xp || 0, satBase: 0 });
  }
  // the first fight: no board before it, the player is put straight on the floor
  startOpening() {
    const g = this.game;
    this.basicsTrained();
    // the places the opening leads through are learned by using them: they don't glow NEW afterwards (js/ui/stations.js)
    for (const id of ['missions', 'weaponsmith', 'worm', 'armourer', 'leave']) g.meta.seenTips['station_' + id] = true;
    g.saveMeta();
    this.ui.clear();
    this.embark(Object.assign(this.openingMission(), { title: '' }), null);
  }
  // Grasp, Hurl and Ground are taught in real fights: no practice yard for them on the way into town
  basicsTrained() {
    const g = this.game, m = g.meta, r = g.run; if (!r) return;
    m.trained = m.trained || {}; r.trainOffered = r.trainOffered || {};
    for (const k of ['grasp', 'hurl', 'ground']) { r.trainOffered[k] = true; if (r.spells?.[k]) m.trained[k] = true; }
    for (const k of Object.keys(TRAINING)) if (TRAINING[k].needs) r.trainOffered[k] = true;
    g.saveMeta();
  }

  // ---------- inside a scripted fight ----------
  // The script waits for the player at each beat. The host can't fall below 30%.
  startOpeningFight(n) {
    const b = this.battle, F = this.firstFight = { n, beat: '', t: 0, hostDmg: b.host.dmg };
    const next = F.next = b.nextWave.bind(b);
    // (the first fight never runs out of waves: the swarm comes instead of a win)
    b.nextWave = () => { if (F.beat === 'use' && !(n === 1 && b.waveIdx >= b.waves.length - 1)) next(); };
    const hurt = b.hurtHost.bind(b);
    b.hurtHost = (dmg, src) => hurt(Math.min(dmg, Math.max(0, b.host.hp - b.host.hpMax * 0.3)), src);
    if (n > 1) return this.openingBeat('use');
    // Grasp is not there until it has been explained: no icon on the bar, and a click on a foe does nothing
    const has = b.has.bind(b); b.has = (id) => (F.gifted || id !== 'grasp') && has(id);
    for (const p of b.props) p.remove(); b.props = []; this.openingCrawl(); // a bare floor: nothing between the worm and the body
  }
  openingBeat(beat) {
    const F = this.firstFight, b = this.battle; if (!F || !b) return;
    F.beat = beat; F.t = 0;
    log('opening', { fight: F.n, beat });
    const lesson = beat === 'gift' || beat === 'lift';
    b.host.dmg = F.hostDmg * (lesson ? 0.04 : 1); // the body holds back while a foe is meant for the worm
    if (beat === 'alone') { const e = F.first = b.spawnEnemy('grunt', 1); e.hp = e.hpMax = 16; e.pos.x = Math.min(e.pos.x, b.host.pos.x + 11); }
    if (beat === 'steer') { F.from = b.host.pos.clone(); F.walked = 0; this.teach.words('<b>WASD · WALK</b>'); }
    if (beat === 'dodge') { F.dodge0 = b.dodges || 0; this.teach.words('<b>SPACE · DODGE</b>'); }
    if (beat === 'gift') for (let i = 0; i < 2; i++) b.spawnQueue.push({ t: 0.1 + i * 0.7, type: 'grunt', side: 1 });
    if (beat === 'use') { this.teach.words(null); F.next(); }
  }
  updateOpeningFight(dt) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    if (b.result) { this.firstFight = null; return; }
    F.t += dt;
    const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    const near = (e, d) => flat(e.pos, b.host.pos) < d;
    if (F.beat === 'alone') { // it fights by itself: seen, not said
      if (F.first.dead && (F.done = (F.done || 0) + dt) > 0.9) this.openingBeat(LOOK25 ? 'steer' : 'gift');
      return;
    }
    // the body's own steps: walk a little, dodge once. Anyone who never touches the keys is not held up
    if (F.beat === 'steer') { F.walked += flat(b.host.pos, F.from); F.from.copy(b.host.pos); if (F.walked > 3 || F.t > 10) this.openingBeat('dodge'); return; }
    if (F.beat === 'dodge') { if (((b.dodges || 0) > F.dodge0 && (F.slid = (F.slid || 0) + dt) > 0.6) || F.t > 8) { T.words(null); this.openingBeat('gift'); } return; }
    // the worm's own gift: two foes come, the world stops, and a card shows what Grasp is and how it is done
    if (F.beat === 'gift') {
      if (F.card || !(foes.some(e => e.grabbable() && near(e, 6)) || F.t > 5 && foes.length)) return;
      F.card = true; this.freezeT = 1e9;
      this.ui.graspCard(() => {
        this.freezeT = 0; if (this.firstFight !== F) return;
        F.gifted = true; document.getElementById('hud')?.classList.add('gifted'); this.openingBeat('lift');
      });
      return;
    }
    if (F.beat === 'lift') {
      if (b.grab && !F.held) { F.held = true; T.words('<b>LIFT · LET GO</b>'); } // the path is gone once a foe is held
      if (!T.lessonNow && F.held && !b.grab) return this.openingBeat('use'); // (also when found out alone)
      const free = foes.filter(e => e.grabbable() && !e.grabbed);
      if (free.length + b.spawnQueue.length < (b.grab ? 1 : 2)) b.spawnQueue.push({ t: 0.3, type: 'grunt', side: 1 });
      if (!T.lessonNow && !b.grab && b.ready('grasp', true) && free.some(e => near(e, 7))) T.lesson('grasp', { again: false });
      return;
    }
    // the first fight: its wave is nearly down, so the swarm comes, and then the saviour
    if (F.n === 1 && b.waveIdx >= b.waves.length - 1 && !b.spawnQueue.length && foes.length <= 1) startRescue(this, () => this.bodyFell());
  }

  // ---------- too heavy: a weight hangs over every foe the worm can't lift ----------
  // In every fight, not only the opening's, until the player has once lifted one. A worm that has learned Ground sees an
  // arrow under the weight; the first heavy it knocks down is held up as a lesson: now it can be thrown like the rest.
  heavyTeach() {
    const b = this.battle, g = this.game, tips = g.meta.seenTips, T = this.teach;
    if (!b || b.result || tips.liftedHeavy || g.meta.skipLessons || this.training || this.rescue || this.intro) return this.clearMarks();
    if (!b.heavyWatch) { // reaching for one: its weight shakes, so "not this one" needs no reading
      b.heavyWatch = true; const down = b.pointerDown.bind(b);
      b.pointerDown = (x, y, btn) => { down(x, y, btn); const e = b.pointer.downOn; if (b.pointer.down && e && !e.dead && e.weight === 'heavy' && !e.grabbable()) this.tooHeavy(e); };
    }
    if (b.grab?.actors.some(a => a.weight === 'heavy' && !a.dead)) { tips.liftedHeavy = true; g.saveMeta(); return; }
    this.heavyMarks(b);
    if (T.lessonNow || b.liftAsked || !b.has('ground') || !b.has('hurl') || !b.ready('grasp', true)) return;
    const k = b.enemies.find(e => !e.dead && !e.boss && e.weight === 'heavy' && e.pinT > 0 && e.grabbable() && !e.grabbed);
    if (k) b.liftAsked = T.lesson('hurl', { words: 'NOW GRAB · THROW', target: k, again: false });
  }
  heavyMarks(b) {
    const seen = new Set(), ground = b.has('ground'), M = this.marks = this.marks || new Map();
    for (const e of b.enemies) {
      if (e.dead || e.boss || e.weight !== 'heavy' || e.ally > 0 || e.entering > 0) continue;
      seen.add(e);
      let el = M.get(e);
      if (!el) { el = document.createElement('div'); el.className = 'heavy-mark'; el.innerHTML = this.ui.weightSVG(); document.body.appendChild(el); M.set(e, el); }
      const p = worldToScreen(e.center.clone().add(V(0, 1.45 * e.scale, 0)));
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.classList.toggle('off', e.grabbable() || e.grabbed); el.classList.toggle('down', ground && b.ready('ground', true));
    }
    for (const [e, el] of M) if (!seen.has(e)) { el.remove(); M.delete(e); }
  }
  clearMarks() { if (!this.marks?.size) return; for (const el of this.marks.values()) el.remove(); this.marks.clear(); }
  tooHeavy(e) {
    const el = this.marks?.get(e); SFX.deny(); addShake(0.12);
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    log('too_heavy', { missionsDone: this.game.run?.missionsDone });
  }

  // ---------- the first thing a player does: a worm, a floor, a body ----------
  openingCrawl() {
    const b = this.battle, h = b.host;
    this.intro = { crawl: true }; // no gifts, no fight, no HUD
    h.pos.set(1.5, 0, 0); h.fall = 1; h.mode = 'down'; h.body.setEyes(null); wormShown(h.body, false); h.sync();
    R.camX = R.camTargetX = -1.5; R.lift = R.liftNow = -1; R.camZoom = NEAR.start; R.camY = -2.6; R.camLook = 2;
    log('opening', { fight: 1, beat: 'crawl' });
    startCrawl(this, { bodies: [{ a: h, data: this.game.host }], from: { x: -5.2, z: 0.6 }, dir: 1, cx: -1.2, zoom: NEAR.crawl,
      onEnter: () => { this.intro = null; this.state = 'battle'; h.mode = 'idle'; h.fall = 0; this.openingBeat('alone'); } });
  }

  // ---------- after a scripted fight ----------
  // what it paid and the years it took, in one picture; then home, where the place that takes that pay is lit
  openingWon(b, rep, before) {
    const g = this.game, n = this.mission.lesson, r = g.run, h = g.host, pay = g.constructor.OPENING.pay[n] || {};
    this.state = 'results'; this.news = []; this.ui.missions = null;
    // the pay on the poster, and nothing else: no essence or XP from the kills, no upkeep, no favour
    r.le = before.le + (pay.le || 0); r.xp += (pay.xp || 0) - rep.xp; r.sat = r.satPeak = 0; r.boonsPending = 0;
    g.saveRun();
    this.ui.spoils({ host: h, from: before.age, to: h.age, icon: pay.xp ? 'xp' : 'essence', n: pay.xp || pay.le || 0, gift: pay.xp ? SPELL_ICON.hurl : null }, () => { b.dispose(); this.town(); });
  }
  // what the whole run is for, told once in pictures: three bells burn the Lord, three great ones ring them
  bells() { this.state = 'results'; this.ui.clear(); this.ui.bellsScene({}, () => this.town()); }

  // ---------- the body dies, and the worm needs another ----------
  // the fight is over and its field stays: the dead body, and room for the new ones
  clearField() {
    const b = this.battle; b.result = { win: true };
    this.oldBattle = b; this.battle = null; this.news = []; this.ui.missions = null;
    this.teach.clear(); this.ui.clearHint(); this.ui.root.innerHTML = ''; this.ui.hudEl = null;
    document.body.classList.remove('dying', 'victory');
    for (const e of b.enemies) e.remove(); b.enemies = []; b.corpses = [];
    for (const p of b.props) p.remove(); b.props = [];
  }
  // the swarm killed it (the saviour has just gone)
  bodyFell() {
    const g = this.game, h = this.battle.host;
    log('opening', { fight: 1, beat: 'saved' });
    this.clearField();
    g.run.missionsDone = 1; g.endHost('battle'); g.saveRun();
    h.body.setEyes(null); wormShown(h.body, false);
    this.changeBody(h);
  }
  // the first gift is learned: its yard, straight away
  openingYard() { this.withSet(() => { this.ui.clear(); this.startTraining('hurl', null); }); }
  // and there the body's last years run out (js/tutorial/practice.js endTraining)
  bodyDies() {
    const g = this.game, r = g.run, h = this.battle.host, hd = g.host, from = hd.age;
    this.clearField();
    log('opening', { beat: 'old_age' });
    hd.age = hd.lifespan; g.endHost('age');
    this.purseFrom = r.le; g.openingPurse(); // the last borrowed body is gone: from here the run is like any other
    const el = document.createElement('div'); el.className = 'age-count'; el.innerHTML = this.ui.ageCount(from); document.body.appendChild(el);
    this.state = 'aging';
    this.aging = { t: 0, h, el, from, to: hd.age, shown: from };
  }
  updateAging(dt) {
    const A = this.aging, h = A.h; A.t += dt;
    const dead = A.t > 3.3, k = Math.min(1, Math.max(0, (A.t - 0.7) / 2.2)), ease = Math.min(1, dt * 2.5);
    R.camTargetX = h.pos.x; R.camTargetZ = h.pos.z; R.spread = 1; R.lift = dead ? -0.9 : -0.2; R.camZoom += (NEAR.age - R.camZoom) * ease; R.camY += (-1.6 - R.camY) * ease; R.camLook += (3 - R.camLook) * ease;
    h.fall = dead ? Math.min(1, h.fall + dt * 1.5) : 0;
    h.body.animate(dt * (dead ? 1 : 1 - k * 0.75), { mode: dead ? 'dead' : k > 0.35 ? 'stun' : 'idle', facing: h.facing, speed: 1, t: 0 });
    if (!dead && h.body.torso) h.body.torso.rotation.x += k * 0.35; // it stoops
    h.body.setFlash(k * 0.5, 0x9a9a92); h.sync(); // it greys
    const age = Math.round(A.from + (A.to - A.from) * k);
    if (age !== A.shown) { A.shown = age; SFX.tick(); A.el.innerHTML = this.ui.ageCount(age); A.el.classList.remove('beat'); void A.el.offsetWidth; A.el.classList.add('beat'); }
    if (dead && !A.down) { A.down = true; h.body.setEyes(null); wormShown(h.body, false); A.el.innerHTML = this.ui.ageCount(A.to, true); SFX.bell?.(0.5); }
    if (dead && h.fall >= 1 && !A.thud) { A.thud = true; dustFx(h.pos, LOOK25 ? 4 : 7, LOOK25 ? 1.1 : 1.8); addShake(0.35); SFX.fall?.() ?? SFX.thud(); }
    const p = worldToScreen(V(h.pos.x, 3.1 - h.fall * 1.3, h.pos.z)); A.el.style.left = p.x + 'px'; A.el.style.top = p.y + 'px';
    if (A.t > 5) { A.el.classList.add('gone'); setTimeout(() => A.el.remove(), 500); this.aging = null; this.changeBody(h); }
  }
  // the bodies and the film set of this world are loaded first (after a reload in the middle of the opening)
  withSet(fn) {
    const id = this.game.world.id, wait = !BAKED.ready ? BAKED.promise : LOOK25 && !setNow(id) && !this._setAsked ? (this._setAsked = true, loadSet(id)) : null;
    if (!wait) { this._setAsked = false; return fn(); }
    this.ui.loading(true, 'Lighting the candles');
    const go = () => { this.ui.loading(false); if (this.game.run) this.withSet(fn); }; wait.then(go, go);
  }
  // three bodies fall from the sky; each shows how strong it is, how tough, and how long it has left. A click: crawl in.
  // The first three are the saviour's gift, old and free. The next three have a price, and one of them starts the real run
  changeBody(old) {
    const g = this.game, r = g.run, first = (r.missionsDone || 0) < OPENING_FIGHTS;
    if (!old && !this._fieldSet) { this._fieldSet = true; return this.withSet(() => { this.changeBody(null); this._fieldSet = false; }); }
    if (!old) { // a reload brought the player back here: the same field, without the old body
      this.teardownTown(); clearFX(); buildArena(g.world); setView('box'); R.camZoom = NEAR.pick;
      this.ui.clear(); if (!first) g.openingPurse(); this.purseFrom = null;
    }
    const cx = old ? Math.max(-6, Math.min(6, old.pos.x)) : 0;
    for (const m of R.world.children) if (m.position.z > 8) m.visible = false; // the stones in front of the camera would hide a body here
    for (const x of FX.gibs) x.life = Math.max(x.life, 24); // the pieces of the swarm sink away: only bodies to choose from lie here
    const cands = this.cands = first ? g.oldBodies() : g.openingBodies();
    const bodies = cands.map((c, i) => {
      const a = new Actor(makeHostBody(c, g.world, null), { x: cx + [-5.4, 1.6, 7.4][i], z: [0.9, -1.5, 0.9][i], facing: 1, team: 'host', kind: 'host', hp: 1, weight: 'heavy' });
      a.pos.y = 16; a.fall = 1; a.mode = 'down'; a.body.setEyes(null); a.sync();
      return { a, data: c, falling: true, at: 1.1 + i * 0.45, v: 0 };
    });
    const box = document.createElement('div'); box.className = 'ob-tags'; box.innerHTML = (first ? '' : this.ui.purseTag(r.le)) + cands.map((c, i) => this.ui.bodyTag(c, i)).join('');
    document.getElementById('ui').appendChild(box);
    this.ui.act('obPick', (i) => crawlTo(this, +i));
    const purse = box.querySelector('.ob-purse b'); let from = first ? null : this.purseFrom, tick = 0; if (from != null) purse.textContent = Math.round(from);
    const tags = [...box.querySelectorAll('.ob-tag')], s = { x: 0, y: 0 }, z = this.ui.zoom || 1;
    const worm = newWorm(old ? old.pos.x - 1.3 : cx - 1, old ? old.pos.z + 0.3 : 0.6, -1); worm.eaten = old ? worm.length : 0;
    if (old) { SFX.squelch(0.9); worm.path = worm.path.map((_, i) => V(old.pos.x - 1.3 + i * 0.05, 0.35, old.pos.z)); }
    const C = startCrawl(this, { bodies, worm, pick: true, cx: cx + (LOOK25 ? 0.1 : 0.6), zoom: NEAR.pick, wide: NEAR.pick, lift: -0.3, locked: true,
      old: old && ((dt) => { old.fall = 1; old.body.setFlash(0.5, 0x9a9a92); old.sync(); }),
      onFrame: (dt, C) => {
        if (from != null) { // the purse fills up: what every worm starts a run with
          const k = Math.min(1, Math.max(0, (C.t - 0.3) / 0.9)); purse.textContent = Math.round(from + (g.run.le - from) * k);
          if (C.t - tick > 0.09) { tick = C.t; SFX.tick(); }
          if (k >= 1) { from = null; SFX.coin(); purse.parentNode.classList.add('full'); }
        }
        if (worm.eaten > 0 && C.phase === 'free') { worm.eaten = Math.max(0, worm.eaten - dt * 2.4); worm.pos.x -= dt * 1.3; worm.pos.y = 0.14; worm.pos.z += dt * 0.6; worm.track(); } // out of the old one
        bodies.forEach((b, i) => {
          if (b.falling && C.t > b.at) {
            if (!b.beam) { b.beam = true; skyBeam(b.a.pos.x - 1, b.a.pos.z, 0.95); SFX.whisper?.(); }
            b.v += 46 * dt; b.a.pos.y = Math.max(0, b.a.pos.y - b.v * dt);
            if (b.a.pos.y <= 0) { b.falling = false; dustFx(b.a.pos, LOOK25 ? 5 : 9, LOOK25 ? 1.3 : 2.2); ring(V(b.a.pos.x - 1, 0.1, b.a.pos.z), 0x9dffb0, LOOK25 ? 2.2 : 3.6, 0.5); addShake(0.5); SFX.slam?.(0.8); tags[i].classList.add('on'); }
          }
          worldToScreen(V(b.a.pos.x - 1, 1.35, b.a.pos.z), s); tags[i].style.left = s.x / z + 'px'; tags[i].style.top = s.y / z + 'px';
          tags[i].classList.toggle('hot', C.hot === b || C.target === b); tags[i].classList.toggle('off', C.phase !== 'free' && C.into !== b);
        });
        if (C.locked && C.t > 1.2 && worm.eaten <= 0 && bodies.every(b => !b.falling)) C.locked = false;
      },
      onLeap: (b) => {
        log('opening', { beat: 'chose', body: b.data.archetype, first });
        if (!first) r.reborn = true; // (saved with the body: the Black Well is next)
        g.possess(b.data, cands); from = null;
        if (purse) { purse.textContent = Math.round(r.le); box.classList.add('paid'); SFX.coin(); }
      },
      onEnter: (b) => {
        box.remove(); this.state = 'results';
        const veil = document.createElement('div'); veil.className = 'op-fade'; document.body.appendChild(veil);
        setTimeout(() => { for (const x of bodies) x.a.remove(); this.dropOldBattle(); this.town(); veil.classList.add('out'); setTimeout(() => veil.remove(), 900); }, 750);
      } });
    C.dom.push(box); this.changing = bodies;
  }
  dropOldBattle() { this.oldBattle?.dispose(); this.oldBattle = null; this.changing = null; }

  // the last step is behind: the Lord says what the run is for, the whole town opens, and the real run begins
  openingOver() { log('opening', { beat: 'over' }); this.game.endTutorial(); this.basicsTrained(); this.townOpened = true; this.bells(); }

  // ---------- Skip ----------
  // anywhere before the last body: a plain run starts from the top. After it: the run begins with everything open.
  skipTutorial() {
    const g = this.game, r = g.run; if (!r) return;
    const { parasite, decreeId } = r;
    log('opening_skip', { step: g.openStep(), state: this.state });
    if (r.reborn && g.host) {
      g.endTutorial(true); this.basicsTrained();
      if (this.state === 'town') this.ui.town();
      return;
    }
    this.stopOpening();
    this.startRun(parasite, decreeId, false);
  }
  stopOpening() {
    this.clearMarks(); this.teach.clear(); this.firstFight = null; this.freezeT = 0; this.aging?.el.remove(); this.aging = null;
    stopRescue(this); endCrawl(this); this.intro = null; this._fieldSet = this._setAsked = false;
    this.training = this.trainSet = null; document.body.classList.remove('practice'); this.ui.trainingBarRemove();
    this.state = 'results'; // nothing of the opening runs on behind the next screen
    for (const x of this.changing || []) x.a.remove();
    this.battle?.dispose(); this.battle = null; this.dropOldBattle();
    document.querySelectorAll('.op-fade, .crawl-ghost, .age-count').forEach(e => e.remove());
    this.ui.stopStory?.(); clearFX(); R.camLook = 4;
  }
}
