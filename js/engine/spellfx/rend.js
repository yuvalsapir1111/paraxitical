// PARAXITICAL — the look of Rend: four small circles open round the body, four hooked chains bite into it and stay in it to the end. Every tear is
// a hard pull on one of them; when it comes apart, all four are drawn away with a piece.
import * as THREE from 'three';
import { sprite } from '../fx.js';
import { V, clamp, out3, back, lazy, RED, r1, _Y, TX, sign, ghost, mesh, live, merge, away } from './kit.js';
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _s = V(1, 1, 1);

const linkGeo = lazy(() => new THREE.TorusGeometry(.105, .034, 6, 12).scale(.72, 1.2, 1));
const hookGeo = lazy(() => { const R0 = .19, arc = Math.PI * 1.28; return merge([new THREE.TorusGeometry(R0, .048, 7, 18, arc).rotateZ(Math.PI).translate(R0, 0, 0), new THREE.CylinderGeometry(.045, .05, .34, 8).translate(0, .17, 0), new THREE.ConeGeometry(.062, .2, 8).rotateZ(arc + .25).translate(R0 - Math.cos(arc) * R0 + .02, -Math.sin(arc) * R0 + .06, 0)]); });
class Chain {
  constructor(pal = 'red', n = 34) { this.n = n; this.mat = ghost(pal, 1.5); this.I = new THREE.InstancedMesh(linkGeo(), this.mat, n); this.I.frustumCulled = false; this.I.renderOrder = 6; this.hook = mesh(hookGeo(), ghost(pal, 1.5), 6); this.g = new THREE.Group(); this.g.add(this.I, this.hook); }
  set(a, b, shake = 0) { const d = b.clone().sub(a), l = d.length(); d.normalize(); const step = .185, k = Math.min(this.n, Math.floor(l / step)), q = new THREE.Quaternion().setFromUnitVectors(_Y, d), tw = new THREE.Quaternion().setFromAxisAngle(_Y, Math.PI / 2), side = V(-d.y, d.x, 0);
    for (let i = 0; i < k; i++) { const p = b.clone().addScaledVector(d, -.3 - i * step); p.addScaledVector(side, Math.sin(i * 1.1 + shake * 40) * shake * .07); _m.compose(p, i % 2 ? _q.copy(q).multiply(tw) : q, _s.setScalar(1)); this.I.setMatrixAt(i, _m); }
    this.I.count = k; this.I.instanceMatrix.needsUpdate = true; this.hook.position.copy(b); this.hook.quaternion.setFromUnitVectors(_Y, d.negate()); }
  dissolve(k) { this.mat.uniforms.uD.value = this.hook.material.uniforms.uD.value = k; }
}
const lumpGeo = lazy(() => { const g = new THREE.IcosahedronGeometry(.17, 2), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + .22 * Math.sin(v.x * 31 + v.y * 17) * Math.cos(v.z * 23); p.setXYZ(i, v.x * k, v.y * k * 1.25, v.z * k); } g.computeVertexNormals(); return g; }), meat = lazy(() => new THREE.MeshStandardMaterial({ color: 0x7a0f0f, roughness: .3, emissive: 0x300202, emissiveIntensity: .8 }));
const RENDS = new WeakMap(), GATE = [[-2.05, 1.75, -.27, .46, 'torso'], [2.35, 1.6, .27, .46, 'torso'], [2.1, -1.0, .24, -.02, 'hips'], [-1.95, -1.15, -.24, -.02, 'hips']];
export function rendHooks(e, tear) {
  let S = RENDS.get(e);
  if (!S || S.over) {
    S = { n: 0, over: 0, c: e.center.clone() }; RENDS.set(e, S); const g = new THREE.Group(), sc = e.scale || 1, b = e.body, w = V();
    S.arms = GATE.map(([x, y, hx, hy, j], i) => { const ch = new Chain('red', 40), gate = sign(TX.ring(), V(), .1, RED, 1.5), lump = mesh(lumpGeo(), meat(), 6), J = b[j]; J.updateWorldMatrix(true, false); J.getWorldPosition(w); // the spot on the body, kept in the joint's own space, so the hook goes wherever the body goes
      const a = { ch, gate, lump, J, on: J.worldToLocal(w.clone().add(V(hx * sc, hy * sc, .3 * sc))), off: V(x * (.8 + .2 * sc), y, .15), at: V(), pull: 0, t: -i * .025, wound: 0 }; lump.visible = false; gate.rotation.y = x < 0 ? .7 : -.7; g.add(ch.g, gate, lump); return a; });
    live(g, (dt, t) => {
      const held = e.grabbed && !e.dead && !away(e); if (!held && !S.over) { S.over = t || .001; S.arms.forEach(a => { a.lump.visible = e.dead; }); } if (held) S.c.lerp(e.center, Math.min(1, dt * 9)); const o = S.over ? t - S.over : 0, end = clamp((o - .22) / .4);
      S.arms.forEach((a, i) => {
        a.t += dt; a.pull = Math.max(0, a.pull - dt * 3); const p = S.c.clone().add(a.off), reach = out3(clamp(a.t / .1)), jerk = Math.sin(a.pull * Math.PI) * .3; p.y = Math.max(.5, p.y);
        if (held) a.at.copy(a.J.localToWorld(w.copy(a.on))); const dir = p.clone().sub(a.at).normalize(), tip = a.at.clone().addScaledVector(dir, jerk * .5), from = p.clone().addScaledVector(dir, jerk);
        const k = S.over ? 1 - out3(clamp(o / .24)) * .7 : reach, to = from.clone().lerp(tip, Math.max(.05, k));
        if (reach >= 1 && !a.bit) { a.bit = 1; for (let q = 0; q < 5; q++) { const v = V(-dir.x * 2 + r1(4), 1 + Math.random() * 3, 0); sprite('streak', a.at.clone().setZ(a.at.z + .2), { w: .09, h: .35, color: q % 2 ? RED : 0xffb0a0, life: .25 + Math.random() * .2, grow: -.6, vel: v, gravity: 9, rot: Math.atan2(v.y, v.x) - Math.PI / 2, fadeIn: .01 }); } }
        a.ch.set(from, to, held ? .12 + a.pull * .9 : .7); a.ch.dissolve(end * 1.05); a.ch.mat.uniforms.uHot.value = a.ch.hook.material.uniforms.uHot.value = a.pull * 1.2; a.lump.position.copy(to).setZ(to.z + .04); a.lump.scale.setScalar(sc * (1 - end)); a.lump.rotation.set(i, t * 3, 0);
        a.gate.position.copy(from).setZ(from.z - .05); a.gate.scale.setScalar((1.05 + a.pull * .25) * back(clamp(t / .15)) * (1 - end * .6)); a.gate.rotation.z = t * (i % 2 ? 2.4 : -2.4) * (1 + a.pull); a.gate.material.opacity = 1 - end;
      });
      return end < 1;
    }, () => { S.over = 1; });
  }
  if (tear) { const a = S.arms[S.n++ % 4]; a.pull = 1; const c = e.center.setZ(e.pos.z + .9); sprite('flareStar', a.at.clone().setZ(e.pos.z + .9), { size: 1.7, color: 0xffb0a0, life: .16, grow: .4, fadeIn: .01 });
    for (let j = 0; j < 9; j++) { const v = V(Math.sign(a.off.x) * (3 + Math.random() * 6), a.off.y * 2 + r1(4), 0); sprite('streak', c, { w: .1, h: .55, color: j % 3 ? RED : 0xffd0c0, life: .3 + Math.random() * .2, grow: -.6, vel: v, drag: 1.5, rot: Math.atan2(v.y, v.x) - Math.PI / 2, fadeIn: .01 }); } }
}

export const parts = { geos: [linkGeo, hookGeo, lumpGeo], mats: () => [ghost()] };
