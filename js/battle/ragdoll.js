// PARAXITICAL — a dead body falls by its own weight. Fifteen points stand where the joints are, held apart by the bones,
// and gravity, the floor and the blow that killed it do the rest; the sculpt is then posed to follow them.
// It starts in Battle.kill and hostDies (js/battle/combat.js) and moves in Body.animate. The game keeps carrying the
// corpse's own place (pos), so lifting, throwing and slamming a corpse work as before: held or flying, the points go
// where pos goes, chest first; lying on the floor, pos goes where the hips have come to rest.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { noShadow } from '../engine/fx.js';
import { release25 } from '../sculpt/dress25.js';
import { weaponTip, dropStreak } from './motion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PEL = 0, NECK = 1, HEAD = 2, SHL = 3, SHR = 4, ELL = 5, ELR = 6, HAL = 7, HAR = 8, HIL = 9, HIR = 10, KNL = 11, KNR = 12, FOL = 13, FOR = 14, WA = 15, WB = 16, ALL = 17; // (WA, WB: the weapon, hilt and tip)
const OF = [null, null, 'head', 'torso', 'torso', 'armL', 'armR', 'armL', 'armR', null, null, 'legL', 'legR', 'legL', 'legR']; // the part each point goes with when it is cut off
const RAD = [0.13, 0.11, 0.1, 0.09, 0.09, 0.055, 0.055, 0.045, 0.045, 0.1, 0.1, 0.075, 0.075, 0.05, 0.05, 0.04, 0.06]; // how thick the body is there
const TRUNK = [PEL, NECK, SHL, SHR, HIL, HIR];
const BONES = [[SHL, SHR], [SHL, NECK], [SHR, NECK], [SHL, HIL], [SHR, HIR], [SHL, HIR], [SHR, HIL], [HIL, HIR], [PEL, HIL], [PEL, HIR], [NECK, PEL], [NECK, HIL], [NECK, HIR], [NECK, HEAD], [SHL, ELL], [SHR, ELR], [ELL, HAL], [ELR, HAR], [HIL, KNL], [HIR, KNR], [KNL, FOL], [KNR, FOR], [PEL, SHL], [PEL, SHR]];
const APART = [[HEAD, SHL, 0.19], [HEAD, SHR, 0.19], [SHL, HAL, 0.2], [SHR, HAR, 0.2], [HIL, FOL, 0.36], [HIR, FOR, 0.36], [KNL, KNR, 0.13], [FOL, FOR, 0.12], [HAL, PEL, 0.2], [HAR, PEL, 0.2], [KNL, NECK, 0], [KNR, NECK, 0]]; // never closer than this
const FOLDS = [[HIL, KNL, FOL, 1], [HIR, KNR, FOR, 1], [SHL, ELL, HAL, -1], [SHR, ELR, HAR, -1]]; // knees fold back, elbows forward
const PUSH = [0.42, 1, 1.25, 0.95, 0.95, 0.7, 0.7, 0.5, 0.5, 0.4, 0.4, 0, 0, 0, 0]; // a blow lands high on the body
const G = 17, H = 1 / 120, KEEP = 0.995;

// how far a robe or a mail skirt reaches below the hips: the sculpt's cloth is stiff, so the thighs can't fold through it
function hem(b) {
  const g = b.fused?.[0]?.parts.find(p => p.id === 'pelvis')?.geo; if (!g) return 0;
  if (g.userData.hem == null) { const P = g.attributes.position; let y = 0; for (let i = 0; i < P.count; i++) y = Math.min(y, P.getY(i)); g.userData.hem = -y; }
  return g.userData.hem;
}

export class Ragdoll {
  // dir: the way the killing blow went, power: how hard (about 2 to 5)
  constructor(a, dir, power) {
    const b = this.b = a.body, sp = b.sp25; this.a = a; b.root.updateMatrixWorld(true); dropStreak(b);
    this.P = new Float64Array(ALL * 3); this.O = new Float64Array(ALL * 3); this.Q = new Float64Array(ALL * 3); // now, a step ago (their difference is the speed), and for drawing between two steps
    this.k = V().setFromMatrixScale(b.fit.matrixWorld).y; this.R = RAD.slice(); this.acc = 0; this.still = 0; this.spin = a.spin; this.mode = 0; this.off = V(); this.vx = this.vy = 0;
    const at = (i, o, x = 0, y = 0, z = 0) => _v.set(x, y, z).applyMatrix4(o.matrixWorld).toArray(this.P, i * 3);
    const J = (n) => (!b.attached[n] && b.stumps?.[n]) || b[n]; // a part lost earlier lies somewhere else by now: its stump is still in place
    at(PEL, b.hips); at(NECK, J('head')); at(HEAD, b.head, 0, 0.2, 0.02); at(SHL, J('armL')); at(SHR, J('armR')); at(ELL, b.elL); at(ELR, b.elR); at(HAL, b.handL); at(HAR, b.handR);
    at(HIL, J('legL')); at(HIR, J('legR')); at(KNL, b.knL); at(KNR, b.knR); at(FOL, b.knL, 0, -sp.sh, 0); at(FOR, b.knR, 0, -sp.sh, 0);
    if (!b.attached.torso) _v.set(0, 0.14, 0).applyMatrix4(b.hips.matrixWorld).toArray(this.P, NECK * 3); // only the legs are left: a short stub of a waist
    const armR = b.weapon && b.attached.armR && b.attached.torso, armL = b.bow && b.attached.armL && b.attached.torso;
    if (armR || armL) this.dropWeapon(armR ? b.weapon : b.bow, dir);
    this.link();
    let low = 0; for (let i = 0; i < 15; i++) if (this.on[i]) low = Math.max(low, RAD[i] * this.k - this.P[i * 3 + 1]);
    for (let i = 0; i < 15; i++) this.P[i * 3 + 1] += low; // never born under the floor: it would be thrown out of it
    this.bx = a.pos.x; this.by = a.pos.y; this.bz = a.pos.z + (b.zOff || 0);
    this.O.set(this.P); if (this.w) for (let c = 0; c < 6; c++) this.O[WA * 3 + c] -= this.wv[c] * H; this.Q.set(this.P);
    this.hit(dir, power);
    const f = Math.sign(Math.sin(b.yaw.rotation.y)) || 1; this.kick(Math.random() < 0.5 ? KNL : KNR, f * 1.6, 0.5, 0); this.kick(KNL, f * 0.8, 0, 0); this.kick(KNR, f * 0.8, 0, 0); // one knee gives first
    b.rag = this;
  }
  kick(i, x, y, z) { this.O[i * 3] -= x * H; this.O[i * 3 + 1] -= y * H; this.O[i * 3 + 2] -= z * H; }
  hit(dir, power) {
    const side = (Math.random() - 0.5) * 1.4; this.still = 0;
    for (let i = 0; i < 11; i++) this.kick(i, dir.x * power * PUSH[i], (dir.y || 0) * power * 0.25 * PUSH[i], side * PUSH[i] * 0.6);
  }
  // the weapon leaves the hand and falls on its own
  dropWeapon(w, dir) {
    const b = this.b, tip = weaponTip(b); if (!tip) return;
    release25(b, w); R.fx.attach(w); this.w = w; this.wt = tip.clone().normalize(); this.wq = w.getWorldQuaternion(new THREE.Quaternion());
    w.getWorldPosition(_v).toArray(this.P, WA * 3); _v.copy(tip).applyMatrix4(w.matrixWorld).toArray(this.P, WB * 3);
    this.wv = [dir.x * 1.2, 1.1, 0.7, dir.x * 4.2, 0.3, 1.8]; b.weapon = b.bow = null;
  }
  // which points are still on the body, and what holds them together (worked out again whenever a part is cut off)
  link() {
    const at = this.b.attached, P = this.P, k = this.k; this.sig = sigOf(at);
    this.on = Array.from({ length: ALL }, (_, i) => (i >= WA ? !!this.w : !OF[i] || (at[OF[i]] && (i >= HIL || at.torso))));
    const d = (i, j) => Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]), fold = 0.42 + 0.56 * clamp((hem(this.b) - 0.22) / 0.2, 0, 1);
    if (!this.len) { this.len = BONES.map(([i, j]) => d(i, j)); if (this.w) this.wl = d(WA, WB); } // (measured once: they never change)
    this.c = []; BONES.forEach(([i, j], n) => { if (this.on[i] && this.on[j]) this.c.push([i * 3, j * 3, this.len[n], 0.5, false]); });
    for (const [i, j, l] of APART) if (this.on[i] && this.on[j] && (l || at.torso)) this.c.push([i * 3, j * 3, (l || fold) * k, 0.25, true]);
    if (this.w) this.c.push([WA * 3, WB * 3, this.wl, 0.5, false]);
    this.pts = this.on.map((o, i) => (o ? i : -1)).filter(i => i >= 0); this.folds = FOLDS.filter(([, i]) => this.on[i]);
  }
  shift(x, y, z, limbs = 1) { for (const i of this.pts) { if (i >= WA) break; const s = i < 5 || i === HIL || i === HIR ? 1 : limbs, o = i * 3; for (const A of [this.P, this.O, this.Q]) { A[o] += x * s; A[o + 1] += y * s; A[o + 2] += z * s; } } }
  chest(out) { const P = this.P, T = this.b.attached.torso ? CHEST : HIPS; out.set(0, 0, 0); for (const i of T) { out.x += P[i * 3]; out.y += P[i * 3 + 1]; out.z += P[i * 3 + 2]; } return out.multiplyScalar(1 / T.length); }

  step(dt) {
    const a = this.a, b = this.b, z = a.pos.z + (b.zOff || 0), dx = a.pos.x - this.bx, dy = a.pos.y - this.by, dz = z - this.bz;
    this.bx = a.pos.x; this.by = a.pos.y; this.bz = z;
    if (sigOf(b.attached) !== this.sig) { this.link(); this.still = 0; }
    if (a.pos.y < 0) { // sinking into the ground, and its weapon with it
      this.shift(dx, dy, dz); if (this.w) this.w.position.y += dy; b.root.position.set(this.bx, this.by, z); return;
    }
    const mode = a.grabbed ? 2 : a.airborne || a.pos.y > 0.25 ? 1 : 0, was = this.mode; this.mode = mode; // held, in flight, or left to itself
    if (mode) {
      this.shift(dx, dy, dz, mode === 2 ? Math.max(0.7, 1 - 0.1 / (Math.hypot(dx, dy, dz) || 1)) : 1); this.still = 0; // arms and legs trail a little, never so far that they stretch
      const ty = a.pos.y + 1.05 * a.scale; if (mode !== was) this.chest(this.off).sub(_t.set(this.bx, ty, z)); // it is taken by the chest, and eased to where the game holds it
      this.off.multiplyScalar(Math.exp(-dt * (mode === 2 ? 9 : 5)));
      this.tx = this.bx + this.off.x; this.ty = ty + this.off.y; this.tz = z + this.off.z;
      const s = a.spin - this.spin; if (s && Math.abs(s) < 1) this.turn(s);
      if (mode === 1) { this.chest(_t); this.shift(this.tx - _t.x, this.ty - _t.y, this.tz - _t.z); if (dt > 0) { this.vx = clamp(dx / dt, -10, 10); this.vy = clamp(dy / dt, -9, 3); } }
    } else {
      if (was === 1) for (const i of this.pts) if (i < WA) this.kick(i, this.vx * 0.8, this.vy, 0); // it lands with the speed it flew at
      if (dx || dz) this.shift(dx, 0, dz);
    }
    this.spin = a.spin;
    if (this.still > 0.7) { if (this.w && !this.wFlat) { this.wFlat = true; noShadow(this.w); } b.root.position.set(this.bx, this.by, z); return; }
    this.acc += Math.min(dt, 0.05); let e = 0; const moved = this.acc >= H;
    while (this.acc >= H) { this.acc -= H; e = Math.max(e, this.sub(mode)); }
    if (moved) this.still = e < 0.35 && !mode ? this.still + dt : 0;
    if (!mode) { a.pos.x = this.bx = clamp(this.P[0], -LIMIT, LIMIT); } // the game finds the corpse where it lies
    this.pose(this.acc / H);
  }
  // a tumble in the air, about the chest
  turn(s) { const c = Math.cos(s), n = Math.sin(s); for (const A of [this.P, this.O, this.Q]) for (const i of this.pts) { if (i >= WA) break; const x = A[i * 3] - this.tx, y = A[i * 3 + 1] - this.ty; A[i * 3] = this.tx + x * c - y * n; A[i * 3 + 1] = this.ty + x * n + y * c; } }
  sub(mode) {
    const { P, O, Q, c, pts, k } = this; let e = 0;
    for (const i of pts) {
      const o = i * 3, dx = (P[o] - O[o]) * KEEP, dy = (P[o + 1] - O[o + 1]) * KEEP, dz = (P[o + 2] - O[o + 2]) * KEEP, fly = mode === 1 && i < WA;
      O[o] = Q[o] = P[o]; O[o + 1] = Q[o + 1] = P[o + 1]; O[o + 2] = Q[o + 2] = P[o + 2];
      P[o] += dx; P[o + 1] += dy - (fly ? 0 : G * H * H); P[o + 2] += dz;
      if (fly && (i === HEAD || i > SHR) && i !== HIL && i !== HIR) { P[o] -= this.vx * 2 * H * H; P[o + 1] -= this.vy * 2 * H * H; } // arms and legs trail behind a flying body
      const s = Math.abs(dx) + Math.abs(dy) + Math.abs(dz); if (s > e) e = s;
    }
    for (let it = 0; it < 7; it++) {
      for (const [i, j, L, S, min] of c) {
        const x = P[j] - P[i], y = P[j + 1] - P[i + 1], z = P[j + 2] - P[i + 2], l = Math.sqrt(x * x + y * y + z * z) || 1e-5; if (min && l > L) continue;
        const q = (l - L) / l * S; P[i] += x * q; P[i + 1] += y * q; P[i + 2] += z * q; P[j] -= x * q; P[j + 1] -= y * q; P[j + 2] -= z * q;
      }
      // the way the body faces, from its hips and spine
      const rx = P[30] - P[27], ry = P[31] - P[28], rz = P[32] - P[29], ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2];
      let fx = ry * uz - rz * uy, fy = rz * ux - rx * uz, fz = rx * uy - ry * ux; const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
      for (const [A, K, B, w] of this.folds) {
        const i = A * 3, n = K * 3, j = B * 3, q = ((P[n] - (P[i] + P[j]) / 2) * fx + (P[n + 1] - (P[i + 1] + P[j + 1]) / 2) * fy + (P[n + 2] - (P[i + 2] + P[j + 2]) / 2) * fz) * w - 0.025; if (q >= 0) continue;
        const m = -q * w * 0.6, g = q * w * 0.2; P[n] += fx * m; P[n + 1] += fy * m; P[n + 2] += fz * m; P[i] += fx * g; P[i + 1] += fy * g; P[i + 2] += fz * g; P[j] += fx * g; P[j + 1] += fy * g; P[j + 2] += fz * g;
      }
      for (const i of pts) { const r = this.R[i] * k; if (P[i * 3 + 1] < r) P[i * 3 + 1] = r; }
    }
    for (const i of pts) { const o = i * 3; if (P[o + 1] > this.R[i] * k + 0.004) continue; const f = i === FOL || i === FOR ? 0.12 : 0.55; O[o] = P[o] - (P[o] - O[o]) * f; O[o + 2] = P[o + 2] - (P[o + 2] - O[o + 2]) * f; O[o + 1] = P[o + 1] + (P[o + 1] - O[o + 1]) * 0.12; } // the floor holds what lies on it
    if (mode === 2) { // held by the chest, the rest hangs
      this.chest(_t); const x = this.tx - _t.x, y = this.ty - _t.y, z = this.tz - _t.z;
      for (const i of TRUNK) { const o = i * 3; P[o] += x; P[o + 1] += y; P[o + 2] += z; O[o] += x; O[o + 1] += y; O[o + 2] += z; }
    }
    return e / H;
  }

  // the joints turned so the sculpt follows the points
  pose(k) {
    const { b, P, Q } = this, at = b.attached; for (const i of this.pts) p[i].set(Q[i * 3] + (P[i * 3] - Q[i * 3]) * k, Q[i * 3 + 1] + (P[i * 3 + 1] - Q[i * 3 + 1]) * k, Q[i * 3 + 2] + (P[i * 3 + 2] - Q[i * 3 + 2]) * k);
    if (this.w) { this.w.position.copy(p[WA]); _x.copy(this.wt).applyQuaternion(this.wq); _y.subVectors(p[WB], p[WA]).normalize(); this.wq.premultiply(_q.setFromUnitVectors(_x, _y)); this.w.quaternion.copy(this.wq); }
    b.root.position.set(this.bx, this.by, this.bz); b.root.quaternion.identity(); b.inner.position.y = 0; b.inner.rotation.z = 0; b.fit.updateWorldMatrix(true, false);
    b.fit.matrixWorld.decompose(_x, qBase, _y);
    up.subVectors(p[NECK], p[PEL]); hx.subVectors(p[HIR], p[HIL]); basis(qHip, hx, up);
    b.hips.position.copy(b.fit.worldToLocal(_x.copy(p[PEL]))); turnTo(b.hips, qBase, qHip);
    if (at.torso) {
      sx.subVectors(p[SHR], p[SHL]); basis(qTor, sx, up); turnTo(b.torso, qHip, qTor);
      if (at.head) { _d.subVectors(p[HEAD], p[NECK]); basis(_q2, _e.copy(sx).addScaledVector(_d, -sx.dot(_d) / _d.lengthSq()), _d); turnTo(b.head, qTor, _q2); }
      if (at.armL) limb(p[SHL], p[ELL], p[HAL], b.armL, b.elL, qTor, -1, sx); if (at.armR) limb(p[SHR], p[ELR], p[HAR], b.armR, b.elR, qTor, -1, sx);
    }
    if (at.legL) limb(p[HIL], p[KNL], p[FOL], b.legL, b.knL, qHip, 1, hx); if (at.legR) limb(p[HIR], p[KNR], p[FOR], b.legR, b.knR, qHip, 1, hx);
  }
  shade(sh, scale) { const P = this.P, k = clamp(1 - Math.max(0, P[1] - 0.3) / 8, 0.25, 1); sh.position.set((P[0] + P[3]) / 2, 0.03, (P[2] + P[5]) / 2); sh.scale.setScalar(k * scale * 1.5); sh.material.opacity = 0.35 * k; }
  dispose() { this.w?.removeFromParent(); this.w = null; }
}

const LIMIT = 16, CHEST = [SHL, SHR, HIL, HIR], HIPS = [PEL];
const sigOf = (at) => (at.head ? 1 : 0) + (at.torso ? 2 : 0) + (at.armL ? 4 : 0) + (at.armR ? 8 : 0) + (at.legL ? 16 : 0) + (at.legR ? 32 : 0);
export const PT = { PEL, NECK, HEAD, SHL, SHR, ELL, ELR, HAL, HAR, HIL, HIR, KNL, KNR, FOL, FOR }; // (for whoever moves the points by hand: js/battle/fall.js)
const _v = V(), _t = V(), _x = V(), _y = V(), _z = V(), _d = V(), _e = V(), _f = V(), up = V(), hx = V(), sx = V(), p = Array.from({ length: ALL }, () => V()), _m = new THREE.Matrix4();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), qBase = new THREE.Quaternion(), qHip = new THREE.Quaternion(), qTor = new THREE.Quaternion();
// the turn whose x axis is x, and whose y axis is as near y as it can be
function basis(q, x, y) { _x.copy(x).normalize(); _y.copy(y).addScaledVector(_x, -y.dot(_x)).normalize(); _z.crossVectors(_x, _y); return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }
const turnTo = (o, parent, q) => o.quaternion.copy(parent).invert().multiply(q);
// an arm or a leg from three points; sign: which way its middle joint folds
function limb(A, K, B, upper, lower, parent, sign, axis) {
  _d.subVectors(K, A).normalize(); _e.subVectors(B, K).normalize();
  _f.crossVectors(_d, _e).multiplyScalar(sign).addScaledVector(axis, 0.12 / (axis.length() || 1)); const bend = Math.acos(clamp(_d.dot(_e), -1, 1));
  _d.negate(); _f.addScaledVector(_d, -_f.dot(_d)); turnTo(upper, parent, basis(_q3, _f, _d)); lower.rotation.set(sign * bend, 0, 0);
}
