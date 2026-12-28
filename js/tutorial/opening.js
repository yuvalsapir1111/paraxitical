// PARAXITICAL — the App, the opening: about three minutes of play that a child can follow without reading
// (December 25, Omer: "clear for anyone, even a 5 year old kid"; it replaces the longer one of December 24).
//   Crawl     you are a worm on the floor, with an arrow that says YOU. A body lies there: click it, and it gets up.
//   Fight 1   the body hits and hits, and nobody dies: it can only push. The world stops and a picture of a mouse shows the
//             player's part (coach.js): HOLD a foe, THROW! it into another. Four more, two at a time. Then a giant walks in
//             and calls up a swarm the body can't hold; a mage ends it, throws down three new bodies, a click takes one, and he says who sent him (giant.js).
//   Fight 2   straight away: four foes gather, too many for one throw, and a powder keg stands before them: HOLD it, THROW! it into
//             the middle (December 27). Then the mage's gift: two more foes, and the mouse shows a line to DRAW down over each (drawBeat, December 27).
//             Their green fire flies into the player's purse.
//   Town      one place is lit, WEAPONS: two clicks, shown by a hand.
//   Goal      KILL THE 3 TRAITORS: the giant again and two more under the Eye. That is the game.
//   Town      one button is lit, FIGHT, and it starts the first real fight. From here the run is a run like any other
//             (Game.beginRun); its town opens one place at a time (Game.openNext).
// The most words ever on the screen: YOU, THE BODY FIGHTS BY ITSELF, HOLD, THROW!, AGAIN!, DRAW!, A NEW POWER, USE MY POWER. CLICK!, THAT BODY IS DEAD. TAKE A NEW ONE., WHO ARE YOU?, the mage's two sentences, WEAPONS, YOUR GEAR DIES WITH YOUR BODY. DON'T SPEND IT ALL., KILL THE 3 TRAITORS, FIGHT.
// The player does all of the killing: whoever only watches never wins, and never loses either.
// It plays on a profile's first run, and again from Settings or How to play. What it leaves out is shown when it comes:
// armour, the Cathedral, contracts, old age and the Black Well (Game.openNext), and the first heavy foe a worm with Ground
// meets is where Ground and the lift are taught (heavyTeach).
// These methods are part of the App class (js/main.js joins them in with mixin).
import * as THREE from 'three';
import { R, worldToScreen, addShake } from '../engine/render.js';
import { clearFX, ring } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { Actor, PropBody, flat, LANE } from '../battle/parts.js';
import { TRAINING } from '../game/data.js';
import { log } from './teach.js';
import { youGone } from './coach.js';
import { BAKED } from '../sculpt/dress25.js';
import { startGiant, stopGiant } from './giant.js';
import { startCrawl, endCrawl, wormShown } from './crawl.js';
import { tearFalls } from './tear.js';
import { startFilm } from './film.js';
import { preloadTraitors } from '../ui/story.js';

// the foes of the two fights (light ones only, nothing here is too heavy). First two at a time: one is thrown into the other. Then four at once, for the keg
const PAIRS = { 1: [['ghoul', 'grunt'], ['grunt', 'ghoul']], 2: [['grunt', 'ghoul', 'ghoul', 'grunt']] };
const SOFT = 16;        // their health: one good throw ends both
const WATCH = 4.8;      // seconds the body fights alone before the player's part is shown
const STUCK = 4;        // seconds of nothing before the picture comes back
const KEG = 3.2, CROWD = 6.2; // how far from the body the keg stands, and the foes that wait behind it
// how near the lens comes: over the crawling worm, and back for the new bodies
const NEAR = LOOK25 ? { start: 1.6, crawl: 1.3, pick: 0.95 } : { start: BATTLE_ZOOM * 1.9, crawl: BATTLE_ZOOM * 1.55, pick: BATTLE_ZOOM * 1.02 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export class AppOpening {
  // where a saved opening goes on from
  resumeOpening() {
    const g = this.game, step = g.openStep();
    if (!g.host) g.possess(g.openingBody());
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
    if (!g.run.film) startFilm(this);
    this.embark(this.openingMission(), null);
  }
  // Grasp and Ground are taught in real fights: no practice yard for them on the way into town
  basicsTrained() {
    const g = this.game, m = g.meta, r = g.run; if (!r) return;
    m.trained = m.trained || {}; r.trainOffered = r.trainOffered || {};
    for (const k of ['grasp', 'ground']) { r.trainOffered[k] = true; if (r.spells?.[k]) m.trained[k] = true; }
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
    const keg = new Actor(new PropBody('keg'), { x: b.host.pos.x + KEG, z: LANE, team: 'prop', kind: 'keg', hp: 1, weight: 'light' }); keg.prop = 'keg'; keg.mode = 'idle'; b.props.push(keg);
    const blast = b.kegBlast.bind(b); // one keg, all four: that is the lesson
    b.kegBlast = (p) => { if (p.gone) return; blast(p); for (const e of [...b.enemies]) if (!e.dead && !e.grabbed && flat(e.pos, p.pos) < 8) b.damage(e, 99, { cause: 'impact', dir: V(Math.sign(e.pos.x - p.pos.x), 0.8, 0), source: 'spell' }); };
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
      // (one that throws before it is shown how needs no showing. It used to stay in 'watch', and with both foes dead nobody else ever came: December 27)
      if (F.beat !== 'free') { b.lessonSlow = 0; document.getElementById('hud')?.classList.add('gifted'); this.openingBeat('free'); F.first = true; }
      return;
    }
    if (F.beat === 'draw') return this.drawBeat(F, b, C, foes);
    // while the player's part is shown the second foe keeps its distance: there has to be somebody to throw at
    if (F.beat !== 'free' && other && foes.length > 1 && !other.airborne) { const o = held ? other : foes[1], x = b.host.pos.x + 4.2; if (o.pos.x > b.host.pos.x) o.pos.x = Math.max(o.pos.x, x); }
    // and the body stands still while a foe hangs in the hand: the way to throw it doesn't run off
    if (F.beat === 'teach' && held) b.host.pos.x = F.at ??= b.host.pos.x; else F.at = null;
    if (F.beat === 'watch') {
      if (F.t > 2 && b.enemies.filter(e => !e.dead).length + b.spawnQueue.length < 2) b.spawnQueue.push({ t: 0.4, type: 'grunt', side: 1 }); // slammed or dropped to death: another one, so there is somebody to learn on
      // it fights by itself, and what the player is for: said once, the moment the first body stands (December 27: new players tried to walk and to swing the sword)
      if (!F.told && F.t > 0.2) { F.told = true; this.ui.bigWord('THE BODY FIGHTS BY ITSELF', 'slow long', 'You can help it with the worm\'s spells'); }
      if (F.t > WATCH && foes.length > 1 && near(foes[0]) < 4) { this.openingBeat('teach'); document.getElementById('hud')?.classList.add('gifted'); }
      return;
    }
    if (F.beat === 'teach') { // the world all but stops until the player has thrown one
      if (held && !F.held) { F.held = true; SFX.good?.(); }
      if (!held) F.held = false;
      const lying = foes.some(e => e.airborne || e.down > 0 || e.getup > 0);
      b.lessonSlow = held ? 0.45 : lying ? 0.7 : 0.04;
      if (held) C.show('throw', held, other); else if (foes[0]) C.show('hold', b.ready('grasp', true) ? F.on = foes.includes(F.on) ? F.on : foes[0] : foes[0]);
      if (foes.length + b.spawnQueue.length < 2) b.spawnQueue.push({ t: 0.2, type: 'grunt', side: 1 });
      return;
    }
    if (F.n === 2 && !F.boom && this.kegBeat(F, b, C, held, foes, dt)) return;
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
    if (F.left.length) { this.nextPair(); if (F.n === 1 && F.first) { F.first = false; this.ui.bigWord('AGAIN!'); } return; }
    if (F.n === 1) startGiant(this, () => this.bodyRose()); else this.startDraw(F, b);
  }
  // the last thing the opening teaches: the powers are drawn (December 27 playtest: drawing was the best of the game, and it came too late to be
  // found). The worm keeps one of the mage's powers, Ground, and two foes come one by one. Only drawing works here, so a press on a foe is a line too
  startDraw(F, b) {
    const g = this.game;
    g.run.spells.ground = Math.max(1, g.run.spells.ground || 0); // (saved with the purse, in openingWon)
    b.has = (id) => id === 'ground';
    F.casts = 0; F.shapes = ['grunt', 'ghoul'];
    const cast = b.castGround.bind(b), up = b.pointerUp.bind(b);
    b.castGround = (ts) => { if (b.ready('ground', true)) { F.casts++; b.lessonSlow = 0; this.coach.clear(); } cast(ts); };
    b.pointerUp = (x, y) => { const n = F.casts, drew = b.pointer.down; up(x, y); if (drew && F.casts === n) this.coach.again(); }; // a click, or a line that is none: watch the hand again
    this.ui.hudGift('ground'); SFX.good?.();
    this.ui.bigWord('A NEW POWER', 'slow', 'Draw it with the mouse');
    this.openingBeat('draw');
  }
  drawBeat(F, b, C, foes) {
    const alive = b.enemies.some(e => !e.dead) || b.spawnQueue.length, e = foes[0];
    if (alive) {
      F.clear = 0;
      const show = e && !e.airborne && flat(e.pos, b.host.pos) < 5 && b.ready('ground', true);
      b.lessonSlow = show ? 0.04 : 0;
      if (show) C.show('draw', e); else C.clear();
      return;
    }
    b.lessonSlow = 0; C.clear();
    if (F.shapes.length) {
      if (F.shapes.length === 1) this.ui.bigWord('AGAIN!');
      return void b.spawnQueue.push({ t: F.shapes.length > 1 ? 1.2 : 0.6, type: F.shapes.shift(), side: 1 });
    }
    if (F.t - (F.clear ||= F.t) < 1.1) return;
    delete b.has; this.firstFight = null; b.win();
  }
  // a crowd that is too many for one throw, and a keg to throw into it. The world waits until it has burst; whoever throws a foe instead may
  kegBeat(F, b, C, held, foes, dt) {
    const keg = b.props.find(p => p.prop === 'keg' && !p.gone), h = b.host;
    if (!keg || !b.spawnQueue.length && !b.enemies.some(e => !e.dead)) { F.boom = true; b.lessonSlow = 0; C.clear(); return false; }
    if (keg.airborne) { b.lessonSlow = 0; C.clear(); return true; }
    h.pos.x = F.home ??= h.pos.x; h.mode = 'idle'; if (held !== keg) keg.pos.x = F.home + KEG;
    foes.forEach((e, i) => { if (e !== held && !e.airborne && e.pos.x > h.pos.x) e.pos.x = Math.max(e.pos.x, F.home + CROWD + i * 0.7); }); // they gather, to come all at once
    if (held) { if (!F.held) { F.held = true; SFX.good?.(); } b.lessonSlow = 0.25; C.show('throw', held, foes.find(e => e !== held && e !== foes[0]) || foes.find(e => e !== held) || foes[0]); return true; }
    F.held = false;
    if (!F.shown && b.spawnQueue.length + b.enemies.filter(e => !e.dead && e.entering > 0.3).length && F.t < 8) return true;
    if (!F.shown) { F.shown = true; }
    if ((F.ringT = (F.ringT || 0) - dt) <= 0) { F.ringT = 0.5; ring(V(keg.pos.x, 0.1, LANE), 0xffa24a, 1.6, 0.5); }
    b.lessonSlow = foes.some(e => e.airborne) ? 0.7 : 0.05; C.show('hold', keg);
    return true;
  }
  // a foe was clicked and let go at once: show again that the button STAYS down (js/battle/grab.js)
  tapped() { const F = this.firstFight; if (!F) return; F.help = true; F.idle = STUCK; this.coach.again(); log('tap', { fight: F.n, beat: F.beat }); }

  // ---------- too heavy: a weight hangs over every foe the worm can't lift ----------
  // In every fight, not only the opening's, until the player has once lifted one. The weight shows when the player reaches for the
  // foe, and the world slows for a picture of what does work: a light one, thrown into it (heavyAnswer). A worm that has learned Ground sees an
  // arrow under the weight; the first heavy it knocks down is held up as a lesson: now it can be thrown like the rest.
  heavyTeach(dt = 0) {
    const b = this.battle, g = this.game, tips = g.meta.seenTips, T = this.teach;
    if (!b || b.result || tips.liftedHeavy || g.meta.skipLessons || this.training || this.intro || this.giant) return this.clearMarks();
    if (!b.heavyWatch) { // reaching for one: its weight shakes, so "not this one" needs no reading
      b.heavyWatch = true; const down = b.pointerDown.bind(b);
      b.pointerDown = (x, y, btn) => { down(x, y, btn); const e = b.pointer.downOn; if (b.pointer.down && e && !e.dead && e.weight === 'heavy' && !e.grabbable()) this.tooHeavy(e); };
    }
    if (b.grab?.actors.some(a => a.weight === 'heavy' && !a.dead)) { tips.liftedHeavy = true; g.saveMeta(); return; }
    this.heavyAnswer(b, dt); this.heavyMarks(b, dt);
    const id = 'grasp';
    if (T.lessonNow || b.liftAsked || !b.has('ground') || !b.has(id) || !b.canUse(id)) return;
    const k = b.enemies.find(e => !e.dead && !e.boss && e.weight === 'heavy' && e.pinT > 0 && e.grabbable() && !e.grabbed);
    if (k) b.liftAsked = T.lesson(id, { words: 'NOW THROW IT', target: k, again: false });
  }
  heavyMarks(b, dt) {
    const seen = new Set(), ground = b.has('ground'), M = this.marks = this.marks || new Map();
    for (const e of b.enemies) {
      if (e.dead || e.boss || e.weight !== 'heavy' || e.ally > 0 || e.entering > 0) continue;
      seen.add(e);
      let el = M.get(e);
      if (!el) { el = document.createElement('div'); el.className = 'heavy-mark'; el.innerHTML = this.ui.weightSVG(); document.body.appendChild(el); M.set(e, el); }
      const p = worldToScreen(e.center.clone().add(V(0, 1.45 * e.scale, 0)));
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      const down = ground && b.ready('ground', true); if (e.reachT > 0) e.reachT -= dt;
      el.classList.toggle('off', e.grabbable() || e.grabbed || !(down || e.reachT > 0)); el.classList.toggle('down', down);
    }
    for (const [e, el] of M) if (!seen.has(e)) { el.remove(); M.delete(e); }
  }
  // the answer to "too heavy" is something the player can already do. Shown until it has once been done, and twice in one fight at most
  heavyAnswer(b, dt) {
    const H = this.heavyHelp, C = this.coach; if (!H) return;
    const over = () => { this.heavyHelp = null; b.lessonSlow = 0; C.clear(); };
    H.t += dt;
    if (H.b !== b) { this.heavyHelp = null; return; }
    if ((b.throwN || 0) > H.n) { this.game.meta.seenTips.heavyAnswer = true; this.game.saveMeta(); return over(); }
    if (H.e.dead || H.t > 9) return over();
    if (this.teach.lessonNow) { if (H.shown) C.clear(); this.heavyHelp = null; return; } // (one lesson at a time)
    if (H.t < 0.7) return; // (first the shake of the weight)
    const held = b.grab?.actors[0], light = held || b.enemies.filter(e => !e.dead && e.light && !(e.ally > 0) && !e.airborne && !(e.entering > 0.3)).sort((a, c) => flat(a.pos, H.e.pos) - flat(c.pos, H.e.pos))[0];
    if (!light || light === H.e || (!held && !b.ready('grasp', true))) return H.shown ? over() : undefined;
    H.shown = true; H.e.reachT = Math.max(H.e.reachT || 0, 0.5); b.lessonSlow = 0.12; C.show('throw', light, H.e);
  }
  clearMarks() { if (this.heavyHelp) { this.heavyHelp = null; this.coach.clear(); if (this.battle) this.battle.lessonSlow = 0; } if (!this.marks?.size) return; for (const el of this.marks.values()) el.remove(); this.marks.clear(); }
  tooHeavy(e) {
    const el = this.marks?.get(e), b = this.battle; SFX.deny(); addShake(0.12); e.reachT = 2.5;
    if (!this.game.meta.seenTips.heavyAnswer && !this.heavyHelp && !(b.has('ground') && b.ready('ground', true)) && (b.answers = (b.answers || 0) + 1) < 3) this.heavyHelp = { b, e, t: 0, n: b.throwN || 0 };
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    log('too_heavy', { missionsDone: this.game.run?.missionsDone });
  }

  // ---------- the first thing a player does: a worm, a floor, a body ----------
  openingCrawl() {
    const b = this.battle, h = b.host; setTimeout(preloadTraitors, 9000); // (the pictures of the goal: not while the film loads)
    BAKED.first = this.game.decree.steps[0].boss; // the giant of this fight is downloaded before the other late models
    this.intro = { crawl: true }; // no gifts, no fight, no HUD
    h.pos.set(1.5, 0, 0); h.fall = 1; h.mode = 'down'; h.body.setEyes(null); wormShown(h.body, false); h.sync();
    R.camX = R.camTargetX = -1.5; R.lift = R.liftNow = -1; R.camZoom = NEAR.start; R.camY = -2.6; R.camLook = 2;
    log('opening', { fight: 1, beat: 'crawl' });
    startCrawl(this, { bodies: [{ a: h, data: this.game.host }], from: { x: -4.4, z: 0 }, dir: 1, cx: -1.2, zoom: NEAR.crawl, born: tearFalls(-4.4, this.film || (this.game.run.film ? { over: true, skipped: true } : null)),
      onEnter: () => { this.intro = null; this.state = 'battle'; h.mode = 'idle'; h.fall = 0; SFX.good?.(); this.openingBeat('watch'); } });
  }

  // ---------- after fight 2 ----------
  // the green fire of the dead flies into the purse, and the purse is just enough for a weapon and the run after it
  openingWon(b) {
    const g = this.game, r = g.run, O = g.constructor.OPENING;
    this.state = 'results'; this.news = []; this.ui.missions = null;
    r.sat = r.satPeak = 0; r.boonsPending = 0; r.xp = 0; // nothing but the fire: no favour, no XP
    const from = O.le, to = r.le = O.le + O.pay; g.saveRun();
    if (b.gather) { b.dispose(); return this.openingNext(); } // (their souls have already come to the hand, and were counted there)
    const at = [...b.corpses, ...b.enemies].slice(0, 6).map(e => worldToScreen(e.center)); if (!at.length) at.push(worldToScreen(b.host.center));
    this.ui.fireToPurse(at.map(p => ({ x: p.x, y: p.y })), from, to, () => { b.dispose(); document.body.classList.remove('victory'); this.openingNext(); });
  }
  // what the whole run is for, in one picture: the giant that broke the first body, and two more
  openingGoal() {
    this.state = 'results'; this.teardownTown(); this.ui.clear();
    log('opening', { beat: 'goal' });
    this.ui.goalScene(() => this.openingOver());
  }

  // ---------- after the mage (giant.js) ----------
  // the worm sits in the body the player picked: it is the one the real run begins with, and the next fight comes at once
  bodyRose() {
    const g = this.game, h = g.host, b = this.battle;
    log('opening', { fight: 1, beat: 'risen' });
    h.hp = null;
    g.run.missionsDone = 1; g.saveRun();
    b.result = { win: true }; this.oldBattle = b; this.battle = null; this.news = []; this.ui.missions = null; this.state = 'results';
    this.teach.clear(); this.coach.clear(); this.ui.clearHint();
    this.veil(() => { this.dropOldBattle(); this.openingNext(); }, () => this.oldBattle === b);
  }
  // a short dark between two fields
  veil(then, still) {
    const veil = document.createElement('div'); veil.className = 'op-fade'; document.body.appendChild(veil);
    setTimeout(() => { if (!still()) return veil.remove(); then(); veil.classList.add('out'); setTimeout(() => veil.remove(), 900); }, 750);
  }
  dropOldBattle() { this.oldBattle?.dispose(); this.oldBattle = null; }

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
    stopGiant(this); endCrawl(this); this.intro = null;
    this.training = this.trainSet = null; document.body.classList.remove('practice', 'victory'); this.ui.trainingBarRemove();
    this.state = 'results'; // nothing of the opening runs on behind the next screen
    this.battle?.dispose(); this.battle = null; this.dropOldBattle();
    document.querySelectorAll('.op-fade, .crawl-ghost, .big-word').forEach(e => e.remove());
    this.ui.stopStory?.(); clearFX(); R.camLook = 4;
  }
}
