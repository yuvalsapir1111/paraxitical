// PARAXITICAL — Battle, what the three great ones turn into at half their health (December 30, Yuval).
//   1. a scene of some seven seconds, filmed from close by, cut after cut (js/battle/turnfilm.js), on the clock of its song, which breaks off and slams
//      back in: the Mother leaps onto the ship behind the fight and drinks the sea, the Colossus winds himself in and shuts himself in a cocoon,
//      the Abbot breaks the bell on his head and drives his cross into his breast. Two clicks (or Space, Enter, Esc) skip it
//   2. nothing can hurt it for a while, and its people come in numbers. It is over when they are dead (or after SECOND[..].most seconds)
//   3. it comes back in its second body (tools/bosses/second.py), with other attacks. Every one of them is drawn on the floor before it lands
// Only the real ones of a decree: their shades, and the one of the opening's ambush, stay as they are (bossPhase2 in bosses.js).
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R, addShake, addImpact, addKick } from '../engine/render.js';
import { ambientFx, blood, bloodMist, bloodSpray, decal, dustFx, floatText, floorFx, groundShockFx, organs, ring, sprite, stepDustFx, timed } from '../engine/fx.js';
import { SFX, sfxAt, turnMusic } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { BAKED, bakedPart } from '../sculpt/dress25.js';
import { partMesh } from '../sculpt/look.js';
import { ENEMIES, foeOf } from '../game/data.js';
import { makeBossBody } from './actors.js';
import { ARENA, LANE, V, Chain, Ribbon, clamp } from './parts.js';
import { SPEW } from './foes.js';
import { Strand } from './turnfilm.js';

// scale: how big the second body is. least, most: seconds it stays out of reach. foes: who comes meanwhile, in this order.
// atOnce: how many of them may stand on the field together (9 if not said). hard: how much harder each of them strikes, so that fewer of them are no easier. mark: the player's own body is marked from here on (youMark, js/tutorial/coach.js)
// hurt: how much of a plain blow, a gift or a thrown thing it feels. fast: how much quicker it moves and strikes
export const SECOND = {
  motherHooks: { kind: 'motherHooks2', scale: 2.1, least: 7, most: 15, foes: ['soldier', 'fast', 'soldier', 'shooter', 'soldier', 'fast', 'soldier', 'soldier', 'shooter', 'fast'], atOnce: 5, hard: 1.4, mark: true, hurt: 0.42, fast: 1.25, says: 'THE SEA IS IN HER' },
  choirColossus: { kind: 'choirColossus2', scale: 2.15, least: 7, most: 15, foes: ['soldier', 'fast', 'soldier', 'soldier', 'shooter', 'fast', 'soldier'], hurt: 0.6, fast: 1.3, says: 'IT HAS WINGS', tip: '<b>GROUND</b> it, or throw something at it: it falls.' },
  bellAbbot: { kind: 'bellAbbot2', scale: 2.3, least: 5, most: 13, foes: ['soldier', 'fast', 'soldier', 'shooter', 'soldier', 'fast', 'soldier'], hurt: 0.5, fast: 1.45, says: 'I AM YOUR GOD NOW', tip: 'When he leaps, a red circle follows you. <b>BLINK</b> out of it.' },
};
const DOWN = { secs: 4.6, need: 0.055 }; // the butterfly on the floor: how long, and how much of its health hard blows must take at once to bring it there
const HUSH = 1.5; // the Abbot: seconds between the blow and the silence
const DANGER = 0xff3218; // where the Mother is about to strike: red. Green is the player's own (December 30, Ofek)
const GREEN = 0x2be35c, SEA = 0x1c8a5a, FIRE = 0xff6a1e, BLOOD = 0xc4281c, SILK = 0xc9a486;
const _turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)); // the sculpts face +x, the bodies +z
const r1 = () => Math.random() * 2 - 1, rnd = (a, b) => a + Math.random() * (b - a), at = (x) => sfxAt(x, R.camX || 0);
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;

// ---------- poses (js/battle/motion.js says what each joint is) ----------
const P = {
  reel: { hy: -0.08, hf: -0.12, hx: -0.12, tx: -0.42, ty: 0.3, nx: -0.45, lx: -0.9, el: -0.6, lz: -0.9, rx: -0.6, er: -0.6, rz: 0.9, fL: 0.24, fR: -0.3 },
  slump: { hy: -0.2, hf: 0.04, hx: 0.16, tx: 0.55, ty: -0.12, nx: 0.42, lx: -0.25, el: -0.35, lz: -0.25, rx: -0.25, er: -0.35, rz: 0.25, fL: 0.26, fR: -0.24 },
  gaze: { hy: -0.14, hx: 0.06, tx: 0.2, nx: -0.42, lx: -0.2, el: -0.6, lz: -0.55, rx: -0.2, er: -0.6, rz: 0.55, fL: 0.24, fR: -0.24 },
  crouch: { hy: -0.28, hf: -0.05, hx: 0.2, tx: 0.6, nx: -0.5, lx: 0.3, el: -0.8, lz: -0.5, rx: 0.3, er: -0.8, rz: 0.5, fL: 0.3, fR: -0.3 },
  leap: { tx: -0.15, nx: -0.2, lx: -2.6, el: -0.2, lz: -0.5, rx: -2.6, er: -0.2, rz: 0.5, fL: 0.1, fR: -0.3, yR: 0.1 },
  drink: { tx: -0.32, nx: -0.55, lx: -1.5, el: -0.15, lz: -1.15, rx: -1.5, er: -0.15, rz: 1.15, fL: 0.05, fR: -0.05 },
  land: { hy: -0.3, hx: 0.2, tx: 0.62, nx: -0.4, lx: -0.9, el: -0.4, lz: -0.7, rx: -0.9, er: -0.4, rz: 0.7, fL: 0.36, fR: -0.34 },
  roar: { hy: -0.08, tx: -0.22, nx: -0.45, lx: -0.7, el: -0.7, lz: -1.0, rx: -0.7, er: -0.7, rz: 1.0, fL: 0.26, fR: -0.26 },
  back: { hy: -0.12, hf: -0.1, hw: 0.6, tx: -0.1, ty: 0.85, ny: -0.9, lx: -1.5, el: -0.4, lz: -0.6, rx: 0.8, er: -0.3, rz: 0.9, fL: 0.24, fR: -0.28 },
  reap: { hy: -0.16, hf: 0.12, hw: -0.4, tx: 0.35, ty: -0.95, ny: 0.7, lx: 0.4, el: -0.7, lz: -0.5, rx: -1.5, er: -0.05, rz: -0.35, fL: 0.34, fR: -0.24 },
  raise: { hy: -0.04, tx: -0.25, nx: -0.4, lx: -2.7, el: -0.3, lz: -0.55, rx: -2.7, er: -0.3, rz: 0.55, fL: 0.14, fR: -0.14 },
  push: { hy: -0.16, hf: 0.14, hx: 0.12, tx: 0.42, nx: -0.35, lx: -1.5, el: -0.05, lz: -0.2, rx: -1.5, er: -0.05, rz: 0.2, fL: 0.36, fR: -0.26 },
  hug: { hy: -0.3, hx: 0.2, tx: 0.55, nx: 0.6, lx: -1.2, el: -1.9, lz: 0.5, rx: -1.2, er: -1.9, rz: -0.5, fL: 0.12, fR: -0.12 },
  glide: { hx: 0.45, tx: 0.25, nx: -0.7, lx: -1.7, el: -0.2, lz: -0.6, rx: -1.7, er: -0.2, rz: 0.6 },
  hang: { tx: 0.12, nx: -0.05, lx: -0.8, el: -0.9, lz: -0.35, rx: -0.8, er: -0.9, rz: 0.35 },
  heap: { hx: 0.5, tx: 0.72, nx: 0.5, lx: -0.4, el: -0.3, lz: -0.9, rx: -0.4, er: -0.3, rz: 0.9 },
  grasp: { hy: -0.04, tx: -0.08, nx: 0.12, lx: -2.7, el: -1.75, lz: 0.28, rx: -2.7, er: -1.75, rz: -0.28, fL: 0.2, fR: -0.2 },
  tear: { hy: -0.1, tx: -0.3, nx: -0.55, lx: -2.2, el: -0.7, lz: -1.1, rx: -2.2, er: -0.7, rz: 1.1, fL: 0.26, fR: -0.26 },
  aim: { hy: -0.04, tx: -0.2, nx: 0.25, lx: -1.25, el: -1.35, lz: 0.32, rx: -1.25, er: -1.35, rz: -0.32, fL: 0.2, fR: -0.2 },
  stab: { hy: -0.16, tx: 0.42, nx: 0.35, lx: -0.62, el: -1.75, lz: 0.42, rx: -0.62, er: -1.75, rz: -0.42, fL: 0.26, fR: -0.26 },
  twist: { hy: -0.24, tx: 0.62, ty: 0.3, nx: -0.6, lx: -0.6, el: -1.7, lz: 0.5, rx: -0.75, er: -1.8, rz: -0.25, fL: 0.3, fR: -0.3 },
  maw0: { hy: -0.08, hf: -0.08, tx: -0.42, nx: -0.4, lx: 0.4, el: -0.9, lz: -0.6, rx: 0.4, er: -0.9, rz: 0.6, fL: 0.24, fR: -0.28 },
  maw1: { hy: -0.16, hf: 0.12, hx: 0.1, tx: 0.42, nx: -0.32, lx: 0.55, el: -0.6, lz: -0.75, rx: 0.55, er: -0.6, rz: 0.75, fL: 0.36, fR: -0.28 },
  clawR0: { hy: -0.12, hf: -0.06, hw: 0.5, tx: -0.1, ty: 0.75, ny: -0.75, lx: -0.7, el: -1.2, lz: -0.2, rx: -2.3, er: -0.9, rz: 0.7, fL: 0.26, fR: -0.28 },
  clawR1: { hy: -0.2, hf: 0.16, hw: -0.35, tx: 0.45, ty: -0.75, ny: 0.55, lx: 0.4, el: -0.9, lz: -0.4, rx: -0.9, er: -0.1, rz: -0.35, fL: 0.42, fR: -0.26 },
  clawL0: { hy: -0.12, hf: -0.06, hw: -0.5, tx: -0.1, ty: -0.75, ny: 0.75, lx: -2.3, el: -0.9, lz: -0.7, rx: -0.7, er: -1.2, rz: 0.2, fL: 0.26, fR: -0.28 },
  clawL1: { hy: -0.2, hf: 0.16, hw: 0.35, tx: 0.45, ty: 0.75, ny: -0.55, lx: -0.9, el: -0.1, lz: 0.35, rx: 0.4, er: -0.9, rz: 0.4, fL: 0.42, fR: -0.26 },
  soar: { tx: -0.1, nx: -0.1, lx: -0.5, el: -0.7, lz: -0.6, rx: -0.5, er: -0.7, rz: 0.6, fL: -0.06, yL: 0.1, fR: -0.3, yR: 0.2 },
  stoop: { hy: -0.1, hx: 0.3, tx: 0.4, nx: -0.5, lx: -2.0, el: -0.3, lz: -0.3, rx: -2.0, er: -0.3, rz: 0.3, fL: 0.1, yL: 0.2, fR: -0.2, yR: 0.3 },
};

// ---------- a wave of the sea, along the line of the fight ----------
let WAVE = null; const seaMat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, vertexColors: true, ...o });
function waveShape() { // a breaking crest seen from its side: x is the way it runs, a unit high. Dark water, foam only on the lip and in thin streaks
  if (WAVE) return WAVE; const p = [], c = [], idx = [], N = 34, M = 22, pt = (u) => { // u 0..1: up the long back, over the lip, down the hollow front
    if (u < 0.55) { const k = u / 0.55; return [-1.15 + 1.3 * k, 0.92 * k * k * (3 - 2 * k) ** 0.8, 0.12 + 0.2 * k]; } if (u < 0.72) { const a = (u - 0.55) / 0.17 * Math.PI * 0.95; return [0.15 + 0.36 * Math.sin(a * 0.62), 0.92 + 0.1 * Math.sin(a) - 0.22 * (1 - Math.cos(a * 0.62)), 1]; }
    const k = (u - 0.72) / 0.28; return [0.46 - 0.38 * Math.sin(k * Math.PI * 0.75) + 0.2 * k * k, 0.7 * (1 - k), 0.34 * (1 - k)]; };
  for (let j = 0; j <= N; j++) { const z = j / N * 2 - 1, h = 0.8 + 0.16 * Math.cos(z * 1.4) + 0.07 * Math.sin(z * 11 + 1) + 0.05 * Math.sin(z * 23);
    for (let i = 0; i <= M; i++) { const u = i / M, [x, y, f] = pt(u), lip = f >= 1 ? 1 : 0, vein = Math.max(0, Math.sin(z * 31 + u * 13 + 2 * Math.sin(z * 7))) ** 5, w = Math.min(1, lip * (0.35 + 0.65 * Math.abs(Math.sin(z * 19 + i))) + 0.3 * vein * (0.2 + y)); p.push(x + 0.09 * Math.sin(z * 6 + u * 3), y * h + lip * 0.05 * Math.sin(z * 37 + i * 2), z); c.push(0.008 + 0.42 * w, 0.05 + 0.13 * y + 0.5 * w, 0.035 + 0.07 * y + 0.34 * w); } }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + M + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  WAVE = new THREE.BufferGeometry(); WAVE.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); WAVE.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); WAVE.setIndex(idx); return WAVE;
}
let IRON = null; const hookShape = () => { if (IRON) return IRON; const m = new THREE.MeshStandardMaterial({ color: 0x6a5a4a, roughness: 0.5, metalness: 0.7 }), g = new THREE.Group(), add = (geo, x, y, z = 0, r = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.z = r; g.add(o); }; add(new THREE.TorusGeometry(0.3, 0.065, 7, 18, Math.PI * 1.25), 0, 0.3, 0, Math.PI * 0.95); add(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 7), 0.29, 0.66); add(new THREE.ConeGeometry(0.1, 0.3, 7), -0.3, 0.46, 0, 0.12); add(new THREE.TorusGeometry(0.11, 0.04, 6, 12), 0.29, 1.1); g.scale.setScalar(1.35); return IRON = g; }; // (its point up, as it hangs)
// a stretch of floor that is about to be struck: a band, and arrows running along it. way: 0, or where the blow comes from
const strips = new Set(); let STRIP = null; // (everything of ours that lies on the field: clearSecond takes it off)
const put = (g) => { R.fx.add(g); strips.add(g); return g; }, off = (g) => { g.removeFromParent(); strips.delete(g); };
function strip(x0, x1, color, secs, way = 0) {
  STRIP ||= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); const g = new THREE.Group(), m = new THREE.Mesh(STRIP, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })), w = Math.abs(x1 - x0);
  m.scale.set(w, 1, 2.1); g.add(m); const rims = [-1.05, 1.05].map(z => { const r = new THREE.Mesh(STRIP, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); r.scale.set(w, 1, 0.07); r.position.set(0, 0.02, z); g.add(r); return r; });
  g.position.set((x0 + x1) / 2, 0.05, 0.25); put(g); let tick = 0;
  timed(g, secs, (ev, dt) => {
    const t = ev.t; if (!g.parent) { ev.done = true; return; } const k = t / secs, on = Math.min(1, t / 0.15) * (k > 0.93 ? (1 - k) / 0.07 : 1), b = 0.5 + 0.5 * Math.sin(t * (9 + k * 16)); m.material.opacity = on * (0.16 + 0.2 * k + 0.1 * b); for (const r of rims) r.material.opacity = on * (0.5 + 0.4 * b);
    if (way && (tick -= dt) <= 0) { tick = 0.07; sprite('star', V(rnd(x0, x1), 0.14, rnd(-0.6, 1.1)), { w: 0.9, h: 0.1, color, life: 0.3, vel: V(way * 11, 0, 0), opacity: 0.8, fadeIn: 0.05 }); }
    if (t >= secs) off(g);
  });
  return g;
}
const mark = (x, r, color, secs) => { floorFx('halo', V(x, 0, 0.2), { size: r * 2.7, color, life: secs, opacity: 0.55, grow: -0.1, squash: 0.8 }); floorFx('ringT', V(x, 0, 0.2), { size: r * 2.5, color, life: secs, opacity: 1, grow: -0.12, squash: 0.8, fadeIn: 0.1 }); };

export class BattlePhase2 {
  // has it a second body, and is this one real?
  canTurn(e) { const S = SECOND[e.boss?.id]; return LOOK25 && !!S && !e.boss.quiet && !this.mission.shade && !!e.body.fused && BAKED.has(S.kind); }
  // called while the great one walks in: its second body is a file of its own
  wantSecond(id) { if (SECOND[id] && !this.mission.shade) BAKED.want([SECOND[id].kind]); }
  untouched(e) { return !!e.boss?.turn || !!e.away && e.pos.y > 4; } // (or high above the field, about to come down)

  // ---------- half of its health is gone ----------
  startTurn(e) {
    const B = e.boss, id = B.id, S = SECOND[id], seen = this.game.meta.turnsSeen ||= [];
    if (id !== 'bellAbbot') turnMusic(id); this.releaseGrab(true); // (his breaks off a little later: scene_bellAbbot) Object.assign(this.pointer, { down: false, mode: 'none', stroke: [], hist: [] });
    for (const c of this.chains) c.alive = false;
    B.turn = { id, S, step: 'scene', t: 0, real: 0, x: e.pos.x, met: seen.includes(id), queue: [], sent: 0, wait: 0, last: 0, y: 0, z: 0, d: Math.sign(this.host.pos.x - e.pos.x) || 1 }; if (!B.turn.met) { seen.push(id); this.game.saveMeta?.(); }
    e.bossBusy = false; e.eating = false; B.spew = 0; B.eatT = 0; e.stun = e.down = e.getup = e.pinT = 0; e.fall = 0; e.attackT = -1; e.airborne = false; e.pos.y = 0;
    for (const o of this.enemies) if (o !== e && !o.dead) o.attackT = -1;
    // its second body is made now, unseen: the moment of the last blow hides the work
    const nb = B.turn.body = makeBossBody(id, this.world, S.kind); nb.root.visible = false; B.turn.props = [];
    B.turn.e = e; this.sceneOn(B.turn); this['begin_' + id](B.turn, e);
  }
  sceneOn(T) { this.turning = T; T.t = T.last = T.real = 0; T.asked = undefined; R.spellLight.intensity = 0; this.game.ui.bossStage(T.id); }
  // the new body on the same great one: its place, its health and its name stay
  wear(e, nb, scale) {
    const old = e.body; nb.root.visible = true; nb.inner.scale.setScalar(scale); nb.scale = scale; nb.zOff = old.zOff || 0; e.wear(nb); return old;
  }
  endScene() { // the fight goes on, and it is out of reach
    const T = this.turning; if (!T) return; this.turning = null; R.punchTarget = 0; this.endFilm(T); this.game.ui.bossStageEnd();
    if (T.step === 'scene') { T.step = 'siege'; T.t = 0; T.queue = T.S.foes.map((r, i) => foeOf(T.id, r, i)); T.wait = 0.2; T.told = T.id === 'motherHooks'; this.game.ui.hint('', 0.01); this.game.ui.waveText(T.id === 'motherHooks' ? 'KILL HER CHILDREN' : T.id === 'choirColossus' ? 'GUARD OF THE COCOON' : 'THE FAITHFUL COME'); }
  }
  // (the player is in the middle of a fight, clicking: the first click only asks)
  skipTurn() {
    const T = this.turning; if (!T || T.real < 0.5) return; if (T.asked === undefined || T.real > T.asked + 3) { T.asked = T.real; this.game.ui.bossStageAsk(true); return; } if (T.real < T.asked + 0.25) return; this['skip_' + T.id]?.(T, T.e); this.endScene(); if (T.step === 'return') this.turned(T.e);
  }

  // the scene: the fight holds its breath (as in entrance.js)
  updateTurning(rawDt) {
    const T = this.turning, e = T.e, dt = Math.min(rawDt, 0.05), h = this.host; T.real += dt; T.t += dt * (T.met && T.id !== 'bellAbbot' ? 1.3 : 1); this.t += dt; ambientFx(this.ambient, rawDt, R.camX || 0);
    if (!h.dead) { h.mode = 'idle'; h.attackT = -1; h.look(e.pos.x - h.pos.x, 0); h.pos.y = Math.max(0, h.pos.y - 9 * dt); }
    for (const a of this.enemies) if (a !== e) { if (a.dead || a.airborne) this.updateEnemy(a, dt); else if (!a.grabbed) a.mode = 'idle'; }
    this.updateCorpses(dt); this.updateArrows(dt); this.updateProps(dt); this.updateChains(dt); if (this.quake) this.updateQuake(dt);
    R.spellLight.intensity = Math.max(0, R.spellLight.intensity - dt * 40);
    const over = this['scene_' + T.id](T, e, T.t, dt); T.last = T.t;
    this.animateActor(h, dt); for (const t of this.thralls) { t.mode = 'idle'; this.animateActor(t, dt); }
    for (const a of this.enemies) this.animateActor(a, dt);
    this.game.ui.hud(this); if (over && this.turning === T) { this.endScene(); if (T.step === 'return') this.turned(e); }
  }
  cam(x, y, zoom, z = LANE) { R.camTargetX = clamp(x, -10, 10); R.camTargetZ = z; R.spread = zoom * BATTLE_ZOOM; R.lift = y; }
  past(T, m) { return T.last < m && T.t >= m; } // the clock has just gone over this mark

  // out of reach: its people first (updateEnemy asks for it instead of the usual)
  updateTurn(e, dt) {
    const T = e.boss.turn; if (this.turning) return; T.t += dt; e.attackT = -1;
    if (this.host.dead || this.result) { this['siege_' + T.id](T, e, dt); return; }
    if (!T.told && T.t > 2) { T.told = true; this.game.ui.hint(`Nothing can hurt ${T.id === 'bellAbbot' ? 'him' : 'it'} now. Kill the others.`, 6); }
    if ((T.wait -= dt) <= 0 && T.queue.length && this.enemies.filter(o => !o.dead && o !== e && !(o.ally > 0)).length + this.spawnQueue.length < (T.S.atOnce || 9)) { T.wait = T.sent < 4 || T.S.atOnce ? 0.35 : 0.9; const f = T.queue.shift(); this.spawnQueue.push({ t: 0.05, type: f, hard: T.S.hard, side: T.sent++ % 2 ? -1 : 1, rise: Math.random() < 0.35 && !ENEMIES[f].flying }); }
    this['siege_' + T.id](T, e, dt);
    const left = this.enemies.some(o => !o.dead && o !== e && !(o.ally > 0) && !(o.boil > 0)) || T.queue.length || this.spawnQueue.length;
    if (T.t > T.S.most || T.t > T.S.least && !left) this['comes_' + T.id](T, e);
  }
  // it is back, and can be hurt again
  turned(e) {
    const B = e.boss, S = SECOND[B.id], T = B.turn; B.turn = null; B.second = S; B.actT = 1.1; B.act = null; B.summonT = 9; B.n = 0; e.body.wing = null; e.fly = B.id === 'choirColossus' ? 1 : 0; e.away = false; e.stun = 0; e.speed *= S.fast; e.cd /= Math.sqrt(S.fast); e.bossBusy = false;
    for (const m of T.props) m.removeFromParent();
    const tip = this.tipFor(B.id, S); if (tip) this.game.ui.hint(tip, 7); this.quakeT = 0; // (and something falls that can be thrown)
  }
  tipFor(id, S) { const g = { bellAbbot: 'blink', choirColossus: 'ground' }[id]; return g && this.has(g) ? S.tip : { bellAbbot: 'When he leaps, a red circle follows the body.', choirColossus: 'Hit it hard with something thrown, and it falls.' }[id]; }

  // ====================================================================== the Mother of Hooks
  // she leaps onto the ship (the ring under its bow), and drinks the sea
  begin_motherHooks(T, e) {
    T.at = this.mission.place === 'hooks' ? { x: 0, y: 2.35, z: -5.1 } : { x: 0, y: 2.0, z: -3.6 }; T.up = 2.1; T.over = 2.85; T.sea0 = 4.15; // (the song slams back in 4.2 seconds after it broke off)
    SFX.voice?.('shade', 1.4); addShake(0.7); addImpact(0.5); blood(e.center.add(V(0, 0.8, 0.6)), 26, V(-T.d * 0.6, 0.5, 0.4), 6, 1.2);
  }
  scene_motherHooks(T, e, t, dt) {
    if (T.step === 'return') return this.dive_motherHooks(T, e, t, dt);
    const A = T.at, k = ease((t - T.up) / (T.over - T.up)), s = T.x >= A.x ? 1 : -1, L = R.spellLight, f = this.faceOf(T, e, dt); e.away = t > T.up; e.mode = 'act'; e.rate = t < 0.35 ? 24 : t > T.up ? 14 : 8;
    e.look(t < 1.35 ? T.d * 0.5 : t < T.over ? A.x - T.x || 0.2 : 0.2, t < 1.35 ? 0.9 : t < T.over ? -0.4 : 1);
    e.pose = t < 0.35 ? P.reel : t < 0.85 ? P.slump : t < 1.35 ? P.gaze : t < 1.75 ? P.raise : t < T.up ? P.crouch : t < T.over ? P.leap : t < 3.2 ? P.land : P.drink;
    // it bleeds, and looks up: at the sea. The hooks go up into the yards
    if (t < 1.2 && Math.random() < dt * 9) blood(f.clone().add(V(r1() * 0.3, -0.7, 0.3)), 3, V(0, -0.2, 0.3), 2, 0.6); if (this.past(T, 0.95)) { SFX.whisper?.(); SFX.vortex?.(0.7); }
    if (this.past(T, 1.5)) { SFX.hurl(); SFX.clink(); T.rope = [new Chain(), new Chain()]; addShake(0.2); } if (this.past(T, 1.8)) { SFX.clink(); SFX.crunch?.(0.6); addShake(0.35); }
    if (this.past(T, T.up)) { SFX.hurl(); at(e.pos.x); groundShockFx(V(T.x, 0, LANE), 2); dustFx(V(T.x, 0, 0.3), 3, 1); addShake(0.5); }
    if (t > T.up) { e.pos.x = mix(T.x, A.x, k); e.pos.y = A.y * k + Math.sin(k * Math.PI) * 1.2; e.body.zOff = A.z * k; }
    if (T.rope) { const c = this.mid(e); T.rope.forEach((r, i) => { const to = V(A.x + (i ? 1.5 : -1.5), 6.1, A.z - 0.9), from = c.clone().add(V((i ? 0.7 : -0.7), 1.1, 0)), q = ease((t - 1.5) / 0.3); r.set(Array.from({ length: 12 }, (_, j) => from.clone().lerp(to, j / 11 * q).add(V(0, Math.sin(j / 11 * Math.PI) * (0.25 - 0.9 * (t > 1.8 ? 0 : 1 - q)) * (1 - k), 0)))); }); }
    if (this.past(T, T.over)) { SFX.slam(); SFX.clink(); addShake(0.8); for (let i = 0; i < 14; i++) sprite('splat', V(A.x + r1() * 1.6, A.y + rnd(0, 2), A.z + 0.6), { size: 0.2, color: 0x4a3a2a, add: false, life: 0.8, vel: V(r1() * 3, rnd(0, 3), 2), gravity: 9 }); }
    if (this.past(T, 3.3)) this.game.ui.bossStageSay('COME, MY CHILDREN');
    // the sea answers: a shine under her that grows, and then all of it at once
    if (this.past(T, T.sea0)) { const c = this.mid(e); SFX.vortex?.(1.8); SFX.splatter(1); addShake(1); addImpact(0.6); ring(c, GREEN, 6, 0.6, false); for (let i = 0; i < 40; i++) sprite('glow', V(A.x + r1() * 6, 0.2, A.z + rnd(0.6, 2)), { size: rnd(0.25, 0.7), color: i % 3 ? SEA : 0xa0ffcc, life: rnd(0.6, 1.1), vel: V(r1() * 2, rnd(4, 9), 0), gravity: 9, opacity: 0.9, fadeIn: 0.03 }); }
    if (t > T.sea0) this.drinks(T, e, dt); else { const g = ease((t - 3) / 1.1); L.color.setHex(t < T.over ? 0xb8c8d8 : GREEN); if (t < T.over) L.position.copy(f).add(V(T.d * 1.6, 0.6, 2.4)); else L.position.set(A.x, A.y - 0.4, A.z + 2.2); L.intensity = t < 1.35 ? 14 : t < T.over ? 6 : 5 + 14 * g; }
    const c = this.mid(e); this.film(T, t, [
      [0, [f.x + T.d * 2.2, f.y - 1.2, f.z + 5.6, f.x, f.y - 0.5, f.z], [f.x + T.d * 1.4, f.y - 0.9, f.z + 4.0, f.x, f.y - 0.15, f.z]],
      [1.35, [T.x + s * 3.6, 0.7, 9.0, mix(T.x, A.x, 0.35), 3.3, -1.6], [T.x + s * 3.2, 0.7, 8.4, mix(T.x, A.x, 0.5), 3.7, -2.4]],
      [T.up + 0.12, [A.x - s * 3.2, 0.7, 5.8, c.x, c.y + 0.6, c.z], [A.x - s * 2.8, 0.8, 5.0, c.x, c.y + 0.9, c.z]],
      [3.15, [f.x + 1.5, f.y - 1.5, f.z + 5.8, f.x, f.y - 0.6, f.z], [f.x + 0.6, f.y - 1.1, f.z + 4.2, f.x, f.y - 0.3, f.z]],
      [T.sea0, [A.x - 3.6, 0.6, 5.0, A.x, A.y + 2.1, A.z], [A.x - 0.9, 2.0, 12.0, A.x, A.y + 1.5, A.z]],
    ], 6.7); this.cam(A.x, 3.3, 1.3); return t > 6.7;
  }
  skip_motherHooks(T, e) { const A = T.at; if (T.step === 'return') { this.lands(T, e, true); return; } e.away = true; e.pos.set(A.x, A.y, LANE); e.body.zOff = A.z; e.mode = 'act'; e.pose = P.drink; T.rope?.forEach(r => r.dispose()); T.rope = null; }
  mid(e) { return e.center.setZ(LANE + (e.body.zOff || 0)); }
  siege_motherHooks(T, e, dt) {
    T.rope?.forEach(r => r.dispose()); T.rope = null; const A = T.at; e.away = true; e.pos.x = A.x + Math.sin(T.t * 0.7) * 0.12; e.pos.y = A.y + Math.sin(T.t * 1.3) * 0.12; e.body.zOff = A.z; e.look(0.25 + 0.2 * Math.sin(T.t * 0.5), 1); e.mode = 'act'; e.pose = P.drink; e.rate = 6;
    this.drinks(T, e, dt); if (T.t > 1 && Math.floor(T.t / 3.4) > (T.sang || 0)) { T.sang = Math.floor(T.t / 3.4); at(0); SFX.vortex?.(1.6); SFX.whisper?.(); }
  }
  // streams of green light out of the water, into her
  drinks(T, e, dt) {
    const c = this.mid(e).add(V(0, 0.7, 0.3)), film = !!this.turning; // (all of it in the film; while the player fights before her it is thin, dark and close to her: December 30, Ofek)
    for (T.sip = (T.sip || 0) - dt; T.sip <= 0; T.sip += film ? R.composer ? 0.022 : 0.05 : 0.1) {
      const s = Math.random() < 0.5 ? -1 : 1, from = V(c.x + s * (film ? rnd(3.2, 11) : rnd(2, 4.5)), rnd(0.1, 0.7), c.z + rnd(-1.2, 0.6)), life = rnd(0.7, 1.1), v = c.clone().sub(from).multiplyScalar(1 / life); v.y += 2.4 * life; sprite(Math.random() < 0.75 ? 'glow' : 'star', from, { size: film ? rnd(0.35, 0.8) : rnd(0.15, 0.35), color: Math.random() < 0.6 ? GREEN : 0x7dffb0, life: life / 0.8, grow: -0.55, vel: v, gravity: 4.8, opacity: 0.85, fadeIn: 0.12 });
    }
    // seven strands that reach from the water to her, and pull
    T.sea ||= Array.from({ length: 7 }, (_, i) => ({ rb: new Ribbon(22, 0.05 + 0.03 * (i % 3), i % 2 ? GREEN : 0x8affc0, true), x: (i - 3) * 2.1 + r1() * 0.6, z: rnd(-1.6, 0.4), w: rnd(2, 4), p: rnd(0, 6) })); const on = this.turning && T.step === 'scene' ? ease((T.t - T.sea0) / 1) : 1;
    if (!film && !T.calm) { T.calm = true; T.sea.forEach((q, i) => { q.x *= 0.48; q.rb.width = 0.018 + 0.012 * (i % 3); q.rb.mesh.material.color.setHex(i % 2 ? 0x1a8a44 : 0x2f9a62); }); }
    for (const q of T.sea) { const to = c.clone().add(V(clamp(q.x * 0.12, -0.7, 0.7), 0.1, 0)), n = Array.from({ length: 22 }, (_, i) => { const u = 1 - i / 21 * on, s = Math.sin(u * Math.PI), v = V(mix(to.x, c.x + q.x, u), mix(to.y, -0.1, u * u * 0.6 + u * 0.4), mix(to.z, c.z + q.z, u)); v.x += Math.sin(u * 9 + this.t * q.w * 2 + q.p) * 0.24 * s; v.y -= Math.cos(u * 7 + this.t * q.w * 2 + q.p) * 0.2 * s + s * 0.9; return v; }); q.rb.set(n); }
    const L = R.spellLight; L.color.setHex(GREEN); L.position.copy(c).add(V(0, 0.4, 1.6)); L.intensity = Math.max(L.intensity, 9 + 5 * Math.sin(T.t * 6) + 9 * ease(T.t / T.S.most));
  }
  dry(T) { for (const q of T?.sea || []) q.rb.dispose(); if (T) T.sea = null; }
  comes_motherHooks(T, e) { T.step = 'return'; T.dive = 2.75; T.hit = 3.3; T.x = clamp(this.host.pos.x + (this.host.pos.x > 0 ? -5 : 5), -9, 9); this.sceneOn(T); }
  // her hair rises and her eyes light up; then she comes back
  dive_motherHooks(T, e, t, dt) {
    const A = T.at, k = clamp((t - T.dive) / (T.hit - T.dive), 0, 1); e.mode = 'act'; e.rate = 12; e.look(k > 0 ? T.x - A.x : 0.2, k > 0 ? 0.7 : 1);
    if (t < T.dive) this.drinks(T, e, dt);
    if (this.past(T, 0.55)) { const c = this.mid(e); this.wear(e, T.body, T.S.scale); e.pos.set(A.x, A.y, LANE); e.body.zOff = A.z; SFX.bossRoar(); SFX.vortex?.(1.4); addShake(0.9); addImpact(0.7); for (let i = 0; i < 3; i++) ring(c, GREEN, 3 + i * 2, 0.6 + i * 0.15, false); sprite('glow', c.setZ(c.z + 1), { size: 7, color: GREEN, life: 0.6, grow: 0.4, opacity: 0.8, fadeIn: 0.05 }); this.game.ui.bossStageSay(T.S.says, 'green'); }
    if (this.past(T, 1.7)) { SFX.voice?.('shade', 1.5); addShake(0.5); ring(this.mid(e), GREEN, 6, 0.6, false); }
    e.pose = t < 0.55 ? P.drink : t < 1.7 ? P.gaze : t < T.dive - 0.2 ? P.raise : t < T.dive ? P.crouch : t < T.hit ? P.leap : P.land; if (t >= T.hit) e.rate = 24;
    e.pos.x = mix(A.x, T.x, k); e.pos.y = A.y * (1 - k * k) + Math.sin(k * Math.PI) * 1.5; e.body.zOff = A.z * (1 - ease(k));
    if (this.past(T, T.dive)) { this.dry(T); SFX.hurl(); mark(T.x, 2.2, DANGER, 0.7); } if (this.past(T, T.hit)) this.lands(T, e);
    const f = this.faceOf(T, e, dt), c = this.mid(e), s = T.x >= A.x ? 1 : -1; this.film(T, t, [
      [0, [A.x - 1.4, 1.6, 5.2, A.x, A.y + 2.2, A.z], [A.x - 1.0, 1.9, 4.2, A.x, A.y + 2.5, A.z]],
      [0.6, [f.x + 1.2, f.y - 0.9, f.z + 5.2, f.x, f.y + 0.3, f.z], [f.x + 0.4, f.y - 0.5, f.z + 3.4, f.x, f.y + 0.15, f.z]],
      [1.7, [A.x - s * 2.6, 0.6, 5.4, A.x, A.y + 2.5, A.z], [A.x - s * 2.2, 0.7, 7.0, A.x, A.y + 2.4, A.z]],
      [T.dive + 0.1, [T.x - s * 3.8, 0.9, 8.6, c.x, Math.min(3.2, c.y + 0.4), c.z], [T.x - s * 3.4, 1.0, 9.6, c.x, Math.min(2.6, c.y + 0.4), c.z]],
    ], T.hit + 0.75); this.cam((T.x + this.host.pos.x) / 2, 1.9, 1.3); return t > T.hit + 0.75;
  }
  lands(T, e, quick) {
    this.dry(T); if (e.body !== T.body) this.wear(e, T.body, T.S.scale); e.pos.set(T.x, 0, LANE); e.body.zOff = 0; e.away = false; at(e.pos.x); SFX.slam(); SFX.splatter(1); addShake(1.1); addImpact(0.6); groundShockFx(V(T.x, 0, LANE), 2.2); ring(V(T.x, 0.1, 0), GREEN, 7, 0.6); dustFx(V(T.x, 0, 0.3), 8, 1.8, 0x2a5a44);
    for (let i = 0; i < 26; i++) sprite('glow', V(T.x + r1() * 1.4, 0.3, r1()), { size: rnd(0.25, 0.6), color: i % 3 ? SEA : 0xa0ffcc, life: rnd(0.5, 0.9), vel: V(r1() * 6, rnd(3, 8), rnd(0, 2)), gravity: 15, opacity: 0.9, fadeIn: 0.02 });
    for (const o of this.enemies) if (o !== e && !o.dead && !o.boss && !o.grabbed && Math.abs(o.pos.x - T.x) < 2.2) this.launch(o, V(Math.sign(o.pos.x - T.x || 1) * 9, 8, 0)); if (!quick) this.host.look(T.x - this.host.pos.x, 0);
  }

  // ====================================================================== the Flesh Colossus
  // he folds his arms over himself, and what he is made of closes round him
  begin_choirColossus(T, e) {
    SFX.hymn(); SFX.squelch(1.3); addShake(0.6); addImpact(0.4); T.shut = 5.0; T.end = 7.7; // (its song is quiet for 8.4 seconds, and slams back in as the first of its people come)
    T.g = new THREE.Group(); T.pods = ['podN', 'podF'].map((n, i) => { const m = partMesh(bakedPart(T.S.kind, n)), g = new THREE.Group(); m.rotation.y = -Math.PI / 2; g.add(m); T.g.add(g); g.userData.s = i ? 1 : -1; return g; }); T.g.scale.setScalar(0.001); T.g.visible = false; R.actors.add(T.g); T.props.push(T.g); T.big = 2.35; T.g.position.set(e.pos.x, 0, LANE);
    T.glow = new THREE.PointLight(0xff5a2a, 0, 9, 1.6); T.glow.position.set(0, 0.2, 1.3); T.g.add(T.glow);
  }
  pod(T, open, k, beat) { // the halves: how far apart, how big, and the heart in it
    const s = T.big * k * (1 + 0.035 * beat); T.g.visible = k > 0.01; T.g.scale.set(s, s * (1 - 0.02 * beat), s); T.g.position.y = 1.2 * T.big * k; T.glow.intensity = (2 + 9 * Math.max(0, beat)) * k * (1 - open);
    for (const g of T.pods) { const d = g.userData.s; g.position.x = d * open * 0.95; g.rotation.set(0, 0, -d * open * 0.75); g.position.y = -open * 0.25; }
  }
  scene_choirColossus(T, e, t, dt) {
    if (T.step === 'return') return this.hatch(T, e, t, dt);
    const X = e.pos.x, d = T.d, c = this.mid(e), f = this.faceOf(T, e, dt), L = R.spellLight, shut = T.shut, k = ease((t - 3.35) / 1.0), tight = ease((t - 2.2) / 1.6);
    e.mode = 'act'; e.pose = t < 0.3 ? P.reel : t < 1.5 ? { ...P.roar, tz: 0.05 * Math.sin(t * 31), nz: 0.08 * Math.sin(t * 23) } : t < 2.3 ? P.slump : P.hug; e.rate = t < 0.3 ? 24 : 7; if (e.body !== T.body) e.look(d * 0.45, 0.9);
    // all its faces cry out, and it bleeds from between them
    if (t < 1.6 && Math.random() < dt * 16) blood(c.clone().add(V(r1() * 0.8, rnd(-0.6, 1.4), 0.9)), 5, V(r1() * 0.4, 0.2, 0.7), 3, 0.8); if (this.past(T, 0.35)) { SFX.bossRoar?.(); addShake(0.5); }
    // the flesh of the floor comes up and winds round it, tighter and tighter
    if (this.past(T, 1.5)) { SFX.squelch(1.4); SFX.boil(); T.strands = Array.from({ length: 11 }, (_, i) => new Strand(46, 0.1 + 0.05 * (i % 3), [0x9c4a3a, 0xb8705a, 0x7c2e26][i % 3])); T.props.push(...T.strands); for (let i = 0; i < 8; i++) dustFx(V(X + r1() * 2.4, 0, r1()), 2, 1, 0x5a2a20); }
    if (T.strands && t < shut) T.strands.forEach((q, i) => { const a0 = i / 11 * 6.283 + 0.3, g = ease((t - 1.5 - (i % 4) * 0.14) / 1.9), w = i % 2 ? 1 : -1, H = 4.7 - (i % 3) * 0.55, wob = (1 - tight) * 0.22;
      q.set((u, o) => { const v = u * Math.max(0.02, g), h = clamp((v - 0.16) / 0.84, 0, 1), out = 1 - ease(v / 0.2), y = v < 0.16 ? 1.1 * Math.sin(v / 0.16 * 1.57) * 0.55 : 0.6 + (H - 0.6) * h, ra = (1.5 - 0.42 * h) * (1.42 - 0.34 * tight) + 1.3 * out + wob * Math.sin(v * 23 + t * 5 + i), a = a0 + w * h * 8.4 + 0.12 * Math.sin(t * 3 + i + v * 9); o.set(X + Math.cos(a) * ra, y, Math.sin(a) * ra * 0.82); }, i * 2); });
    if (t > 1.6 && t < 3.4) { if (Math.random() < dt * 9) { SFX.squelch(0.6); addShake(0.08); } if (Math.random() < dt * 14) blood(V(X + r1() * 1.2, rnd(0.6, 4), 1.1), 4, V(0, 0, 0.6), 2, 0.7); }
    // the two halves rise, and shut on its last face
    this.pod(T, 1 - ease((t - 3.9) / (shut - 3.9)) ** 1.3, k, 0); if (this.past(T, 3.4)) { SFX.rip(); SFX.squelch(1.3); addShake(0.5); dustFx(V(X, 0, 0.6), 6, 1.6); } if (this.past(T, 4.3)) SFX.voice?.('giant', 0.8);
    if (this.past(T, shut)) { e.body.root.visible = false; for (const q of T.strands || []) q.removeFromParent(); SFX.slam(); SFX.squelch(1.4); addShake(1); addImpact(0.5); bloodMist(c, 1.2); blood(V(X, 2.4, 1.6), 30, V(0, 0.3, 0.8), 6, 1.1); dustFx(V(X, 0, 0.4), 6, 1.6); }
    // and there is something alive in it
    if (t > shut) { const b = [5.75, 6.55, 7.2].reduce((v, m) => Math.max(v, t > m ? Math.exp(-(t - m) * 4.5) : 0), 0); this.pod(T, 0, 1, b); for (const m of [5.75, 6.55, 7.2]) if (this.past(T, m)) { SFX.heartbeat?.(1); addShake(0.12); } }
    L.color.setHex(t < shut ? 0xff8a5a : 0xff5a2a); L.position.set(X + d * 1.6, t < 3.4 ? f.y : 2.4, 3.4); L.intensity = t < shut ? 12 : 5;
    this.film(T, t, [
      [0, [f.x + d * 2.4, f.y - 1.4, f.z + 6.4, f.x, f.y - 0.9, f.z], [f.x + d * 1.6, f.y - 1.3, f.z + 4.6, f.x, f.y - 0.8, f.z]],
      [1.5, [X - d * 4.2, 0.5, 8.6, X, 2.1, 0], [X - d * 2.6, 0.6, 10.4, X, 3.0, 0]],
      [3.3, [X + d * 1.0, 2.0, 11.0, X, 2.9, 0], [X + d * 0.3, 2.9, 6.8, X, 3.4, 0]],
      [shut + 0.15, [X + d * 3.0, 0.6, 9.6, X, 3.0, 0], [X + d * 1.6, 1.0, 7.6, X, 2.8, 0]],
      [6.75, [X * 0.9, 2.4, 14.0, X, 3.3, 0], [X * 0.85, 2.8, 17.0, X * 0.95, 3.2, 0]],
    ], T.end); this.cam(X * 0.85, 1.7, 1.12); return t > T.end;
  }
  skip_choirColossus(T, e) { if (T.step === 'return') { this.outOfPod(T, e); this.pod(T, 1, 0, 0); e.pos.y = 1.1; } else { this.pod(T, 0, 1, 0); e.body.root.visible = false; for (const q of T.strands || []) q.removeFromParent(); } }
  siege_choirColossus(T, e, dt) {
    const w = 1.1 + 1.4 * T.t / T.S.most, b = Math.exp(-((T.ph = ((T.ph || 0) + dt * w) % 1) * 5)), was = T.b0 || 0; T.b0 = T.ph; this.pod(T, 0, 1, b); T.g.rotation.z = 0.03 * Math.sin(T.t * 17) * Math.max(0, T.t / T.S.most - 0.4); e.mode = 'idle'; e.look(Math.sign(this.host.pos.x - e.pos.x) || 1, 0.55);
    if (was > T.ph) { at(e.pos.x); SFX.heartbeat?.(1); SFX.squelch(0.5); addShake(0.05); if (Math.random() < 0.5) blood(V(e.pos.x + r1(), rnd(1, 4), 1), 5, V(0, 0, 0.5), 2, 0.7); }
  }
  comes_choirColossus(T, e) { T.step = 'return'; this.sceneOn(T); }
  hatch(T, e, t, dt) { // it tears, and what comes out has wings
    const X = e.pos.x, d = T.d, H = 1.7, u = t - H, k = ease(u / 0.45), b = t < H ? Math.abs(Math.sin(t * 13)) * (0.4 + t / H) : 0, L = R.spellLight; if (t < H && Math.random() < dt * (8 + 26 * t / H)) { blood(V(X + r1() * 0.4, rnd(0.8, 4.6), 1.1), 6, V(0, 0.4, 0.8), 4, 1); if (Math.random() < 0.3) SFX.squelch(0.8); }
    for (const m of [0.25, 0.8, 1.2]) if (this.past(T, m)) { SFX.squelch(1.2); SFX.rip(); addShake(0.3 + m * 0.2); } const jolt = [0.25, 0.8, 1.2].reduce((v, m) => v + (t > m ? 0.024 * ease((t - m) / 0.12) : 0), 0);
    this.pod(T, jolt + 0.02 * ease(t / H) + 0.8 * k, 1 - ease((u - 0.6) / 0.7), b); T.g.rotation.z = t < H ? 0.045 * Math.sin(t * 41) * t / H : 0; L.color.setHex(0xff5a2a); L.position.set(X, 2.4, 1.4 + 1.4 * k); L.intensity = t < H ? 3 + 16 * t / H + 6 * b : 26 * (1 - ease(u / 1.4)) + 6;
    if (this.past(T, H)) {
      this.outOfPod(T, e); const c = this.mid(e); SFX.rip(); SFX.splatter(1); SFX.bossRoar(); addShake(1.2); addImpact(0.9); blood(c, 90, V(0, 0.7, 0.4), 11, 1.8); bloodMist(c, 1.6); organs(c, 5, null, 9, true); decal(X, 0.8, 2.6); ring(c, 0xffb090, 8, 0.7, false);
    }
    if (this.past(T, H + 0.9)) this.game.ui.bossStageSay(T.S.says);
    if (e.body === T.body) { e.mode = 'act'; e.pose = u < 0.6 ? P.hug : u < 1.7 ? P.roar : P.hang; e.rate = u < 0.6 ? 20 : 9; e.body.wing = u < 0.55 ? 'fold' : u < 1.5 ? 'open' : 'beat'; e.look(d * (t < 3.2 ? 0.35 : 1), t < 3.2 ? 1 : 1.6); e.pos.y = 1.5 * ease((u - 0.5) / 1.6); if (this.past(T, H + 0.55)) { SFX.hurl(); addShake(0.4); this.gust(X, 5); } if (this.past(T, H + 1.5)) { SFX.hurl(); this.gust(X, 5); } }
    const f = e.body === T.body ? this.faceOf(T, e, dt) : T.g.position; this.film(T, t, [
      [0, [X + d * 2.0, 1.5, 8.0, X, 2.8, 0], [X + d * 0.7, 2.3, 5.4, X, 2.8, 0]],
      [H, [X + d * 2.8, 0.5, 9.0, X, 2.9, 0], [X + d * 2.2, 0.5, 10.6, X, 3.5, 0]],
      [H + 1.1, [f.x + d * 1.5, f.y - 0.9, f.z + 5.8, f.x, f.y - 0.3, f.z], [f.x + d * 0.9, f.y - 0.7, f.z + 4.6, f.x, f.y - 0.2, f.z]],
      [H + 1.95, [X * 0.9 - d, 1.0, 13.0, X, 4.0, 0], [X * 0.85, 1.8, 15.5, X * 0.95, 3.7, 0]],
    ], 4.5); this.cam(X * 0.85, 2.3, 1.22); return t > 4.5;
  }
  outOfPod(T, e) { if (e.body === T.body) return; this.wear(e, T.body, T.S.scale); e.fly = 1; }
  gust(x, n) { for (let i = 0; i < n * 3; i++) { const s = i % 2 ? 1 : -1; sprite('puff', V(x + s * rnd(0.5, 1.5), rnd(0.1, 0.8), rnd(-0.5, 1)), { size: rnd(0.8, 1.6), color: 0x9a7a62, add: false, opacity: 0.35, life: 0.7, grow: 1, vel: V(s * rnd(3, 8), 0.5, 0), drag: 2 }); } }

  // ====================================================================== the Bell Abbot
  // a blow has rung his bell. Then his song falls silent for four and a half seconds (abbotSpeaks): he breaks the bell in it, and the slam that
  // ends it is his change. The scene's own clock, s, is that of the silence: it starts HUSH seconds in
  begin_bellAbbot(T, e) {
    T.shards = []; e.look(T.d, 1); SFX.bell(1.5); SFX.clink(); addShake(0.8); addImpact(0.6); ring(e.body.head.getWorldPosition(V()), 0xffd27a, 7, 0.7, false);
  }
  hush(T, e) { if (T.hushed) return; T.hushed = true; turnMusic(T.id); this.abbotSpeaks(e); }
  breaksBell(T, e) {
    const b = e.body, H = b.head; b.root.updateMatrixWorld(true); for (const f of b.fused) f.hide(H); for (const c of [...H.children]) c.visible = false; // the bell, the flames in it, the eyes that shone out of it
    const bare = partMesh(bakedPart(T.S.kind, 'bare')); bare.rotation.y = -Math.PI / 2; bare.scale.setScalar(1.12 / (H.scale.x || 1)); H.add(bare); T.bare = bare; const c = H.localToWorld(V(0, 0.2, 0)), z = H.getWorldScale(V()).x;
    for (let i = 0; i < 6; i++) { const m = partMesh(bakedPart(T.S.kind, 'shard' + i)); m.position.copy(H.localToWorld(V())); H.getWorldQuaternion(m.quaternion); m.quaternion.multiply(_turn); m.scale.setScalar(z); R.actors.add(m); const a = i / 6 * 6.28; T.shards.push({ m, v: V(Math.cos(a) * 5, 3.5 + Math.random() * 3, Math.abs(Math.sin(a)) * 1.2 + 0.2), w: V(r1() * 7, r1() * 7, r1() * 7) }); T.props.push(m); }
    SFX.bell(1.5); SFX.crunch(1); SFX.clink(); addShake(1.1); addImpact(0.8); ring(c, 0xffd27a, 9, 0.7, false); sprite('flash', c.clone().setZ(1.6), { size: 3.6, life: 0.2, color: 0xffd9a0, opacity: 0.8 }); for (let i = 0; i < 18; i++) sprite('star', c.clone().setZ(1), { size: rnd(0.2, 0.5), color: 0xffc060, life: 0.6, vel: V(r1() * 8, rnd(0, 7), rnd(0, 3)), gravity: 12 }); blood(c, 20, V(0, 0.6, 0.4), 5, 1);
  }
  holdsCross(T, e) {
    const m = partMesh(bakedPart(T.S.kind, 'cross')), g = new THREE.Group(); g.add(m); m.rotation.y = -Math.PI / 2; e.body.torso.add(g); T.cross = g; T.props.push(g); SFX.clink(); // (its point is toward his breast)
  }
  scene_bellAbbot(T, e, t, dt) {
    for (const s of T.shards) { if (s.m.position.y > 0.1 || s.v.y > 0) { s.v.y -= 20 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; if (s.m.position.y < 0.12) { s.m.position.y = 0.12; if (s.v.y < -3) { SFX.clink(); s.v.multiplyScalar(0.35).setY(1.6); s.w.multiplyScalar(0.4); } else { s.v.set(0, 0, 0); s.w.set(0, 0, 0); } } } }
    const X = e.pos.x, d = T.d, real = t, f = this.faceOf(T, e, dt), L = R.spellLight, last = T.last; t -= HUSH; T.last -= HUSH; T.t -= HUSH; if (this.past(T, 0)) this.hush(T, e); // (past() counts on the clock of the silence too)
    if (e.body !== T.body) {
      e.mode = 'act'; e.pose = t < -1.1 ? P.reel : t < -0.3 ? P.slump : t < 1.35 ? P.grasp : t < 2.0 ? P.tear : t < 3.35 ? P.aim : t < 3.95 ? P.stab : P.twist; e.rate = t < -1.1 || t > 1.35 && t < 1.6 || t > 3.35 && t < 3.6 ? 34 : 9; e.look(d * (t < 1.95 ? 0.55 : t < 3.85 ? 1 : 0.6), t < 1.95 ? 0.8 : t < 3.85 ? 0.22 : 0.8); // (from the side, while the cross is in his hands)
      if (t < -0.3) e.pose = { ...e.pose, nz: 0.16 * Math.sin(real * 26) * Math.exp(-real * 2.2) };
      if (t > 0.1 && t < 1.35) { e.pose = { ...P.grasp, tz: Math.sin(t * 47) * 0.05, nz: Math.sin(t * 53) * 0.07 }; if (Math.random() < dt * 14) { SFX.crunch(0.5); addShake(0.12); const c = e.body.head.getWorldPosition(V()); sprite('star', c.add(V(r1() * 0.5, 0.6 + r1() * 0.4, 1)), { size: 0.4, color: 0xffc060, life: 0.3 }); } }
      if (this.past(T, 1.35)) this.breaksBell(T, e); if (this.past(T, 2.15)) this.holdsCross(T, e);
      if (T.cross) { const g = T.cross, up = ease((t - 2.15) / 0.5), k = ease((t - 3.35) / 0.12); g.position.set(0, mix(0.6, 0.33, up), mix(1.18, 0.74, k)); g.rotation.z = 2.2 * ease((t - 3.95) / 0.45); g.rotation.x = mix(-0.35, 0, up); g.scale.setScalar(0.9 * Math.max(0.01, up)); }
      const c = e.body.torso.localToWorld(V(0, 0.33, 0.45)); L.color.setHex(0xffc890); L.position.set(f.x + d * 1.8, f.y + 0.4, f.z + 3); L.intensity = 8;
      if (this.past(T, 3.45)) { SFX.sever(); SFX.splatter(1); SFX.crunch(1); addShake(0.8); addImpact(0.6); blood(c, 60, V(0, 0.4, 0.8), 9, 1.3); bloodSpray(c, V(e.facing, 0.3, 0), 1); }
      if (this.past(T, 3.95)) { SFX.rip(); SFX.crunch(1); SFX.squelch(1.4); addShake(0.6); } if (t > 3.5 && Math.random() < dt * 30) blood(c, 4, V(0, 0.2, 0.7), 4, 0.8);
      if (t > 3.95) { e.shove(r1() * 1.6); L.color.setHex(FIRE); L.position.copy(c).setZ(c.z + 1.2); L.intensity = 8 + 26 * ease((t - 3.95) / 0.55); if (Math.random() < dt * 40) sprite('flame', c.clone().add(V(r1() * 0.8, r1() * 1.4, 0.5)), { size: rnd(0.5, 1.1), color: FIRE, life: 0.4, vel: V(0, 2.5, 0), opacity: 0.9 }); }
      if (t >= 4.5) this.becomesPrince(T, e);
    } else { e.mode = 'act'; e.pose = t < 4.85 ? P.hug : P.roar; e.rate = t < 4.85 ? 30 : 11; e.body.wing = t < 4.8 ? 'fold' : 'open'; e.look(d * 0.4, 1); L.color.setHex(FIRE); L.position.set(X + d * 1.5, 1.2, 3); L.intensity = 10 + 14 * Math.exp(-(t - 4.5) * 2); if (Math.random() < dt * 22) this.flames(X + r1() * 2.2, 0.2, 1); }
    const h = (x, y, z, up = 0) => [f.x + d * x, f.y + y, f.z + z, f.x, f.y + up, f.z], ch = e.body !== T.body ? f.y - 1.15 : 2.4; T.last = last; T.t = real;
    this.film(T, real, [
      [0, h(1.9, -0.8, 5.2, 0.3), h(1.4, -0.7, 4.2, 0.35)],
      [HUSH, h(0.8, -1.5, 5.4, 0.35), h(0.3, -1.2, 4.2, 0.45)],
      [HUSH + 1.25, h(2.0, -2.2, 9.0, -0.1), h(1.5, -1.2, 5.4, -0.2)],
      [HUSH + 2.0, [X + d * 2.6, f.y - 0.3, 9.4, X + d * 1.3, f.y - 0.6, 0], [X + d * 2.2, f.y - 0.5, 8.0, X + d * 1.25, f.y - 0.6, 0]],
      [HUSH + 3.25, [X + d * 1.7, ch - 0.5, 6.4, X + d * 1.0, ch + 0.15, 0], [X + d * 1.4, ch - 0.4, 5.4, X + d * 0.9, ch + 0.2, 0]],
      [HUSH + 3.85, h(0.5, -1.7, 4.2, -0.4), h(0.3, -1.4, 3.3, -0.25)],
      [HUSH + 4.5, [X + d * 3.0, 0.45, 8.6, X, 2.7, 0], [X + d * 2.4, 0.5, 10.4, X, 3.4, 0]],
      [HUSH + 5.75, h(1.0, -0.8, 5.4, 0.1), h(0.6, -0.55, 3.8, 0.2)],
    ], HUSH + 7.0); this.cam(X * 0.88, 2.3, 1.25); return t > 7.0;
  }
  becomesPrince(T, e) {
    if (e.body === T.body) return; const c = this.mid(e); this.wear(e, T.body, T.S.scale); T.cross?.removeFromParent(); SFX.slam(); SFX.bossRoar(); addShake(1.4); addImpact(1); addKick(0, -0.4); this.hitstop = 0;
    blood(c, 80, V(0, 0.8, 0.3), 12, 1.8); bloodMist(c, 1.4); organs(c, 3, null, 9, true); groundShockFx(V(e.pos.x, 0, LANE), 2.6); ring(c, FIRE, 11, 0.8, false); ring(V(e.pos.x, 0.1, 0), BLOOD, 9, 0.7); sprite('flash', c.clone().setZ(1.8), { size: 7, life: 0.25, color: 0xffa050, opacity: 0.8 });
    for (let i = 0; i < 26; i++) this.flames(e.pos.x + r1() * 2.4, rnd(0, 2), 1.5); for (const x of [-3.4, -1.7, 1.7, 3.4]) floorFx('scorch', V(e.pos.x + x, 0, r1()), { size: 2.2, color: 0x000000, add: false, life: 9, opacity: 0.6 });
  }
  flames(x, y, k = 1) { sprite('flame', V(x, y + 0.3, rnd(-0.6, 0.9)), { size: rnd(0.6, 1.2) * k, color: Math.random() < 0.6 ? FIRE : 0xffa040, life: rnd(0.35, 0.7), vel: V(r1() * 0.6, rnd(1.6, 4), 0), opacity: 0.9, grow: 0.3 }); }
  skip_bellAbbot(T, e) { this.hush(T, e); if (!T.shards.length) this.breaksBell(T, e); for (const s of T.shards) s.m.removeFromParent(); this.becomesPrince(T, e); e.body.wing = 'beat'; }
  // he circles over the fight and spits fire on it, laughing
  siege_bellAbbot(T, e, dt) {
    const up = ease(T.t / 1.1), was = e.pos.x; if (T.x1 === undefined) { T.x1 = e.pos.x; T.a = Math.asin(clamp(e.pos.x / 8, -1, 1)); SFX.hurl(); this.gust(e.pos.x, 5); addShake(0.4); }
    e.fly = 1; e.away = true; T.a += dt * 0.62 * up; e.pos.x = Math.sin(T.a) * 8; e.pos.y = 3.1 * up + 0.25 * Math.sin(T.t * 2.2); e.body.zOff = -2.6 * up; e.body.wing = 'beat'; e.mode = 'act'; e.rate = 9; e.pose = T.spit > 0 ? P.maw1 : T.spit > -0.5 ? P.maw0 : P.soar; e.look(clamp((e.pos.x - was) * 40, -1, 1), 1.3);
    T.spit = (T.spit ?? 1.6) - dt; if (T.spit > 0 && T.spit < 0.5) e.pose = P.maw0; if (T.spit <= 0 && T.t > 1 && !this.host.dead) { T.spit = 2.1; this.spitsFire(e, this.host.pos.x + rnd(-0.6, 0.6), 0.5); }
  }
  comes_bellAbbot(T, e) { this.turned(e); e.fly = 1; e.away = true; e.boss.act = { n: 'slam', t: 0, last: 0, from: e.pos.y, z: e.body.zOff || 0, high: true }; SFX.abbot?.('laugh'); }

  // ====================================================================== the second half: one attack after another
  // true while it does something of its own; false: it walks and strikes like any other (updateBoss)
  updateSecond(e, dt) {
    const B = e.boss, A = B.act; if (B.vulnerable > 0) B.vulnerable -= dt; if (this.grounded(e, dt)) return e.skipAI = true;
    if (A) { A.t += dt; const over = this['act_' + A.n](e, A, A.t, dt); A.last = A.t; if (over && B.act === A) { B.act = null; B.actT = this['pause_' + B.id]?.(e) ?? rnd(1.0, 1.8); e.attackCd = Math.max(e.attackCd, 0.3); } e.skipAI = true; return true; }
    if (this.host.dead) { if (e.fly) this.hover(e, dt); e.skipAI = !!e.fly; return !!e.fly; }
    if ((B.summonT -= dt) <= 0) { B.summonT = 13; if (this.enemies.filter(o => !o.dead && !o.boss).length < 5) for (let i = 0; i < (this.mission.escort || 2); i++) this.spawnEnemy(foeOf(B.id, ['soldier', 'fast', 'soldier', 'shooter'][(B.called = (B.called || 0) + 1) % 4]), Math.random() < 0.5 ? 1 : -1); }
    if (B.id === 'choirColossus') this.hover(e, dt);
    if ((B.actT -= dt * Math.sqrt(this.bossPow())) <= 0 && e.attackT < 0) { const n = this['next_' + B.id](e, Math.abs(this.host.pos.x - e.pos.x)); B.act = { n, t: 0, last: 0, side: Math.sign(this.host.pos.x - e.pos.x) || e.facing || 1 }; B.was = n; e.attackT = -1; }
    if (e.fly) { e.skipAI = true; return true; } return false;
  }
  tick(A, m) { return A.last < m && A.t >= m; }
  pick(e, L) { const B = e.boss, Q = L.filter(n => n !== B.was); return Q[Math.floor(Math.random() * Q.length)] || L[0]; }

  // ---------- the Mother: the hooks, the sea ----------
  next_motherHooks(e, d) { const n = e.boss.n++; if (n === 0) return 'tide'; return this.pick(e, d < 5.5 ? ['reap', 'reap2', 'tide', 'rain'] : ['drag', 'tide', 'rain']); }
  // all her hooks at once, in front of her and then behind
  act_reap(e, A, t, dt, twice = false) {
    const far = 6.2, d = A.side * (t > 1.35 ? -1 : 1), end = twice ? 2.75 : 1.5; e.mode = 'act';
    if (this.tick(A, 0.02)) { strip(e.pos.x, e.pos.x + A.side * far, DANGER, 0.8); at(e.pos.x); SFX.swing(0.6); e.body.setFlash(0.4, 0x7dffb0); }
    if (twice && this.tick(A, 1.4)) { strip(e.pos.x, e.pos.x - A.side * far, DANGER, 0.65); SFX.swing(0.6); }
    e.look(d, 0.3); const u = twice && t > 1.35 ? t - 1.3 : t; e.pose = u < 0.78 ? P.back : P.reap; e.rate = u < 0.78 ? 8 : 26;
    for (const m of twice ? [0.8, 2.1] : [0.8]) if (this.tick(A, m)) {
      const s = m > 1 ? -A.side : A.side; at(e.pos.x); SFX.swing(1.2); SFX.clink(); SFX.sever(); addShake(0.4); addKick(s * 0.25, 0); for (let i = 0; i < 3; i++) sprite('crescent', V(e.pos.x + s * (2 + i * 1.6), 1.2 + i * 0.35, 0.9), { w: 3.6, h: 2.6, color: i ? GREEN : 0xd0ffe0, life: 0.26, grow: 0.35, rot: s > 0 ? -0.3 : Math.PI + 0.3, opacity: 0.8, fadeIn: 0.02 });
      const h = this.host, x = (h.pos.x - e.pos.x) * s; if (!h.dead && x > -0.4 && x < far && this.hostOpen()) { this.hurtHost(e.dmg * 0.95, e); h.pull = { x: e.pos.x + s * 2.6, z: LANE, t: 0.35 }; } for (const o of this.friends()) { const q = (o.pos.x - e.pos.x) * s; if (q > 0 && q < far) this.damage(o, e.dmg * 1.5, { cause: 'melee', dir: V(-s, 0.4, 0), source: 'enemy' }); }
    }
    return t > end;
  }
  act_reap2(e, A, t, dt) { return this.act_reap(e, A, t, dt, true); }
  // a wave out of the sea, from one end of the field to the other. It cannot be outrun: Blink through it, or stand it
  act_tide(e, A, t, dt) {
    const s = A.s ??= Math.sign(this.host.pos.x - e.pos.x) || 1; e.mode = 'act'; e.pose = t < 1.05 ? P.raise : P.push; e.rate = t < 1.05 ? 7 : 22; e.look(s, 0.5);
    if (this.tick(A, 0.02)) { const x0 = e.pos.x + s * 1.2; strip(x0, s * ARENA, DANGER, 1.15, s); at(e.pos.x); SFX.vortex?.(1.2); }
    if (t < 1.05 && Math.random() < dt * 50) sprite('glow', V(e.pos.x + s * rnd(0.6, 2), 0.2, rnd(-0.6, 1)), { size: rnd(0.3, 0.8), color: GREEN, life: 0.5, vel: V(0, rnd(1, 4), 0), opacity: 0.8 });
    if (this.tick(A, 1.05)) { SFX.slam(); SFX.splatter(0.6); addShake(0.6); this.tide(e, e.pos.x + s * 1.4, s); }
    return t > 1.75;
  }
  tide(e, x, s) {
    const m = new THREE.Mesh(waveShape(), seaMat({ opacity: 0.93 })), W = { x, s, hit: new Set(), v: 9.5 }; m.renderOrder = 3; m.scale.set(1.7 * s, 0.1, 1.5); { const b = new THREE.Mesh(waveShape(), seaMat({ opacity: 0.28, blending: THREE.AdditiveBlending })); b.position.set(-0.22, 0, 0.1); b.scale.set(0.86, 0.84, 0.92); m.add(b); } m.position.set(x, 0, 0.2); put(m); let foam = 0; at(x); SFX.quake?.();
    timed(m, 3.6, (ev, dt) => {
      const { obj, t } = ev; if (!obj.parent || this.finished || this.harvest || Math.abs(W.x) > ARENA + 2 || t >= 3.5) { off(m); m.material.dispose(); ev.done = true; return; }
      const from = W.x; W.x += s * W.v * dt; const up = Math.min(1, t / 0.22) * clamp((ARENA + 1.6 - Math.abs(W.x)) / 2.5, 0.05, 1); obj.position.x = W.x; obj.scale.y = 2.35 * up * (1 + 0.07 * Math.sin(t * 19)); obj.scale.z = 1.5 + 0.06 * Math.sin(t * 13);
      for (foam -= dt; foam <= 0; foam += R.composer ? 0.02 : 0.05) { const top = Math.random() < 0.6; sprite(top ? 'smoke' : 'puff', V(W.x + s * (top ? rnd(-0.1, 0.9) : rnd(0.2, 0.9)), (top ? rnd(1.7, 2.3) : rnd(0, 0.5)) * up, rnd(-1, 1.4)), { size: rnd(0.5, 1.1), color: 0x9fd8b8, add: false, life: rnd(0.35, 0.6), vel: V(s * rnd(4, 11), top ? rnd(0, 3) : rnd(1, 3), 0), gravity: 11, grow: 0.8, opacity: 0.55, spin: r1() * 3, fadeIn: 0.05 }); if (Math.random() < 0.4) sprite('star', V(W.x + s * rnd(0, 0.8), rnd(1.4, 2.4) * up, rnd(-0.6, 1.4)), { size: rnd(0.12, 0.28), color: 0xc8ffdf, life: 0.5, vel: V(s * rnd(3, 10), rnd(1, 5), 0), gravity: 14 }); }
      const h = this.host, lo = Math.min(from, W.x) - 0.35, hi = Math.max(from, W.x) + 0.35, in_ = (a) => a.pos.x > lo && a.pos.x < hi && a.pos.y < 1.6 && !W.hit.has(a);
      if (!h.dead && !this.result && in_(h)) { W.hit.add(h); if (this.hostOpen()) { this.hurtHost(e.dmg * 1.15, e.dead ? null : e); h.pull = { x: clamp(h.pos.x + s * 3, -ARENA + 0.6, ARENA - 0.6), z: LANE, t: 0.32 }; } }
      for (const o of [...this.enemies, ...this.friends()]) if (!o.boss && !o.dead && !o.grabbed && in_(o)) { W.hit.add(o); if (this.friends().includes(o)) this.damage(o, e.dmg * 1.5, { cause: 'crash', dir: V(s, 0.5, 0), source: 'enemy' }); else if (!o.def?.flying && o.weight !== 'heavy') this.launch(o, V(s * 6, 5, 0)); }
    });
  }
  // hooks on long chains, out of the dark above: each where the body stands when it is drawn
  act_rain(e, A, t, dt) {
    e.mode = 'act'; e.pose = P.raise; e.rate = 7; e.look(A.side, 0.6); const n = 5;
    for (let i = 0; i < n; i++) if (this.tick(A, 0.25 + i * 0.32)) this.hookDrop(e, i % 2 ? clamp(this.host.pos.x + rnd(-3.4, 3.4), -ARENA + 1, ARENA - 1) : this.host.pos.x);
    return t > 0.25 + n * 0.32 + 0.3;
  }
  hookDrop(e, x) {
    const r = 1.05; mark(x, r, DANGER, 0.95); const c = new Chain(), top = V(x, 13, -0.4), iron = put(hookShape().clone()); let hit = false; at(x); SFX.clink();
    timed(null, 1.75, (ev) => {
      const t = ev.t; if (!iron.parent) { c.dispose(); ev.done = true; return; } const y = t < 0.72 ? 9 : t < 0.86 ? mix(9, 0.15, (t - 0.72) / 0.14) : t < 1.2 ? 0.15 : mix(0.15, 12, ease((t - 1.2) / 0.5)); iron.position.set(x - 0.38, y - 0.1, 0.1); c.set(Array.from({ length: 14 }, (_, i) => V(x + Math.sin(i * 0.6 + t * 6) * 0.05 * (1 - i / 13), mix(top.y, y + 1.45, i / 13), mix(top.z, 0.1, i / 13))));
      if (t >= 0.84 && !hit) { hit = true; if (!this.finished && !this.harvest) { at(x); SFX.thunk?.(); SFX.clink(); addShake(0.3); dustFx(V(x, 0, 0.3), 4, 1.1); sprite('burst', V(x, 0.4, 0.5), { size: 1.8, color: GREEN, life: 0.25, fadeIn: 0.01 }); this.strikeAt(x, r, e.dmg * 0.7, e, 0.5); } }
      if (t >= 1.73) { c.dispose(); off(iron); }
    });
  }
  act_drag(e, A, t, dt) { // the old one: a hook at the end of a chain, and in it comes. Now it is seen in time
    e.mode = 'act'; e.pose = t < 0.65 ? P.back : P.push; e.rate = t < 0.65 ? 8 : 26; e.look(A.side, 0.3);
    if (this.tick(A, 0.02)) { strip(e.pos.x + A.side, e.pos.x + A.side * 13, DANGER, 0.68, A.side); SFX.swing(0.7); }
    if (this.tick(A, 0.65)) { const h = this.host, x = (h.pos.x - e.pos.x) * A.side; if (x > 0 && x < 13) { e.look(A.side, 0); this.throwHook(e, 0.8); } else SFX.clink(); }
    return t > 1.5;
  }

  // ---------- the butterfly: it sweeps along the field, and has to be brought down ----------
  hover(e, dt) {
    const B = e.boss, h = this.host; e.fly = 1; e.body.wing = 'beat'; e.mode = 'act'; e.pose = P.hang; e.rate = 6;
    const s = B.keep ??= Math.sign(e.pos.x - h.pos.x) || 1; if ((B.keepT = (B.keepT ?? 4) - dt) <= 0) { B.keepT = rnd(3, 6); B.keep = Math.random() < 0.5 ? -s : s; }
    let want = h.pos.x + B.keep * 5.2; if (Math.abs(want) > ARENA - 1.5) { B.keep = -B.keep; want = h.pos.x + B.keep * 5.2; } const d = clamp(want - e.pos.x, -1, 1); e.pos.x += d * e.speed * 2.6 * dt * Math.min(1, Math.abs(want - e.pos.x)); e.keepIn(1.2);
    e.pos.y += (1.5 + 0.25 * Math.sin(this.t * 1.9) - e.pos.y) * Math.min(1, dt * 2.4); e.look(Math.sign(h.pos.x - e.pos.x) || 1, 1.15);
    if (Math.random() < dt * 5) sprite('puff', V(e.pos.x + r1() * 2.2, e.pos.y + rnd(1, 4), 0.4), { size: rnd(0.12, 0.3), color: 0xc9a07a, add: false, life: 1.4, vel: V(r1() * 0.5, -0.9, 0), opacity: 0.5 });
  }
  next_choirColossus(e) { const n = e.boss.n++; return n === 0 ? 'sweep' : this.pick(e, ['sweep', 'sweep', 'dust', 'grubs', 'sweep2']); }
  pause_choirColossus() { return rnd(1.6, 2.6); }
  act_sweep(e, A, t, dt, back = false) {
    const h = this.host, s = A.s ??= -(Math.sign(e.pos.x - h.pos.x) || 1), end = -s * (ARENA - 1.6); e.fly = 1; const go = 0.95, warn = go + 0.95, fly = 0.95; e.mode = 'act';
    if (t < warn) { // to one end of the field, and there it draws itself up
      const k = ease(t / go); A.x0 ??= e.pos.x; A.y0 ??= e.pos.y; e.pos.x = mix(A.x0, end, k); e.pos.y = mix(A.y0, 2.6, k); e.body.wing = t < go ? 'beat' : 'open'; e.pose = t < go ? P.hang : P.roar; e.rate = 9; e.look(s, t < go ? 1 : 0.6);
      if (this.tick(A, go)) { strip(-s * (ARENA - 0.6), s * (ARENA - 0.6), FIRE, 0.98, s); at(e.pos.x); SFX.hymn(); SFX.voice?.('giant', 1); e.body.setFlash(0.5, 0xffa070); if (!e.boss.sweepMsg) { e.boss.sweepMsg = true; floatText(e.center.add(V(0, 2.6, 0)), 'IT DIVES', 'red big'); } }
      return false;
    }
    const legs = back ? 2 : 1, u = (t - warn) / fly, leg = Math.min(legs - 1, Math.floor(u)), k = Math.min(1, u - leg), d = leg ? -s : s, was = e.pos.x; e.pose = P.glide; e.rate = 18; e.body.wing = 'fold'; e.look(d, 0.5);
    if (this.tick(A, warn) || back && this.tick(A, warn + fly)) { at(e.pos.x); SFX.hurl(); SFX.swing(0.6); addShake(0.4); A.hit = false; if (leg) strip(-d * (ARENA - 0.6), d * (ARENA - 0.6), FIRE, 0.3, d); }
    e.pos.x = mix(-d * (ARENA - 1.6), d * (ARENA - 1.6), k * k * (1.6 - 0.6 * k)); e.pos.y = 2.6 - 2.45 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.5) * (1 - ease((k - 0.8) / 0.2)); if (Math.random() < 0.8) this.gust(e.pos.x - d * 1.5, 0.4);
    if (!A.hit && !h.dead && (h.pos.x - was) * d > -0.8 && (h.pos.x - e.pos.x) * d < 1.5) { A.hit = true; if (this.hostOpen()) { this.hurtHost(e.dmg * 1.15, e); h.pull = { x: clamp(h.pos.x + d * 3.6, -ARENA + 0.6, ARENA - 0.6), z: LANE, t: 0.3 }; } }
    for (const o of [...this.enemies, ...this.friends()]) if (o !== e && !o.boss && !o.dead && !o.grabbed && !o.airborne && !o.def?.flying && Math.abs(o.pos.x - e.pos.x) < 1.3) this.launch(o, V(d * 8, 7, 0));
    if (u >= legs) { e.boss.keep = d; return true; } return false;
  }
  act_sweep2(e, A, t, dt) { return this.act_sweep(e, A, t, dt, true); }
  act_dust(e, A, t, dt) { // the scales off its wings: clouds that choke
    e.mode = 'act'; e.pose = t < 0.8 ? P.roar : P.push; e.rate = 9; e.body.wing = t < 0.8 ? 'open' : 'beat'; e.look(A.side, 1.1); e.pos.y += (2.1 - e.pos.y) * Math.min(1, dt * 3);
    if (this.tick(A, 0.02)) { const h = this.host; A.at = [h.pos.x, clamp(h.pos.x + rnd(2.6, 3.6), -12, 12), clamp(h.pos.x - rnd(2.6, 3.6), -12, 12)]; for (const x of A.at) mark(x, 1.25, 0xd8a868, 0.95); SFX.swing(0.6); }
    if (this.tick(A, 0.85)) { SFX.hurl(); addShake(0.3); for (const x of A.at) { this.patch(x, { kind: 'dust', r: 1.25, secs: 4.2, dps: e.dmg * 0.22, slow: 0.7 }); for (let i = 0; i < 9; i++) sprite('puff', V(e.pos.x + r1() * 2, e.pos.y + rnd(1.5, 4), 0.5), { size: rnd(0.7, 1.3), color: 0xc7a878, add: false, life: 0.7, vel: V((x - e.pos.x) * 1.4 + r1(), -4.5, 0), opacity: 0.5, grow: 0.8 }); } }
    return t > 1.5;
  }
  act_grubs(e, A, t, dt) { // what is left of his vermin rains out of its belly (nobody eats these)
    e.mode = 'act'; e.pose = SPEW; e.rate = 10; e.body.wing = 'beat'; e.look(A.side, 1); e.pos.x += clamp(this.host.pos.x - e.pos.x, -1, 1) * 3.4 * dt; if (this.tick(A, 0.02)) SFX.boil();
    if (t > 0.5 && (A.n1 = (A.n1 || 0) - dt) <= 0 && t < 1.6) { A.n1 = 0.11; const p = V(e.pos.x + r1() * 0.5, e.pos.y + 0.7, 0.3); this.addBug(p, V(r1() * 3.2, rnd(0, 1.6), r1()), { life: 5, dmg: 0.7 * this.bossPow() }); blood(p, 4, V(0, -0.4, 0), 3, 0.7); SFX.squelch(0.6); }
    return t > 2;
  }
  // hard blows shake it (a gift that strikes, something thrown); Ground brings it down at once
  jolt(e, dmg, cause) {
    const B = e.boss; if (!B.second || !e.fly || B.id !== 'choirColossus' || B.floor > 0 || !['impact', 'crash', 'smite', 'sever', 'puppet', 'blink'].includes(cause)) return;
    if (this.t - (B.joltT ?? -9) > 3) B.jolt = 0; B.joltT = this.t; B.jolt = (B.jolt || 0) + dmg; if (B.jolt >= e.hpMax * DOWN.need) this.bringDown(e); else floatText(e.center.add(V(0, 2, 0)), 'IT REELS', 'green');
  }
  // out of the air: the butterfly at any time, the Prince in the middle of his leap. False: it stands on the ground already
  bringDown(e) {
    const B = e.boss; if (!B?.second || !e.fly || B.floor > 0) return false; B.jolt = 0; B.act = null; B.floor = B.id === 'choirColossus' ? DOWN.secs : 2.2; B.fell = false; e.vy = -4; e.away = false; for (const g of [...strips]) if (g.isGroup) off(g); // (what it was about to do)
    at(e.pos.x); SFX.voice?.('giant', 1.2); return true;
  }
  grounded(e, dt) {
    const B = e.boss; if (!(B.floor > 0)) return false; e.fly = 0; e.away = false; e.mode = 'act'; e.pose = B.fell ? P.heap : P.roar; e.rate = 14; e.body.wing = 'limp'; e.body.zOff = (e.body.zOff || 0) * (1 - Math.min(1, dt * 9));
    if (!B.fell) { e.vy = (e.vy || 0) - 46 * dt; e.pos.y = Math.max(0, e.pos.y + e.vy * dt); if (e.pos.y <= 0) { B.fell = true; B.vulnerable = B.floor; SFX.slam(); SFX.crunch(1); SFX.splatter(1); addShake(1); addImpact(0.6); this.hitstop = 0.07; groundShockFx(V(e.pos.x, 0, LANE), 2.2); dustFx(V(e.pos.x, 0, 0.4), 9, 1.9); blood(V(e.pos.x, 0.6, 0.5), 30, V(0, 1, 0.2), 6, 1.5); floatText(V(e.pos.x, 5, 0.5), 'IT IS DOWN', 'green big'); this.squash(e.pos.x, 2.4); } return true; }
    B.floor -= dt; if (B.floor <= 0) { B.floor = 0; B.vulnerable = 0; B.actT = 1.2; B.fell = false; e.fly = B.id === 'choirColossus' ? 1 : 0; e.pos.y = e.fly ? 0.06 : 0; e.body.wing = null; SFX.hurl(); this.gust(e.pos.x, 4); addShake(0.3); return false; }
    return true;
  }

  // ---------- the Prince: fire, claws, and the leap ----------
  next_bellAbbot(e, d) { const n = e.boss.n++; if (n % 4 === 2) return 'slam'; return d > 6 ? this.pick(e, ['balls', 'breath', 'slam']) : this.pick(e, ['claws', 'breath', 'claws', 'balls']); }
  pause_bellAbbot(e) { return rnd(0.9, 1.7); }
  // three strokes, each a step further
  act_claws(e, A, t, dt) {
    const HIT = [0.6, 1.0, 1.55], i = t < 0.72 ? 0 : t < 1.12 ? 1 : 2, r = 2.9; e.mode = 'act'; const m = HIT[i], left = i % 2, dash = t > m - 0.16 && t < m + 0.02; e.body.wing = dash ? 'fold' : null;
    if (t < 0.4 || i && t < m - 0.2) A.side = Math.sign(this.host.pos.x - e.pos.x) || A.side; e.look(A.side, 0.25); e.pose = i === 2 && t < m ? P.raise : t < m - 0.04 ? P[left ? 'clawL0' : 'clawR0'] : i === 2 ? P.land : P[left ? 'clawL1' : 'clawR1']; e.rate = t < m - 0.04 ? 11 : 30;
    if (this.tick(A, 0.02)) { strip(e.pos.x, e.pos.x + A.side * 6.4, BLOOD, 0.6, A.side); at(e.pos.x); SFX.voice?.('giant', 0.9); e.body.setFlash(0.5, 0xff5030); }
    if (dash) { const gap = Math.abs(this.host.pos.x - e.pos.x) - 1.7; if (gap > 0) e.go(A.side, 0, Math.min(gap, 11 * dt)); }
    for (const [j, q] of HIT.entries()) if (this.tick(A, q)) {
      at(e.pos.x); SFX.swing(1.1); SFX.sever(); addShake(0.35); addKick(A.side * 0.2, j === 2 ? -0.2 : 0); const y = 1.7, x = e.pos.x + A.side * 1.9; for (let c = -1; c < 2; c++) sprite('crescent', V(x + c * 0.28, y + c * 0.32, 1.1), { w: 3.1, h: 0.9 + 0.5 * (j === 2), color: c ? BLOOD : 0xffa060, life: 0.24, rot: (A.side > 0 ? 0 : Math.PI) + (j === 1 ? 0.8 : -0.8), grow: 0.4, opacity: 0.95, fadeIn: 0.02 });
      const h = this.host, d = (h.pos.x - e.pos.x) * A.side; if (!h.dead && d > -0.6 && d < r) { this.hurtHost(e.dmg * (j === 2 ? 0.7 : 0.42), e); if (j === 2) this.knockHost(e, 2); } for (const o of this.friends()) { const q2 = (o.pos.x - e.pos.x) * A.side; if (q2 > 0 && q2 < r) this.damage(o, e.dmg, { cause: 'melee', dir: V(A.side, 0.4, 0), source: 'enemy' }); } if (j === 2) groundShockFx(V(x, 0, LANE), 1.6);
    }
    return t > 2.05;
  }
  mouth(e) { return e.body.head.localToWorld(V(0, 0.03, 0.2)); }
  // a stream of fire over the ground before him, and coals where it went
  act_breath(e, A, t, dt) {
    const far = 7.4, on = t > 0.95 && t < 2.15; e.mode = 'act'; e.pose = t < 0.95 ? P.maw0 : P.maw1; e.rate = t < 0.95 ? 7 : 20; e.look(A.side, 0.3); e.body.wing = 'open';
    if (this.tick(A, 0.02)) { strip(e.pos.x + A.side * 0.8, e.pos.x + A.side * far, FIRE, 1.0, A.side); at(e.pos.x); SFX.voice?.('giant', 0.8); }
    const m = this.mouth(e); if (t < 0.95 && Math.random() < dt * 40) sprite('glow', m.clone().add(V(r1() * 0.6, r1() * 0.5, 0.4)), { size: rnd(0.4, 0.9), color: FIRE, life: 0.25, opacity: 0.9, grow: -0.4 }); const L = R.spellLight; L.color.setHex(FIRE); if (t < 2.2) { L.position.copy(m).add(V(A.side * (on ? 2.4 : 0.4), on ? -1 : 0, 1.4)); L.intensity = Math.max(L.intensity, on ? 34 + 12 * Math.random() : 20 * t); }
    if (this.tick(A, 0.95)) { SFX.keg?.(); SFX.hurl(); addShake(0.5); }
    if (on) {
      for (A.f = (A.f || 0) - dt; A.f <= 0; A.f += R.composer ? 0.014 : 0.03) { const x = rnd(0.8, 1), to = V(e.pos.x + A.side * far * x, 0.3, rnd(-0.4, 0.8)), life = rnd(0.32, 0.46); sprite(['flame', 'fire', 'fireB', 'glow'][Math.floor(Math.random() * 4)], m, { size: rnd(0.7, 1.2), color: Math.random() < 0.6 ? FIRE : 0xffa83c, life: life * 1.15, grow: 2.6, vel: to.sub(m).multiplyScalar(1 / life).add(V(0, r1() * 1.4, 0)), opacity: 0.95, spin: r1() * 4, fadeIn: 0.03 }); }
      addShake(0.05); if ((A.b = (A.b || 0) - dt) <= 0) { A.b = 0.2; const h = this.host, d = (h.pos.x - e.pos.x) * A.side; if (!h.dead && d > 0 && d < far) this.hurtHost(e.dmg * 0.2, null, true); for (const o of [...this.friends(), ...this.enemies.filter(o => !o.boss && !o.dead && !o.grabbed)]) { const q = (o.pos.x - e.pos.x) * A.side; if (q > 0 && q < far) this.damage(o, 5, { cause: 'burn', dir: V(A.side, 0.2, 0), source: 'enemy' }); } SFX.keg && Math.random() < 0.3 && SFX.swing(0.5); }
    }
    if (this.tick(A, 2.15)) for (let i = 0; i < 3; i++) this.patch(e.pos.x + A.side * (2.4 + i * 1.9), { kind: 'coals', r: 0.8, secs: 3, dps: e.dmg * 0.22 }); return t > 2.6;
  }
  act_balls(e, A, t, dt) {
    e.mode = 'act'; e.look(Math.sign(this.host.pos.x - e.pos.x) || 1, 0.4); const u = (t - 0.55) % 0.42; e.pose = t < 0.55 || u > 0.24 ? P.maw0 : P.maw1; e.rate = 18; for (let i = 0; i < 4; i++) if (this.tick(A, 0.55 + i * 0.42)) this.spitsFire(e, i % 2 ? clamp(this.host.pos.x + rnd(-2.6, 2.6), -13, 13) : this.host.pos.x, 0.62); return t > 2.4;
  }
  // a ball of fire to one place on the ground
  spitsFire(e, x, k) {
    const from = this.mouth(e), g = new THREE.Mesh(BALL, new THREE.MeshBasicMaterial({ color: 0xffb04a, fog: false })), secs = 0.8, r = 1.05; x = clamp(x, -ARENA + 0.5, ARENA - 0.5); mark(x, r, FIRE, secs + 0.1); at(e.pos.x); SFX.hurl(); g.scale.setScalar(0.24); put(g); let hit = false;
    timed(g, secs + 0.05, (ev) => {
      const { obj, t } = ev; if (!obj.parent) { ev.done = true; return; } const q = Math.min(1, t / secs); obj.position.lerpVectors(from, V(x, 0.2, 0.1), q); obj.position.y += Math.sin(q * Math.PI) * 1.8; obj.scale.setScalar(0.17 + 0.03 * Math.sin(t * 60)); sprite('glow', obj.position, { size: 1.5, color: FIRE, life: 0.12, opacity: 0.9, fadeIn: 0.01 }); sprite(Math.random() < 0.5 ? 'fire' : 'flame', obj.position.clone().add(V(r1() * 0.1, 0.1 + r1() * 0.1, 0)), { size: rnd(0.8, 1.2), color: Math.random() < 0.5 ? FIRE : 0xffa040, life: 0.34, opacity: 0.95, grow: -0.4, spin: r1() * 5, fadeIn: 0.01 });
      if (q >= 1 && !hit) { hit = true; ev.done = true; off(g); g.material.dispose(); if (this.finished || this.harvest) return; at(x); SFX.thud(0.9); SFX.keg?.(); addShake(0.28); sprite('burst', V(x, 0.6, 0.6), { size: 2.6, color: FIRE, life: 0.3, fadeIn: 0.01 }); for (let i = 0; i < 6; i++) this.flames(x + r1(), 0, 0.9); this.strikeAt(x, r, e.dmg * k, e.dead ? null : e, 0.5); this.patch(x, { kind: 'coals', r: 0.6, secs: 2, dps: e.dmg * 0.18 }); }
    });
  }
  // up, out of sight; his shadow follows the body, stands still for a moment, and there he comes down
  act_slam(e, A, t, dt) {
    const h = this.host, up = A.high ? 0.35 : 0.75, lock = up + 1.35, hit = lock + 0.62, r = 2.7; e.mode = 'act'; e.rate = 14; e.fly = 1; A.x0 ??= e.pos.x;
    if (t < up) { const k = t / up; if (A.high) { e.pos.y = A.from + 9 * k * k; e.body.wing = 'beat'; e.pose = P.soar; } else { e.pose = t < 0.42 ? P.crouch : P.leap; e.body.wing = t < 0.42 ? 'fold' : 'beat'; e.pos.y = t < 0.42 ? 0 : 12 * ((t - 0.42) / (up - 0.42)) ** 2; if (this.tick(A, 0.42)) { SFX.hurl(); groundShockFx(V(e.pos.x, 0, LANE), 2); this.gust(e.pos.x, 5); addShake(0.5); } } return false; }
    if (!A.ring) { A.ring = this.slamMark(r); A.x = h.pos.x; if (!e.boss.slamMsg) { e.boss.slamMsg = true; floatText(h.center.add(V(0, 2, 0)), this.has('blink') ? 'BLINK AWAY' : 'HE COMES DOWN', 'red big'); } }
    if (t < lock) A.x += clamp(h.pos.x - A.x, -6 * dt, 6 * dt); A.ring.set(A.x, t < lock ? 0.35 + 0.35 * (t - up) / 1.35 : 1, t >= lock, t);
    if ((A.beep = (A.beep ?? 0) - dt) <= 0) { A.beep = t < lock ? 0.34 : 0.13; at(A.x); SFX.tick?.(1.5); } if (this.tick(A, lock)) { SFX.voice?.('giant', 1.3); }
    e.away = true; if (t < hit) { const k = clamp((t - hit + 0.24) / 0.24, 0, 1); e.pos.x = A.x; e.pos.y = 13 * (1 - k * k) + 0.02; e.body.zOff = 0; e.pose = P.stoop; e.body.wing = 'fold'; e.look(Math.sign(h.pos.x - A.x) || e.facing, 0.8); return false; }
    if (this.tick(A, hit)) {
      A.ring.remove(); e.pos.y = 0; at(A.x); SFX.slam(); SFX.crunch(1); SFX.keg?.(); addShake(1.3); addImpact(0.7); addKick(0, -0.5); groundShockFx(V(A.x, 0, LANE), 2.8); ring(V(A.x, 0.1, 0), FIRE, 6, 0.5); dustFx(V(A.x, 0, 0.4), 10, 2); decal(A.x, 0.3, 2.4); this.squash(A.x, r); for (let i = 0; i < 16; i++) this.flames(A.x + r1() * r, 0, 1.2);
      A.got = this.strikeAt(A.x, r, e.dmg * 1.75, e, 0.8); if (A.got) this.knockHost(e, 3); for (const x of [-2.2, 2.2]) this.patch(A.x + x, { kind: 'coals', r: 0.75, secs: 2.6, dps: e.dmg * 0.2 }); for (const o of this.enemies) if (o !== e && !o.dead && !o.boss && !o.grabbed && Math.abs(o.pos.x - A.x) < r) this.launch(o, V((Math.sign(o.pos.x - A.x) || 1) * 9, 9, 0));
      if (!A.got) { e.boss.vulnerable = 1.9; floatText(V(A.x, 4.6, 0.5), 'HE IS STUCK', 'green'); }
    }
    e.pos.y = 0; e.fly = 0; e.away = false; e.pose = P.land; e.rate = 20; e.body.wing = t < hit + 0.3 ? 'open' : null; return t > hit + (A.got ? 0.75 : 1.9);
  }
  slamMark(r) {
    const g = new THREE.Group(), mk = (c, o, add) => { const m = new THREE.Mesh(DISC, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); g.add(m); return m; }, dark = mk(0x000000, 0.4), red = mk(0xff1a08, 0.3, true), rim = new THREE.Mesh(RIM, new THREE.MeshBasicMaterial({ color: 0xff3a18, transparent: true, depthWrite: false, fog: false })); g.add(rim);
    g.position.set(0, 0.07, 0.2); g.renderOrder = 4; put(g); return { g, set: (x, k, fast, t) => { g.position.x = x; dark.scale.set(r * k, 1, r * k * 0.72); red.scale.set(r, 1, r * 0.72); rim.scale.copy(red.scale); const b = 0.5 + 0.5 * Math.sin(t * (fast ? 42 : 13)); red.material.opacity = (fast ? 0.35 : 0.14) + 0.2 * b; rim.material.opacity = 0.65 + 0.35 * b; }, remove: () => off(g) };
  }

  // the battle is taken off the stage, or won: nothing of all this stays behind
  clearSecond() { for (const g of [...strips]) off(g); const T = this.bossActor?.boss?.turn; this.endFilm(this.turning); for (const m of T?.props || []) m.removeFromParent(); T?.rope?.forEach(r => r.dispose()); this.dry(T); this.turning = null; if (this.bossActor) { this.bossActor.fly = 0; this.bossActor.away = false; } R.spellLight.color.setHex(0x7fbf8a); }
}
const BALL = new THREE.SphereGeometry(1, 12, 9), DISC = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), RIM = new THREE.RingGeometry(0.93, 1, 48).rotateX(-Math.PI / 2);
