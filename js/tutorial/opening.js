// PARAXITICAL — the App, the opening: about three minutes of play that a child can follow without reading
// (December 25, Omer: "clear for anyone, even a 5 year old kid"; it replaces the longer one of December 24).
//   Crawl     you are a worm on the floor, with an arrow that says YOU. A body lies there: crawl in, it gets up.
//   Fight 1   the body hits and hits, and nobody dies: it can only push. The world stops and a picture of a mouse shows the
//             player's part (coach.js): HOLD a foe, THROW! it into another. Four more, two at a time. Then a giant walks in
//             and breaks the body with one blow; a mage falls from the sky, HOLDs the giant and THROWs it away: YOU, ONE DAY! (giant.js).
//   Choice    PICK ONE: two bodies fall from the sky, one big, one small. Free, young, and the player keeps the one they pick.
//   Fight 2   straight away, in the new body: four foes and a powder keg. Their green fire flies into the player's purse.
//   Town      one place is lit, WEAPONS: two clicks, shown by a hand.
//   Goal      BEAT ALL 3: the giant again, and two dark shapes beside it. That is the game.
//   Town      one button is lit, FIGHT, and it starts the first real fight. From here the run is a run like any other
//             (Game.beginRun); its town opens one place at a time (Game.openNext).
// The most words ever on the screen: YOU, HOLD, THROW!, AGAIN!, YOU, ONE DAY!, PICK ONE, WEAPONS, BEAT ALL 3, FIGHT. A friendly voice says
// each of them once, for whoever can't read.
// The player does all of the killing: whoever only watches never wins, and never loses either.
// It plays on a profile's first run, and again from Settings or How to play. What it leaves out is shown when it comes:
// armour, the Cathedral, contracts, old age and the Black Well (Game.openNext), and the first heavy foe a worm with Ground
// meets is where Ground and the lift are taught (heavyTeach).
// These methods are part of the App class (js/main.js joins them in with mixin).
import * as THREE from 'three';
import { R, setView, worldToScreen, addShake } from '../engine/render.js';
import { FX, clearFX, ring, dustFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { buildArena } from '../world/scenes.js';
import { loadSet, setNow } from '../world/set25.js';
import { makeHostBody } from '../battle/actors.js';
import { Actor, PropBody, flat, LANE } from '../battle/parts.js';
import { BAKED } from '../sculpt/dress25.js';
import { TRAINING } from '../game/data.js';
import { log } from './teach.js';
import { youGone } from './coach.js';
import { startGiant, stopGiant } from './giant.js';
import { startCrawl, endCrawl, newWorm, wormShown, skyBeam } from './crawl.js';

// the foes of the two fights, two at a time: one is thrown into the other (light ones only, nothing here is too heavy)
const PAIRS = { 1: [['ghoul', 'grunt'], ['grunt', 'ghoul']], 2: [['grunt', 'ghoul'], ['ghoul', 'grunt']] };
const SOFT = 16;        // their health: one good throw ends both
const WATCH = 4.5;      // seconds the body fights alone before the player's part is shown
const STUCK = 4;        // seconds of nothing before the picture comes back
// how near the lens comes: over the crawling worm, and back for the new bodies
const NEAR = LOOK25 ? { start: 1.6, crawl: 1.3, pick: 0.95 } : { start: BATTLE_ZOOM * 1.9, crawl: BATTLE_ZOOM * 1.55, pick: BATTLE_ZOOM * 1.02 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class AppOpening {
  // where a saved opening goes on from
  resumeOpening() {
    const g = this.game, step = g.openStep();
    if (!g.host) return this.changeBody(null);
    if (step === 'crawl') return this.startOpening();
    this.openingNext();
  }
  // the next step, from any screen between two of them
  openingNext() {
    const step = this.game.openStep();
    if (step === 'fight2') return this.embark(this.openingMission(), null);
    if (step === 'goal') return this.openingGoal();
    this.town();
  }
  openingMission() {
    const g = this.game, n = (g.run.missionsDone || 0) + 1;
    const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1, small: true });
    return Object.assign(m, { waves: [[]], lesson: n, title: '', boss: null, elite: null, tomeChance: 0, years: 0, reward: 0, xpBonus: 0, satBase: 0 }); // (the script sends the foes)
  }
  // the first fight: no board before it, the player is put straight on the floor
  startOpening() {
    const g = this.game;
    this.basicsTrained();
    // the places the opening leads through are learned by using them: they don't glow NEW afterwards (js/ui/stations.js)
    for (const id of ['missions', 'weaponsmith']) g.meta.seenTips['station_' + id] = true;
    g.saveMeta();
    this.ui.clear();
    this.embark(this.openingMission(), null);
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
  startOpeningFight(n) {
    const b = this.battle, F = this.firstFight = { n, beat: '', t: 0, idle: 0, left: PAIRS[n].map(p => p.slice()), throws: 0 };
    b.nextWave = () => {}; b.noFoeIntro = true;
    b.easyThrow = true; b.throwN = 0;          // a small flick is a throw here, and it finds a foe (js/battle/grab.js)
    b.cdMul = () => (n === 1 ? 0.12 : 0.3);    // hardly any wait between two throws: 0.6 s, then 1.5 s
    // the body only pushes: every kill is the player's. And it can't fall: nobody loses by watching
    const hurt = b.hurtHost.bind(b), damage = b.damage.bind(b);
    b.hurtHost = (dmg, src) => hurt(Math.min(dmg, b.host.hpMax * 0.04, Math.max(0, b.host.hp - b.host.hpMax * 0.5)), src);
    b.damage = (e, dmg, o = {}) => {
      if (o.source === 'host' && !e.dead) { dmg = Math.min(dmg, 5, Math.max(0, e.hp - 6)); e.pos.x += (o.dir?.x || 0) * 0.9; e.attackCd = Math.max(e.attackCd, 0.8); }
      return damage(e, dmg, o);
    };
    const spawn = b.spawnEnemy.bind(b);
    b.spawnEnemy = (type, side, x) => { const e = spawn(type, side, x); e.hp = e.hpMax = SOFT; e.speed *= 1.25; return e; };
    for (const p of b.props) p.remove(); b.props = [];
    if (n === 1) return this.openingCrawl(); // a bare floor: nothing between the worm and the body
    const keg = new Actor(new PropBody('keg'), { x: b.host.pos.x + 4.5, z: LANE, team: 'prop', kind: 'keg', hp: 1, weight: 'light' }); keg.prop = 'keg'; keg.mode = 'idle'; b.props.push(keg);
    this.openingBeat('free'); this.nextPair();
  }
  openingBeat(beat) {
    const F = this.firstFight, b = this.battle; if (!F || !b) return;
    F.beat = beat; F.t = F.idle = 0; F.help = false;
    log('opening', { fight: F.n, beat });
    if (beat === 'watch') { // one foe to hit, and soon a second one behind it
      b.spawnQueue.push({ t: 0.1, type: 'grunt', side: 1 }, { t: 1.6, type: 'ghoul', side: 1 });
    }
  }
  nextPair() {
    const F = this.firstFight, b = this.battle, p = F.left.shift(); if (!p) return;
    p.forEach((type, i) => b.spawnQueue.push({ t: 0.5 + i * 0.7, type, side: 1 }));
  }
  updateOpeningFight(dt) {
    const F = this.firstFight, b = this.battle, C = this.coach; if (!F || !b) return;
    if (b.result) { C.clear(); this.firstFight = null; return; }
    F.t += dt;
    const near = (e) => flat(e.pos, b.host.pos), foes = b.enemies.filter(e => !e.dead && !(e.entering > 0.3)).sort((a, c) => near(a) - near(c));
    const held = b.grab?.actors[0] || null, other = foes.find(e => e !== held && !e.grabbed);
    // a real throw, not a click and not a drop: that is what counts
    if (b.throwN > F.throws) {
      F.throws = b.throwN; F.idle = 0; F.help = false; C.clear(); SFX.good?.();
      if (F.beat === 'teach') { SFX.say('yes'); b.lessonSlow = 0; this.openingBeat('free'); F.first = true; }
      return;
    }
    // while the player's part is shown the second foe keeps its distance: there has to be somebody to throw at
    if (F.beat !== 'free' && other && foes.length > 1 && !other.airborne) { const o = held ? other : foes[1], x = b.host.pos.x + 4.2; if (o.pos.x > b.host.pos.x) o.pos.x = Math.max(o.pos.x, x); }
    // and the body stands still while a foe hangs in the hand: the way to throw it doesn't run off
    if (F.beat === 'teach' && held) b.host.pos.x = F.at ??= b.host.pos.x; else F.at = null;
    if (F.beat === 'watch') { // it fights by itself: seen, not said
      if (F.t > WATCH && foes.length > 1 && near(foes[0]) < 4) { this.openingBeat('teach'); SFX.say('hold'); document.getElementById('hud')?.classList.add('gifted'); }
      return;
    }
    if (F.beat === 'teach') { // the world all but stops until the player has thrown one
      if (held && !F.held) { F.held = true; SFX.good?.(); SFX.say('throw'); }
      if (!held) F.held = false;
      const lying = foes.some(e => e.airborne || e.down > 0 || e.getup > 0);
      b.lessonSlow = held ? 0.45 : lying ? 0.7 : 0.04;
      if (held) C.show('throw', held, other); else if (foes[0]) C.show('hold', b.ready('grasp', true) ? F.on = foes.includes(F.on) ? F.on : foes[0] : foes[0]);
      if (foes.length + b.spawnQueue.length < 2) b.spawnQueue.push({ t: 0.2, type: 'grunt', side: 1 });
      return;
    }
    // the rest of the fight is the player's. The picture comes back after a while of nothing, or when a foe hangs in the hand
    const waiting = !held && foes.length > 0 && near(foes[0]) < 8 && b.ready('grasp', true);
    F.idle = waiting || held ? F.idle + dt : 0;
    if (F.idle > (held ? 1.5 : STUCK)) F.help = true;
    if (F.help && held && other) C.show('throw', held, other); else if (F.help && foes[0] && !held) C.show('hold', foes[0]); else C.clear();
    b.lessonSlow = F.help && !held ? 0.3 : 0;
    const dead = !foes.length && !b.spawnQueue.length && !b.enemies.some(e => !e.dead);
    if (!dead) { F.clear = 0; return; }
    if ((F.clear = (F.clear || 0) + dt) < (F.left.length ? 0.5 : 1.1)) return;
    F.clear = 0;
    if (F.left.length) { this.nextPair(); if (F.n === 1 && F.first) { F.first = false; this.ui.bigWord('AGAIN!'); SFX.say('again'); } return; }
    if (F.n === 1) startGiant(this, (worm) => this.bodyFell(worm)); else { this.firstFight = null; C.clear(); b.win(); }
  }
  // a foe was clicked and let go at once: show again that the button STAYS down (js/battle/grab.js)
  tapped() { const F = this.firstFight; if (!F) return; F.help = true; F.idle = STUCK; this.coach.again(); log('tap', { fight: F.n, beat: F.beat }); }

  // ---------- too heavy: a weight hangs over every foe the worm can't lift ----------
  // In every fight, not only the opening's, until the player has once lifted one. A worm that has learned Ground sees an
  // arrow under the weight; the first heavy it knocks down is held up as a lesson: now it can be thrown like the rest.
  heavyTeach() {
    const b = this.battle, g = this.game, tips = g.meta.seenTips, T = this.teach;
    if (!b || b.result || tips.liftedHeavy || g.meta.skipLessons || this.training || this.intro) return this.clearMarks();
    if (!b.heavyWatch) { // reaching for one: its weight shakes, so "not this one" needs no reading
      b.heavyWatch = true; const down = b.pointerDown.bind(b);
      b.pointerDown = (x, y, btn) => { down(x, y, btn); const e = b.pointer.downOn; if (b.pointer.down && e && !e.dead && e.weight === 'heavy' && !e.grabbable()) this.tooHeavy(e); };
    }
    if (b.grab?.actors.some(a => a.weight === 'heavy' && !a.dead)) { tips.liftedHeavy = true; g.saveMeta(); return; }
    this.heavyMarks(b);
    const id = b.has('hurl') ? 'hurl' : 'grasp'; // (a worm without Hurl throws with Grasp alone)
    if (T.lessonNow || b.liftAsked || !b.has('ground') || !b.has(id) || !b.canUse(id)) return;
    const k = b.enemies.find(e => !e.dead && !e.boss && e.weight === 'heavy' && e.pinT > 0 && e.grabbable() && !e.grabbed);
    if (k) b.liftAsked = T.lesson(id, { words: 'NOW THROW IT', target: k, again: false });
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
    SFX.say('you', 0.5);
    startCrawl(this, { bodies: [{ a: h, data: this.game.host }], from: { x: -5.2, z: 0 }, dir: 1, cx: -1.2, zoom: NEAR.crawl,
      onEnter: () => { this.intro = null; this.state = 'battle'; h.mode = 'idle'; h.fall = 0; SFX.good?.(); this.openingBeat('watch'); } });
  }

  // ---------- after fight 2 ----------
  // the green fire of the dead flies into the purse, and the purse is just enough for a weapon and the run after it
  openingWon(b) {
    const g = this.game, r = g.run, O = g.constructor.OPENING;
    this.state = 'results'; this.news = []; this.ui.missions = null;
    r.sat = r.satPeak = 0; r.boonsPending = 0; r.xp = 0; // nothing but the fire: no favour, no XP
    const from = O.le, to = r.le = O.le + O.pay; g.saveRun();
    const at = [...b.corpses, ...b.enemies].slice(0, 6).map(e => worldToScreen(e.center)); if (!at.length) at.push(worldToScreen(b.host.center));
    this.ui.fireToPurse(at.map(p => ({ x: p.x, y: p.y })), from, to, () => { b.dispose(); document.body.classList.remove('victory'); this.openingNext(); });
  }
  // what the whole run is for, in one picture: the giant that broke the first body, and two more
  openingGoal() {
    this.state = 'results'; this.teardownTown(); this.ui.clear();
    log('opening', { beat: 'goal' });
    this.ui.goalScene(() => this.openingOver());
  }

  // ---------- the body is broken, and the worm needs another ----------
  // the fight is over and its field stays: the dead body, and room for the new ones
  clearField() {
    const b = this.battle; b.result = { win: true };
    this.oldBattle = b; this.battle = null; this.news = []; this.ui.missions = null;
    this.teach.clear(); this.coach.clear(); this.ui.clearHint(); this.ui.root.innerHTML = ''; this.ui.hudEl = null;
    document.body.classList.remove('dying', 'victory');
    for (const e of b.enemies) e.remove(); b.enemies = []; b.corpses = [];
    for (const p of b.props) p.remove(); b.props = [];
  }
  bodyFell(out) { // out: the worm, already beside its broken body (giant.js)
    const g = this.game, h = this.battle.host;
    log('opening', { fight: 1, beat: 'broken' });
    this.clearField(); R.hurtTarget = 0;
    g.run.missionsDone = 1; g.endHost('battle'); g.saveRun();
    h.body.setEyes(null); wormShown(h.body, false);
    this.changeBody(h, out);
  }
  // the bodies and the film set of this world are loaded first (after a reload in the middle of the opening)
  withSet(fn) {
    const id = this.game.world.id, wait = !BAKED.ready ? BAKED.promise : LOOK25 && !setNow(id) && !this._setAsked ? (this._setAsked = true, loadSet(id)) : null;
    if (!wait) { this._setAsked = false; return fn(); }
    this.ui.loading(true, 'Lighting the candles');
    const go = () => { this.ui.loading(false); if (this.game.run) this.withSet(fn); }; wait.then(go, go);
  }
  // two bodies fall from the sky, a big one and a small one: a click, and the worm crawls in. Nothing to read, nothing to
  // pay, and no wrong choice. It is the body the real run begins with
  changeBody(old, out = null) {
    const g = this.game;
    if (!old && !this._fieldSet) { this._fieldSet = true; return this.withSet(() => { this.changeBody(null); this._fieldSet = false; }); }
    if (!old) { // a reload brought the player back here: the same field, without the old body
      this.teardownTown(); clearFX(); buildArena(g.world); setView('box'); R.camZoom = NEAR.pick; this.ui.clear();
    }
    const cx = old ? Math.max(-6, Math.min(6, old.pos.x)) : 0;
    for (const m of R.world.children) if (m.position.z > 8) m.visible = false; // the stones in front of the camera would hide a body here
    for (const x of FX.gibs) x.life = Math.max(x.life, 24); // the pieces of the fight sink away: only bodies to choose from lie here
    const cands = this.cands = g.openingBodies();
    // all on one line, so neither may land on the old body: one falls on each side of it
    const dx = old ? (old.facing > 0 ? 0 : 2) : 0, spots = [cx + dx - 3.4, cx + dx + 4.4];
    const bodies = cands.map((c, i) => {
      const a = new Actor(makeHostBody(c, g.world, null), { x: spots[i], z: 0, facing: 1, team: 'host', kind: 'host', hp: 1, weight: 'heavy' });
      a.pos.y = 16; a.fall = 1; a.mode = 'down'; a.body.setEyes(null); a.sync();
      return { a, data: c, falling: true, at: 0.7 + i * 0.45, v: 0 };
    });
    const box = document.createElement('div'); box.className = 'pick-one'; box.innerHTML = '<b>PICK ONE</b>'; document.body.appendChild(box);
    const worm = out || newWorm(old ? old.pos.x - old.facing * 1.3 : cx - 1, 0, -1); if (!out) worm.eaten = old ? worm.length : 0;
    if (old && !out) { SFX.squelch(0.9); worm.path = worm.path.map((_, i) => V(old.pos.x - old.facing * 1.3 + i * 0.05, 0.35, old.pos.z)); }
    const C = startCrawl(this, { bodies, worm, shed: old, pick: true, cx, zoom: NEAR.pick, wide: NEAR.pick, lift: -0.3, locked: true,
      old: old && ((dt) => { old.fall = 1; old.body.setFlash(0.5, 0x9a9a92); old.sync(); }),
      onFrame: (dt, C) => {
        if (worm.eaten > 0 && C.phase === 'free') { worm.eaten = Math.max(0, worm.eaten - dt * 2.4); worm.pos.y = 0.14 + Math.min(0.5, worm.eaten); worm.pos.x -= dt * 0.8; worm.track(); } // out of the old one
        bodies.forEach((b) => {
          if (!b.falling || C.t <= b.at) return;
          if (!b.beam) { b.beam = true; skyBeam(b.a.pos.x - 1, b.a.pos.z, 0.95); SFX.whisper?.(); }
          b.v += 46 * dt; b.a.pos.y = Math.max(0, b.a.pos.y - b.v * dt);
          if (b.a.pos.y <= 0) { b.falling = false; dustFx(b.a.pos, LOOK25 ? 5 : 9, LOOK25 ? 1.3 : 2.2); ring(V(b.a.pos.x - 1, 0.1, b.a.pos.z), 0x9dffb0, LOOK25 ? 2.2 : 3.6, 0.5); addShake(0.5); SFX.slam?.(0.8); }
        });
        if (C.locked && C.t > 1 && worm.eaten <= 0 && bodies.every(b => !b.falling)) { C.locked = false; box.classList.add('on'); SFX.say('pick'); }
        if (C.phase !== 'free') box.classList.remove('on');
      },
      onLeap: (b) => { log('opening', { beat: 'chose', body: b.data.archetype }); g.possess(b.data, cands); SFX.good?.(); },
      onEnter: () => {
        this.state = 'results'; // straight into the next fight
        const veil = document.createElement('div'); veil.className = 'op-fade'; document.body.appendChild(veil);
        setTimeout(() => { if (this.changing !== bodies) return veil.remove(); for (const x of bodies) x.a.remove(); this.dropOldBattle(); this.openingNext(); veil.classList.add('out'); setTimeout(() => veil.remove(), 900); }, 750);
      } });
    C.dom.push(box); this.changing = bodies;
  }
  dropOldBattle() { this.oldBattle?.dispose(); this.oldBattle = null; this.changing = null; }

  // the last picture is behind: the real run begins, in a town that opens slowly (Game.openNext)
  openingOver() { log('opening', { beat: 'over' }); this.game.endTutorial(); this.basicsTrained(); this.town(); }

  // ---------- Skip ----------
  // before the purse is full: a plain run starts from the top. After it: the run goes on with everything open.
  skipTutorial() {
    const g = this.game, r = g.run; if (!r) return;
    const { parasite, decreeId } = r;
    log('opening_skip', { step: g.openStep(), state: this.state });
    if (r.missionsDone > 1 && g.host) {
      this.ui.stopStory?.(); this.battle?.dispose(); this.battle = null; document.body.classList.remove('victory');
      g.endTutorial(true); this.basicsTrained();
      return this.town();
    }
    this.stopOpening();
    this.startRun(parasite, decreeId, false);
  }
  stopOpening() {
    this.clearMarks(); this.teach.clear(); this.coach.clear(); youGone(this); this.firstFight = null; this.freezeT = 0;
    stopGiant(this); endCrawl(this); this.intro = null; this._fieldSet = this._setAsked = false;
    this.training = this.trainSet = null; document.body.classList.remove('practice', 'victory'); this.ui.trainingBarRemove();
    this.state = 'results'; // nothing of the opening runs on behind the next screen
    for (const x of this.changing || []) x.a.remove();
    this.battle?.dispose(); this.battle = null; this.dropOldBattle();
    document.querySelectorAll('.op-fade, .crawl-ghost, .big-word').forEach(e => e.remove());
    this.ui.stopStory?.(); clearFX(); R.camLook = 4;
  }
}
