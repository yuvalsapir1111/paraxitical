// PARAXITICAL — the App, the opening: about five minutes of play that show the whole game without explaining it
// (December 23; modelled on Swords and Sandals: you fight, you come home, one more place is open).
//   Fight 1   you are a worm on the floor. A body lies there: crawl in, it gets up. It strikes by itself; you walk it
//             (WASD), dodge with it (Space), pick a foe up and let go.
//   Story     three bells burn the Lord. Silence them (js/ui/story.js bellsScene).
//   Town      only the Cathedral is lit: the fight paid just enough XP for the first gift, Hurl.
//   Fight 2   throw them; and a knight too heavy to lift.
//   Town      the Weaponsmith is lit: what the worm can't lift, the body has to cut down.
//   Fight 3   on your own; then a swarm no worm could beat, and one of the Lord's own comes down and ends it
//             (rescue.js). The body, old from the start, dies of age in front of you.
//   Choice    three bodies fall from the sky: strong and old, good and dear, young and weak. Crawl into one.
//   Town      the Armourer and a real Mission Board. After that fight the whole town is open and the opening is over.
// It plays on a profile's first run, and again from Settings.
// It shows the game and does not speed it up (December 23, second playtest: too many powers too soon). The worm leaves
// it exactly as strong as it left the three tutorial fights this replaced: see Game.OPENING. The one thing handed out is
// the XP for Hurl, which those fights gave for nothing. Everything else is earned later, at the game's own pace, and is
// shown when it comes: the first heavy foe a worm with Ground meets is where Ground and the lift are taught (heavyTeach).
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
import { TRAINING, SKILL_TREE } from '../game/data.js';
import { log } from './teach.js';
import { startRescue, stopRescue } from './rescue.js';
import { startCrawl, endCrawl, newWorm, wormShown, skyBeam, crawlTo } from './crawl.js';

export const OPENING_FIGHTS = 3;
// what each fight sends once its script lets the waves go. The pay and the years are those of any small job (makeMission)
const FIGHT = {
  1: [['grunt', 'ghoul', 'grunt']],
  2: [['grunt', 'ghoul', 'knight', 'grunt', 'ghoul']],
  3: [['grunt', 'ghoul', 'grunt'], ['knight', 'zealot', 'grunt', 'ghoul']],
};
// a little on top, so each fight pays what the tutorial fight in its place used to: 29, 55, 37 XP and 37, 58, 38 essence
const TOP_UP = { 2: { xp: 12, le: 14 }, 3: { xp: 6, le: 5 } };
// how near the lens comes: over the crawling worm, to the dying body, and back for the three new ones
const NEAR = LOOK25 ? { start: 1.6, crawl: 1.3, age: 1.45, pick: 0.78 } : { start: BATTLE_ZOOM * 1.9, crawl: BATTLE_ZOOM * 1.55, age: BATTLE_ZOOM * 1.75, pick: BATTLE_ZOOM * 1.02 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class AppOpening {
  // the scripted fights are still ahead
  inOpening() { const r = this.game.run; return !!r?.tutorial && (r.missionsDone || 0) < OPENING_FIGHTS; }
  // where a saved opening goes on from
  resumeOpening() {
    const g = this.game, n = g.run.missionsDone || 0;
    if (!g.host) return this.changeBody(null);
    if (n === 0) return this.startOpening(1);
    if (n === 1 && !g.run.bellsTold) { this.state = 'results'; return this.bells(); }
    this.town();
  }
  startOpening(n) {
    const g = this.game, r = g.run, L = FIGHT[n];
    if (!L || !g.host) return this.town();
    if (n > 1 && !(r.spells.hurl > 0)) { r.xp = Math.max(0, r.xp - SKILL_TREE.hurl.cost); r.spells.hurl = 1; g.saveRun(); } // walked past the Cathedral: the gift comes along
    const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1, small: true });
    Object.assign(m, { waves: L.map(w => w.slice()), title: '', lesson: n, boss: null, elite: null, tomeChance: 0 });
    m.xpBonus += TOP_UP[n]?.xp || 0; m.reward += TOP_UP[n]?.le || 0;
    this.basicsTrained();
    // the places the opening leads through are learned by using them: no cards on their doors (js/ui/stations.js)
    for (const id of ['missions', 'weaponsmith', 'worm', 'armourer', 'host']) g.meta.seenTips['station_' + id] = true;
    g.saveMeta();
    this.ui.clear();
    this.embark(m, null);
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
    // (the last fight never runs out of waves: the swarm comes instead of a win)
    b.nextWave = () => { if (F.beat === 'use' && !(n === OPENING_FIGHTS && b.waveIdx >= b.waves.length - 1)) next(); };
    const hurt = b.hurtHost.bind(b);
    b.hurtHost = (dmg, src) => hurt(Math.min(dmg, Math.max(0, b.host.hp - b.host.hpMax * 0.3)), src);
    if (n === 1) { for (const p of b.props) p.remove(); b.props = []; this.openingCrawl(); } // a bare floor: nothing between the worm and the body
    else this.openingBeat(n === 2 ? 'throw' : 'use');
  }
  openingBeat(beat) {
    const F = this.firstFight, b = this.battle; if (!F || !b) return;
    F.beat = beat; F.t = 0;
    log('opening', { fight: F.n, beat });
    const lesson = beat === 'lift' || beat === 'throw';
    b.host.dmg = F.hostDmg * (lesson ? 0.04 : 1); // the body holds back while a foe is meant for the worm
    if (beat === 'alone') { const e = F.first = b.spawnEnemy('grunt', 1); e.hp = e.hpMax = 16; e.pos.x = Math.min(e.pos.x, b.host.pos.x + 11); }
    if (beat === 'steer') { F.from = b.host.pos.clone(); F.walked = 0; this.teach.words('<b>WASD · WALK</b>'); }
    if (beat === 'dodge') { F.dodge0 = b.dodges || 0; this.teach.words('<b>SPACE · DODGE</b>'); }
    if (lesson) { F.casts = this.throws(); for (let i = 0; i < 2; i++) b.spawnQueue.push({ t: 0.1 + i * 0.7, type: 'grunt', side: 1 }); }
    if (beat === 'use') { this.teach.words(null); F.next(); }
  }
  throws() { const s = this.teach.stats('hurl'); return s.prompted + s.unprompted; }
  updateOpeningFight(dt) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    if (b.result) { this.firstFight = null; return; }
    F.t += dt;
    const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    const near = (e, d) => flat(e.pos, b.host.pos) < d;
    if (F.beat === 'alone') { // it fights by itself: seen, not said
      if (F.first.dead && (F.done = (F.done || 0) + dt) > 0.9) this.openingBeat(LOOK25 ? 'steer' : 'lift');
      return;
    }
    // the body's own steps: walk a little, dodge once. Anyone who never touches the keys is not held up
    if (F.beat === 'steer') { F.walked += flat(b.host.pos, F.from); F.from.copy(b.host.pos); if (F.walked > 3 || F.t > 10) this.openingBeat('dodge'); return; }
    if (F.beat === 'dodge') { if (((b.dodges || 0) > F.dodge0 && (F.slid = (F.slid || 0) + dt) > 0.6) || F.t > 8) { T.words(null); this.openingBeat('lift'); } return; }
    if (F.beat === 'lift' || F.beat === 'throw') {
      const up = F.beat === 'lift';
      if (up && b.grab && !F.held) { F.held = true; T.words('<b>LIFT · LET GO</b>'); } // the path is gone once a foe is held
      if (!T.lessonNow && (up ? F.held && !b.grab : this.throws() > F.casts)) return this.openingBeat('use'); // (also when found out alone)
      const free = foes.filter(e => e.grabbable() && !e.grabbed);
      if (free.length + b.spawnQueue.length < (b.grab ? 1 : 2)) b.spawnQueue.push({ t: 0.3, type: 'grunt', side: 1 });
      if (!T.lessonNow && !b.grab && b.ready('grasp', true) && free.some(e => near(e, 7))) T.lesson(up ? 'grasp' : 'hurl', { again: false });
      return;
    }
    // the last fight: its last wave is nearly down, so the swarm comes, and then the saviour
    if (F.n === OPENING_FIGHTS && b.waveIdx >= b.waves.length - 1 && !b.spawnQueue.length && foes.length <= 1) { startRescue(this, () => this.bodyDies()); }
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
  // what it paid and the years it took, in one picture; then the story, or home
  openingWon(b, rep, before) {
    const g = this.game, n = this.mission.lesson, r = g.run, h = g.host;
    this.state = 'results'; this.news = []; this.ui.missions = null;
    r.opPaid = (r.opPaid || 0) + r.le - before.le;
    if (n === 1) { r.xp += SKILL_TREE.hurl.cost; rep.xp += SKILL_TREE.hurl.cost; } // the first gift, already paid for
    g.saveRun();
    const home = () => { b.dispose(); this.town(); };
    this.ui.spoils({ host: h, from: before.age, to: h.age, icon: n === 1 ? 'xp' : 'essence', n: n === 1 ? rep.xp : Math.max(0, Math.round(r.le - before.le)) }, // what it paid that the next place in town takes
      () => { if (n === 1) { b.dispose(); this.bells(); } else home(); });
  }
  // what the whole run is for, told once in pictures: three bells burn the Lord, three great ones ring them
  bells() { this.ui.clear(); this.ui.bellsScene({}, () => { this.game.run.bellsTold = true; this.game.saveRun(); this.town(); }); }

  // ---------- the body dies of age, and the worm needs another ----------
  bodyDies() {
    const g = this.game, b = this.battle, h = b.host, hd = g.host;
    b.result = { win: true };
    const from = hd.age, name = hd.name, r = g.run, old = r.le, le0 = this.leBefore ?? r.le;
    const rep = g.finishMission(this.mission, null, b); // the years pass: this body was old when the worm found it
    this.oldBattle = b; this.battle = null; this.news = []; this.ui.missions = null;
    this.ui.root.innerHTML = ''; this.ui.hudEl = null;
    document.body.classList.remove('dying', 'victory');
    log('opening', { fight: 3, beat: 'old_age' });
    if (!rep.hostDied) g.endHost('age');
    r.opPaid = (r.opPaid || 0) + r.le - le0; r.stats.oldAge = 0; // (a death the story wrote earns nothing)
    g.openingPurse(); this.purseFrom = old; // the borrowed body is gone: from here the run is like any other
    for (const e of b.enemies) e.remove(); b.enemies = []; b.corpses = [];
    for (const p of b.props) p.remove(); b.props = []; // the new bodies need a clear floor
    const el = document.createElement('div'); el.className = 'age-count'; el.innerHTML = this.ui.ageCount(from); document.body.appendChild(el);
    this.state = 'aging';
    this.aging = { t: 0, h, el, from, to: hd.age, shown: from, name };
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
  // three bodies fall from the sky; each shows how strong it is, how tough, and how long it has left. A click: crawl in
  changeBody(old) {
    const g = this.game;
    if (LOOK25 && !old && !setNow(g.world.id) && !this._bodySet) { // the film set of this world first
      this._bodySet = true; this.ui.loading(true, 'Lighting the candles');
      const go = () => { this.ui.loading(false); if (this.game.run) this.changeBody(null); this._bodySet = false; }; loadSet(g.world.id).then(go, go); return;
    }
    if (!old) { // a reload brought the player back here: the same field, without the old body
      this.teardownTown(); clearFX(); buildArena(g.world); setView('box'); R.camZoom = NEAR.pick;
      this.ui.clear(); g.openingPurse(); this.purseFrom = null;
    }
    const cx = old ? Math.max(-6, Math.min(6, old.pos.x)) : 0;
    for (const m of R.world.children) if (m.position.z > 8) m.visible = false; // the stones in front of the camera would hide a body here
    for (const x of FX.gibs) x.life = Math.max(x.life, 24); // the pieces of the swarm sink away: only bodies to choose from lie here
    const cands = this.cands = g.openingBodies();
    const bodies = cands.map((c, i) => {
      const a = new Actor(makeHostBody(c, g.world, null), { x: cx + [-5.4, 1.6, 7.4][i], z: [0.9, -1.5, 0.9][i], facing: 1, team: 'host', kind: 'host', hp: 1, weight: 'heavy' });
      a.pos.y = 16; a.fall = 1; a.mode = 'down'; a.body.setEyes(null); a.sync();
      return { a, data: c, falling: true, at: 1.1 + i * 0.45, v: 0 };
    });
    const box = document.createElement('div'); box.className = 'ob-tags'; box.innerHTML = this.ui.purseTag(g.run.le) + cands.map((c, i) => this.ui.bodyTag(c, i)).join('');
    document.getElementById('ui').appendChild(box);
    this.ui.act('obPick', (i) => crawlTo(this, +i));
    const purse = box.querySelector('.ob-purse b'); let from = this.purseFrom, tick = 0; if (from != null) purse.textContent = Math.round(from);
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
      onLeap: (b) => { log('opening', { beat: 'chose', body: b.data.archetype }); g.possess(b.data, cands); g.touch('host'); from = null; purse.textContent = Math.round(g.run.le); box.classList.add('paid'); SFX.coin(); },
      onEnter: (b) => {
        box.remove(); this.state = 'results';
        const veil = document.createElement('div'); veil.className = 'op-fade'; document.body.appendChild(veil);
        setTimeout(() => { for (const x of bodies) x.a.remove(); this.dropOldBattle(); this.town(); veil.classList.add('out'); setTimeout(() => veil.remove(), 900); }, 750);
      } });
    C.dom.push(box); this.changing = bodies;
  }
  dropOldBattle() { this.oldBattle?.dispose(); this.oldBattle = null; this.changing = null; }

  // the last scripted step is behind: the whole town opens, and the run simply goes on
  openingOver() { this.game.endTutorial(); this.basicsTrained(); this.townOpened = true; }

  // ---------- Skip ----------
  // anywhere before the new body: a plain run starts from the top. After it: the run goes on with everything open.
  skipTutorial() {
    const g = this.game, r = g.run; if (!r) return;
    const { parasite, decreeId } = r, keep = (r.missionsDone || 0) >= OPENING_FIGHTS && g.host;
    log('opening_skip', { missionsDone: r.missionsDone, state: this.state });
    if (keep) {
      g.endTutorial(true); this.basicsTrained();
      if (this.state === 'town') this.ui.town();
      return;
    }
    this.stopOpening();
    this.startRun(parasite, decreeId, false);
  }
  stopOpening() {
    this.clearMarks(); this.teach.clear(); this.firstFight = null; this.aging?.el.remove(); this.aging = null;
    stopRescue(this); endCrawl(this); this.intro = null;
    this.state = 'results'; // nothing of the opening runs on behind the next screen
    for (const x of this.changing || []) x.a.remove();
    this.battle?.dispose(); this.battle = null; this.dropOldBattle();
    document.querySelectorAll('.op-fade, .crawl-ghost, .age-count').forEach(e => e.remove());
    this.ui.stopStory?.(); clearFX(); R.camLook = 4;
  }
}
