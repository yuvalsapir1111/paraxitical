// PARAXITICAL — the App, the opening: about five minutes of play that show the whole game without explaining it
// (December 23; modelled on Swords and Sandals: you fight, you come home, one more place is open).
//   Fight 1   you are a worm on the floor. A body lies there: crawl in, it gets up. It fights alone; you grab and throw.
//   Story     three bells burn the Lord. Silence them (js/ui/story.js bellsScene).
//   Town      only the Weaponsmith is lit. Buy a blade, and the way to the fight opens.
//   Fight 2   a knight too heavy to lift.
//   Town      the Cathedral is lit: learn Ground, the answer to the knight.
//   Fight 3   knock heavies down and throw them; then a swarm no worm could beat, and one of the Lord's own
//             comes down and ends it (rescue.js). The body, old from the start, dies of age in front of you.
//   Choice    three bodies fall from the sky: strong and old, young and weak, tough and slow. Crawl into one.
//   Town      the Armourer and a real Mission Board. After that fight the whole town is open and the opening is over.
// It plays on a profile's first run, and again from Settings. Every number it hands out is in FIGHT and Game.OPENING.
// These methods are part of the App class (js/main.js joins them in with mixin).
import * as THREE from 'three';
import { R, worldToScreen, addShake } from '../engine/render.js';
import { FX, clearFX, ring, dustFx } from '../engine/fx.js';
import { SFX } from '../engine/audio.js';
import { BATTLE_ZOOM } from '../sculpt/flag.js';
import { buildArena } from '../world/scenes.js';
import { makeHostBody } from '../battle/actors.js';
import { Actor } from '../battle/parts.js';
import { TRAINING } from '../game/data.js';
import { log } from './teach.js';
import { startRescue, stopRescue } from './rescue.js';
import { startCrawl, endCrawl, newWorm, wormShown, skyBeam, crawlTo } from './crawl.js';

export const OPENING_FIGHTS = 3;
// what each fight sends once its script lets the waves go, the years it costs the body, and what it pays
const FIGHT = {
  1: { waves: [['grunt', 'ghoul', 'grunt'], ['ghoul', 'grunt', 'ghoul', 'grunt']], years: 3, reward: 190, sat: 10, xp: 20 },
  2: { waves: [['grunt', 'ghoul', 'grunt'], ['knight', 'ghoul', 'grunt']], years: 3, reward: 60, sat: 12, xp: 30 },
  3: { waves: [['knight', 'grunt'], ['knight', 'ghoul', 'zealot', 'grunt']], years: 4, reward: 60, sat: 16, xp: 30 },
};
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
    const g = this.game, L = FIGHT[n];
    if (!L || !g.host) return this.town();
    const m = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1, small: true });
    Object.assign(m, { waves: L.waves.map(w => w.slice()), title: '', lesson: n, years: L.years, reward: L.reward, satBase: L.sat, xpBonus: L.xp, boss: null, elite: null, tomeChance: 0 });
    this.basicsTrained();
    // the places the opening leads through are learned by using them: no cards on their doors (js/ui/stations.js)
    for (const id of ['missions', 'weaponsmith', 'worm', 'armourer', 'host']) g.meta.seenTips['station_' + id] = true;
    g.saveMeta();
    this.ui.clear();
    this.embark(m, null);
  }
  // everything the opening teaches is taught in its fights: no practice yard for it on the way into town
  basicsTrained() {
    const g = this.game, m = g.meta, r = g.run; if (!r) return;
    m.trained = m.trained || {}; r.trainOffered = r.trainOffered || {};
    for (const k of ['grasp', 'hurl', 'ground']) if (r.spells?.[k]) { m.trained[k] = true; r.trainOffered[k] = true; }
    for (const k of Object.keys(TRAINING)) if (TRAINING[k].needs) r.trainOffered[k] = true;
    g.saveMeta();
  }

  // ---------- inside a scripted fight ----------
  // The script waits for the player at each beat. The host can't fall below 30%.
  startOpeningFight(n) {
    const b = this.battle, F = this.firstFight = { n, beat: '', t: 0, hostDmg: b.host.dmg, marks: new Map() };
    const next = F.next = b.nextWave.bind(b);
    // (the last fight never runs out of waves: the swarm comes instead of a win)
    b.nextWave = () => { if (F.beat === 'use' && !(n === OPENING_FIGHTS && b.waveIdx >= b.waves.length - 1)) next(); };
    const hurt = b.hurtHost.bind(b);
    b.hurtHost = (dmg, src) => hurt(Math.min(dmg, Math.max(0, b.host.hp - b.host.hpMax * 0.3)), src);
    // reaching for a foe that is too heavy: its weight shakes, so "not this one" needs no reading
    const down = b.pointerDown.bind(b);
    b.pointerDown = (x, y, btn) => { down(x, y, btn); const e = b.pointer.downOn; if (b.pointer.down && e && !e.dead && e.weight === 'heavy' && !e.grabbable()) this.tooHeavy(e); };
    if (n === 1) { for (const p of b.props) p.remove(); b.props = []; this.openingCrawl(); } // a bare floor: nothing between the worm and the body
    else this.openingBeat(n === 2 ? 'use' : 'ground');
  }
  openingBeat(beat) {
    const F = this.firstFight, b = this.battle; if (!F || !b) return;
    F.beat = beat; F.t = 0;
    log('opening', { fight: F.n, beat });
    const hold = beat === 'throw' || beat === 'ground' || beat === 'lift';
    b.host.dmg = F.hostDmg * (hold ? 0.04 : 1); // the body holds back while a foe is meant for the worm
    if (beat === 'alone') { const e = F.first = b.spawnEnemy('grunt', 1); e.hp = e.hpMax = 16; e.pos.x = Math.min(e.pos.x, b.host.pos.x + 11); }
    if (beat === 'throw') { F.casts = this.throws(); for (let i = 0; i < 2; i++) b.spawnQueue.push({ t: 0.1 + i * 0.7, type: 'grunt', side: 1 }); }
    if (beat === 'ground') F.next();
    if (beat === 'use') { this.teach.words(null); if (F.n !== 3) F.next(); }
  }
  throws() { const s = this.teach.stats('hurl'); return s.prompted + s.unprompted; }
  updateOpeningFight(dt) {
    const F = this.firstFight, b = this.battle, T = this.teach; if (!F || !b) return;
    this.heavyMarks(b, F);
    if (b.result) { this.clearMarks(); this.firstFight = null; return; }
    F.t += dt;
    const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0));
    const near = (e, d) => Math.abs(e.pos.x - b.host.pos.x) < d;
    if (F.beat === 'alone') { // it fights by itself: seen, not said
      if (F.first.dead && (F.done = (F.done || 0) + dt) > 0.9) this.openingBeat('throw');
      return;
    }
    if (F.beat === 'throw') {
      if (this.throws() > F.casts && !T.lessonNow) return this.openingBeat('use'); // found out alone
      const free = foes.filter(e => e.grabbable() && !e.grabbed);
      if (free.length + b.spawnQueue.length < 2) b.spawnQueue.push({ t: 0.3, type: 'grunt', side: 1 });
      if (!T.lessonNow && !b.grab && b.ready('grasp', true) && free.some(e => near(e, 7)))
        T.lesson('hurl', { words: 'GRAB · THROW', again: false, onDone: (ok) => { if (ok && this.firstFight === F) this.openingBeat('use'); } });
      return;
    }
    if (F.beat === 'ground') { // the gift just learned, on the foe it was learned for
      const k = foes.find(e => e.weight === 'heavy');
      if (!k && F.t > 2) return this.openingBeat('use');
      if (k && k.pinT > 0 && !T.lessonNow) return this.openingBeat('lift');
      if (k && !T.lessonNow && near(k, 8) && b.ready('ground', true))
        T.lesson('ground', { words: 'SWIPE DOWN', target: k, again: false, onDone: (ok) => { if (ok && this.firstFight === F) this.openingBeat('lift'); } });
      return;
    }
    if (F.beat === 'lift') { // down, it is as light as the rest
      const k = foes.find(e => e.weight === 'heavy');
      if (!k || F.t > 9) { if (T.lessonNow) T.endLesson(false); return this.openingBeat('use'); }
      if (!T.lessonNow && !F.lifted && k.grabbable() && b.ready('grasp', true))
        F.lifted = T.lesson('hurl', { words: 'NOW GRAB · THROW', target: k, again: false, onDone: () => { if (this.firstFight === F && F.beat === 'lift') this.openingBeat('use'); } });
      else if (F.lifted && !T.lessonNow) this.openingBeat('use');
      return;
    }
    // the last fight: its last wave is nearly down, so the swarm comes, and then the saviour
    if (F.n === OPENING_FIGHTS && b.waveIdx >= b.waves.length - 1 && !b.spawnQueue.length && foes.length <= 1) { this.clearMarks(); startRescue(this, () => this.bodyDies()); }
  }

  // ---------- too heavy: a weight hangs over every foe the worm can't lift ----------
  heavyMarks(b, F) {
    const seen = new Set(), ground = b.has('ground');
    for (const e of b.enemies) {
      if (e.dead || e.weight !== 'heavy' || e.ally > 0 || e.entering > 0) continue;
      seen.add(e);
      let el = F.marks.get(e);
      if (!el) { el = document.createElement('div'); el.className = 'heavy-mark'; el.innerHTML = this.ui.weightSVG(); document.body.appendChild(el); F.marks.set(e, el); }
      const p = worldToScreen(e.center.clone().add(V(0, 1.45 * e.scale, 0)));
      el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
      el.classList.toggle('off', e.grabbable() || e.grabbed); el.classList.toggle('down', ground && b.ready('ground', true));
    }
    for (const [e, el] of F.marks) if (!seen.has(e)) { el.remove(); F.marks.delete(e); }
  }
  clearMarks() { document.querySelectorAll('.heavy-mark').forEach(el => el.remove()); this.firstFight?.marks.clear(); }
  tooHeavy(e) {
    const el = this.firstFight?.marks.get(e); SFX.deny(); addShake(0.12);
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    log('too_heavy', { fight: this.firstFight?.n });
  }

  // ---------- the first thing a player does: a worm, a floor, a body ----------
  openingCrawl() {
    const b = this.battle, h = b.host;
    this.intro = { crawl: true }; // no gifts, no fight, no HUD
    h.pos.set(1.5, 0, 0); h.fall = 1; h.mode = 'down'; h.body.setEyes(null); wormShown(h.body, false); h.sync();
    R.camX = R.camTargetX = -1.5; R.camZoom = BATTLE_ZOOM * 1.9; R.camY = -2.6; R.camLook = 2;
    log('opening', { fight: 1, beat: 'crawl' });
    startCrawl(this, { bodies: [{ a: h, data: this.game.host }], from: { x: -5.2, z: 0.6 }, dir: 1, cx: -1.2, zoom: BATTLE_ZOOM * 1.55,
      onEnter: () => { this.intro = null; this.state = 'battle'; h.mode = 'idle'; h.fall = 0; this.openingBeat('alone'); } });
  }

  // ---------- after a scripted fight ----------
  // what it paid and the years it took, in one picture; then the story, or home
  openingWon(b, rep, before) {
    const g = this.game, n = this.mission.lesson, r = g.run, h = g.host;
    this.state = 'results'; this.news = []; this.ui.missions = null;
    if (n === 2 && r.xp < 90) { rep.xp += 90 - r.xp; r.xp = 90; g.saveRun(); } // always enough for Ground
    const home = () => { b.dispose(); this.town(); };
    this.ui.spoils({ host: h, from: before.age, to: h.age, icon: n === 1 ? 'essence' : 'xp', n: n === 1 ? Math.max(0, Math.round(r.le - before.le)) : rep.xp },
      () => { if (n === 1) { b.dispose(); this.bells(); } else home(); });
  }
  // what the whole run is for, told once in pictures: three bells burn the Lord, three great ones ring them
  bells() { this.ui.clear(); this.ui.bellsScene({}, () => { this.game.run.bellsTold = true; this.game.saveRun(); this.town(); }); }

  // ---------- the body dies of age, and the worm needs another ----------
  bodyDies() {
    const g = this.game, b = this.battle, h = b.host, hd = g.host;
    b.result = { win: true };
    const from = hd.age, name = hd.name;
    const rep = g.finishMission(this.mission, null, b); // the years pass: this body was old when the worm found it
    this.oldBattle = b; this.battle = null; this.news = []; this.ui.missions = null;
    this.ui.root.innerHTML = ''; this.ui.hudEl = null;
    document.body.classList.remove('dying', 'victory');
    log('opening', { fight: 3, beat: 'old_age' });
    if (!rep.hostDied) g.endHost('age');
    g.run.le = Math.max(g.run.le, g.constructor.OPENING.gift); g.saveRun(); // the saviour leaves enough for a new body and its armour
    for (const e of b.enemies) e.remove(); b.enemies = []; b.corpses = [];
    for (const p of b.props) p.remove(); b.props = []; // the new bodies need a clear floor
    const el = document.createElement('div'); el.className = 'age-count'; el.innerHTML = this.ui.ageCount(from); document.body.appendChild(el);
    this.state = 'aging';
    this.aging = { t: 0, h, el, from, to: hd.age, shown: from, name };
  }
  updateAging(dt) {
    const A = this.aging, h = A.h; A.t += dt;
    const k = Math.min(1, Math.max(0, (A.t - 0.7) / 2.2)), ease = Math.min(1, dt * 2.5);
    R.camTargetX = h.pos.x; R.camZoom += (BATTLE_ZOOM * 1.75 - R.camZoom) * ease; R.camY += (-1.6 - R.camY) * ease; R.camLook += (3 - R.camLook) * ease;
    const dead = A.t > 3.3;
    h.fall = dead ? Math.min(1, h.fall + dt * 1.5) : 0;
    h.body.animate(dt * (dead ? 1 : 1 - k * 0.75), { mode: dead ? 'dead' : k > 0.35 ? 'stun' : 'idle', facing: h.facing, speed: 1, t: 0 });
    if (!dead && h.body.torso) h.body.torso.rotation.x += k * 0.35; // it stoops
    h.body.setFlash(k * 0.5, 0x9a9a92); h.sync(); // it greys
    const age = Math.round(A.from + (A.to - A.from) * k);
    if (age !== A.shown) { A.shown = age; SFX.tick(); A.el.innerHTML = this.ui.ageCount(age); A.el.classList.remove('beat'); void A.el.offsetWidth; A.el.classList.add('beat'); }
    if (dead && !A.down) { A.down = true; h.body.setEyes(null); wormShown(h.body, false); A.el.innerHTML = this.ui.ageCount(A.to, true); SFX.bell?.(0.5); }
    if (dead && h.fall >= 1 && !A.thud) { A.thud = true; dustFx(h.pos, 7, 1.8); addShake(0.35); SFX.fall?.() ?? SFX.thud(); }
    const p = worldToScreen(V(h.pos.x, 3.1 - h.fall * 1.3, 0)); A.el.style.left = p.x + 'px'; A.el.style.top = p.y + 'px';
    if (A.t > 5) { A.el.classList.add('gone'); setTimeout(() => A.el.remove(), 500); this.aging = null; this.changeBody(h); }
  }
  // three bodies fall from the sky; each shows how strong it is, how tough, and how long it has left. A click: crawl in
  changeBody(old) {
    const g = this.game;
    if (!old) { // a reload brought the player back here: the same field, without the old body
      this.teardownTown(); clearFX(); buildArena(g.world); R.camX = R.camTargetX = 0;
      this.ui.clear(); g.run.le = Math.max(g.run.le, g.constructor.OPENING.gift);
    }
    const cx = old ? Math.max(-6, Math.min(6, old.pos.x)) : 0;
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
    const tags = [...box.querySelectorAll('.ob-tag')], s = { x: 0, y: 0 }, z = this.ui.zoom || 1;
    const worm = newWorm(old ? old.pos.x - 1.3 : cx - 1, old ? old.pos.z + 0.3 : 0.6, -1); worm.eaten = old ? worm.length : 0;
    if (old) { SFX.squelch(0.9); worm.path = worm.path.map((_, i) => V(old.pos.x - 1.3 + i * 0.05, 0.35, old.pos.z)); }
    const C = startCrawl(this, { bodies, worm, pick: true, cx: cx + 0.6, zoom: BATTLE_ZOOM * 1.02, wide: BATTLE_ZOOM * 1.02, locked: true,
      old: old && ((dt) => { old.fall = 1; old.body.setFlash(0.5, 0x9a9a92); old.sync(); }),
      onFrame: (dt, C) => {
        if (worm.eaten > 0 && C.phase === 'free') { worm.eaten = Math.max(0, worm.eaten - dt * 2.4); worm.pos.x -= dt * 1.3; worm.pos.y = 0.14; worm.pos.z += dt * 0.6; worm.track(); } // out of the old one
        bodies.forEach((b, i) => {
          if (b.falling && C.t > b.at) {
            if (!b.beam) { b.beam = true; skyBeam(b.a.pos.x - 1, b.a.pos.z, 0.95); SFX.whisper?.(); }
            b.v += 46 * dt; b.a.pos.y = Math.max(0, b.a.pos.y - b.v * dt);
            if (b.a.pos.y <= 0) { b.falling = false; dustFx(b.a.pos, 9, 2.2); ring(V(b.a.pos.x - 1, 0.1, b.a.pos.z), 0x9dffb0, 3.6, 0.5); addShake(0.5); SFX.slam?.(0.8); tags[i].classList.add('on'); }
          }
          worldToScreen(V(b.a.pos.x - 1, 1.35, b.a.pos.z), s); tags[i].style.left = s.x / z + 'px'; tags[i].style.top = s.y / z + 'px';
          tags[i].classList.toggle('hot', C.hot === b || C.target === b); tags[i].classList.toggle('off', C.phase !== 'free' && C.into !== b);
        });
        if (C.locked && C.t > 1.2 && worm.eaten <= 0 && bodies.every(b => !b.falling)) C.locked = false;
      },
      onLeap: (b) => { log('opening', { beat: 'chose', body: b.data.archetype }); g.possess(b.data, cands); g.touch('host'); box.querySelector('.ob-purse b').textContent = Math.round(g.run.le); box.classList.add('paid'); SFX.coin(); },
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
