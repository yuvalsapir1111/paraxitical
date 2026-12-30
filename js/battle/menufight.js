// PARAXITICAL — the title screen's background: a silent fight that never ends.
// A body the worm wears holds the middle of an arena; foes keep walking in; the worm draws its gifts on its own
// (real strokes through the real gesture reader, so the trails are the ones a player draws). No sound, no HUD,
// gentle camera, and every few minutes a fresh arena in another land so the blood never piles up.
import * as THREE from 'three';
import { R, setView, worldToScreen, screenToWorld } from '../engine/render.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { BAKED, loadBaked } from '../sculpt/dress25.js';
import { buildArena } from '../world/scenes.js';
import { clearFX } from '../engine/fx.js';
import { Battle } from './combat.js';
import { Game } from '../game/game.js';
import { AUDIO } from '../engine/audio.js';
import { WORLDS, PEOPLE, ENEMIES, foesOf, landAt } from '../game/data.js';

const PLACES = ['oruth', 'wreck', 'orchard', 'gate', 'kharn', 'cloister', 'ysmere', 'celest', 'gallow', 'vhal']; // the arenas behind the menu

// a game that never touches the player's saves
class DemoGame extends Game {
  saveMeta() {}
  saveRun() {}
  count() {} // nobody plays it
  clearRun() { this.run = null; this.host = null; }
}

const CAST = ['soldier', 'fast', 'big', 'shooter', 'soldier']; // whose models a new arena asks for at once (the others join when they are in)
const RESET_EVERY = 150; // seconds, then a new arena
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export class MenuFight {
  constructor(app) { this.app = app; this.battle = null; this.worldI = 0; this.alive = false; }

  start() {
    this.alive = true;
    if (!BAKED.ready) { (BAKED.promise || loadBaked()).then(() => { if (this.alive && !this.battle) this.build(); }); return; }
    this.build();
  }

  // the battle reports to this instead of the real interface: everything is a no-op except the drawn trails
  stubUI() {
    const ui = this.app.ui;
    const t = {
      app: null, castN: 0,
      trail: (s) => ui.trail(s), trailEnd: (s) => ui.trailEnd(s),
      trailFizzle: () => { const x = ui.trails[ui.trails.length - 1]; if (x) { x.grey = true; x.t = 0; } },
      tutorialDone: () => { t.castN++; },
    };
    const noop = () => {};
    return new Proxy(t, { get: (o, k) => (k in o ? o[k] : noop) });
  }

  build(place = PLACES[this.worldI % PLACES.length]) {
    this.dispose();
    const g = this.game = new DemoGame();
    g.ui = this.stubUI();
    g.newRun('vermis', 'bells', false);
    const world = WORLDS[this.worldI++ % WORLDS.length];
    const cands = g.makeCandidates({ id: world.id, cost: 0 });
    const c = cands.sort((a, b) => (b.stats?.might || 0) - (a.stats?.might || 0))[0]; c.cost = 0;
    c.gear = { weapon: pick(['pike', 'rustSword']), head: 'thornCrown', chest: 'templarPlate', shoulders: 'spikedPauldrons', legs: 'chausses', feet: 'sabatons' };
    g.possess(c);
    g.world = world;
    g.run.spells = { grasp: 2, rend: 1, ground: 1, vortex: 1, leech: 1, smite: 1, sever: 1, boil: 1, puppet: 1 }; g.run.throwLv = 2;
    const mission = g.makeMission({ type: 'purge', tier: 'easy', difficulty: 1 });
    mission.waves = [[]]; mission.title = 'The Worm Feeds'; mission.boss = null; mission.elite = null;
    clearFX(); buildArena(world, place);
    if (!this.cam0) this.cam0 = { zoom: R.camZoom, y: R.camY };
    setView('box'); R.camZoom = this.zoom = LOOK25 ? 0.92 : BATTLE_ZOOM * 0.92; R.camY = 0;
    const b = this.battle = new Battle(g, mission);
    b.stake = 0;
    b.hurtHost = () => {}; // the worm's body never falls here
    b.host.pos.x = -1;
    b.cdMul = () => 0.45;  // the gifts come round a little faster than in a real fight
    // the foes never stop coming: a few at a time, from both sides, sometimes a heavy one. Always the people of the land it is in
    const land = b.land = mission.land = landAt(place); BAKED.want(CAST.map((r, i) => foesOf(land, r)[+(i > 3)]).filter(Boolean));
    b.nextWave = () => {
      const here = PEOPLE[land].filter(k => BAKED.hasAll([k])), light = here.filter(k => ENEMIES[k].weight === 'light' && !ENEMIES[k].flying), heavy = here.filter(k => ENEMIES[k].weight === 'heavy');
      if (!light.length) return; // (their models are still on the way)
      const n = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) b.spawnQueue.push({ t: 0.4 + i * rnd(0.4, 0.8), type: i === 0 && heavy.length && Math.random() < 0.6 ? pick(heavy) : pick(light), side: Math.random() < 0.5 ? 1 : -1 });
    };
    this.t = 0; this.nextAct = 2.5; this.script = null;
  }

  stop() {
    this.alive = false; this.dispose();
    // give the camera back, unless the next scene has already set its own
    if (this.cam0 && R.camZoom === this.zoom) { R.camZoom = this.cam0.zoom; R.camY = this.cam0.y; R.camTargetX = R.camX = 0; }
    this.cam0 = null;
  }
  dispose() {
    if (!this.battle) return;
    try { this.battle.dispose(); } catch (e) { console.warn(e); }
    this.battle = null; this.script = null;
    R.shakeMul = 1;
    // a stroke the demo was still drawing (or one fading out) must not stay on screen after the menu closes
    const ui = this.app.ui; ui.liveStroke = null; ui.trails.length = 0;
  }

  update(dt) {
    const b = this.battle; if (!b) return;
    this.t += dt;
    if (this.t > RESET_EVERY && !this.script && !b.grab) { this.build(); return; }
    // silence: everything the fight sounds, now or a moment later, is hushed
    const st = window.setTimeout;
    window.setTimeout = (fn, ms, ...a) => st(() => { AUDIO.hush = (AUDIO.hush || 0) + 1; try { fn(...a); } finally { AUDIO.hush--; } }, ms);
    AUDIO.hush = (AUDIO.hush || 0) + 1;
    R.shakeMul = 0.3; // the camera barely shakes behind a menu
    try {
      b.host.hp = b.host.hpMax;
      // never too crowded, never empty for long
      const foes = b.enemies.filter(e => !e.dead && !(e.ally > 0));
      if (foes.length < 2 && !b.spawnQueue.length && (this.trickle = (this.trickle || 0) - dt) <= 0) { this.trickle = 3; b.nextWave(); }
      if (foes.length > 8) b.spawnQueue.length = 0;
      b.update(dt);
      // the menu sits on the left: keep the worm's body right of centre, where the fight can be seen
      R.camTargetX = Math.max(-10, Math.min(10, b.host.pos.x - 3.2));
      this.direct(dt);
    } catch (e) { console.warn('menu fight', e); this.build(); }
    finally { AUDIO.hush--; window.setTimeout = st; }
  }

  // ---------- the worm's own hand ----------
  sc(w) { const o = { x: 0, y: 0 }; worldToScreen(w, o); return o; }
  foes(pred = () => true) {
    const b = this.battle;
    return b.enemies.filter(e => !e.dead && !e.grabbed && !e.airborne && !(e.ally > 0) && !e.prop && !(e.entering > 0) && Math.abs(e.pos.x) < 14 && pred(e));
  }
  direct(dt) {
    const b = this.battle;
    if (this.script) { this.runScript(dt); return; }
    if ((this.nextAct -= dt) > 0) return;
    this.nextAct = rnd(1.6, 3.2);
    const light = this.foes(e => e.grabbable()), heavy = this.foes(e => e.weight === 'heavy'), all = this.foes();
    if (!all.length) return;
    const ok = (id) => b.has(id) && b.canUse(id);
    const opts = [];
    if (light.length) { if (ok('grasp')) opts.push('throw', 'throw', 'slam'); if (ok('rend')) opts.push('rend'); }
    if (heavy.length && ok('ground')) opts.push('ground');
    if (all.length >= 2 && ok('vortex')) opts.push('vortex');
    if (all.length >= 2 && ok('leech') && !b.tethers.length) opts.push('leech');
    if (all.length >= 2 && ok('sever')) opts.push('sever');
    if (ok('smite')) opts.push('smite');
    if (light.length && ok('boil')) opts.push('boil');
    if (all.length >= 3 && ok('puppet')) opts.push('puppet');
    if (!opts.length) return;
    const k = pick(opts);
    const near = (list) => list.slice().sort((a, b2) => Math.abs(a.pos.x - b.host.pos.x) - Math.abs(b2.pos.x - b.host.pos.x))[0];
    const tgt = k === 'ground' ? near(heavy) : ['throw', 'slam', 'rend', 'boil'].includes(k) ? near(light) : near(all);
    if (!tgt) return;
    this.script = this.plan(k, tgt, all);
    this.planned = (this.planned || 0) + 1; this.lastKind = k;
  }

  // a gesture as a list of screen points over time, plus what to do with them
  plan(kind, e, all) {
    const c = this.sc(e.center);
    const mid = all.reduce((a, o) => a + o.center.x, 0) / all.length;
    const midS = this.sc(new THREE.Vector3(mid, e.center.y, e.pos.z));
    if (kind === 'boil') return { kind, e, t: 0, clicks: 0 };
    if (kind === 'throw' || kind === 'slam' || kind === 'rend') {
      const dir = Math.sign(e.pos.x - this.battle.host.pos.x) || 1;
      return { kind, e, t: 0, start: c, dir, grab: true };
    }
    const pts = [];
    if (kind === 'ground') { for (let i = 0; i <= 8; i++) pts.push({ x: c.x + rnd(-3, 3), y: c.y - 150 + i * 32 }); return { kind, pts, t: 0, dur: 0.2 }; }
    if (kind === 'leech') { for (let i = 0; i <= 8; i++) pts.push({ x: c.x + (i - 4) * 4, y: c.y + 90 - i * 28 }); return { kind, pts, t: 0, dur: 0.2 }; }
    if (kind === 'sever') { const y = c.y + rnd(-10, 25); for (let i = 0; i <= 10; i++) pts.push({ x: midS.x - 260 + i * 52, y: y - 40 + i * 8 }); return { kind, pts, t: 0, dur: 0.18 }; }
    if (kind === 'smite') { for (let i = 0; i <= 6; i++) pts.push({ x: c.x + (i % 2 ? 70 : -70), y: c.y - 160 + i * 34 }); return { kind, pts, t: 0, dur: 0.55 }; }
    if (kind === 'vortex') { const r = 85, cy = c.y - 40; for (let i = 0; i <= 26; i++) { const a = -Math.PI / 2 + i / 24 * Math.PI * 2; pts.push({ x: midS.x + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.8 }); } return { kind, pts, t: 0, dur: 0.7, offFoe: true }; }
    if (kind === 'puppet') { for (let i = 0; i <= 40; i++) { const a = i / 18 * Math.PI * 2, r = 20 + i * 2.2; pts.push({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r * 0.8 }); } return { kind, pts, t: 0, dur: 0.9 }; }
    return null;
  }

  // the pointer goes down as a stroke even if it starts on a body (a real press there would grab it)
  strokeDown(x, y) {
    const b = this.battle, P = b.pointer, now = performance.now();
    P.x = x; P.y = y; P.down = true; screenToWorld(x, y, P.world);
    P.hist = [{ t: now, w: P.world.clone() }]; P.stroke = [{ x, y, t: now }]; P.downT = now;
    P.rev = []; P.lastDirX = 0; P.extremeX = x; P.graspDenied = false; P.sawE = null; P.sawed = false; P.downOn = null; P.mode = 'stroke';
  }

  runScript(dt) {
    const b = this.battle, S = this.script; if (!S) return;
    S.t += dt;
    const done = () => { this.script = null; };
    if (S.kind === 'boil') {
      // five quick presses on one body
      if (S.e.dead) return done();
      if (S.t > 0.09 * S.clicks) {
        if (S.clicks >= 5) { b.castBoil(S.e); return done(); }
        S.clicks++;
        const c = this.sc(S.e.center); b.pointer.x = c.x; b.pointer.y = c.y;
        S.e.cook = 0.6 * S.clicks / 5; S.e.cookN = 5; S.e.cookLit = S.clicks; S.e.cookT = b.t;
      }
      return;
    }
    if (S.grab) {
      // press on the body, lift it, then throw / slam / shake it apart
      if (!S.down) {
        if (S.e.dead || !S.e.grabbable()) return done();
        S.down = true; b.pointerDown(S.start.x, S.start.y, 0);
        if (b.pointer.mode !== 'grab') { b.pointerUp(S.start.x, S.start.y); return done(); }
        S.x = S.start.x; S.y = S.start.y;
        return;
      }
      if (!b.grab) { b.pointer.down = false; b.pointer.mode = 'none'; return done(); }
      const lift = Math.min(1, S.t / 0.45);
      if (S.t < 0.45) { S.y = S.start.y - 170 * lift; S.x = S.start.x - S.dir * 30 * lift; b.pointerMove(S.x, S.y); return; }
      if (S.kind === 'rend') {
        if (S.t < 1.25) { S.x = S.start.x + Math.sin((S.t - 0.45) * 28) * 70; b.pointerMove(S.x, S.y); return; }
        b.pointerUp(S.x, S.y); return done();
      }
      if (S.kind === 'slam') {
        if (S.t < 0.62) { S.y += 1900 * dt; b.pointerMove(S.x, S.y); return; }
        if (S.t < 0.85) { S.y -= 900 * dt; b.pointerMove(S.x, S.y); return; }
        if (S.t < 1.0) { S.y += 2200 * dt; b.pointerMove(S.x, S.y); return; }
        b.pointerUp(S.x, S.y); return done();
      }
      // throw: a fast fling toward the crowd on the far side
      if (S.t < 0.6) { S.x += S.dir * 2600 * dt; S.y += 260 * dt; b.pointerMove(S.x, S.y); return; }
      b.pointerUp(S.x, S.y); return done();
    }
    // a drawn stroke
    // paced by the wall clock, like a real hand: a slow frame rate must not turn a swipe into a crawl
    if (!S.down) { S.down = true; S.t0 = performance.now(); this.strokeDown(S.pts[0].x, S.pts[0].y); S.i = 1; return; }
    const want = Math.min(S.pts.length, 1 + Math.floor(((performance.now() - S.t0) / 1000 / S.dur) * (S.pts.length - 1)));
    while (S.i < want) { const p = S.pts[S.i++]; b.pointerMove(p.x, p.y); }
    if (S.i >= S.pts.length) { const p = S.pts[S.pts.length - 1]; b.pointerUp(p.x, p.y); done(); }
  }
}
