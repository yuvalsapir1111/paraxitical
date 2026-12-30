// PARAXITICAL — the look of Blink: a pointed church door of light opens at both ends. At the third level the shadow left behind bursts into light
// and letters.
import * as THREE from 'three';
import { sprite } from '../fx.js';
import { V, clamp, TAU, back, lazy, G, G2, _Y, TX, floorMark, stream, ghost, mesh, play, hoop, merge, setU, runeMote } from './kit.js';
import { throwHit } from './grasp.js';

const arch = (w, h, s, o = 0) => { s.moveTo(-w, o); s.lineTo(-w, h * .5); s.quadraticCurveTo(-w * .96, h * .82, 0, h); s.quadraticCurveTo(w * .96, h * .82, w, h * .5); s.lineTo(w, o); s.lineTo(-w, o); return s; };
const gateGeo = lazy(() => { const f = (w, h, th, d) => { const s = arch(w, h, new THREE.Shape()); s.holes.push(arch(w - th, h - th * 1.35, new THREE.Path(), .001)); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 1, curveSegments: 16 }).translate(0, 0, -d / 2); };
  return merge([f(.98, 2.9, .13, .2), f(.8, 2.6, .05, .1), ...[-.93, .93].flatMap(x => [new THREE.BoxGeometry(.27, .2, .32).translate(x, .1, 0), new THREE.BoxGeometry(.24, .1, .28).translate(x, 1.45, 0), new THREE.ConeGeometry(.12, .55, 4).translate(x, 1.95, 0)]), new THREE.ConeGeometry(.1, .42, 4).translate(0, 3.08, 0), new THREE.TorusGeometry(.2, .035, 6, 20).translate(0, 2.12, 0), ...[0, 1, 2, 3].map(i => new THREE.TorusGeometry(.085, .025, 5, 14).translate(Math.cos(i * Math.PI / 2) * .1, 2.12 + Math.sin(i * Math.PI / 2) * .1, 0))]); });
const veilGeo = lazy(() => new THREE.ShapeGeometry(arch(.8, 2.6, new THREE.Shape()), 16));
const VEIL = `vec2 c = vec2(q.x, (q.y - 1.15) * 0.8); float r = length(c), an = atan(c.y, c.x), n = fb(vec3(cos(an + r * 5.0 - t * 5.0) * 1.8, sin(an + r * 5.0 - t * 5.0) * 1.8, r * 3.0 - t * 2.0)); a = 0.35 + 0.65 * smoothstep(0.3, 0.7, n); hot = smoothstep(0.55, 0.8, n) * 0.4 + smoothstep(0.5, 0.0, r) * 0.6;`;
export function gate(p, wait = 0, hold = .35) {
  const g = new THREE.Group(), m = mesh(gateGeo(), ghost('green', 1.8), 5), v = mesh(veilGeo(), stream(VEIL), 4); g.add(m, v); g.position.set(p.x, 0, p.z - .42); m.position.z = 0; v.position.z = -.02; const dur = wait + hold + .75;
  play(g, dur, (k, t) => { const o = back(clamp((t - wait) / .13)), late = clamp((t - wait - .13 - hold) / .5); g.visible = t >= wait; g.scale.set(Math.max(.02, o), .8 + .2 * o, 1); setU(m, { uD: late * 1.05, uT: t, uHot: Math.max(0, 1 - (t - wait) * 3) * .5 }); setU(v, { uT: t, uA: clamp(o) * (1 - late) ** 1.5 * .85 }); });
  const s = floorMark(TX.ring(), p, 2.6, G, 1.4); play(s, dur, (k, t) => { s.material.opacity = clamp((t - wait) / .1) * (1 - k); s.rotation.y = t; }); return g;
}
export function shadowBurst(pos) {
  const c = V(pos.x, 1.1, pos.z + .5); sprite('flareStar', c, { size: 2, color: G2, life: .16, grow: .3, opacity: .8, fadeIn: .01 }); throwHit(pos, 1.9); hoop(V(pos.x, 1.1, pos.z), _Y, .5, 3.2, .45, G2, 1.5);
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, k = 5 + Math.random() * 6; if (i % 2) runeMote(c.clone(), V(Math.cos(a) * k, Math.sin(a) * k * .8 + 1, 0), .22 + Math.random() * .2, .5 + Math.random() * .3, i % 4 > 1 ? G : G2); else sprite('streak', c, { w: .1, h: .6, color: G2, life: .3 + Math.random() * .25, grow: -.6, vel: V(Math.cos(a) * k * 1.3, Math.sin(a) * k + 1, 0), drag: 1.4, rot: a - Math.PI / 2, fadeIn: .01 }); }
}

export const parts = { geos: [gateGeo, veilGeo], mats: () => [stream(VEIL)] };
