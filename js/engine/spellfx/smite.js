// PARAXITICAL — the look of Smite: the Eye opens high over them, looks down, and its look burns, with lightning inside it.
import * as THREE from 'three';
import { FX, sprite, floorFx } from '../fx.js';
import { V, clamp, back, G, G2, r1, _Y, TX, floorMark, sign, shade, stream, mesh, live, play, hoop, flameQuad, setU, runeMote } from './kit.js';
const EYE = 5.45; // how high it opens

const BEAM = `float n = fb(vec3(cos(w) * 2.2, sin(w) * 2.2 + t, q.y * 5.0 + t * 9.0)); float bands = smoothstep(0.38, 0.72, n); a = (0.12 + 0.75 * bands) * pow(face, 1.1) * smoothstep(0.0, 0.05, q.y); hot = pow(face, 4.0) * bands * 0.55;`;
const CONE = 'a = 0.22 * pow(face, 1.2) * (0.6 + 0.4 * q.y); hot = 0.1;';
export function eyeOpen(x, R0, z = 0) {
  const y = EYE, e = sign(TX.eye(), V(x, y, z - .3), 1, G2, 1.35), glare = sign(TX.ring(), V(x, y, z - .35), 1, G, .75), S = { fire: 0 }, w = 4.0, dark = shade(V(x, y, z - .4), 5, 3.6), m = floorMark(TX.seal(), V(x, 0, z), R0 * 2, G, 1.5);
  const cone = mesh(new THREE.CylinderGeometry(.1, R0 * .55, y - .3, 40, 1, true).translate(0, (y - .3) / 2, 0), stream(CONE), 5); cone.position.set(x, 0, z);
  const g = new THREE.Group(); g.add(dark, e, glare, m, cone);
  live(g, (dt, t) => { if (S.go && !S.fire) S.fire = Math.max(t, .001); const o = back(clamp(t / .26)), shut = S.fire ? clamp((t - S.fire - .55) / .22) : 0, hot = S.fire ? Math.max(0, 1 - (t - S.fire) / .5) : 0, lid = Math.max(.03, o * (1 - shut)); e.scale.set(w * (.75 + .25 * o) * (1 + hot * .08), w * .625 * lid, 1); e.material.color.copy(e.material.userData.c).multiplyScalar(1 + hot * 1.2); e.material.opacity = 1 - shut * shut; glare.scale.setScalar(3.2 + hot * .9); glare.rotation.z = t * 1.3; glare.material.opacity = clamp(t / .2) * (1 - shut) * .55; dark.material.opacity = clamp(t / .2) * (1 - shut) * .6;
    m.rotation.y = t * 1.5; m.scale.setScalar(R0 * (2.7 - .7 * clamp(t / .35))); m.material.opacity = clamp(t / .15) * (S.fire ? 1 - clamp((t - S.fire) / .3) : 1); cone.material.uniforms.uA.value = S.fire ? 0 : clamp(t / .3); return shut < 1; });
  return () => { S.go = true; };
}
export function eyeStrike(x, R0, z = 0) {
  const y = EYE - .15, g = new THREE.Group(), geo = (r0, r1) => new THREE.CylinderGeometry(r0, r1, y, 44, 1, true).translate(0, y / 2, 0), a = mesh(geo(.42, R0 * .5), stream(BEAM), 5), b = mesh(geo(.16, R0 * .22), stream(BEAM), 6); g.add(a, b); g.position.set(x, 0, z);
  play(g, .62, (k, t) => { const w = clamp(t / .05) * (1 - clamp((t - .3) / .32) ** 2); a.scale.set(w, 1, w); b.scale.set(w * (1 + .12 * Math.sin(t * 70)), 1, w); setU(a, { uT: t, uA: .85 * w }); setU(b, { uT: t * 1.4, uA: .8 * w }); });
  hoop(V(x, .3, z), _Y, .8, R0 * 1.25, .5, G2, 1.8); hoop(V(x, .3, z), _Y, .4, R0 * .9, .5, G, 1.5, .09); const c = floorMark(TX.crack(), V(x, 0, z), R0 * 2, G, 1.8); play(c, 2, (k) => { c.material.opacity = (1 - k) ** 1.4; }); floorFx('scorch', V(x, 0, z), { size: R0 * 1.5, color: 0x050806, add: false, life: 5, grow: .05, opacity: .7 });
  for (let i = 0; i < 9; i++) { const f = flameQuad('green'), u = (i / 8 - .5) * 2, h = (1.7 - Math.abs(u) * .8) * (.7 + Math.random() * .6), w = .55 + Math.random() * .3; f.position.set(x + u * R0 * .85, 0, z + (i % 2 ? .5 : -.4)); play(f, 1.1 + Math.random() * .5, (k, t) => { const s = clamp(t / .12) * (1 - k) ** .7; f.scale.set(w * (.5 + s * .5), h * s, 1); f.position.y = h * s * .5; setU(f, { uT: t * 1.2, uA: s }); }); }
  for (let i = 0; i < 12; i++) runeMote(V(x + r1(R0 * 1.6), .3 + Math.random(), z + .6), V(r1(1), 2 + Math.random() * 3, 0), .2 + Math.random() * .16, .7 + Math.random() * .5, i % 2 ? G : G2);
}

// ---------- the lightning ----------
const BOLT = `float x = abs(q.y - 0.5) * 2.0; a = pow(1.0 - x, 2.2); hot = smoothstep(0.62, 0.2, x) * 1.7;`;
class Bolts { constructor(order = 8) { this.m = mesh(new THREE.BufferGeometry(), stream(BOLT), order); this.p = []; this.u = []; }
  start() { this.p.length = this.u.length = 0; } line(a, b, w, jag, n = 14, fork = 0) { const d = b.clone().sub(a), L = d.length(), s = V(-d.y, d.x, 0).normalize(), P = []; let off = 0; for (let i = 0; i <= n; i++) { const k = i / n; off = off * .55 + r1(jag); P.push(a.clone().addScaledVector(d, k).addScaledVector(s, i === n || !i ? 0 : off)); }
    for (let i = 0; i < n; i++) { const A = P[i], B = P[i + 1], e = B.clone().sub(A), q = V(-e.y, e.x, 0).normalize().multiplyScalar(w * (1 - .35 * i / n)), v = [[A, 1, 0], [B, 1, 0], [A, -1, 1], [B, 1, 0], [B, -1, 1], [A, -1, 1]]; for (const [o, sg, uv] of v) { this.p.push(o.x + q.x * sg, o.y + q.y * sg, o.z); this.u.push(i / n, uv); } }
    for (let f = 0; f < fork; f++) { const o = P[2 + Math.floor(Math.random() * (n - 4))], dir = Math.random() < .5 ? -1 : 1, l = L * (.12 + Math.random() * .16); this.line(o, o.clone().add(V(dir * l * (.6 + Math.random() * .5), -l * (.4 + Math.random() * .7), 0)), w * .55, jag * .6, 6); } }
  end() { const g = this.m.geometry, n = this.u.length / 2; if (!g.attributes.position) { const at = (k) => new THREE.BufferAttribute(new Float32Array(1500 * k), k).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at(3)); g.setAttribute('uv', at(2)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(4500).map((_, i) => i % 3 === 2 ? 1 : 0), 3)); }
    const { position: P, uv: U } = g.attributes, k = Math.min(1500, n); for (let i = 0; i < k * 3; i++) P.array[i] = this.p[i]; for (let i = 0; i < k * 2; i++) U.array[i] = this.u[i]; P.needsUpdate = U.needsUpdate = true; g.setDrawRange(0, k); } }
export function eyeStorm(x, R0, z = 0) {
  if (FX.noBolts) return; // (no lightning in the tutorial: December 28, Ofek)
  const B = new Bolts(); let roll = 0, beat = 0; B.start(); B.line(V(x, EYE, z), V(x, .1, z), .1, .2); B.end();
  play(B.m, .72, (k, t) => { if (t >= roll) { roll = t + .05; beat++; const f = 1 - k, n = t < .3 ? 4 : t < .5 ? 3 : 2; B.start(); for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1; B.line(V(x + r1(.5), EYE - .1, z + .55), V(x + u * R0 * .62 + r1(.6), .08, z + .55), (i ? .1 : .17) * (.55 + .45 * f), .52, 16, i < 2 ? 2 : 1); }
      for (let i = 0; i < 3; i++) { const s = Math.random() < .5 ? -1 : 1, a = x + r1(R0); B.line(V(a, .12, z + .6), V(a + s * (1 + Math.random() * 1.6), .1 + Math.random() * .5, z + .6), .06, .22, 8); } B.end(); }
    setU(B.m, { uA: (beat % 3 === 2 ? .55 : 1) * Math.min(1, (1 - k) * 2.2) }); });
  for (let i = 0; i < 14; i++) { const a = Math.random() * Math.PI, s = 4 + Math.random() * 6; sprite('streak', V(x + r1(R0), .2, z + .6), { w: .08, h: .5, color: i % 3 ? G : 0xffffff, life: .3 + Math.random() * .3, grow: -.6, vel: V(Math.cos(a) * s, Math.sin(a) * s, 0), gravity: 14, rot: a - Math.PI / 2, fadeIn: .01 }); }
}

export const parts = { geos: [], mats: () => [stream(CONE), stream(BEAM), stream(BOLT)] };
