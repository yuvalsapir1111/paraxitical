// PARAXITICAL — the look of Grasp: three hoops of runes snap shut round the body. Let go, they line up into a barrel it is fired through; it flies
// through rings of runes, and where it lands hard the floor cracks.
import * as THREE from 'three';
import { sprite } from '../fx.js';
import { V, clamp, out3, back, G, G2, _Y, TX, lit, hoopGeo, stripOf, floorMark, mesh, live, play, hoop, away } from './kit.js';

export function cage(a) {
  const g = new THREE.Group(), s = a.scale || 1, B = [1.02, 1.2, 1.38].map((r, i) => { const m = mesh(hoopGeo(), lit(stripOf(), i ? G : G2, 1.35 - i * .12)); m.scale.set(r, .85 + i * .1, r); g.add(m); return m; });
  live(g, (dt, t) => {
    if (away(a)) return false;
    if (!a.grabbed || a.gone) { const sp = Math.hypot(a.vel.x, a.vel.y), c = a.center;
      if (sp > 10) { const d = V(a.vel.x, a.vel.y, 0).normalize(); for (let i = 0; i < 4; i++) hoop(c.clone().addScaledVector(d, .1 + i * .85), d, .75, 1.75 - i * .2, .42, i % 2 ? G : G2, 1.6, i * .035); }
      else hoop(c, _Y, 1.1, 1.6, .35, G, 1.2); return false; }
    g.position.copy(a.center); const k = back(clamp(t / .24)); g.scale.setScalar((2.5 - 1.5 * k) * s);
    B[0].rotation.set(.35 + Math.sin(t * 1.7) * .2, 0, t * 1.5); B[1].rotation.set(1.1 + t * 1.1, 0, .6); B[2].rotation.set(-.5, 0, 1.2 - t * .9);
    B.forEach((m, i) => { m.material.opacity = clamp(t / .12) * (.8 + .2 * Math.sin(t * 5 + i * 2)); m.material.map.offset.x = t * (i % 2 ? -.12 : .12); });
  });
}
let hoopT = 0;
export function throwTrail(pos, vel) {
  const sp = Math.hypot(vel.x, vel.y), now = performance.now(); if (sp < 9) return;
  sprite('streak', pos, { w: .3 + sp * .008, h: .8 + sp * .07, color: G, life: .14, grow: -.5, opacity: .5, rot: Math.atan2(vel.y, vel.x) - Math.PI / 2, fadeIn: .01 });
  if (now - hoopT > 55) { hoopT = now; hoop(pos, V(vel.x, vel.y, 0).normalize(), .72, 1.02, .4, Math.random() < .5 ? G : G2, 1.15); }
}
export function throwHit(pos, k = 1) { const c = floorMark(TX.crack(), pos, 2.2 * k, G, 1.5); c.rotation.y = Math.random() * 6; play(c, .8, (u) => { c.material.opacity = (1 - u) ** 1.5; }); hoop(V(pos.x, .25, pos.z), _Y, .4, 2.1 * k, .4, G, 1.4); }
