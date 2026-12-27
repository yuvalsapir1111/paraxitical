// PARAXITICAL — the things of the harvest scene (js/battle/harvest.js): the wound that a blade opens in a belly, the worm that is pulled
// out of it, the Lord's green beam, and how high a fallen giant lies, for whoever climbs onto it.
import * as THREE from 'three';
import { R } from '../engine/render.js';
import { glow } from '../engine/textures.js';
import { wet } from '../engine/flesh.js';
import { WormBody } from '../tutorial/wormbody.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const halo = (color = 0x3fe06c) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); R.fx.add(s); return s; };

// ---------- the lie of a fallen body: the top of its trunk (not of its arms or of what it carries) over the floor ----------
const CELL = 0.12;
export function lieOf(body) {
  const top = new Map(); body.root.updateMatrixWorld(true);
  for (const f of body.fused || []) {
    const P = f.geometry.attributes.position.array, X = f.geometry.attributes.aFx.array, d = f.uB.value, on = f.bones.map(b => !b.cut && (b.joint === body.torso || b.joint === body.hips));
    for (let i = 0, n = P.length / 3; i < n; i++) {
      const b = X[i * 4 + 1]; if (!on[b]) continue;
      const o = b * 12, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], k = Math.round((d[o] * x + d[o + 1] * y + d[o + 2] * z + d[o + 3]) / CELL) * 4096 + Math.round((d[o + 8] * x + d[o + 9] * y + d[o + 10] * z + d[o + 11]) / CELL) + 2048, h = d[o + 4] * x + d[o + 5] * y + d[o + 6] * z + d[o + 7];
      if (h > (top.get(k) ?? 0)) top.set(k, h);
    }
  }
  // the height round (x, z): the middle one of all that is found within r (a hand that sticks up out of a robe does not count), or a higher one (q)
  return (x, z, r = 0.2, q = 0.5) => { const L = [], c = Math.ceil(r / CELL), X = Math.round(x / CELL), Z = Math.round(z / CELL); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) { const h = top.get((X + i) * 4096 + Z + j + 2048); if (h) L.push(h); } return L.length ? L.sort((a, b) => a - b)[Math.min(L.length - 1, Math.floor(L.length * q))] : 0; };
}

// ---------- a cut that opens behind the blade: two lips of raw flesh, and the green light in between ----------
const NU = 44, LIP = [[0.42, -0.06, 0x3a0506], [0.9, 0.0, 0x9a120e], [1, 0.11, 0xe0382a], [1, 0.13, 0xd8604a], [1, 0.05, 0x9a1a14], [1, -0.05, 0x3a0807]], OUT = [0, 0, 0.035, 0.11, 0.19, 0.29]; // across a lip, from the inside out: share of the opening, height, colour; and how far beyond the edge
const NZ = 11, REACH = 0.6; // (the skin round it: so many steps across, so far to each side)
export class Wound {
  constructor(length, wide) {
    this.len = length; this.wide = wide; this.g = new THREE.Group(); R.fx.add(this.g);
    const m = LIP.length, n = NU * m * 2, col = new Float32Array(n * 3), idx = [], c = new THREE.Color(), fat = new THREE.Color(0xc09a78);
    for (let s = 0; s < 2; s++) for (let i = 0; i < NU; i++) for (let j = 0; j < m; j++) {
      const o = (s * NU + i) * m + j; c.setHex(LIP[j][2]).multiplyScalar(0.7 + 0.4 * Math.sin(i * 1.3 + j * 1.9 + s * 4) ** 2); if (j === 3 && Math.sin(i * 0.9 + s * 2) > 0.4) c.lerp(fat, 0.5); c.toArray(col, o * 3);
      if (i < NU - 1 && j < m - 1) { const a = o, b = o + 1, d = o + m, e = d + 1; if (s) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
    }
    const g = this.lips = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx);
    const near = { polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60 }; // (it lies on a rough skin, and is never lost in it)
    const flesh = new THREE.Mesh(g, wet(0.22, { emissive: 0x4a0a07, emissiveIntensity: 1, ...near })); flesh.frustumCulled = false; flesh.receiveShadow = true; this.g.add(flesh);
    // what is seen through it
    const q = 7, ic = new Float32Array(NU * q * 4).fill(1), ii = [], deep = new THREE.Color(0x240304), lit = new THREE.Color(0x1f9a40), hot = new THREE.Color(0xa8ffb8);
    for (let i = 0; i < NU; i++) for (let j = 0; j < q; j++) { const a = 1 - Math.abs(j - 3) / 3, u = Math.sin(i / (NU - 1) * Math.PI) * (0.8 + 0.2 * Math.sin(i * 1.1)); c.copy(deep).lerp(lit, ease((a * u - 0.25) / 0.5)).lerp(hot, ease((a * u - 0.7) / 0.35) * 0.8); c.toArray(ic, (i * q + j) * 4); if (i < NU - 1 && j < q - 1) { const o = i * q + j; ii.push(o, o + 1, o + q, o + 1, o + q + 1, o + q); } }
    const h = this.hole = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NU * q * 3), 3).setUsage(THREE.DynamicDrawUsage)); h.setAttribute('color', new THREE.BufferAttribute(ic, 4)); h.setIndex(ii);
    this.inside = new THREE.Mesh(h, new THREE.MeshBasicMaterial({ vertexColors: true, ...near })); this.inside.frustumCulled = false; this.g.add(this.inside);
    this.halo = halo(); this.halo.material.depthTest = true; this.cut = this.open = 0; this.shape();
  }
  // where it lies: the way the cut runs along the body, which way the skin faces there, and how high it is (lieOf), so the lips follow it
  place(at, along, up, lie) {
    this.g.position.copy(at); const z = V().crossVectors(along, up).normalize(); this.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, V().crossVectors(z, along), z)); this.halo.position.copy(at).addScaledVector(up, 0.25); this.g.updateMatrixWorld(true);
    const S = this.skin = new Float32Array(NU * NZ), p = V(); for (let i = 0; i < NU; i++) for (let j = 0; j < NZ; j++) { p.set((i / (NU - 1) - 0.5) * this.len, 0, (j / (NZ - 1) - 0.5) * 2 * REACH).applyMatrix4(this.g.matrixWorld); const h = lie(p.x, p.z, 0.2); S[i * NZ + j] = h ? clamp((h - p.y) * up.y, -0.3, 0.16) : -0.3; }
    for (let n = 0; n < 5; n++) { const O = S.slice(); for (let i = 0; i < NU; i++) for (let j = 0; j < NZ; j++) { let a = 0, m = 0; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) if (O[(i + x) * NZ + j + y] !== undefined && j + y >= 0 && j + y < NZ) { a += O[(i + x) * NZ + j + y]; m++; } S[i * NZ + j] = a / m; } }
  }
  over(i, z) { if (!this.skin) return 0; const f = clamp((z / REACH + 1) / 2, 0, 0.999) * (NZ - 1), j = Math.floor(f), S = this.skin; return S[i * NZ + j] * (1 - f + j) + S[i * NZ + j + 1] * (f - j); }
  // cut: how far the blade has come (0..1, from the chest to the hips); open: how far it gapes
  shape() {
    const P = this.lips.attributes.position.array, H = this.hole.attributes.position.array, m = LIP.length, { len, wide, cut, open } = this;
    for (let i = 0; i < NU; i++) {
      const k = i / (NU - 1), u = k * 2 - 1, x = u * len / 2, w = wide * (0.25 + 0.75 * open) * Math.pow(Math.max(0, 1 - u * u), 0.7) * ease((k - 1 + cut * 1.12) / 0.22) * (cut > 0 ? 1 : 0), f = clamp(w / 0.05, 0, 1); // (it runs toward the one who cuts)
      for (let s = 0; s < 2; s++) { const d = s ? 1 : -1, rag = 1 + 0.13 * Math.sin(i * 0.8 + s * 2.4) + 0.07 * Math.sin(i * 1.7 + s); for (let j = 0; j < m; j++) { const o = ((s * NU + i) * m + j) * 3; const zz = d * (w * LIP[j][0] * rag + OUT[j] * f * (0.75 + 0.3 * Math.sin(i * 0.63 + s))); P[o] = x; P[o + 1] = this.over(i, zz) + LIP[j][1] * f * (0.85 + 0.25 * Math.sin(i * 0.9 + s * 5)) * (0.7 + 0.6 * open); P[o + 2] = zz; } }
      for (let j = 0; j < 7; j++) { const o = (i * 7 + j) * 3, zz = (j - 3) / 3 * w * 0.98; H[o] = x; H[o + 1] = this.over(i, zz) - 0.03 * f; H[o + 2] = zz; }
    }
    this.lips.attributes.position.needsUpdate = this.hole.attributes.position.needsUpdate = true; this.lips.computeVertexNormals();
  }
  light(k) { this.inside.material.color.setScalar(0.25 + 1.0 * k); this.halo.material.opacity = 0.3 * k * this.open * (R.composer ? 1 : 1.4); this.halo.scale.set(2.2 + k, 1.6 + 0.6 * k, 1); }
  remove() { this.g.removeFromParent(); this.halo.removeFromParent(); this.halo.material.dispose(); this.lips.dispose(); this.hole.dispose(); }
}

// ---------- the worm, as a rope: held in a hand, still fast in the belly, or drawn up into the sky ----------
const N = 16, HOLD = 2; // (the hand has it behind the head)
export class Pulled {
  constructor(at, length, fat, red = false) {
    this.seg = length / (N - 1); this.out = 0; this.held = true; this.up = 0; this.way = null; this.side = 0; this.rage = 1; this.rest = 0;
    this.p = Array.from({ length: N }, () => at.clone()); this.q = this.p.map(v => v.clone());
    this.w = { g: new THREE.Group(), t: 0, length, fat, eaten: length, speed: 0, track: true, path: this.p }; R.fx.add(this.w.g); this.body = new WormBody(this.w); this.body.slime.removeFromParent(); { const m = this.body.g.children[0].material; red ? m.color.setRGB(2.1, 0.55, 0.45) : m.color.setRGB(1.75, 1.12, 1.0); m.emissiveIntensity = 0.3; } this.z = this.body.z;
    this.halo = [halo(), halo()]; for (const h of this.halo) h.material.depthTest = true;
  }
  // (its skin is redder than the crawling one's, to be clear to see against the green) hand: what holds it; hole: where it comes out; floor(x, z): what it lies on
  step(dt, hand, hole, floor) {
    this.w.t += dt; this.rest += dt; const S = this.seg, n = Math.max(1, Math.ceil(dt * 150)), h = dt / n, p = this.p, q = this.q, hold = Math.min(1, dt ? h / dt : 1);
    if (h > 0) for (let s = 0; s < n; s++) {
      const t = this.w.t - dt + h * s, free = Math.min(N, Math.floor(this.out / S + 1e-4) + 1), damp = Math.exp(-h * (this.up ? 2.4 : 3.2)); // (those further down are still inside)
      for (let i = 0; i < N; i++) {
        const a = p[i], b = q[i]; if (i >= free) { a.copy(hole); b.copy(hole); continue; }
        const b0 = b.y, top = 11 * h, vl = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), c = damp * (vl > top ? top / vl : 1), vx = (a.x - b.x) * c, vy = (a.y - b.y) * c, vz = (a.z - b.z) * c; const k = i / N, m = this.rage * 30;
        let ax = Math.sin(t * 10.5 - i * 0.85) * m * (0.4 + k) + (this.side ? (hand.x + this.side * Math.min(1, i / 5) - a.x) * 34 : 0), ay = -24 + Math.sin(t * 8 - i * 1.3) * m * 0.3, az = Math.cos(t * 7.7 - i * 0.7) * m * 0.45 + (0.32 - a.z) * 14; // (it hangs before the one who holds it, and a little ahead)
        if (this.up && this.way) { // the beam: to its middle, and up along it
          const W = this.way, u = clamp((a.y - W.a.y) / (W.b.y - W.a.y), 0, 1), cx = W.a.x + (W.b.x - W.a.x) * u, cz = W.a.z + (W.b.z - W.a.z) * u; ay = (this.up * (this.held ? 0.3 + 1.7 * k : 0.62 + 0.76 * k) - (a.y - b0) / h) * 16 + Math.sin(t * 8 - i * 1.3) * m * 0.4; ax = ax * 0.8 + (cx - a.x) * 50; az = az * 0.5 + (cz + 0.25 - a.z) * 50; // (up: how fast it is drawn; its tail goes first)
        }
        b.copy(a); a.x += vx + ax * h * h; a.y += vy + ay * h * h; a.z += vz + az * h * h;
      }
      if (this.held) p[HOLD].lerp(hand, Math.min(1, hold * (s + 1)));
      for (let r = 0; r < 9; r++) {
        for (let i = 0; i < N - 1; i++) {
          if (i >= free) break;
          const a = p[i], b = p[i + 1], in1 = i + 1 >= free, L = in1 ? Math.max(0.01, this.out - i * S) : S, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6;
          if (in1 && d < L) continue; // (slack, where it comes out)
          const e = (d - L) / d, wa = this.held && i === HOLD ? 0 : 1, wb = in1 || this.held && i + 1 === HOLD ? 0 : 1, w = wa + wb; if (!w) continue;
          a.x += dx * e * wa / w; a.y += dy * e * wa / w; a.z += dz * e * wa / w; b.x -= dx * e * wb / w; b.y -= dy * e * wb / w; b.z -= dz * e * wb / w;
        }
        for (let i = 0; i < free - 2; i++) { const a = p[i], b = p[i + 2], d = a.distanceTo(b), L = S * 1.45; if (d < L && d > 1e-5 && i + 2 < free) { const e = (L - d) / d * 0.25; if (!(this.held && i === HOLD)) a.addScaledVector(V().subVectors(a, b), e); if (!(this.held && i + 2 === HOLD)) b.addScaledVector(V().subVectors(b, a), e); } } // (too thick to fold sharply)
      }
      if (floor && !this.up) for (let i = 0; i < free; i++) { if (this.held && i === HOLD) continue; const y = floor(p[i].x, p[i].z) + this.w.fat * 0.6; if (p[i].y < y && i < free - 1) p[i].y = y; }
    }
    let l = 0; const left = Math.min(this.out, this.w.length); for (let i = 1; i < N; i++) l += p[i].distanceTo(p[i - 1]);
    this.w.eaten = this.w.length - left; this.w.stretch = left > 0.05 ? clamp(l / left, 1, 1.6) : 1; this.body.layout(dt);
    const g = left / this.w.length * (this.fade ?? 1); this.halo[0].position.copy(p[1]); this.halo[1].position.copy(p[Math.min(9, Math.max(0, Math.floor(left / S / 2)))]);
    for (const o of this.halo) { o.position.z -= 0.35; o.scale.setScalar(1.5); o.material.opacity = 0.22 * g * (R.composer ? 1 : 1.5); }
  }
  // thinner, as it goes far away into the Eye
  thin(k) { this.body.z = this.z * k; this.body.head.scale.setScalar(this.z * k); this.fade = k; }
  fling(v) { for (const b of this.q) b.addScaledVector(v, -1 / 150); }
  remove() { this.body.remove(); this.w.g.removeFromParent(); for (const h of this.halo) { h.removeFromParent(); h.material.dispose(); } }
}

// ---------- the beam: comes down from the Eye, and everything in it streams upward ----------
const beamMat = (soft) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uFall: { value: 0 }, uSoft: { value: soft } },
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 u; uniform float uT, uA, uFall, uSoft;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
    void main(){
      float x = u.x * 2. - 1., y = u.y, wob = (n(vec2(y * 4. - uT * 2.6, 7.)) - .5) * .16; x += wob;
      float edge = 1. - smoothstep(.3, 1., abs(x)), rim = smoothstep(.45, .72, abs(x)) * (1. - smoothstep(.72, .95, abs(x))), core = exp(-x * x * 9.);
      float s = n(vec2(x * 6., y * 3.4 - uT * 3.4)) * n(vec2(x * 15. + 3., y * 6. - uT * 6.2)), wave = pow(.5 + .5 * sin((y * 5. - uT * 2.1) * 6.283), 6.);
      float a = edge * .2 + core * .2 * (1. - uSoft) + edge * s * .8 + rim * (.16 + .22 * wave) + core * wave * .12;
      a *= smoothstep(1. - uFall - .03, 1. - uFall + .05, y) * smoothstep(0., .07, y) * (1. - smoothstep(.84, 1., y)) * uA;
      vec3 c = mix(vec3(.04, .6, .15), vec3(.62, 1., .68), clamp(core * .25 + s * .85, 0., 1.));
      gl_FragColor = vec4(c, clamp(a, 0., 1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
export class Beam {
  constructor() { this.t = 0; this.m = [0, 1].map(front => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMat(front)); m.frustumCulled = false; m.renderOrder = front ? 9 : 2; m.visible = false; R.fx.add(m); return m; }); }
  // from the Eye (top) to the body (foot); a: strength, fall: how far down it has come, w: how wide at the foot
  set(dt, top, foot, a, fall, w) {
    this.t += dt;
    this.m.forEach((m, front) => {
      m.visible = a > 0.005; const P = m.geometry.attributes.position, z = front ? 0.7 : -0.25, wt = w * 0.4; // (PlaneGeometry: top left, top right, foot left, foot right)
      P.setXYZ(0, top.x - wt, top.y, top.z); P.setXYZ(1, top.x + wt, top.y, top.z); P.setXYZ(2, foot.x - w, foot.y, foot.z + z); P.setXYZ(3, foot.x + w, foot.y, foot.z + z); P.needsUpdate = true;
      const u = m.material.uniforms; u.uT.value = this.t; u.uA.value = a * (front ? 0.17 : 1) * (R.composer ? 1 : 1.15); u.uFall.value = fall;
    });
  }
  remove() { for (const m of this.m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }
}
export const beamSample = () => new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beamMat(0)); // (js/engine/warm.js builds its program ahead of time)
