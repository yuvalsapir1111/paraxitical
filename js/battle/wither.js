// PARAXITICAL — a body dies of old age: after its last won fight it sits down, looks up once, lies down and dies; the worm
// bursts out of its chest and is taken up into the sky. The movement was animated in Blender (tools/blender/wither.py) on the
// host the game wears, and is played here joint by joint from assets/anim/wither.json; the blood, light, sound and camera are the game's.
import * as THREE from 'three';
import { R, addShake } from '../engine/render.js';
import { blood, bloodMist, bloodPool, dustFx, ring, timed } from '../engine/fx.js';
import { SFX, stopMusic } from '../engine/audio.js';
import { BATTLE_ZOOM, LOOK25 } from '../sculpt/flag.js';
import { WormBody } from '../tutorial/wormbody.js';
import { beamMesh, wormShown } from '../tutorial/crawl.js';
import { dropStreak } from './motion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const LEN = 2.1, FAT = 0.098; // the worm's length and thickness, as in tools/blender/wither.py
const JOINT = { pelvis: 'hips', torso: 'torso', head: 'head', uaN: 'armL', faN: 'elL', uaF: 'armR', faF: 'elR', thN: 'legL', shN: 'knL', thF: 'legR', shF: 'knR' };
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _v = V(), _w = V();

let A = null, asked = null;
export function loadWither() { // 70 KB, fetched when a body may be on its last job
  return asked ||= fetch('assets/anim/wither.json').then(r => r.json()).then(j => { A = j; }).catch(e => { asked = null; console.warn('wither', e); });
}
export const canWither = (b) => LOOK25 && !!A && !!b.host?.body?.knL && b.host.body.sculpted && !b.host.body.rag;

// b: the battle that was just won (kept standing until the scene is over), done: called once
export function startWither(app, b, done) {
  const h = b.host, B = h.body;
  dropStreak(B); stopMusic(); document.body.classList.add('withering'); document.body.classList.remove('victory');
  const W = app.wither = { b, h, B, done, t: 0, last: 0, beat: 0.3, from: null, zoom: R.camZoom, age0: B.u25?.uAge.value ?? 1, gone: false };
  // it lies down backward: it turns so that no boulder, keg or corpse is where its head will be
  const full = (s) => [...(b.props || []).filter(p => !p.dead), ...b.corpses].filter(o => { const d = (h.pos.x - o.pos.x) * s; return d > -0.2 && d < 2.9 && Math.abs(o.pos.z - h.pos.z) < 1.7; }).length;
  if (full(h.facing) > full(-h.facing)) h.facing = -h.facing;
  R.punchTarget = 0; R.hurtTarget = 0; h.fall = 0; h.slide = 0; h.sync(); B.setFlash(0);
  // where every joint is now: the first half second leads from there into the scene
  W.from = { p: B.hips.position.clone(), iy: B.inner.position.y, iz: B.inner.rotation.z, yaw: B.yaw.rotation.y, wx: B.handR.rotation.x, q: Object.fromEntries(Object.entries(JOINT).map(([k, n]) => [k, B[n].quaternion.clone()])) };
  app.state = 'wither';
  return W;
}

// joints and hips at second t, between two frames of the track
function pose(W, t) {
  const B = W.B, F = clamp(t * A.fps, 0, A.frames - 1.001), i = Math.floor(F), u = F - i, k = ease(t / 0.5), at = (arr, j) => arr[i][j] + (arr[i + 1][j] - arr[i][j]) * u;
  for (const [n, name] of Object.entries(JOINT)) {
    const q = A.turn[n], o = i * 4; _a.set(q[o], q[o + 1], q[o + 2], q[o + 3]).normalize(); _b.set(q[o + 4], q[o + 5], q[o + 6], q[o + 7]).normalize(); _a.slerp(_b, u);
    if (B.attached[name.replace('el', 'arm').replace('kn', 'leg')] === false) continue;
    B[name].quaternion.copy(W.from.q[n]).slerp(_a, k);
  }
  B.hips.position.set(-at(A.hips, 2) / 1e4, at(A.hips, 1) / 1e4, at(A.hips, 0) / 1e4).lerp(_v.copy(W.from.p), 1 - k);
  B.inner.position.y = W.from.iy * (1 - k); B.inner.rotation.z = W.from.iz * (1 - k); B.handR.rotation.x = W.from.wx * (1 - k);
  // seen from the side, a touch toward the camera
  const yaw = (W.h.facing > 0 ? 1 : -1) * (Math.PI / 2 - 0.42); let d = (yaw - W.from.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2; B.yaw.rotation.y = W.from.yaw + d * k;
}

// what it holds slips out of the hand and falls flat
function letGo(W) {
  W.fell = [];
  for (const w of [W.B.weapon, W.B.bow]) {
    if (!w?.parent) continue;
    W.B.root.updateMatrixWorld(true); W.B.root.attach(w);
    const ahead = V(0, 0, 1).applyQuaternion(w.quaternion).setY(0); if (ahead.lengthSq() < 0.01) ahead.set(1, 0, 0);
    ahead.normalize(); const flat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V().crossVectors(ahead, V(0, 1, 0)), ahead)); // the blade's flat side up
    W.fell.push({ w, y: w.position.y, q: w.quaternion.clone(), flat, t: 0 });
  }
}

// what happens when the track reaches a mark
const chest = (W) => W.B.torso.localToWorld(V(0, 0.32, 0.12));
const MARK = {
  drop(W) { letGo(W); },
  sit(W) { SFX.thud?.(); dustFx(W.B.hips.getWorldPosition(V()).setY(0.1), 3, 0.8); addShake(0.12); },
  lie(W) { SFX.thud?.(); dustFx(chest(W).setY(0.1), 4, 0.9); addShake(0.1); },
  still(W) { W.B.setEyes(null); for (const e of W.B.eyes) for (const s of e.children) s.visible = false; SFX.heartbeat?.(0.5); },
  heave1(W) { SFX.squelch(0.6); addShake(0.12); },
  heave2(W) { SFX.squelch(0.9); addShake(0.18); blood(chest(W), 8, V(0, 1, 0), 3, 0.6); },
  burst(W) {
    const c = chest(W); SFX.chomp?.(); SFX.squelch(1); SFX.splatter?.(); addShake(0.55); wormShown(W.B, false);
    blood(c, 46, V(0, 1, 0), 7, 1.3); blood(c, 20, V(0.4, 1, 0.3), 4, 1); bloodMist(c, 0.8); bloodPool(c.x, c.z + 0.1, 0.9);
    const g = new THREE.Group(); R.fx.add(g);
    const k = W.k = V().setFromMatrixScale(W.B.fit.matrixWorld).y;
    W.worm = { g, t: 0, length: LEN * k, fat: FAT * k, eaten: LEN * k, speed: 0, track: true, path: Array.from({ length: 16 }, () => c.clone()) };
    W.worm.body = new WormBody(W.worm);
  },
  beam(W) {
    const x = chest(W); SFX.possess?.(); SFX.whisper?.();
    const m = beamMesh(0.55); m.position.set(x.x, 20, x.z - 0.35); W.beam = m;
    timed(m, A.marks.gone - A.marks.beam + 0.5, (e) => { const t = e.t, w = clamp(t / 0.35, 0, 1) * clamp((e.dur - t) / 0.45, 0, 1); m.scale.set(0.35 + w * 0.75, 1, 0.35 + w * 0.75); m.material.opacity = 0.62 * w * (0.92 + 0.08 * Math.sin(t * 31)); });
    ring(V(x.x, 0.1, x.z), 0x3f9a58, 1.3, 0.7);
  },
  up(W) { SFX.gulp?.(); SFX.whisper?.(); addShake(0.2); blood(chest(W), 14, V(0, 1, 0), 5, 0.7); },
  gone(W) { SFX.lord?.(); addShake(0.25); },
};

export function updateWither(app, dt) {
  const W = app.wither; if (!W) return;
  dt = Math.min(dt, 0.05); W.t += dt; const t = W.t, M = A.marks, { h, B } = W;
  for (const a of W.b.enemies) if (!a.dead) W.b.animateActor(Object.assign(a, { mode: 'idle', attackT: -1 }), dt); // an ally that is left only looks on
  W.b.updateCorpses(dt);
  pose(W, t);
  for (const n in M) if (W.last < M[n] && t >= M[n]) { B.root.updateMatrixWorld(true); MARK[n]?.(W); }
  W.last = t;
  for (const f of W.fell || []) { f.t += dt; const k = Math.min(1, f.t / 0.26); f.w.position.y = f.y + (0.045 - f.y) * k * k; f.w.quaternion.copy(f.q).slerp(f.flat, k); if (k === 1 && !f.rang) { f.rang = true; SFX.clink(); } }
  // the heart slows and stops; the last colour goes out of the skin
  if (t < M.still && (W.beat -= dt) <= 0) { W.beat = 0.75 + t * 0.28; SFX.heartbeat?.(Math.max(0.35, 0.9 - t * 0.12)); }
  if (B.u25) B.u25.uAge.value = W.age0 + (1 - W.age0) * ease(t / M.still);
  // the worm, in the body's own space -> the world
  if (W.worm) {
    const w = W.worm, F = clamp((t - M.burst) * A.fps, 0, A.worm.length - 1.001), i = Math.floor(F), u = F - i, a = A.worm[i], b = A.worm[i + 1];
    B.root.updateMatrixWorld(true); w.t += dt;
    for (let j = 0; j < 16; j++) { const o = 1 + j * 3, q = (n) => (a[o + n] + (b[o + n] - a[o + n]) * u) / 1e3; w.path[j].set(-q(2), q(1), q(0)).applyMatrix4(B.fit.matrixWorld); }
    let l = 0; for (let j = 1; j < 16; j++) l += w.path[j].distanceTo(w.path[j - 1]);
    w.eaten = Math.max(0, w.length - l); w.stretch = Math.max(1, l / w.length); w.body.layout(dt);
    const lit = clamp((t - M.beam) / 0.4, 0, 1) * clamp((M.gone + 0.4 - t) / 0.5, 0, 1);
    R.spellLight.position.copy(w.path[0]).add(_w.set(0, 0.8, 1.6)); R.spellLight.intensity = 11 * lit;
    if (t > M.burst + 0.1 && t < M.up + 1 && (W.drip = (W.drip || 0) - dt) <= 0) { W.drip = 0.07; blood(w.path[3 + Math.floor(Math.random() * 9)], 1, V(0, -0.4, 0), 0.8, 0.3); } // it is wet with him
  }
  // the camera sinks to the floor beside the body, and looks up after the worm
  const k = Math.min(1, dt * 2.6), sky = ease((t - M.up) / 0.7), s = h.facing > 0 ? 1 : -1;
  R.camTargetX = clamp(h.pos.x - s * 0.55, -12, 12); R.camTargetZ = h.pos.z; R.spread = 1; R.camZoom += (BATTLE_ZOOM * (2.75 - 0.95 * sky) - R.camZoom) * k; R.lift = -1.55 + sky * 1.75;
  if (t > A.frames / A.fps) endWither(app);
}

export function skipWither(app) { if (app.wither?.t > 0.4) endWither(app); } // (a click left over from the fight does not skip it by accident)
export function endWither(app) {
  const W = app.wither; if (!W) return;
  app.wither = null; W.worm?.body.remove(); W.worm?.g.removeFromParent(); if (W.beam) W.beam.visible = false;
  R.spellLight.intensity = 0; R.camZoom = W.zoom; R.lift = 0; document.body.classList.remove('withering');
  W.done();
}
