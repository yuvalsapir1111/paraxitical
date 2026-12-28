// PARAXITICAL — how a body dies, two scenes. Of old age ('wither'): after its last won fight it sits down, looks up once, lies down
// and dies. Killed in a fight ('fall'): the last blow throws it off its feet, away from whoever struck it, it is slammed on the floor,
// coughs blood, and the green goes out of its eyes. Then the same in both: the worm bursts out of its chest and is taken up into the
// sky. The movement was animated in Blender (tools/blender/wither.py) on the host the game wears, and is played here joint by joint
// from assets/anim/<scene>.json; the blood, light, sound and camera are the game's.
import * as THREE from 'three';
import { R, addShake, addKick, addImpact } from '../engine/render.js';
import { blood, bloodMist, bloodPool, dustFx, ring, timed } from '../engine/fx.js';
import { SFX, stopMusic } from '../engine/audio.js';
import { TUNE } from '../game/data.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { WormBody } from '../tutorial/wormbody.js';
import { beamMesh, wormShown } from '../tutorial/crawl.js';
import { glow } from '../engine/textures.js';
import { dropStreak } from './motion.js';
import { ARENA } from './parts.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const LEN = 2.1, FAT = 0.098; // the worm's length and thickness, as in tools/blender/wither.py
const SWAP = { uaN: 'uaF', faN: 'faF', uaF: 'uaN', faF: 'faN', thN: 'thF', shN: 'shF', thF: 'thN', shF: 'shN' }; // facing left the other side is the near one: the movement is mirrored
const JOINT = { pelvis: 'hips', torso: 'torso', head: 'head', uaN: 'armL', faN: 'elL', uaF: 'armR', faF: 'elR', thN: 'legL', shN: 'knL', thF: 'legR', shF: 'knR' };
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _v = V(), _w = V();

const TRACK = {}, asked = {};
export function loadWither(scene = 'wither') { // 70 KB each: 'fall' is fetched with the first fight, 'wither' when a body may be on its last job
  return asked[scene] ||= fetch(`assets/anim/${scene}.json`).then(r => r.json()).then(j => { TRACK[scene] = j; }).catch(e => { asked[scene] = null; console.warn(scene, e); });
}
export const canWither = (b, scene = 'wither') => LOOK25 && !!TRACK[scene] && !!b.host?.body?.knL && b.host.body.sculpted && !b.host.body.rag;

// b: the battle (kept standing until the scene is over), done: called once; blow: +1 or -1, the way the last blow threw it ('fall')
export function startWither(app, b, done, blow = 0) {
  const h = b.host, B = h.body, A = TRACK[blow ? 'fall' : 'wither'];
  dropStreak(B); stopMusic(); document.body.classList.add('withering'); document.body.classList.remove('victory', 'dying');
  const W = app.wither = { A, blow, real: 0, b, h, B, done, t: 0, last: 0, beat: 0.3, from: null, zoom: R.camZoom, age0: B.u25?.uAge.value ?? 1, gone: false };
  // it lies down backward: it turns so that no boulder, keg or corpse is where its head will be
  const full = (s, x = h.pos.x, z = 0) => [...(b.props || []).filter(p => !p.dead), ...b.corpses].filter(o => { const d = (x - o.pos.x) * s; return d > -0.2 && d < 2.9 && Math.abs(o.pos.z - h.pos.z - z) < (blow ? 0.9 : 1.7); }).length;
  if (!blow) { if (full(h.facing) > full(-h.facing)) h.facing = -h.facing; }
  else { // it faces the blow (one from behind spins it round) and lands where there is room: nearer, farther, or a step toward the camera
    h.facing = -blow; W.x0 = h.pos.x + h.slide; W.y0 = h.pos.y; W.reach = A.travel[0] / 1e4;
    let best = 1e9; for (const far of [1, 1.25, 0.75, 0.5]) for (const z of [0, 1]) {
      const x = W.x0 + blow * W.reach * 1.15 * far, out = Math.max(0, Math.abs(x + blow * 1.2) - ARENA), cost = full(-blow, x, z) * 3 + out * 4 + Math.abs(far - 1) + z * 0.6;
      if (cost < best) { best = cost; W.far = 1.15 * far; W.x1 = x; W.z1 = z; }
    }
    b.stage = { x: W.x1, way: blow }; b.slowmo = b.hitstop = 0; b.pointer.down = false;
  }
  R.punchTarget = 0; R.hurtTarget = 0; h.fall = 0; h.slide = 0; h.sync(); B.setFlash(0);
  // where every joint is now: the first half second leads from there into the scene
  W.from = { p: B.hips.position.clone(), iy: B.inner.position.y, iz: B.inner.rotation.z, yaw: B.yaw.rotation.y, wx: B.handR.rotation.x, q: Object.fromEntries(Object.entries(JOINT).map(([k, n]) => [k, B[n].quaternion.clone()])) };
  app.state = 'wither';
  return W;
}

// joints and hips at second t, between two frames of the track
function pose(W, t) {
  const { A, B } = W, F = clamp(t * A.fps, 0, A.frames - 1.001), i = Math.floor(F), u = F - i, k = ease(t / (W.blow ? 0.09 : 0.5)), turn = W.blow ? ease(t / 0.3) : k, m = W.h.facing < 0, at = (arr, j) => arr[i][j] + (arr[i + 1][j] - arr[i][j]) * u;
  for (const [n, name] of Object.entries(JOINT)) {
    const q = A.turn[m && SWAP[n] || n], o = i * 4; _a.set(q[o], q[o + 1], q[o + 2], q[o + 3]).normalize(); _b.set(q[o + 4], q[o + 5], q[o + 6], q[o + 7]).normalize(); _a.slerp(_b, u); if (m) { _a.y = -_a.y; _a.z = -_a.z; }
    if (B.attached[name.replace('el', 'arm').replace('kn', 'leg')] === false) continue;
    B[name].quaternion.copy(W.from.q[n]).slerp(_a, k);
  }
  B.hips.position.set((m ? 1 : -1) * at(A.hips, 2) / 1e4, at(A.hips, 1) / 1e4, at(A.hips, 0) / 1e4).lerp(_v.copy(W.from.p), 1 - k);
  B.inner.position.y = W.from.iy * (1 - k); B.inner.rotation.z = W.from.iz * (1 - k); B.handR.rotation.x = W.from.wx * (1 - k);
  // seen from the side, a touch toward the camera
  const yaw = (W.h.facing > 0 ? 1 : -1) * (Math.PI / 2 - 0.42); let d = (yaw - W.from.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; B.yaw.rotation.y = W.from.yaw + d * turn;
  if (W.blow) { // thrown through the fight
    const go = (A.travel[i] + (A.travel[i + 1] - A.travel[i]) * u) / 1e4, fly = ease(t / A.marks.slam);
    W.h.pos.x = W.x1 - W.blow * go * W.far; W.h.pos.y = W.y0 * (1 - fly); W.h.fall = W.h.slide = 0; B.zOff = W.z1 * fly; W.h.sync();
  }
}

// what it holds slips out of the hand and falls flat
function letGo(W) {
  W.fell = []; W.loose = new THREE.Group(); R.fx.add(W.loose); // (it stays where it falls, whatever the body does)
  for (const w of [W.B.weapon, W.B.bow]) {
    if (!w?.parent) continue;
    W.B.root.updateMatrixWorld(true); W.loose.attach(w);
    const ahead = V(0, 0, 1).applyQuaternion(w.quaternion).setY(0); if (ahead.lengthSq() < 0.01) ahead.set(1, 0, 0);
    ahead.normalize(); const flat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V().crossVectors(ahead, V(0, 1, 0)), ahead)); // the blade's flat side up
    W.fell.push({ w, y: w.position.y, q: w.quaternion.clone(), flat, t: 0, vel: W.blow ? V(W.blow * 1.6, 4.2, 1.2) : null });
  }
}

// what happens when the track reaches a mark
const chest = (W) => W.B.torso.localToWorld(V(0, 0.32, 0.12));
const mouth = (W) => W.B.head.localToWorld(V(0, 0.1, 0.22));
function cough(W, k) { // blood out of its mouth, up and over its own face
  const m = mouth(W); SFX.squelch(0.5 * k); SFX.hurt?.(0.6); SFX.splatter?.(); addShake(0.12 * k);
  blood(m, Math.round(26 * k), V(-W.blow * 0.35, 1, 0.35), 4.2, 0.8); blood(m, Math.round(12 * k), V(0, 1, 0.1), 2.6, 0.6); W.bleeds = true;
}
// the green of the worm in its eyes: a glow that swells as it lies there, gutters, and goes out
function glare(W, k) {
  if (!W.glare) { if (k <= 0) return; W.glare = [0.042, -0.042].map(x => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0x22d058, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, 0.124, 0.125); W.B.head.add(s); return s; }); }
  for (const s of W.glare) { s.visible = k > 0.01; s.material.opacity = k; s.scale.set(0.08 + 0.06 * k, 0.05 + 0.035 * k, 1); }
}
function eyes(W, on) { if (W.lit === on) return; W.lit = on; W.B.setEyes(on ? 'green' : null); if (!on) for (const e of W.B.eyes) if (e.userData.dead) e.material = e.userData.dead; }
const MARK = {
  drop(W) { letGo(W); },
  sit(W) { SFX.thud?.(); dustFx(W.B.hips.getWorldPosition(V()).setY(0.1), 3, 0.8); addShake(0.12); },
  lie(W) { SFX.thud?.(); dustFx(chest(W).setY(0.1), 4, 0.9); addShake(0.1); },
  still(W) { eyes(W, false); SFX.heartbeat?.(0.5); if (W.bleeds) { const m = mouth(W); bloodPool(m.x, m.z + 0.15, 0.6); } },
  // killed in a fight
  slam(W) {
    const c = chest(W); SFX.slam?.(); SFX.thud?.(); SFX.crunch?.(0.8); addShake(0.7); addKick(W.blow * 0.2, -0.3); addImpact(0.5);
    dustFx(c.clone().setY(0.1), 5, 0.8); blood(c, 22, V(W.blow * 0.6, 0.7, 0), 5, 0.9); W.drag = 0;
  },
  slam2(W) { SFX.thud?.(); dustFx(chest(W).setY(0.1), 2, 0.6); addShake(0.25); },
  cough1(W) { cough(W, 1); },
  cough2(W) { cough(W, 0.7); },
  dim() { SFX.heartbeat?.(0.35); },
  heave1(W) { SFX.squelch(0.6); addShake(0.12); },
  heave2(W) { SFX.squelch(0.9); addShake(0.18); blood(chest(W), 8, V(0, 1, 0), 3, 0.6); },
  burst(W) {
    const c = chest(W); SFX.chomp?.(); SFX.squelch(1); SFX.splatter?.(); addShake(0.55); wormShown(W.B, false);
    blood(c, 46, V(0, 1, 0), 7, 1.3); blood(c, 20, V(0.4, 1, 0.3), 4, 1); bloodMist(c, 0.8); bloodPool(c.x, c.z + 0.1, 0.9);
    const g = new THREE.Group(); R.fx.add(g);
    const k = W.k = V().setFromMatrixScale(W.B.fit.matrixWorld).y;
    W.worm = { g, t: 0, length: LEN * k, fat: FAT * k, eaten: LEN * k, speed: 0, track: true, skin: W.b.run.parasite, path: Array.from({ length: 16 }, () => c.clone()) };
    W.worm.body = new WormBody(W.worm);
  },
  beam(W) {
    const x = chest(W); SFX.possess?.(); SFX.whisper?.();
    const m = beamMesh(0.55); m.position.set(x.x, 20, x.z - 0.35); W.beam = m;
    R.spellLight.color.setHex(0x7fbf8a); // (a great one may have left it red)
    timed(m, W.A.marks.gone - W.A.marks.beam + 0.5, (e) => { const t = e.t, w = clamp(t / 0.35, 0, 1) * clamp((e.dur - t) / 0.45, 0, 1); m.scale.set(0.35 + w * 0.75, 1, 0.35 + w * 0.75); m.material.opacity = 0.62 * w * (0.92 + 0.08 * Math.sin(t * 31)); });
    ring(V(x.x, 0.1, x.z), 0x3f9a58, 1.3, 0.7);
  },
  up(W) { SFX.gulp?.(); SFX.whisper?.(); addShake(0.2); blood(chest(W), 14, V(0, 1, 0), 5, 0.7); },
  gone(W) { SFX.lord?.(); addShake(0.25); },
};

export function updateWither(app, dt) {
  const W = app.wither; if (!W) return;
  dt = Math.min(dt, 0.05); W.real += dt; if (W.blow && W.real < 0.45) dt *= 0.3; // the moment of the last blow is slow
  W.t += dt; const t = W.t, { h, B, A } = W, M = A.marks;
  if (W.blow) { W.b.endT = 0; W.b.update(dt / (TUNE.gameSpeed || 1)); } // the fight round it goes on: arrows fly, bodies fall, and whoever is left steps back (Battle.standBack)
  else for (const a of W.b.enemies) if (!a.dead) W.b.animateActor(Object.assign(a, { mode: 'idle', attackT: -1 }), dt); // an ally that is left only looks on
  if (!W.blow) W.b.updateCorpses(dt);
  pose(W, t);
  for (const n in M) if (W.last < M[n] && t >= M[n]) { B.root.updateMatrixWorld(true); MARK[n]?.(W); }
  W.last = t;
  for (const f of W.fell || []) {
    f.t += dt;
    if (f.vel) { // struck out of its hand: it spins through the air first
      f.vel.y -= 16 * dt; f.w.position.addScaledVector(f.vel, dt); f.w.quaternion.premultiply(_a.setFromAxisAngle(_w.set(0, 0, 1), -W.blow * 11 * dt));
      if (f.w.position.y > 0.3 || f.vel.y > 0) continue;
      f.vel = null; f.t = 0.13; f.y = f.w.position.y; f.q.copy(f.w.quaternion);
    }
    const k = Math.min(1, f.t / 0.26); f.w.position.y = f.y + (0.045 - f.y) * k * k; f.w.quaternion.copy(f.q).slerp(f.flat, k); if (k === 1 && !f.rang) { f.rang = true; SFX.clink(); }
  }
  if (W.blow) {
    if (t > M.slam && t < M.slam2 + 0.3 && (W.drag -= dt) <= 0) { W.drag = 0.05; const c = chest(W); blood(c.setY(0.15), 2, V(0, 0.2, 0.2), 1.5, 0.5); dustFx(c.setY(0.08), 1, 0.6); } // it slides, and leaves a trail
    if (W.bleeds && t < M.still && (W.drip = (W.drip || 0) - dt) <= 0) { W.drip = 0.09; blood(mouth(W), 1, V(0, 0.2, 0.5), 0.9, 0.35); }
    if (t > M.dim && t < M.still) { const k = (t - M.dim) / (M.still - M.dim); const f = Math.sin(t * 46) + Math.sin(t * 27) > k * 3.4 - 1.7; eyes(W, f); glare(W, f ? 1 - k * 0.6 : 0.12 * (1 - k)); } // the green gutters like a candle
    const tail = B.wormTail; if (tail && tail !== B.torso && tail !== B.head) { W.tail ??= tail.scale.x; tail.scale.setScalar(Math.max(0.001, W.tail * (1 - ease((t - M.dim) / (M.still - M.dim))))); } // what shows of the worm is drawn in
    if (t <= M.dim || t >= M.still) glare(W, t < M.still ? ease((t - M.slam2) / 0.5) * (0.85 + 0.15 * Math.sin(t * 9)) : 0);
  }
  // the heart slows and stops; the last colour goes out of the skin
  if (t < M.still && t > (M.slam2 || 0) && (W.beat -= dt) <= 0) { W.beat = 0.75 + t * 0.28; SFX.heartbeat?.(Math.max(0.35, 0.9 - t * 0.12)); }
  if (B.u25 && !W.blow) B.u25.uAge.value = W.age0 + (1 - W.age0) * ease(t / M.still);
  // the worm, in the body's own space -> the world
  if (W.worm) {
    const w = W.worm, F = clamp((t - M.burst) * A.fps, 0, A.worm.length - 1.001), i = Math.floor(F), u = F - i, a = A.worm[i], b = A.worm[i + 1];
    B.root.updateMatrixWorld(true); w.t += dt;
    for (let j = 0; j < 16; j++) { const o = 1 + j * 3, q = (n) => (a[o + n] + (b[o + n] - a[o + n]) * u) / 1e3; w.path[j].set(h.facing < 0 ? q(2) : -q(2), q(1), q(0)).applyMatrix4(B.fit.matrixWorld); }
    let l = 0; for (let j = 1; j < 16; j++) l += w.path[j].distanceTo(w.path[j - 1]);
    w.eaten = Math.max(0, w.length - l); w.stretch = Math.max(1, l / w.length); w.body.layout(dt);
    const lit = clamp((t - M.beam) / 0.4, 0, 1) * clamp((M.gone + 0.4 - t) / 0.5, 0, 1);
    R.spellLight.position.copy(w.path[0]).add(_w.set(0, 0.8, 1.6)); R.spellLight.intensity = 11 * lit;
    if (t > M.burst + 0.1 && t < M.up + 1 && (W.drip = (W.drip || 0) - dt) <= 0) { W.drip = 0.07; blood(w.path[3 + Math.floor(Math.random() * 9)], 1, V(0, -0.4, 0), 0.8, 0.3); } // it is wet with him
  }
  // the camera sinks to the floor beside the body, and looks up after the worm
  const k = Math.min(1, dt * 2.6), sky = ease((t - M.up) / 0.7), s = h.facing > 0 ? 1 : -1;
  const face = W.blow ? ease((t - M.slam2) / 0.7) * (1 - ease((t - M.still - 0.1) / 0.5)) : 0; // close on its face while the light goes out
  R.camTargetX = clamp((W.blow ? W.x1 : h.pos.x) - s * (0.55 + face * 0.7), -12, 12); R.camTargetZ = h.pos.z; R.spread = 1; R.camZoom += (BATTLE_ZOOM * (2.75 - 0.95 * sky + face * 1.9) - R.camZoom) * k; R.lift = -1.55 + sky * 1.75 - face * 0.35;
  if (t > A.frames / A.fps) endWither(app);
}

export function skipWither(app) { const W = app.wither; if (W && W.real > (W.blow ? 1.8 : 0.4)) endWither(app); } // (a click left over from the fight does not skip it by accident)
export function endWither(app) {
  const W = app.wither; if (!W) return;
  app.wither = null; W.worm?.body.remove(); W.worm?.g.removeFromParent(); W.loose?.removeFromParent(); for (const s of W.glare || []) s.material.dispose(); if (W.beam) W.beam.visible = false;
  R.spellLight.intensity = 0; R.camZoom = W.zoom; R.lift = 0; document.body.classList.remove('withering');
  W.done();
}
