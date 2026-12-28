// PARAXITICAL — the crawling worm's body in the reliquary look: one skin, ringed with muscle, that a wave runs along,
// with a mouth of small hooks, two feelers and a trail of slime. FloorWorm (crawl.js) says where its head is and which
// way it came (`path`), and how much of it is inside a body (`eaten`); this only draws it.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { FX } from '../engine/fx.js';
import { wet, paint } from '../engine/flesh.js';
import { SKINS, WormSkin } from './wormskins.js';

const M = 16, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), X = V(1, 0, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SLIME = 72, saddle = (s, z) => s > 0.62 * z && s < 0.86 * z; // (the smooth, swollen belt that worms have)
const T = V(), U = V(), S = V(), c = V(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), UP = V(0, 1, 0);

let slimeMat = null;
function slimeMesh() {
  slimeMat ||= new THREE.MeshStandardMaterial({ map: FX.splatTex, color: 0x4a5236, roughness: 0.16, transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), uv = g.attributes.uv; for (let j = 0; j < 4; j++) uv.setXY(j, (1 + uv.getX(j)) / 4, (2 + uv.getY(j)) / 4);
  const m = new THREE.InstancedMesh(g, slimeMat, SLIME); m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.raycast = () => {}; return m;
}
export const slimeSample = slimeMesh; // (js/engine/warm.js builds its program ahead of time)

export class WormBody {
  // w.fat: a thinner worm than the crawling one (0.215); its rings are finer too. w.track: its line is given whole, head first
  // (w.path), and nothing is added to it (js/battle/wither.js). w.skin: the player's own worm, when it is not the first one (wormskins.js)
  constructor(w) {
    this.given = w.track === true; // (the crawling worm has a method of that name)
    const z = this.z = (w.fat || 0.215) / 0.215, own = this.own = SKINS[w.skin] || null, N = this.N = own ? 156 : w.fat ? 150 : 84;
    this.w = w; this.len = w.length; this.rib = own ? 38 * Math.PI / w.length : 21 / z; /* how close its rings are */ this.ph = 0; this.gone = 0; this.laid = 0;
    const g = this.g = new THREE.Group(), n = N * M, geo = this.geo = new THREE.BufferGeometry(), col = new Float32Array(n * 3), idx = [], k = new THREE.Color(); w.g.add(g);
    const [pale, flesh, dark] = (own?.col || [0xd9b398, 0x9a6f58, 0x3a2018]).map(h => new THREE.Color(h)), pink = new THREE.Color(0xb0503f);
    for (let i = 0; i < N; i++) for (let m = 0; m < M; m++) {
      const s = i / (N - 1) * this.len, up = Math.sin(m / M * Math.PI * 2) * 0.5 + 0.5, seam = Math.sqrt(Math.abs(Math.sin(s * this.rib)));
      k.copy(pale).lerp(flesh, 0.25 + up * 0.6).lerp(dark, (1 - seam) * (own ? 0.95 : 0.55) + up * 0.12 + i / N * 0.18); if (own) own.tone?.(k, i / (N - 1)); else if (saddle(s, z)) k.lerp(pink, 0.6); if (s < 0.12 * z) k.lerp(pink, 0.5 * (1 - s / 0.12 / z));
      if (this.given) k.multiplyScalar(0.62); // fresh out of a body: dark with blood
      k.toArray(col, (i * M + m) * 3);
      if (i < N - 1) { const a = i * M + m, b = i * M + (m + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
    }
    this.pos = new Float32Array(n * 3); geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
    const skin = new THREE.Mesh(geo, wet(this.given ? 0.2 : 0.26, { emissive: own ? own.col[1] : 0x4a3226, emissiveIntensity: this.given ? 0.22 : own ? 0.16 : 0.6, ...(own?.clear && { transparent: true, opacity: own.clear, depthWrite: false }) })); skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false; g.add(skin);
    this.line = Array.from({ length: N }, () => V()); this.wave = new Float32Array(N); this.off = new Float32Array(N);
    // the mouth
    const head = this.head = new THREE.Group(); head.scale.setScalar(z); const mat = wet(0.38), tint = (q, h) => paint(q, (o) => o.setHex(h)); g.add(head);
    const hole = new THREE.Mesh(tint(new THREE.SphereGeometry(0.075, 14, 10), 0x1a0606), mat); hole.scale.x = 0.55; hole.position.x = 0.02; head.add(hole);
    const hook = tint(new THREE.ConeGeometry(0.013, 0.062, 6).translate(0, 0.04, 0), 0xd9cba4), feel = tint(new THREE.ConeGeometry(0.02, 0.24, 7).rotateZ(-Math.PI / 2).translate(0.12, 0, 0), 0x9a8a5c);
    this.teeth = Array.from({ length: 9 }, () => { const o = new THREE.Mesh(hook, mat); head.add(o); return o; });
    this.feel = [-1, 1].map(d => { const o = new THREE.Mesh(feel, mat); o.position.set(-0.03, 0.12, d * 0.07); head.add(o); return o; });
    if (own) { hole.visible = false; for (const o of this.teeth) o.visible = false; for (const o of this.feel) o.visible = !!own.feel; this.skin = new WormSkin(w.skin, this, this.given); }
    this.slime = slimeMesh(); R.fx.add(this.slime);
  }

  layout(dt) {
    const N = this.N, z = this.z, w = this.w, t = w.t, len = this.len, sp = clamp((w.speed || 0) / 3, 0, 1), left = len - w.eaten, P = w.path, L = this.line;
    if (this.last === undefined) this.last = w.eaten >= len ? len + 1 : w.eaten;
    if (w.eaten < this.last) this.leaving = true; else if (w.eaten > this.last) this.leaving = false; // it comes out head first, and goes in head first
    this.last = w.eaten; this.g.visible = left > 0.05; if (!this.g.visible) return;
    this.ph += dt * (1.2 + 9 * sp);
    let j = 0, run = 0;
    if (this.given) { // points along the line it was given
      for (let i = 0; i < N; i++) {
        const want = this.off[i] = Math.min(i / (N - 1) * len, left) * (w.stretch || 1); this.wave[i] = 0;
        while (j < P.length - 2 && run + P[j].distanceTo(P[j + 1]) < want) { run += P[j].distanceTo(P[j + 1]); j++; }
        const q = clamp((want - run) / (P[j].distanceTo(P[j + 1]) || 1), 0, 1), A0 = P[Math.max(0, j - 1)], A1 = P[j], A2 = P[j + 1], A3 = P[Math.min(P.length - 1, j + 2)];
        for (const x of ['x', 'y', 'z']) L[i][x] = 0.5 * (2 * A1[x] + (A2[x] - A0[x]) * q + (2 * A0[x] - 5 * A1[x] + 4 * A2[x] - A3[x]) * q * q + (3 * A1[x] - A0[x] - 3 * A2[x] + A3[x]) * q * q * q);
      }
      j = N; this.leaving = true;
    }
    // the line it lies on: the way its head came, with the wave of a crawl running down it. What is inside the body is folded away at the end of it.
    for (let i = 0; i < N && !this.given; i++) {
      const s = i / (N - 1) * len, want = this.off[i] = this.leaving ? Math.min(s, left) : Math.max(0, s - w.eaten);
      while (j < P.length - 2 && run + P[j].distanceTo(P[j + 1]) < want) { run += P[j].distanceTo(P[j + 1]); j++; }
      const a = P[j], b = P[j + 1] || a, q = clamp((want - run) / (a.distanceTo(b) || 1), 0, 1), v = this.wave[i] = Math.sin(this.ph - s * 4.2), env = Math.sin(Math.min(1, want / 0.5) * Math.PI / 2) * (1 - s / len * 0.55);
      L[i].copy(a).lerp(b, q); L[i].y += Math.max(0, v) ** 1.5 * 0.3 * env * (0.2 + 0.8 * sp) - 0.02; L[i].z += Math.sin(t * 2.2 - s * 2.6) * 0.07 * env;
    }
    // the head rears up and sniffs from side to side when it is in no hurry
    if (!this.given && (!w.eaten || this.leaving)) { const up = 0.16 + 0.2 * (1 - sp) + Math.sin(t * 3.1) * 0.05, side = Math.sin(t * 1.9) * 0.12 * (1 - sp * 0.7); const neck = Math.round(N / 6); for (let i = 0; i < neck; i++) { const k = (1 - i / neck) ** 2; L[i].y += up * k; L[i].z += side * k; } }
    const A = this.pos;
    for (let i = 0; i < N; i++) {
      const s = i / (N - 1) * len, k = i / (N - 1); let a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
      T.subVectors(L[a], L[b]); if (T.lengthSq() < 1e-6) T.subVectors(P[0], P[Math.min(6, P.length - 1)]); T.normalize();
      if (this.given) S.set(0, 0, -1).addScaledVector(T, T.z).normalize(); /* (it may stand upright: its side is always to the camera) */ else S.crossVectors(UP, T).normalize(); if (S.lengthSq() < 0.1) S.set(0, 0, 1); U.crossVectors(T, S);
      const nose = Math.min(1, s / 0.2 / z), inside = this.leaving ? s > left : s < w.eaten;
      let r = inside ? 0 : 0.215 * z * Math.sqrt(nose * (2 - nose)) * (0.35 + 0.65 * Math.pow(1 - k, 0.55)) * (this.own ? 0.84 + 0.17 * Math.sqrt(Math.abs(Math.sin(s * this.rib))) : saddle(s, z) ? 1.08 : 0.93 + 0.07 * Math.sqrt(Math.abs(Math.sin(s * this.rib)))) * (1 + this.wave[i] * 0.1 * (0.4 + 0.6 * sp)) * (this.own ? this.own.fat(k) : 1); if (k > 0.985) r *= (1 - k) / 0.015;
      if (this.skin) { const f = this.skin.F[i]; f.t.copy(T); f.u.copy(U); f.r = r; f.z.set(0, 0, 1).addScaledVector(T, -T.z); if (f.z.lengthSq() < 0.02) f.z.copy(S); f.z.normalize(); }
      for (let m = 0, o = i * M * 3; m < M; m++, o += 3) {
        const h = m / M * Math.PI * 2, sa = Math.sin(h); c.copy(L[i]).addScaledVector(S, Math.cos(h) * r * 1.05).addScaledVector(U, sa * r * (sa < 0 ? 0.72 : 1)); // it lies on its belly
        A[o] = c.x; A[o + 1] = Math.max(0.015, c.y); A[o + 2] = c.z;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
    // the mouth opens and shuts, the feelers taste the air
    this.head.visible = !w.eaten || !!this.leaving;
    T.subVectors(L[0], L[this.own ? 9 : 5]).normalize(); this.head.position.copy(L[0]).addScaledVector(T, -0.045 * z); this.head.quaternion.setFromUnitVectors(X, T); const open = 0.5 + 0.5 * Math.sin(t * 5.2);
    this.teeth.forEach((o, i) => { const a = i / this.teeth.length * Math.PI * 2; o.position.set(0.03, Math.cos(a) * (0.075 + open * 0.022), Math.sin(a) * (0.075 + open * 0.022)); o.rotation.set(0, 0, 0); o.rotateX(a); o.rotateZ(-Math.PI / 2 + 0.75 - open * 0.75); });
    this.feel.forEach((o, i) => { o.rotation.z = 0.5 + Math.sin(t * 4 + i * 2) * 0.25; o.rotation.y = (i ? 1 : -1) * (0.45 + Math.sin(t * 3 + i) * 0.2); });
    this.skin?.place(t);
    // slime shines where it passed
    if (!this.given && !w.eaten && (this.gone += (w.speed || 0) * dt) > 0.16) {
      this.gone = 0; const e = L[N - 8], q = this.slime; _m.compose(c.set(e.x, 0.03, e.z + (Math.random() - 0.5) * 0.1), _q.setFromAxisAngle(UP, Math.random() * 6), _s.set(0.55, 1, 0.42));
      q.setMatrixAt(this.laid++ % SLIME, _m); q.count = Math.min(SLIME, this.laid); q.instanceMatrix.needsUpdate = true;
    }
  }
  remove() { this.slime.removeFromParent(); this.slime.dispose(); this.geo.dispose(); this.skin?.dispose(); }
}
