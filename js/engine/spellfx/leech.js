// PARAXITICAL — the look of Leech: a chalice hangs over the body, their blood climbs to it in thin arcs, it fills, and pours life back.
import * as THREE from 'three';
import { R } from '../render.js';
import { sprite } from '../fx.js';
import { V, clamp, TAU, out3, back, lazy, RED, r1, _Y, TX, floorMark, sign, shade, shadeMat, ghost, mesh, live, play, setU } from './kit.js';

const cupGeo = lazy(() => new THREE.LatheGeometry([[0, -.62], [.34, -.62], [.36, -.57], [.2, -.52], [.07, -.42], [.06, -.3], [.13, -.25], [.13, -.2], [.06, -.15], [.07, -.08], [.22, -.02], [.38, .12], [.44, .32], [.46, .5], [.49, .53], [.45, .54], [.42, .5]].map(([x, y]) => new THREE.Vector2(x, y)), 28));
export function chaliceAt(B) { const h = B.host; return V(h.center.x + .05, h.pos.y + 3.05, h.pos.z + .15); }
export function chalice(B, busy) {
  if (B.cup) { B.cup.keep = .7; return; } const C = B.cup = { keep: .7, fill: .3, glow: 1 }, g = new THREE.Group(), cup = mesh(cupGeo(), ghost('cup', 3, { side: THREE.DoubleSide }), 6), wine = mesh(new THREE.SphereGeometry(.4, 22, 10, 0, TAU, Math.PI / 2, Math.PI / 2).scale(1, 1.05, 1).translate(0, .42, 0), ghost('wine', 4), 5), top = mesh(new THREE.CircleGeometry(.4, 24).rotateX(-Math.PI / 2 + .25).translate(0, .43, 0), ghost('wine', 4, { side: THREE.DoubleSide }), 7), halo = sign(TX.ring(), V(0, .05, -.2), 1.9, RED, .8), dark = shade(V(0, 0, -.25), 2.6);
  cup.material.uniforms.uA.value = .75; cup.material.depthWrite = false; g.add(dark, halo, wine, cup, top); live(g, (dt, t) => { if (busy()) C.keep = .7; else C.keep -= dt; const k = back(clamp(t / .3)), end = clamp(1 - C.keep / .45); C.glow = Math.max(0, C.glow - dt * 2.5); C.fill = Math.min(1, C.fill + dt * .16); const f = clamp(C.fill);
    g.position.copy(chaliceAt(B)); g.position.y += Math.sin(t * 2.2) * .05; g.scale.setScalar(k * (1 + C.glow * .07)); g.rotation.z = Math.sin(t * 1.6) * .05; for (const m of [cup, wine, top]) setU(m, { uD: end * 1.05, uT: t, uHot: C.glow * .5 }); wine.scale.set(.55 + .45 * f, f, .55 + .45 * f); wine.position.y = -.62 * (1 - f) * .1; top.scale.setScalar(f); halo.rotation.z = -t * .8; dark.material.opacity = .88 * clamp(t / .3) * (1 - end); halo.material.opacity = (.55 + C.glow * .4) * (1 - end); if (end >= 1) { B.cup = null; return false; } }, () => { B.cup = null; });
}
const dropMat2 = lazy(() => new THREE.MeshStandardMaterial({ color: 0x9a0a08, roughness: .18, metalness: .1, emissive: 0x7a0503, emissiveIntensity: .9 })), dropGeo2 = lazy(() => new THREE.SphereGeometry(.055, 10, 8));
export function bloodDrop(p) { const m = new THREE.Mesh(dropGeo2(), dropMat2()), s = { obj: m, t: 0, life: 1, w: .8 + Math.random() * .5, h: 1 }, old = p.clone(), d = V(); m.position.copy(p); R.fx.add(m); live(null, (dt) => { if (s.t >= s.life) { m.removeFromParent(); return false; } d.copy(m.position).sub(old); const l = d.length() / Math.max(dt, .004); if (l > .2) m.quaternion.setFromUnitVectors(_Y, d.normalize()); old.copy(m.position); m.scale.set(s.w, s.w * (1 + Math.min(2.2, l * .13)), s.w); }); return s; }
export function cupSip(B, big) { const C = B.cup; if (C) { C.glow = Math.min(1, C.glow + (big ? 1 : .35)); C.fill = Math.min(1, C.fill + (big ? .3 : .05)); }
  const p = chaliceAt(B), h = B.host.center; for (let j = 0; j < (big ? 9 : 2); j++) sprite('glow', V(p.x + r1(.25), p.y - .55 - Math.random() * .3, h.z + .45), { w: .1, h: .42, color: j % 3 ? RED : 0xffb0a0, life: .34, grow: -.2, vel: V(0, -3.6 - Math.random() * 1.4, 0), opacity: .95, fadeIn: .02 });
  if (big) sprite('aura', h.setZ(h.z + .45), { size: 2.4, color: 0xff2a2a, life: .45, grow: .35, opacity: .5, spin: 1, fadeIn: .05 }); }
export function bloodSeal(e, on) { const m = floorMark(TX.seal(), e.pos, 2.1, RED, 1.35), s = sign(TX.ring(), e.center.setZ(e.pos.z + .8), .4, RED, 1.5); play(s, .55, (k) => { s.position.copy(e.center).setZ(e.pos.z + .8); s.scale.setScalar(2.6 - 1.7 * out3(k)); s.rotation.z = -k * 2.2; s.material.opacity = Math.sin(Math.PI * Math.min(1, k + .15)); });
  let end = 0; live(m, (dt, t) => { if (!on()) end += dt * 3; m.position.set(e.pos.x, .05, e.pos.z); m.rotation.y = t; m.material.opacity = clamp(t / .2) * (1 - end) * (.75 + .25 * Math.sin(t * 6)); return end < 1; }); }

export const parts = { geos: [cupGeo], mats: () => [ghost('cup', 1, { side: THREE.DoubleSide }), shadeMat()] };
