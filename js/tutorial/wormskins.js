// PARAXITICAL — the other worms, as they crawl: each is the same body (wormbody.js) with its own colours and shape, and with what
// it is known by growing on it: a heart, a clawed hand for a head, a crown, a spine of bone, a belly of young, a skin of eyes.
// A profile earns them by the tasks of js/ui/achievements.js. The pictures of assets/ui/worms/ were taken from the same designs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { wet, paint } from '../engine/flesh.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, bump = (k, at, w) => Math.exp(-((k - at) ** 2) * w), TAU = Math.PI * 2;
const noise = (x, y, z) => Math.sin(x * 2.1 + Math.sin(y * 3.3)) * Math.sin(y * 2.7 + Math.sin(z * 2.9)) * Math.sin(z * 2.3 + Math.sin(x * 3.1));
const UNIT = 0.52; // everything below is measured on a worm about 0.42 thick; the crawling one is 0.215

// ---------- pieces ----------
const dye = (g, h) => paint(g.index ? g.toNonIndexed() : g, (c) => c.setHex(h));
const join = (L) => { for (const g of L) g.deleteAttribute('uv'); const g = mergeGeometries(L); L.forEach(q => q.dispose()); return g; };
// a tube along points, rad(k) thick, ringed like the worm; cols: [pale, flesh, groove]
function tube(pts, rad, cols, ring = 0, n = 40, m = 12) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(cv, n, 1, m), P = g.attributes.position, col = new Float32Array(P.count * 3), [a, b, d] = cols.map(C), c = C(0), v = V(), o = V();
  for (let i = 0; i <= n; i++) {
    cv.getPointAt(i / n, o); const seam = ring ? Math.sqrt(Math.abs(Math.sin(i / n * ring * Math.PI))) : 1, r = rad(i / n) * (0.88 + 0.12 * seam) + 0.003;
    for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; v.fromBufferAttribute(P, q).sub(o); const up = v.y; v.multiplyScalar(r).add(o); P.setXYZ(q, v.x, v.y, v.z); c.copy(a).lerp(b, clamp(0.45 + up * 0.5)).lerp(d, (1 - seam) * 0.7).toArray(col, q * 3); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g.toNonIndexed();
}
const horn = (pts, r, h, wob = 0) => tube(pts, (k) => r * (1 - k) * (1 + wob * Math.sin(k * 41)), [h, h, h], 0, 16, 8);
let iris = null;
function irisTex() {
  if (iris) return iris;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.fillStyle = '#e9e2c4'; x.fillRect(0, 0, 128, 128);
  const g = x.createRadialGradient(64, 64, 6, 64, 64, 42); g.addColorStop(0, '#eaff7a'); g.addColorStop(0.72, '#54c02a'); g.addColorStop(1, '#0c2410'); x.fillStyle = g; x.beginPath(); x.arc(64, 64, 42, 0, 7); x.fill();
  x.strokeStyle = 'rgba(240,255,170,.35)'; for (let i = 0; i < 40; i++) { const t = i / 40 * TAU; x.beginPath(); x.moveTo(64 + Math.cos(t) * 13, 64 + Math.sin(t) * 13); x.lineTo(64 + Math.cos(t) * 38, 64 + Math.sin(t) * 38); x.stroke(); }
  x.fillStyle = '#040804'; x.beginPath(); x.ellipse(64, 64, 8, 35, 0, 0, 7); x.fill(); iris = new THREE.CanvasTexture(c); iris.colorSpace = THREE.SRGBColorSpace; return iris;
}
const eyeMat = () => new THREE.MeshStandardMaterial({ map: irisTex(), emissiveMap: irisTex(), emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.14 });
// an eye of radius 1 that looks along +z, and the lid round it
const ball = () => { const g = new THREE.SphereGeometry(1, 20, 14), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 + p.getX(i) * 0.62, 0.5 + p.getY(i) * 0.62); return g; };
const lid = (h) => dye(new THREE.TorusGeometry(1, 0.26, 8, 20), h);

// ---------- the worms ----------
// col: [pale, flesh, groove]; fat(k): how thick it is along its length, over the plain worm; tone(c, k): a colour of its own; mouth: how wide its
// ring of hooks is, and the colour of its lip, feel: feelers; clear: its skin is thin; grow(kit): what is on it
export const SKINS = {
  heartwyrm: { col: [0xeab09a, 0xa8584a, 0x4a1618], fat: (k) => 1.02 + 0.16 * bump(k, 0.27, 160), tone: (c, k) => c.lerp(C(0x8a0c14), 0.62 * bump(k, 0.27, 70)), mouth: [0.25, 0x9c4438], feel: true, grow(K) {
    const g = new THREE.SphereGeometry(1, 40, 30), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), w = 0.42 + 0.68 * smooth(-1.05, 0.35, y), cut = 0.42 * Math.exp(-(x * x) * 16) * smooth(0.1, 1, y); P.setXYZ(i, x * w * 0.56, (y - cut) * 0.52, z * w * 0.44); }
    paint(g, (c, x, y, z) => c.setHex(0x9a121a).lerp(C(0x4e0610), clamp(0.3 - y * 0.5 + noise(x * 5, y * 5, z * 5) * 0.6)));
    const heart = K.on(0.27, 1.08, 0.35, join([g.toNonIndexed(), tube([[-0.2, 0.3, 0], [-0.18, 0.58, 0], [-0.02, 0.68, 0.02]], () => 0.1, [0xc4584e, 0xc4584e, 0xc4584e], 0, 14, 10), tube([[0.16, 0.32, 0], [0.14, 0.6, 0], [-0.06, 0.7, 0.02]], () => 0.075, [0x7b5f94, 0x7b5f94, 0x7b5f94], 0, 14, 10)]), K.skin(0.16, 0x8a0610, 0.35));
    for (const [from, to, a] of [[0.25, 0.04, 0.35], [0.25, 0.05, 0.85], [0.29, 0.62, 0.3], [0.29, 0.52, 0.8], [0.29, 0.45, -0.1]]) K.vein(from, to, a, 0.045, 0xa01420);
    return (t) => { const b = t * 1.25 % 1, k = 1 + 0.13 * Math.exp(-((b - 0.12) ** 2) * 240) + 0.09 * Math.exp(-((b - 0.34) ** 2) * 240); heart.o.scale.set(k, k, k); }; // two beats, and a rest
  } },
  graftedHand: { col: [0xd9bd96, 0x8c7a52, 0x33301a], fat: (k) => 1 + 0.25 * bump(k, 0.05, 300), mouth: [0.31, 0x9c4438], grow(K) {
    const F = [[-1.75, 0.78, 0.15], [-0.72, 1, 0.14], [-0.1, 1.1, 0.15], [0.52, 1, 0.14], [1.3, 0.8, 0.125]].map(([a, l, r]) => {
      const s = Math.sin(a), c = Math.cos(a), at = (L) => L.map(([x, d]) => [x, c * d, s * d]);
      return { ax: V(0, -s, c), o: K.head(join([tube(at([[-0.16, 0.24], [-0.02, 0.72 * l + 0.1], [0.12, 1.16 * l], [0.4, 1.42 * l]]), (k) => r * (1.12 - 0.42 * k) * (1 + 0.16 * bump(k, 0.42, 120) + 0.12 * bump(k, 0.76, 160)), this.col, 11, 44, 12), horn(at([[0.36, 1.4 * l], [0.58, 1.5 * l], [0.82, 1.46 * l], [1, 1.28 * l]]), r * 0.74, 0x2a2118)]), K.skin(0.3)) };
    });
    return (t) => F.forEach((f, i) => f.o.quaternion.setFromAxisAngle(f.ax, 0.12 * Math.sin(t * 3.3 - i * 0.9) + 0.06 * Math.sin(t * 7 + i * 2))); // the fingers feel their way
  } },
  crown: { col: [0xc99292, 0x7d4a50, 0x28121a], fat: () => 1.08, grow(K) {
    const L = [dye(new THREE.TorusGeometry(0.4, 0.085, 10, 32).rotateX(-Math.PI / 2 - 0.0).rotateZ(-0.22).translate(-0.34, 0.33, 0), 0xd9b25c)];
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, s = Math.sin(a), k = Math.cos(a), big = i % 2 ? 0.66 : 1; L.push(horn([0, 0.35, 0.7, 1].map(t => { const r = 0.4 + 0.3 * Math.sin(t * 2.2); return [-0.34 + k * r + t * 0.1, 0.33 + t * 0.92 * big - k * 0.09, s * r]; }), 0.1, 0xd9b25c, 0.12)); }
    K.head(join(L), K.skin(0.3, 0x6a4a10, 0.35));
    const e = K.headEye(0.02, 0.1, 0, 0.29, 0.12, 0, 0x5a2a48); for (const s of [-1, 1]) K.headEye(-0.12, 0.02, s * 0.38, 0.11, 0, s * 0.9, 0x5a2a48);
    return (t) => { e.rotation.y = Math.PI / 2 + 0.22 * Math.sin(t * 1.3) * Math.sin(t * 0.7); };
  } },
  spineLeech: { col: [0xdccba6, 0x8d7b60, 0x2c2218], fat: (k) => 0.88 * (1 + 0.3 * (1 - smooth(0, 0.06, k))), mouth: [0.38, 0x7a4a4a], grow(K) {
    const cone = (r, h, y, x = 0, z = 0) => dye(new THREE.ConeGeometry(r, h, 8).translate(0, y, 0).rotateX(x).rotateZ(z), 0xe4d6b0);
    K.many(join([dye(new THREE.SphereGeometry(0.48, 12, 8).scale(0.72, 0.62, 1.15), 0xd6c69e), cone(0.26, 1.5, 0.7, 0, 0.42), cone(0.15, 0.95, 0.42, 1.75), cone(0.15, 0.95, 0.42, -1.75)]), K.skin(0.5),
      Array.from({ length: 17 }, (_, i) => ({ k: 0.085 + i * 0.052, a: Math.PI / 2 - 0.29, lift: 0.86, own: 1.05 })), 'y');
  } },
  gutMother: { col: [0xe2cf8e, 0x9a9148, 0x4a4a1a], fat: (k) => 0.8 + 1.15 * bump(k, 0.5, 30), mouth: [0.26, 0xa05a3a], feel: true, clear: 0.8, grow(K) {
    let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
    const egg = K.many(dye(new THREE.SphereGeometry(1, 12, 9), 0xc2c860), K.skin(0.25, 0x8ab040, 0.22), Array.from({ length: 44 }, () => ({ k: 0.33 + rnd() * 0.34, a: rnd() * TAU, lift: 0.2 + rnd() * 0.3, own: 0.24 + rnd() * 0.12 })), 'y');
    return (t) => { egg.material.emissiveIntensity = 0.22 + 0.12 * Math.sin(t * 2.4); };
  } },
  eyeSwarm: { col: [0xa87e7c, 0x633c40, 0x1e1012], fat: () => 1.06, grow(K) {
    const L = [[0.15, 0.9, 0.12], [0.17, -0.2, 0.13], [0.23, 0.35, 0.18], [0.29, 1.1, 0.11], [0.3, -0.3, 0.14], [0.36, 0.3, 0.16], [0.42, -0.2, 0.16], [0.43, 0.95, 0.1], [0.49, 0.3, 0.14], [0.55, -0.2, 0.12], [0.58, 0.5, 0.13], [0.65, 0.1, 0.12], [0.71, 0.5, 0.1], [0.77, 0.1, 0.1], [0.84, 0.25, 0.08], [0.91, 0.2, 0.055]].map(([k, a, s]) => ({ k, a, lift: 0.9, size: s }));
    K.many(ball(), K.eyes, L, 'z'); K.many(lid(0x55323e), K.skin(0.3), L, 'z');
    K.headEye(0.02, 0, 0, 0.31, 0, 0, 0x55323e);
    const S = [[0.05, 0.62, -0.5], [-0.12, 0.82, 0.02], [0.05, 0.6, 0.52]].map(([x, y, z]) => { const a = [-0.25, 0.2, z * 0.4], stalk = K.head(tube([a, [(x - 0.25) / 2 - 0.08, (y + 0.2) / 2, z * 0.7], [x, y, z]], () => 0.055, this.col, 7, 16, 8), K.skin(0.3)); K.headEye(x, y, z, 0.14, 0.2, z * 0.6, 0x55323e, stalk); return stalk; });
    return (t) => S.forEach((o, i) => { o.rotation.z = 0.09 * Math.sin(t * 2.1 + i * 2); o.rotation.x = 0.07 * Math.sin(t * 1.7 + i); });
  } },
};

// ---------- what grows on one worm, put in its place on every frame ----------
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _p = V(), NIL = new THREE.Matrix4().makeScale(0, 0, 0);
export class WormSkin {
  // body: the WormBody; dark: fresh out of a body
  constructor(id, body, dark) {
    const s = SKINS[id], K = this; this.b = body; this.mats = []; this.geos = []; this.pins = []; this.herds = []; this.veins = []; this.dark = dark ? 0.62 : 1;
    this.F = Array.from({ length: body.N }, () => ({ t: V(), u: V(), z: V(), r: 0 }));
    this.top = new THREE.Group(); this.top.scale.setScalar(UNIT * body.z); body.g.add(this.top);
    if (s.mouth) this.bite(...s.mouth);
    this.live = s.grow.call(s, K);
  }
  skin(rough, glow = 0, much = 0) { const m = wet(rough, { emissive: glow, emissiveIntensity: much }); m.color.setScalar(this.dark); this.mats.push(m); return m; }
  get eyes() { if (!this.eye) { this.eye = eyeMat(); this.eye.color.setScalar(this.dark); this.mats.push(this.eye); } return this.eye; }
  mesh(g, m) { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.geos.push(g); return o; }
  // a dark pit, a lip and two rings of hooks that close and open
  bite(r, col) {
    const L = [dye(new THREE.SphereGeometry(r * 0.86, 16, 12).scale(0.3, 1, 1), 0x160304), dye(new THREE.TorusGeometry(r * 0.93, r * 0.2, 10, 28).rotateY(Math.PI / 2), col)], q = new THREE.Quaternion(), up = V(0, 1, 0);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 13 - j * 3; i++) { const a = (i + j * 0.5) / (13 - j * 3) * TAU, R = r * (0.88 - j * 0.27), k = 1 - j * 0.22; L.push(dye(new THREE.ConeGeometry(r * 0.1 * k, r * 0.55 * k, 7).translate(0, r * 0.27, 0).applyQuaternion(q.setFromUnitVectors(up, V(0.95, -Math.cos(a) * 0.75, -Math.sin(a) * 0.75).normalize())).translate(r * 0.12, Math.cos(a) * R, Math.sin(a) * R), 0xe6d8b0)); }
    this.jaw = this.head(join(L), this.skin(0.3)); this.jaw.position.x = 0.03;
  }
  // on the head: x forward, y up
  head(g, m) { const o = this.mesh(g, m); this.top.add(o); return o; }
  headEye(x, y, z, r, up, side, col, on = this.top) {
    const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.set(0, Math.PI / 2 - Math.atan2(side, 1), 0); h.rotateX(-Math.atan(up)); h.scale.setScalar(r); h.add(this.mesh(ball(), this.eyes), this.mesh(lid(col), this.skin(0.3))); on.add(h); return h;
  }
  // one thing on its back at k of its length, turned a little to the camera; lift: how far out of it, over its own thickness
  on(k, lift, near, g, m) { const p = { k, lift, near, at: new THREE.Group(), o: this.mesh(g, m) }; p.at.matrixAutoUpdate = false; p.at.add(p.o); this.b.g.add(p.at); this.pins.push(p); return p; }
  // many of a kind. a: the angle from the side the camera sees (0) to its back (a quarter turn); size, or own: a size that goes with the place; look: the axis of the thing that points outward
  many(g, m, L, look) { const o = new THREE.InstancedMesh(g, m, L.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.raycast = () => {}; this.geos.push(g); this.b.g.add(o); this.herds.push({ o, L, look }); return o; }
  // a blood vessel that lies on it from one place to another
  vein(from, to, a, r, col) {
    const n = 22, m = 5, g = new THREE.BufferGeometry(), idx = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const p = i * m + j, q = i * m + (j + 1) % m; idx.push(p, p + m, q, q, p + m, q + m); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * m * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); paint(g, (c) => c.setHex(col)); const o = this.mesh(g, this.skin(0.25, 0x500408, 0.6)); o.material.side = THREE.DoubleSide; this.b.g.add(o); this.veins.push({ o, n, m, from, to, a, r });
  }
  // how much of the worm is out of the body there (0: still, or already, inside)
  out(k) { const w = this.b.w, s = k * this.b.len, z = this.b.z; return smooth(0, 0.3 * z, this.b.leaving ? this.b.len - w.eaten - s : s - w.eaten); }
  ring(k) { return this.F[clamp(Math.round(k * (this.b.N - 1)), 1, this.b.N - 2)]; }
  dir(f, a, to) { return to.copy(f.z).multiplyScalar(Math.cos(a)).addScaledVector(f.u, Math.sin(a)).normalize(); }
  place(t) {
    const L = this.b.line, N = this.b.N, U = UNIT * this.b.z, at = (k) => L[clamp(Math.round(k * (N - 1)), 1, N - 2)];
    const h = this.ring(0.05), look = this.dark < 1 ? 1 : 0.45; if (this.jaw) { const o = 1 + 0.09 * Math.sin(t * 5.2); this.jaw.scale.set(1, o, o); } this.top.visible = this.b.head.visible; this.top.position.copy(this.b.head.position); _x.copy(h.t); _x.y *= look; _x.normalize(); _y.copy(h.u).addScaledVector(_x, -h.u.dot(_x)).normalize(); _m.makeBasis(_x, _y, _z.crossVectors(_x, _y)); /* (a head held high still looks ahead) */ this.top.quaternion.setFromRotationMatrix(_m);
    for (const p of this.pins) {
      const f = this.ring(p.k), s = this.out(p.k) * U; p.at.visible = s > 0.001; if (!p.at.visible) continue;
      _p.copy(at(p.k)).addScaledVector(f.u, f.r * p.lift).addScaledVector(f.z, f.r * p.near); _m.makeBasis(f.t, f.u, _z.crossVectors(f.t, f.u)).scale(_x.setScalar(s)).setPosition(_p); p.at.matrix.copy(_m); p.at.matrixWorldNeedsUpdate = true;
    }
    for (const H of this.herds) {
      H.L.forEach((q, i) => {
        const f = this.ring(q.k), s = this.out(q.k) * (q.own ? f.r * q.own : q.size * U); if (s < 0.001) return H.o.setMatrixAt(i, NIL);
        const d = this.dir(f, q.a, _y); _p.copy(at(q.k)).addScaledVector(d, f.r * q.lift);
        if (H.look === 'z') { d.z += 0.5; d.normalize(); _x.crossVectors(UP, d).normalize(); _z.crossVectors(d, _x); _m.makeBasis(_x, _z, d); } // (eyes look out at the player)
        else _m.makeBasis(_x.copy(f.t), d, _z.crossVectors(f.t, d));
        H.o.setMatrixAt(i, _m.scale(_x.setScalar(s)).setPosition(_p));
      });
      H.o.instanceMatrix.needsUpdate = true;
    }
    for (const v of this.veins) {
      const A = v.o.geometry.attributes.position.array;
      for (let i = 0; i < v.n; i++) {
        const q = i / (v.n - 1), k = v.from + (v.to - v.from) * q, f = this.ring(k), a = v.a + 0.4 * Math.sin(q * 5 + v.a * 9), d = this.dir(f, a, _y), r = v.r * U * (1 - q * 0.85) * this.out(k); _x.crossVectors(f.t, d); _p.copy(at(k)).addScaledVector(d, f.r * 0.97 * this.out(k));
        for (let j = 0; j < v.m; j++) { const e = j / v.m * TAU, o = (i * v.m + j) * 3, c = Math.cos(e) * r, s = Math.sin(e) * r; A[o] = _p.x + d.x * c + _x.x * s; A[o + 1] = _p.y + d.y * c + _x.y * s; A[o + 2] = _p.z + d.z * c + _x.z * s; }
      }
      v.o.geometry.attributes.position.needsUpdate = true; v.o.geometry.computeVertexNormals();
    }
    this.live?.(t);
  }
  dispose() { for (const h of this.herds) h.o.dispose(); for (const g of this.geos) g.dispose(); for (const m of this.mats) m.dispose(); }
}
const UP = V(0, 1, 0);
// one of each kind of paint above, so that its program is built ahead of time (js/engine/warm.js)
export const skinSample = () => { const g = dye(new THREE.SphereGeometry(0.1, 6, 5), 0xffffff), o = new THREE.Group(), many = new THREE.InstancedMesh(ball(), eyeMat(), 1); o.add(new THREE.Mesh(g, wet(0.2, { transparent: true, opacity: 0.8, depthWrite: false })), new THREE.Mesh(ball(), eyeMat()), many, new THREE.InstancedMesh(g, wet(0.3), 1)); return o; };
