// PARAXITICAL — Battle, the camera of a great one's change (js/battle/phase2.js): while the fight holds its breath the picture leaves its box and
// goes up close, cut after cut, so that everybody sees what is being done (December 30, Yuval: "show what is happening to the boss").
// And the strands of flesh that the Colossus winds himself in.
// These methods are part of the Battle class (js/battle/combat.js joins them in with mixin).
import * as THREE from 'three';
import { R, toon } from '../engine/render.js';
import { V, clamp } from './parts.js';

const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const _s = V(), _d = V(), _p = V();

export class BattleTurnFilm {
  // cuts: [[from, [px, py, pz, lx, ly, lz], [the same, where it is when the next one comes]], ...], in seconds of the scene; end: when the last one is over
  film(T, t, cuts, end) {
    let i = 0; while (i + 1 < cuts.length && t >= cuts[i + 1][0]) i++;
    const [from, A, B = A] = cuts[i], k = ease((t - from) / ((cuts[i + 1]?.[0] ?? end) - from)) * 0.6 + 0.4 * clamp((t - from) / ((cuts[i + 1]?.[0] ?? end) - from), 0, 1);
    const S = R.shot ||= { pos: [0, 0, 0], look: [0, 0, 0] }, w = T.real; T.cut = i;
    for (let j = 0; j < 3; j++) { S.pos[j] = mix(A[j], B[j], k) + 0.03 * Math.sin(w * (1.3 + j * 0.4) + j * 2); S.look[j] = mix(A[j + 3], B[j + 3], k); } // (held in a hand)
    S.pos[1] = Math.max(0.35, S.pos[1]); R.punch = R.punchTarget = 0; this.clearSight(T, S);
  }
  // where its face is, followed softly; a new cut starts right on it
  faceOf(T, e, dt) {
    e.body.root.updateMatrixWorld(true); e.body.head.getWorldPosition(_p); _p.y += 0.12 * (e.scale || 1); if (!T.face || T.faceCut !== T.cut || T.faceBody !== e.body) { T.face = _p.clone(); T.faceCut = T.cut; T.faceBody = e.body; } return T.face.lerp(_p, 1 - Math.exp(-dt * 5));
  }
  // nobody stands between the camera and what it looks at
  clearSight(T, S) {
    const hid = T.hid ||= new Set(); _s.fromArray(S.pos); _d.fromArray(S.look).sub(_s); const l2 = _d.lengthSq() || 1;
    for (const L of [[this.host], this.thralls, this.enemies, this.props || []]) for (const a of L) {
      if (!a || a === T.e || !a.body?.root) continue; const p = a.body.root.position, h = a.prop ? 0.4 : 1; const u = ((p.x - _s.x) * _d.x + (p.y + h - _s.y) * _d.y + (p.z - _s.z) * _d.z) / l2;
      const near = u > -0.1 && u < 0.94 && Math.hypot(_s.x + _d.x * u - p.x, (_s.y + _d.y * u - p.y - h) * 0.6, _s.z + _d.z * u - p.z) < 0.75 + 0.35 * (a.scale || 1) + 1.1 * Math.max(0, 0.5 - u);
      if (near && !hid.has(a) && a.body.root.visible) { hid.add(a); a.body.root.visible = false; } else if (!near && hid.delete(a)) a.body.root.visible = true;
    }
  }
  // back to the fight, with a cut
  endFilm(T) {
    if (!T) return; // (no such film is on: the close-up on the screen belongs to somebody else, like the crypt's)
    for (const a of T.hid || []) if (a.body?.root) a.body.root.visible = true; T.hid?.clear(); if (!R.shot) return; R.shot = null; if (this.result || this.disposed) return;
    this.frameFight(); R.camX = R.camTargetX; R.camZ = R.camTargetZ; R.spreadNow = R.spread * 0.94; R.liftNow = R.lift; // (and one small step back)
  }
}

// a strand of flesh: a tube along points, thin at its end
const RING = 7;
export class Strand {
  constructor(n = 44, r = 0.13, color = 0x9c4a3a) {
    this.n = n; this.r = r; const g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < RING; k++) { const a = i * RING + k, b = i * RING + (k + 1) % RING; idx.push(a, b, a + RING, b, b + RING, a + RING); }
    for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * RING * 3), 3)); g.setIndex(idx); this.mesh = new THREE.Mesh(g, toon(color, { rough: 0.52, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.castShadow = true; R.actors.add(this.mesh);
  }
  set(at, seed = 0) { // at(u, out): u from its root to its tip
    const P = this.mesh.geometry.attributes.position, N = this.mesh.geometry.attributes.normal, n = this.n, p = this.pts ||= Array.from({ length: n }, () => V()), t = _s, a = _d, b = _p; for (let i = 0; i < n; i++) at(i / (n - 1), p[i]);
    for (let i = 0, v = 0; i < n; i++) {
      t.copy(p[Math.min(n - 1, i + 1)]).sub(p[Math.max(0, i - 1)]); if (t.lengthSq() < 1e-9) t.set(0, 1, 0); t.normalize(); a.set(0, 1, 0); if (Math.abs(t.y) > 0.92) a.set(1, 0, 0); a.cross(t).normalize(); b.crossVectors(t, a); const u = i / (n - 1), w = this.r * (1.15 - 0.55 * u) * Math.min(1, (1 - u) * 9 + 0.04) * (1 + 0.13 * Math.sin(u * 46 + seed) + 0.17 * Math.sin(u * 17 + seed * 2));
      for (let k = 0; k < RING; k++, v++) { const q = k / RING * 6.2832, x = Math.cos(q), y = Math.sin(q), nx = a.x * x + b.x * y, ny = a.y * x + b.y * y, nz = a.z * x + b.z * y; P.setXYZ(v, p[i].x + nx * w, p[i].y + ny * w, p[i].z + nz * w); N.setXYZ(v, nx, ny, nz); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  removeFromParent() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); }
}
