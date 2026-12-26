// PARAXITICAL — wet things: strings of blood that stretch, thin out and tear, torn pieces of a body, and the old bones
// that Ground tears out of the earth. js/engine/fx.js decides when; everything here is only looks (the classic look has its own).
// Bones, clods of earth and drops are drawn as instances, a few draws for all of them.
import * as THREE from 'three';
import { R } from './render.js';
import { decal } from './fx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = Math.random, r1 = () => Math.random() * 2 - 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const lumps = (x, y, z, f = 1) => Math.sin(x * 7.1 * f + 1.3) * Math.sin(y * 6.3 * f + 0.7) * Math.sin(z * 6.9 * f + 2.1) + 0.5 * Math.sin(x * 15 * f) * Math.sin(y * 13 * f + 2) * Math.sin(z * 14 * f);
// everything here wears its colours on its corners, so one program paints it all
export const wet = (roughness, o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...o });
export function paint(g, f) { const P = g.attributes.position, C = new Float32Array(P.count * 3), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { f(c, P.getX(i), P.getY(i), P.getZ(i)); c.toArray(C, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; }

export function initFlesh() { makeStrings(); makeBones(); makeMeat(); }
export function clearFlesh() { live.length = 0; S.mesh.visible = false; bones.length = clods.length = 0; for (const h of [...B.herds, B.earth]) h.count = 0; for (const c of cracks) c.m.removeFromParent(); cracks.length = 0; }
export function updateFlesh(dt) { if (live.length || S.mesh.visible) updateStrings(dt); if (bones.length || clods.length || cracks.length || B.busy) updateBones(dt); }

// a round drop, for the instanced drops of fx.js
export const dropGeo = () => paint(new THREE.IcosahedronGeometry(0.02, 1), (c) => c.setHex(0x5c0807)), dropMat = () => wet(0.18);

// ---------- strings of blood ----------
const SN = 18, SM = 90, K = 8, live = [], S = { d: new Float32Array(SM * SN * K), next: 0 }; // a point: place, speed, half its width, and whether it has landed
function makeStrings() {
  const g = new THREE.BufferGeometry(), idx = []; S.p = new Float32Array(SM * SN * 6); S.k = new Float32Array(SM * SN * 6);
  for (let s = 0; s < SM; s++) for (let i = 0; i < SN - 1; i++) { const a = (s * SN + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setAttribute('position', new THREE.BufferAttribute(S.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('k', new THREE.BufferAttribute(S.k, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
  S.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, forceSinglePass: true, transparent: true,
    vertexShader: 'attribute vec3 k; varying vec3 u; void main(){ u=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 u; float h(float x){return fract(sin(x*127.1)*43758.5);} float n(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
      void main(){ float e=abs(u.x*2.-1.); float wob=.86+.14*n(u.y*2.6+u.z*37.); if(e>wob) discard; float y=e/wob; float nz=sqrt(max(0.,1.-y*y)); float s=(u.x*2.-1.)/wob; vec3 N=vec3(s*.8,s*.6,nz);
        float d=max(0.,dot(N,normalize(vec3(-.45,.75,.6)))); float sp=pow(max(0.,dot(N,normalize(vec3(-.25,.5,.9)))),26.); vec3 c=mix(vec3(.028,.001,.002),vec3(.23,.006,.007),d*d); gl_FragColor=vec4(c+vec3(1.,.8,.68)*sp*.75,1.); }` }));
  S.mesh.frustumCulled = false; S.mesh.renderOrder = 3; S.mesh.visible = false; S.mesh.raycast = () => {}; R.fx.add(S.mesh);
}
const _a = V(), _b = V();
function string(x, y, z, dir, speed, spread, w) {
  if (live.length >= SM) live.shift();
  const d = S.d, s = { o: S.next * SN * K, t: 0, id: rnd() * 9 }; S.next = (S.next + 1) % SM;
  const c1 = 0.06 + rnd() * 0.05, c2 = 0.2 + rnd() * 0.3, h2 = 0.5 + rnd() * 0.45, c3 = 0.5 + rnd() * 0.45, h3 = 0.35 + rnd() * 0.6, bead = (k, c, h, e) => h * Math.exp(-(((k - c) / e) ** 2)); // heavy at the front, with a bead or two behind
  _a.set((dir?.x || 0) * 1.5 + r1() * spread, (dir?.y || 0) * 1.4 + rnd() * 1.3 + 0.25, r1() * 0.5 * spread).normalize(); _b.set(r1() * 0.3, r1() * 0.3, r1() * 0.15); const sp = speed * (0.65 + rnd() * 0.6);
  for (let i = 0; i < SN; i++) {
    const k = i / (SN - 1), o = s.o + i * K, v = sp * mix(1.05, 0.62, k) * (1 + Math.sin(k * 21 + sp) * 0.012);
    d[o] = x - _a.x * 0.02 * i; d[o + 1] = y - _a.y * 0.02 * i; d[o + 2] = z - _a.z * 0.02 * i; d[o + 3] = (_a.x + _b.x * k) * v; d[o + 4] = (_a.y + _b.y * k) * v; d[o + 5] = (_a.z + _b.z * k) * v;
    d[o + 6] = w * Math.min(1, Math.sqrt(Math.sin(Math.PI * clamp(k * 0.96 + 0.02, 0, 1)) * 1.6)) * (0.3 + 1.15 * Math.max(bead(k, c1, 1, 0.055), bead(k, c2, h2, 0.05), bead(k, c3, h3, 0.045))); d[o + 7] = 0;
  }
  live.push(s);
}
// n: how many drops the same blow spills
export function strings(pos, n, dir, speed, spread) {
  const m = n < 6 ? 0 : clamp(Math.round(n / 3), 2, 14);
  for (let i = 0; i < m; i++) string(pos.x + r1() * 0.12, pos.y + r1() * 0.12, pos.z + r1() * 0.1 + 0.15, dir, speed * (0.55 + rnd() * 0.6), Math.min(1.6, spread), 0.013 + rnd() * rnd() * 0.036);
}
function updateStrings(dt) {
  const { d, p, k } = S;
  for (let q = live.length - 1; q >= 0; q--) {
    const s = live[q]; s.t += dt; let up = 0;
    for (let i = 0, o = s.o; i < SN; i++, o += K) {
      if (d[o + 7]) continue;
      d[o + 4] -= 19 * dt; d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      if (d[o + 1] < 0.05) { d[o + 7] = 1; d[o + 1] = 0.05; if (rnd() < 0.22) decal(d[o], d[o + 2], 0.16 + d[o + 6] * 3.2); } else up++;
    }
    if (!up || s.t > 1.6) live.splice(q, 1);
  }
  let j = 0;
  for (const s of live) for (let i = 0; i < SN; i++, j += 6) {
    const o = s.o + i * K, n = i < SN - 1 ? o + K : o, b = i ? o - K : o, dx = d[n] - d[b], dy = d[n + 1] - d[b + 1], l = Math.hypot(dx, dy) || 1, gap = Math.hypot(d[n] - d[o], d[n + 1] - d[o + 1], d[n + 2] - d[o + 2]);
    const w = d[o + 7] ? 0 : d[o + 6] * clamp(1.15 - gap * 2.4, 0.3, 1.1), x = -dy / l * w, y = dx / l * w; // thinner the further it is drawn out
    p[j] = d[o] + x; p[j + 1] = d[o + 1] + y; p[j + 3] = d[o] - x; p[j + 4] = d[o + 1] - y; p[j + 2] = p[j + 5] = d[o + 2]; k[j] = 0; k[j + 3] = 1; k[j + 1] = k[j + 4] = i; k[j + 2] = k[j + 5] = s.id;
  }
  const g = S.mesh.geometry; g.setDrawRange(0, live.length * (SN - 1) * 6); S.mesh.visible = j > 0; if (!j) return;
  for (const a of [g.attributes.position, g.attributes.k]) { a.clearUpdateRanges(); a.addUpdateRange(0, j); a.needsUpdate = true; }
}

// ---------- pieces of a body: torn muscle with fat in it, an organ, a splintered bone (the sausages are in fx.js, and stay) ----------
const M = {};
function makeMeat() {
  const lump = (sx, sy, sz, amp, f) => { const g = new THREE.SphereGeometry(1, 16, 11), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + lumps(x + f, y, z, 0.55) * amp; P.setXYZ(i, x * k * sx, y * k * sy, z * k * sz); } g.computeVertexNormals(); return g; };
  const C = (h) => new THREE.Color(h), red = C(0x6e1412), dark = C(0x2e0607), fat = C(0xb98a70), bone = C(0xd8c8a2), mar = C(0x7a1a14), liver = C(0x3a0c0c);
  const muscle = (s) => paint(lump(0.15, 0.085, 0.1, 0.3, s), (c, x, y, z) => { c.copy(red).lerp(dark, 0.35 - Math.sin(x * 60 + lumps(x * 6, y * 6, z * 6) * 2.4 + s) * 0.35); if (Math.sin(y * 38 + z * 21 + s) > 0.8) c.lerp(fat, 0.5); });
  const organ = paint(lump(0.12, 0.08, 0.075, 0.14, 5), (c, x, y, z) => c.copy(liver).lerp(red, 0.3 + lumps(x * 8, y * 8, z * 8) * 0.3));
  const shin = new THREE.CylinderGeometry(0.03, 0.036, 0.34, 10, 10), P = shin.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = 1 + 0.55 * Math.pow(Math.abs(y) / 0.17, 5), a = Math.atan2(P.getZ(i), P.getX(i)); P.setXYZ(i, P.getX(i) * k + y * y * 0.5, y + (y > 0.1 ? Math.sin(a * 3 + 1) * 0.035 : 0), P.getZ(i) * k); }
  shin.computeVertexNormals();
  M.geos = [muscle(1.7), muscle(4.2), muscle(7.9), organ, paint(shin, (c, x, y) => c.copy(bone).lerp(mar, clamp((Math.abs(y) - 0.09) * 8, 0.08, 0.95)))]; M.mat = wet(0.3);
}
export function meat() { const m = new THREE.Mesh(M.geos[Math.floor(rnd() * M.geos.length)], M.mat); m.scale.setScalar(1.05 + rnd() * 0.5); m.castShadow = true; return m; }

// ---------- the ground opens and old bone comes out of it ----------
const bones = [], clods = [], cracks = [], B = {}, CAP = 72, _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _p = V(), UP = V(0, 1, 0), _e = new THREE.Euler();
function herd(geo, mat, cap, shadow) { const h = new THREE.InstancedMesh(geo, mat, cap); h.instanceMatrix.setUsage(THREE.DynamicDrawUsage); h.count = 0; h.visible = false; h.frustumCulled = false; h.castShadow = h.receiveShadow = shadow; h.raycast = () => {}; R.fx.add(h); return h; }
function makeBones() {
  const tip = new THREE.Color(0xe2d6b4), mid = new THREE.Color(0xa8946a), low = new THREE.Color(0x3a2416), gore = new THREE.Color(0x4a0a08);
  const horn = (bend, thick, s) => { // a rib or a horn, thick at the root, bloody at the tip
    const n = 20, m = 9, P = [], C = [], I = [], c = new THREE.Color();
    for (let i = 0; i < n; i++) for (let j = 0, u = i / (n - 1), w = thick * Math.pow(1 - u, 0.72) * (1 + 0.13 * Math.sin(u * 23 + s) + 0.3 * Math.max(0, 1 - u * 5)); j < m; j++) {
      const a = j / m * Math.PI * 2, r = w * (1 + 0.16 * Math.sin(a * 3 + s + u * 4) + 0.1 * lumps(u * 6 + s, a, s)); P.push(bend * u * u + Math.cos(a) * r, u, Math.sin(a) * r * 0.86);
      c.copy(low).lerp(mid, clamp(u * 3.2, 0, 1)).lerp(tip, clamp(u * 1.5 - 0.35, 0, 1)); if (Math.sin(a * 5 + s * 3) > 0.55) c.multiplyScalar(0.72); if (u > 0.72 - 0.12 * Math.sin(a * 2 + s)) c.lerp(gore, 0.72); C.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const mat = wet(0.52); B.herds = [horn(0.32, 0.105, 1), horn(0.5, 0.085, 4), horn(0.18, 0.12, 7)].map(g => herd(g, mat, CAP, true));
  B.earth = herd(paint(new THREE.DodecahedronGeometry(0.1, 0), (c) => c.setHex(0x3a2417)), wet(1), 150, false);
  // the broken ground round them
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.translate(256, 256);
  const gr = x.createRadialGradient(0, 0, 10, 0, 0, 180); gr.addColorStop(0, 'rgba(8,4,2,.95)'); gr.addColorStop(0.45, 'rgba(12,6,3,.6)'); gr.addColorStop(1, 'rgba(12,6,3,0)'); x.fillStyle = gr; x.fillRect(-256, -256, 512, 512); x.strokeStyle = 'rgba(6,3,1,.95)'; x.lineCap = 'round';
  const crack = (px, py, a, w, n, side) => { for (let i = 0; i < n; i++) { a += r1() * 0.5; const l = 14 + rnd() * 12, nx = px + Math.cos(a) * l, ny = py + Math.sin(a) * l; x.lineWidth = Math.max(1, w * (1 - i / (n + 1))); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny; if (side && rnd() < 0.3) crack(px, py, a + r1(), w * 0.5, 4, false); if (Math.hypot(px, py) > 240) break; } };
  for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + r1() * 0.2, r = 30 + rnd() * 20; crack(Math.cos(a) * r, Math.sin(a) * r, a, 8, 9, true); }
  B.crack = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }); B.flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
}
export function boneBurst(pos, n, radius, life) {
  const c = new THREE.Mesh(B.flat, B.crack.clone()); c.position.set(pos.x, 0.05, pos.z); c.rotation.y = rnd() * 6; R.fx.add(c); cracks.push({ m: c, t: 0, life, r: radius * 2.5 });
  const put = (dx, dz, h, lean, wait, th) => bones.push({ k: Math.floor(rnd() * 3), x: pos.x + dx, z: pos.z + dz, a: -Math.atan2(dz, dx), h, lean, th, t: -wait, life: life + rnd() * 0.15 });
  const big = radius > 2 ? 1 : 0.72; put(0.05, -0.15, 2.5 * big, 0.08, 0, 1.75 * big); put(-0.42, 0.12, 1.9 * big, 0.3, 0.03, 1.4 * big); put(0.5, 0.05, 1.75 * big, 0.34, 0.04, 1.35 * big); // three great ones in the middle, smaller ones leaning out round them
  const N = n * 2 + 2; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2 + r1() * 0.25, r = radius * (0.38 + 0.62 * (i % 3) / 2) * (0.85 + rnd() * 0.3); put(Math.cos(a) * r, Math.sin(a) * r * 0.45, 1.5 * (1.15 - r / radius * 0.62) * (0.75 + rnd() * 0.5) * big, 0.3 + r / radius * 0.55, 0.04 + r * 0.065, big); }
  for (let i = 0; i < 12 + n * 3; i++) { const s = 0.35 + rnd() * rnd() * 1.5; clods.push({ p: V(pos.x + r1() * radius * 0.8, 0.1, pos.z + r1() * 0.6), v: V(r1() * 3.2, 3.5 + rnd() * 6.5, r1() * 1.6), r: V(rnd() * 6, rnd() * 6, 0), w: V(r1() * 12, r1() * 12, r1() * 12), s, t: 0 }); }
  if (clods.length > 150) clods.splice(0, clods.length - 150);
}
function updateBones(dt) {
  for (let i = cracks.length - 1; i >= 0; i--) { const s = cracks[i], k = clamp((s.t += dt) / 0.12, 0, 1); s.m.scale.setScalar(s.r * (0.35 + 0.65 * (1 - (1 - k) ** 3))); s.m.material.opacity = clamp((s.life + 1.6 - s.t) / 1.2, 0, 1); if (s.t > s.life + 1.6) { s.m.removeFromParent(); s.m.material.dispose(); cracks.splice(i, 1); } }
  for (const h of B.herds) h.count = 0;
  for (let i = bones.length - 1; i >= 0; i--) {
    const s = bones[i]; if ((s.t += dt) < 0) continue; const sink = clamp((s.t - s.life) / 0.55, 0, 1); if (sink >= 1) { bones.splice(i, 1); continue; }
    const h = B.herds[s.k]; if (h.count >= CAP) continue;
    const k = Math.min(1, s.t / 0.15), grow = 1 - (1 - k) ** 3, over = Math.exp(-s.t * 11) * Math.sin(s.t * 42) * 0.12, w = s.th * (0.55 + 0.45 * grow); // up in a snap, a shiver, and back down
    _m.compose(_p.set(s.x, 0, s.z), _q.setFromAxisAngle(UP, s.a), _s.set(w, Math.max(0.001, s.h * (grow + over - sink * sink * 1.05)), w)).multiply(_r.makeRotationZ(-s.lean * (0.7 + 0.3 * grow) + (sink > 0 ? Math.sin(s.t * 60) * 0.015 : 0)));
    h.setMatrixAt(h.count++, _m);
  }
  let n = 0;
  for (let i = clods.length - 1; i >= 0; i--) {
    const c = clods[i]; if ((c.t += dt) > 3.6) { clods.splice(i, 1); continue; }
    if (c.p.y > 0.05 || c.v.y > 0) { c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt); if (c.p.y < 0.05) { c.p.y = 0.05; c.v.set(c.v.x * 0.3, c.v.y < -3 ? -c.v.y * 0.22 : 0, c.v.z * 0.3); c.w.multiplyScalar(0.4); } }
    const s = c.s * clamp((3.6 - c.t) / 0.6, 0, 1); _m.compose(c.p, _q.setFromEuler(_e.set(c.r.x, c.r.y, c.r.z)), _s.set(s, s * 0.75, s * 0.9)); B.earth.setMatrixAt(n++, _m);
  }
  B.earth.count = n; B.busy = false;
  for (const h of [...B.herds, B.earth]) { h.visible = h.count > 0; if (h.visible) { B.busy = true; const a = h.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, h.count * 16); a.needsUpdate = true; } }
}
